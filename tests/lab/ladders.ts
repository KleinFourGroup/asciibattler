/**
 * What each dose of each of a flagged thing's numbers does, on the same
 * fights: `npm run lab -- ladders`.
 *
 * - *An encounter:* the plain bot fights every dose, which ranks them at a
 *   tenth of the cost. The dose of each dial that comes nearest to the aim is
 *   then fought by the searching bot, whose reading is the one that counts.
 * - *A unit:* every dial at its larger dose, and the best few at each on
 *   three times the fights.
 * - *An item:* every dose, and the prices that would put it right.
 * - *An event:* every dose, and those of a unit that only events give.
 *
 * `n` is fights an encounter, and all but a unit's first look take three
 * times as many an act.
 */

import { getEvent } from '../../src/config/events';
import { PRICES } from '../../src/config/prices';
import type { BotName } from './bots';
import { dialsOf, type Dial } from './dials';
import {
  encounterFlags,
  eventFlags,
  ITEM_TIMES,
  itemFlags,
  timesMiddle,
  unitFlags,
  type Flag,
} from './flags';
import type { Level } from './levels';
import type { ChangeList } from './list';
import type { MeasureOptions } from './measure';
import type { Patch } from './patch';
import { offersOf, readUnder, scaleOf, type Ground, type Scale } from './reads';
import type { Mean } from './stats';
import { loadWorths } from './valued';
import type { EventWay } from './ways';
import { GRANTED } from './worth';

/** Everything the lab has read of the game as it is. */
export interface Readings extends Ground {
  readonly levels: readonly Level[];
  readonly events: readonly EventWay[];
}

export const flagsOf = (read: Readings): Flag[] => [
  ...encounterFlags(read.levels),
  ...unitFlags(read.units),
  ...itemFlags(offersOf(read)),
  ...eventFlags(read.events),
];

export interface Rung {
  readonly dial: string;
  readonly from: number;
  readonly to: number;
  readonly patch: readonly Patch[];
  /** What else uses the number, where anything does. */
  readonly shared?: string;
  /** An encounter's cost by the plain bot. */
  readonly plain?: Mean;
  /** The flag's own measure under this dose; none where only the plain bot
   *  fought it. */
  readonly reads?: Mean;
}

export interface Ladder extends Scale {
  readonly flag: Flag;
  readonly now: Mean;
  readonly plain?: Mean;
  readonly rungs: readonly Rung[];
}

export type Place = 'in its band' | 'on the line' | 'out';
export const placeOf = (
  { mean, se }: Pick<Mean, 'mean' | 'se'>,
  [low, high]: readonly [number, number],
): Place => {
  if (mean - 2 * se > high || mean + 2 * se < low) return 'out';
  return mean - 2 * se >= low && mean + 2 * se <= high ? 'in its band' : 'on the line';
};

const rung = (dial: Dial, to: number): Omit<Rung, 'reads'> => ({
  dial: dial.name,
  from: dial.now,
  to,
  patch: dial.patch(to),
  ...(dial.shared === undefined ? {} : { shared: dial.shared }),
});

async function encounterLadder(
  read: Readings,
  flag: Flag,
  n: number,
  options: MeasureOptions,
): Promise<Omit<Ladder, 'flag'>> {
  const scale = scaleOf(flag);
  const dials = dialsOf(flag);
  const tried = dials.flatMap((dial) => dial.doses.map((to) => ({ of: dial, ...rung(dial, to) })));
  const cost = async (patches: readonly (readonly Patch[])[], bot: BotName): Promise<Mean[]> =>
    (await readUnder(read, flag, patches, { n, bot }, options)).map((r) => r.reads);
  const [plain, ...plains] = await cost(
    tried.map((t) => t.patch),
    'plain',
  );
  const [now] = await cost([], 'search');
  // The two bots' costs are taken to fall together.
  const off = (i: number): number =>
    Math.abs((plains[i]!.mean * now!.mean) / plain!.mean - scale.aim);
  const nearest = dials.map((dial) =>
    tried
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => t.of === dial)
      .reduce((a, b) => (off(b.i) < off(a.i) ? b : a)),
  );
  // Only the doses that move it at all are worth the searching bot's time.
  const worth = nearest.filter(({ i }) => off(i) < 0.75 * Math.abs(now!.mean - scale.aim));
  const [, ...reads] = await cost(
    worth.map(({ t }) => t.patch),
    'search',
  );
  return {
    ...scale,
    now: now!,
    plain: plain!,
    rungs: tried.map(({ of: _of, ...r }, i) => {
      const k = worth.findIndex((w) => w.i === i);
      return { ...r, plain: plains[i]!, ...(k < 0 ? {} : { reads: reads[k]! }) };
    }),
  };
}

/** How many of a unit's numbers are tried at every dose. */
const KEEP = 4;

async function unitLadder(
  read: Readings,
  flag: Flag,
  n: number,
  options: MeasureOptions,
): Promise<Omit<Ladder, 'flag'>> {
  const all = async (rungs: readonly Omit<Rung, 'reads'>[], each: number): Promise<Rung[]> => {
    const patches = rungs.map((r) => r.patch);
    const reads = await readUnder(read, flag, patches, { n: each, bot: 'plain' }, options);
    return rungs.map((r, i) => ({ ...r, reads: reads[1 + i]!.reads }));
  };
  const dials = dialsOf(flag);
  const first = await all(
    dials.map((dial) => rung(dial, dial.doses.at(-1)!)),
    n,
  );
  const best = [...first]
    .sort((a, b) => (flag.up! ? 1 : -1) * (b.reads!.mean - a.reads!.mean))
    .map((r) => r.dial)
    .slice(0, KEEP);
  const again = await all(
    dials.filter((d) => best.includes(d.name)).flatMap((d) => d.doses.map((v) => rung(d, v))),
    3 * n,
  );
  const [now] = await readUnder(read, flag, [], { n, bot: 'plain' }, options);
  return {
    ...scaleOf(flag),
    now: now!.reads,
    rungs: [...again, ...first.filter((r) => !best.includes(r.dial))],
  };
}

/** Prices that put an item on its bar, and at its kind's middle. */
function pricesFor(read: Readings, { id, up }: Flag): Omit<Rung, 'reads'>[] {
  const all = offersOf(read);
  const mine = all.find((o) => o.item === id)!;
  const { mean: times } = timesMiddle(mine, all);
  const list = mine.group === 'packet' ? 'packets' : 'daemons';
  return (up! ? [1 / ITEM_TIMES, 1] : [ITEM_TIMES, 1]).flatMap((at) => {
    const fair = (mine.price * times) / at;
    const to = Math.max(1, up! ? Math.floor(fair) : Math.ceil(fair));
    if (times <= 0 || to === mine.price) return [];
    // A price of the item's own, whether or not it had one.
    const byId = { ...PRICES[list].byId, [id]: to };
    return [
      { dial: 'price', from: mine.price, to, patch: [['prices.json', [list, 'byId'], byId]] },
    ];
  });
}

/** An event's numbers, and those of a unit that only events give. */
function eventRungs(flag: Flag): Omit<Rung, 'reads'>[] {
  const { granted } = loadWorths();
  const gives = GRANTED.filter((unit) =>
    JSON.stringify(getEvent(flag.id)).includes(`"archetype":"${unit}"`),
  );
  return [
    ...dialsOf(flag).flatMap((dial) => dial.doses.map((to) => rung(dial, to))),
    ...gives.flatMap((unit) => {
      const up = granted[unit]!.reduce((sum, w) => sum + w, 0) < 0;
      return dialsOf({ kind: 'unit', id: unit, up, says: '' }).map((dial) => ({
        ...rung(dial, dial.doses.at(-1)!),
        dial: `the ${unit}'s ${dial.name}`,
      }));
    }),
  ];
}

export async function readLadder(
  read: Readings,
  flag: Flag,
  n: number,
  options: MeasureOptions,
): Promise<Ladder> {
  if (flag.kind === 'encounter')
    return { flag, ...(await encounterLadder(read, flag, n, options)) };
  if (flag.kind === 'unit') return { flag, ...(await unitLadder(read, flag, n, options)) };
  const rungs =
    flag.kind === 'event'
      ? eventRungs(flag)
      : [
          ...dialsOf(flag).flatMap((dial) => dial.doses.map((to) => rung(dial, to))),
          ...pricesFor(read, flag),
        ];
  const patches = rungs.map((r) => r.patch);
  const how = { n: 3 * n, bot: 'plain' as const };
  const [now, ...reads] = await readUnder(read, flag, patches, how, options);
  return {
    flag,
    ...scaleOf(flag),
    now: now!.reads,
    rungs: rungs.map((r, i) => ({ ...r, reads: reads[i]!.reads })),
  };
}

/**
 * The dose a ladder comes down to, by rule and not by eye: an encounter's
 * that reads nearest its aim, and for the rest the smallest change that reads
 * surely inside its band, a price only where no other number gets there. A
 * number that something else uses too is passed over. Where nothing gets
 * inside, the nearest to the aim.
 */
export function wayBack({ flag, aim, band, rungs }: Ladder): Rung | null {
  const own = rungs.filter((r) => r.reads !== undefined && r.shared === undefined);
  const off = (r: Rung): number => Math.abs(r.reads!.mean - aim);
  const change = (r: Rung): number =>
    Math.abs(r.to - r.from) / Math.max(1, Math.abs(r.from)) + (r.dial === 'price' ? 1000 : 0);
  const least = (by: (r: Rung) => number, some: readonly Rung[]): Rung | null =>
    some.reduce<Rung | null>((a, b) => (a === null || by(b) < by(a) ? b : a), null);
  const inside = own.filter((r) => placeOf(r.reads!, band) === 'in its band');
  return flag.kind === 'encounter' || inside.length === 0 ? least(off, own) : least(change, inside);
}

/** Every flag's way back, as a list to check. */
export const listOf = (title: string, ladders: readonly Ladder[]): ChangeList => ({
  title,
  lead: 'Each flag with the dose its ladder came down to, by rule.',
  rows: ladders.flatMap((ladder) => {
    const best = wayBack(ladder);
    const { kind, id, act, says } = ladder.flag;
    if (best === null) return [];
    return {
      of: { kind, id, ...(act === undefined ? {} : { act }) },
      says: `${best.dial}: ${best.from} → ${best.to}`,
      why: `Flagged: ${says}.`,
      patch: best.patch,
    };
  }),
});

const pm = (m: Mean | undefined): string =>
  (m === undefined ? '' : `${m.mean.toFixed(2)} ± ${m.se.toFixed(2)}`).padStart(15);

export const ladderText = ({ flag, measures, now, plain, aim, band, rungs }: Ladder): string =>
  [
    `${flag.kind} ${flag.id}${flag.act === undefined ? '' : `, act ${flag.act}`}: ${flag.says}`,
    `  ${measures}; the aim ${aim}, the band ${band.join(' to ')}`,
    `  ${'now'.padEnd(68)}${pm(plain)}${pm(now)}`,
    ...rungs.map(
      (r) =>
        `  ${`${r.dial}: ${r.from} → ${r.to}`.padEnd(68)}${pm(r.plain)}${pm(r.reads)}   ${r.reads === undefined ? '' : placeOf(r.reads, band)}${r.shared === undefined ? '' : `  (shared: ${r.shared})`}`,
    ),
  ].join('\n');
