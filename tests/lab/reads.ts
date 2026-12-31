/**
 * One flagged thing read again under a change, by the reading that flagged
 * it, on whatever fights it is given.
 *
 * - *An encounter:* what it costs a fight, by the bot asked for.
 * - *A unit:* how far it stands from its rarity's middle: today's gap, moved
 *   by what one more of it saves under the change over what it saves today.
 * - *An item:* what it saves for its price, in its kind's middles of today.
 * - *An event:* what its best way leaves over the next.
 */

import { readFileSync } from 'node:fs';
import { ENCOUNTERS } from '../../src/config/encounters';
import { getEvent } from '../../src/config/events';
import { UNIT_DEFS } from '../../src/config/units';
import { daemonPriceFor, packetPriceFor } from '../../src/config/prices';
import type { RunSnapshot } from '../../src/run/Run';
import type { Archetype } from '../../src/sim/archetypes';
import type { BotName } from './bots';
import { aimOf, bandOf } from './curve';
import { unpack, type Supply } from './doors';
import type { Fight } from './fight';
import { EVENT_MARGIN, ITEM_TIMES, sidedness, timesMiddle, UNIT_BAR, type Flag } from './flags';
import type { Stem } from './forks';
import { charged, doorsOf, fightsUnder } from './levels';
import { measureAll, type MeasureOptions } from './measure';
import type { Patch } from './patch';
import type { Payoff } from './payoffs';
import type { Chooser } from './play';
import { groupedMean, meanOf, type Mean } from './stats';
import { healsUnder, pricesUnder } from './under';
import { loadWorths, type ByAct } from './valued';
import { readEvents, runScale } from './ways';
import {
  across,
  ACTS,
  GRANTED,
  middles,
  readItems,
  RECRUIT_OVER,
  type ItemWorth,
  type UnitWorth,
} from './worth';
import { offers, type Offer } from './worthPage';

export type Of = Pick<Flag, 'kind' | 'id' | 'act'>;

/** What a thing is read from: fights and events, and what everything else
 *  was worth when it was last read. */
export interface Ground {
  readonly supply: Supply;
  readonly stems: readonly Stem[];
  readonly chooser: Chooser;
  readonly units: readonly UnitWorth[];
  readonly items: readonly ItemWorth[];
  readonly payoffs: readonly Payoff[];
}

export interface Scale {
  readonly measures: string;
  readonly aim: number;
  readonly band: readonly [number, number];
}

export function scaleOf({ kind, id, act }: Of): Scale {
  if (kind === 'encounter') {
    const { kind: size } = ENCOUNTERS.find((e) => e.id === id)!;
    return { measures: 'morale a fight', aim: aimOf(act!, size), band: bandOf(act!, size) };
  }
  if (kind === 'unit')
    return {
      measures: "morale a fight from its rarity's middle",
      aim: 0,
      band: [-UNIT_BAR, UNIT_BAR],
    };
  if (kind === 'item')
    return {
      measures: 'times what its kind saves for the price',
      aim: 1,
      band: [1 / ITEM_TIMES, ITEM_TIMES],
    };
  return {
    measures: 'morale its best way leaves over the next',
    aim: 0,
    band: [0, EVENT_MARGIN],
  };
}

/** What a fight is like, beside what it costs on average. */
export interface Shape {
  readonly turns: number;
  /** The share that cost nothing. */
  readonly free: number;
  /** What the worst fight in ten costs, or more. */
  readonly worst: number;
}

export interface Read {
  readonly reads: Mean;
  /** Against the game as it is, on the same fights. */
  readonly moved: Mean;
  /** An encounter's. */
  readonly shape?: Shape;
}

/** The units another takes its numbers from. */
const EXTENDED = new Set(
  Object.values(
    JSON.parse(readFileSync('config/units.json', 'utf8')) as Record<string, { extends?: string }>,
  ).flatMap((u) => u.extends ?? []),
);

/** Whether a change reaches past the thing it is read on: then the fights
 *  without the thing are fought under it too. */
export function reaches({ kind, id }: Of, patch: readonly Patch[]): boolean {
  const others = Object.entries(UNIT_DEFS).filter(([unit]) => kind !== 'unit' || unit !== id);
  return patch.some(([file, path]) => {
    const [first, second] = path.map(String);
    if (file === 'prices.json') return false;
    if (file === 'daemons.json' || file === 'packets.json') return second !== id;
    if (file === 'units.json') return first !== id || EXTENDED.has(id);
    if (file === 'abilities.json')
      return others.some(([, { abilities }]) => abilities.some((a) => a === first));
    return true;
  });
}

export function shapeOf(fights: readonly Fight[]): Shape {
  const costs = fights.map(charged);
  return {
    turns: meanOf(fights.map((f) => f.charges.length)).mean,
    free: costs.filter((c) => c === 0).length / costs.length,
    worst: [...costs].sort((a, b) => a - b)[Math.floor(costs.length * 0.9)]!,
  };
}

const STILL: Mean = { n: 0, mean: 0, sd: 0, se: 0 };
const less = (a: Mean, b: Mean): Mean => ({
  ...a,
  mean: a.mean - b.mean,
  se: Math.hypot(a.se, b.se),
});

async function encounterUnder(
  { supply }: Ground,
  { id, act }: Of,
  patches: readonly (readonly Patch[])[],
  { n, bot }: { n: number; bot: BotName },
  options: MeasureOptions,
): Promise<Read[]> {
  const drawn = doorsOf(supply.doors, act!, id, n);
  const sides = await fightsUnder(supply, drawn, id, [[], ...patches], bot, options);
  const now = sides[0]!.map(charged);
  return sides.map((side) => {
    const costs = side.map(charged);
    const moved = meanOf(costs.map((c, i) => c - now[i]!));
    return { reads: meanOf(costs), moved, shape: shapeOf(side) };
  });
}

/** Whether an encounter's waves field a unit. */
const fields = (encounter: string, unit: string): boolean =>
  JSON.stringify(ENCOUNTERS.find((e) => e.id === encounter)!.waves).includes(`"${unit}"`);

/** What one more of a unit saves a fight under each change, over what it
 *  saves today, by act: in decks that have none of it, against waves that
 *  field none. */
async function unitMoved(
  { info, doors }: Supply,
  unit: Archetype,
  patches: readonly (readonly Patch[])[],
  n: number,
  options: MeasureOptions,
): Promise<Mean[][]> {
  const alone = doors.filter(
    (d) =>
      !fields(d.encounter, unit) &&
      (JSON.parse(unpack(d)) as RunSnapshot).team.every((u) => u.archetype !== unit),
  );
  const sample = ACTS.map((act) => alone.filter((d) => d.act === act).slice(0, n));
  const side = (patch: readonly Patch[], has: boolean) => ({
    supply: info,
    patch,
    options: { bot: 'plain' as const, ...(has ? { change: { unit, over: RECRUIT_OVER } } : {}) },
    doors: sample.flat(),
  });
  // Fought without the unit as well, where the change moves those fights.
  const far = patches.map((patch) => reaches({ kind: 'unit', id: unit }, patch));
  const answers = await measureAll(
    [
      side([], true),
      ...patches.map((patch) => side(patch, true)),
      ...(far.includes(true) ? [side([], false)] : []),
      ...patches.filter((_, i) => far[i]).map((patch) => side(patch, false)),
    ],
    options,
  );
  const cost = (k: number, door: string): number => answers[k]!.get(door)!.cost;
  const today = patches.length + 1;
  let without = today;
  return patches.map((_, i) => {
    const mine = far[i] ? ++without : null;
    return sample.map((doorsOfAct) =>
      groupedMean(
        doorsOfAct.map((d) => ({
          group: d.seed,
          value:
            cost(0, d.id) -
            cost(1 + i, d.id) +
            (mine === null ? 0 : cost(mine, d.id) - cost(today, d.id)),
        })),
      ),
    );
  });
}

async function unitUnder(
  { supply, units }: Ground,
  { id }: Of,
  patches: readonly (readonly Patch[])[],
  { n }: { n: number },
  options: MeasureOptions,
): Promise<Read[]> {
  const { rarity, all } = units.find((u) => u.unit === id)!;
  const gap = {
    ...all.overAverage,
    mean: all.overAverage.mean - middles(units).get(rarity)!,
  };
  const moves = await unitMoved(supply, id as Archetype, patches, n, options);
  return [
    { reads: gap, moved: STILL },
    ...moves.map((byAct): Read => {
      const moved = across(byAct);
      return {
        moved,
        reads: { ...moved, mean: gap.mean + moved.mean, se: Math.hypot(gap.se, moved.se) },
      };
    }),
  ];
}

export const offersOf = ({ items, payoffs }: Pick<Ground, 'items' | 'payoffs'>): Offer[] => {
  const worths = loadWorths();
  return offers(items, payoffs, worths.fights, runScale(worths, payoffs));
};

async function itemUnder(
  { supply, items, payoffs }: Ground,
  { id }: Of,
  patches: readonly (readonly Patch[])[],
  { n }: { n: number },
  options: MeasureOptions,
): Promise<Read[]> {
  const all = offersOf({ items, payoffs });
  const known = all.find((o) => o.item === id)!;
  if (known.group === 'pays') throw new Error(`what ${id} pays is read over whole runs`);
  const read = async (patch: readonly Patch[]): Promise<Mean> => {
    const price = pricesUnder(patch);
    const heals = healsUnder(patch).get(id);
    // A heal is worth its amount.
    const saves =
      heals !== undefined
        ? { ...known.saves, mean: heals }
        : offersOf({
            items: await readItems(supply, n, 'plain', options, {
              only: [id],
              // What it costs doesn't move the fights.
              patch: patch.filter(([file]) => file !== 'prices.json'),
              shared: reaches({ kind: 'item', id }, patch),
            }),
            payoffs,
          }).find((o) => o.item === id)!.saves;
    const at = known.group === 'packet' ? packetPriceFor(price, id) : daemonPriceFor(price, id);
    return { ...saves, ...timesMiddle({ ...known, price: at, saves }, all) };
  };
  const now = await read([]);
  const reads: Read[] = [{ reads: now, moved: STILL }];
  for (const patch of patches) {
    const mean = await read(patch);
    reads.push({ reads: mean, moved: less(mean, now) });
  }
  return reads;
}

/** The bits a run needs to have every way through an event open, today and
 *  under a change to what one asks, or none where the change asks nothing. */
export function bitsNeeded(id: string, patch: readonly Patch[]): number | null {
  const asked = patch.filter(
    ([file, path]) => file === 'events.json' && path[0] === id && path.at(-2) === 'condition',
  );
  if (asked.length === 0) return null;
  const today = asked.map(([, path]) =>
    Number(
      path
        .slice(1)
        .reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], getEvent(id)),
    ),
  );
  return Math.max(...today, ...asked.map(([, , to]) => Number(to)));
}

async function eventUnder(
  { supply, stems, payoffs, chooser }: Ground,
  { id }: Of,
  patches: readonly (readonly Patch[])[],
  { n }: { n: number },
  options: MeasureOptions,
): Promise<Read[]> {
  const worths = loadWorths();
  // A unit that only events give is worth to the event what it is in a fight.
  const gives = GRANTED.filter((unit) =>
    JSON.stringify(getEvent(id)).includes(`"archetype":"${unit}"`),
  );
  const margin = async (
    patch: readonly Patch[],
    granted: Readonly<Record<string, ByAct>>,
    among: readonly Stem[] = stems,
  ): Promise<Mean> => {
    const ways = await readEvents(among, payoffs, { n: 150, runs: 0 }, chooser, options, {
      only: [id],
      patch: patch.filter(([file]) => file === 'events.json'),
      worths: { ...worths, granted },
      heals: healsUnder(patch),
    });
    const { best, margin } = sidedness(ways);
    return { ...best.leaves, mean: margin };
  };
  const read = async (patch: readonly Patch[]): Promise<Mean> => {
    const fought = patch.filter(([file]) => file === 'units.json' || file === 'abilities.json');
    const granted = { ...worths.granted };
    const moves = new Map<Archetype, Mean[]>();
    if (fought.length > 0)
      for (const unit of gives) {
        const [byAct] = await unitMoved(supply, unit, [fought], n, options);
        moves.set(unit, byAct!);
        granted[unit] = granted[unit]!.map((w, a) => w + byAct![a]!.mean) as unknown as ByAct;
      }
    const mean = await margin(patch, granted);
    // How unsure the unit's own fights leave it: the margin with each act's
    // worth a standard error off.
    let square = mean.se ** 2;
    for (const [unit, byAct] of moves)
      for (const [a, { se }] of byAct.entries()) {
        const off = granted[unit]!.map((w, k) => (k === a ? w + se : w)) as unknown as ByAct;
        square += ((await margin(patch, { ...granted, [unit]: off })).mean - mean.mean) ** 2;
      }
    return { ...mean, se: Math.sqrt(square) };
  };
  const now = await read([]);
  const reads: Read[] = [{ reads: now, moved: STILL }];
  for (const patch of patches) {
    // A way is read where every way is open, so a change to what one asks
    // would be read on other runs than today's. Both are, on the runs that
    // can pay either, and today's reading moves by the difference.
    const needed = bitsNeeded(id, patch);
    if (needed !== null) {
      const able = stems.filter(
        (s) => s.event === id && (JSON.parse(unpack(s)) as RunSnapshot).bits >= needed,
      );
      const [before, after] = [
        await margin([], worths.granted, able),
        await margin(patch, worths.granted, able),
      ];
      const moved = { ...after, mean: after.mean - before.mean };
      reads.push({ reads: { ...now, mean: now.mean + moved.mean }, moved });
      continue;
    }
    const mean = await read(patch);
    // Every way is taken from the same saves.
    reads.push({ reads: mean, moved: { ...mean, mean: mean.mean - now.mean } });
  }
  return reads;
}

/** The thing as it is, then under each change. `n` is fights for an
 *  encounter, and fights an act for the others. */
export function readUnder(
  ground: Ground,
  of: Of,
  patches: readonly (readonly Patch[])[],
  { n, bot }: { n: number; bot: BotName },
  options: MeasureOptions,
): Promise<Read[]> {
  const by = {
    encounter: encounterUnder,
    unit: unitUnder,
    item: itemUnder,
    event: eventUnder,
  }[of.kind];
  return by(ground, of, patches, { n, bot }, options);
}
