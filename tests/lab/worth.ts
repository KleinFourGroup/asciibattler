/**
 * What a unit or an item is worth: the morale a fight costs without it, less
 * what it costs with it, from the same doors. `npm run lab -- worth`.
 *
 * A unit is read two ways, by act. *Against nothing* is the deck as it was
 * against the deck with one more card, so it counts what the card dilutes.
 * *Against the average* is one more card of this kind against one more card
 * drawn at random from the draft, in the same place in the same deck: both
 * sides shuffle alike, so it is the surer of the two.
 */

import { DAEMONS } from '../../src/config/daemons';
import type { EncounterKind } from '../../src/config/encounters';
import { EVENTS } from '../../src/config/events';
import { PACKETS } from '../../src/config/packets';
import { PRICES } from '../../src/config/prices';
import { RECRUITMENT } from '../../src/config/recruitment';
import { RARITY_TIERS, type UnitRarity } from '../../src/config/units';
import type { RunSnapshot } from '../../src/run/Run';
import {
  DRAFTABLE_ARCHETYPES,
  DRAFTABLE_BY_TIER,
  rarityForArchetype,
  type Archetype,
} from '../../src/sim/archetypes';
import type { BotName } from './bots';
import { unpack, type Door, type Supply } from './doors';
import type { Change, Fight } from './fight';
import { KINDS } from './levels';
import { measureAll, type MeasureOptions } from './measure';
import type { Patch } from './patch';
import type { Worths } from './valued';
import { groupedMean, meanOf, type Mean } from './stats';

export const ACTS = [1, 2, 3] as const;
export type Act = (typeof ACTS)[number];

/** A recruit arrives half the time at the deck's average level, and one
 *  above it on average. */
export const RECRUIT_OVER = 1;

/** The chance that a card of the draft is this unit, for a character with no
 *  weights of its own. */
export function draftChance(unit: Archetype): number {
  const tier = rarityForArchetype(unit);
  const total = RARITY_TIERS.filter((t) => DRAFTABLE_BY_TIER[t].length > 0).reduce(
    (sum, t) => sum + RECRUITMENT.rarityWeights[t],
    0,
  );
  return RECRUITMENT.rarityWeights[tier] / total / DRAFTABLE_BY_TIER[tier].length;
}

/** The first `n` doors of each act, in the supply's fixed order. */
export const doorsByAct = (doors: readonly Door[], n: number): Record<Act, Door[]> => ({
  1: doors.filter((d) => d.act === 1).slice(0, n),
  2: doors.filter((d) => d.act === 2).slice(0, n),
  3: doors.filter((d) => d.act === 3).slice(0, n),
});

export interface UnitWorth {
  readonly unit: Archetype;
  readonly rarity: UnitRarity;
  /** By act, act 1 first, and `all` for the three acts alike. */
  readonly overNothing: readonly Mean[];
  readonly overAverage: readonly Mean[];
  readonly all: { readonly overNothing: Mean; readonly overAverage: Mean };
}

/** The acts' means averaged, each act counting the same. */
export function across(means: readonly Mean[]): Mean {
  const k = means.length;
  return {
    n: means.reduce((sum, m) => sum + m.n, 0),
    mean: means.reduce((sum, m) => sum + m.mean, 0) / k,
    sd: NaN,
    se: Math.sqrt(means.reduce((sum, m) => sum + m.se ** 2, 0)) / k,
  };
}

const pm = ({ mean, se }: Mean): string =>
  `${mean < 0 ? '−' : '+'}${Math.abs(mean).toFixed(2)} ± ${se.toFixed(2)}`.padStart(13);

export async function readUnits(
  { info, doors }: Supply,
  n: number,
  bot: BotName,
  options: MeasureOptions,
  { patch = [], over = RECRUIT_OVER }: { patch?: readonly Patch[]; over?: number } = {},
): Promise<UnitWorth[]> {
  const sample = doorsByAct(doors, n);
  const all = ACTS.flatMap((act) => sample[act]);
  const changes: (Change | undefined)[] = [
    undefined,
    ...DRAFTABLE_ARCHETYPES.map((unit) => ({ unit, over })),
  ];
  const [base, ...added] = await measureAll(
    changes.map((change) => ({
      supply: info,
      patch,
      options: { bot, ...(change === undefined ? {} : { change }) },
      doors: all,
    })),
    options,
  );
  const cost = (u: number, id: string): number => added[u]!.get(id)!.cost;
  const chances = DRAFTABLE_ARCHETYPES.map(draftChance);
  const average = new Map(
    all.map((d) => [d.id, chances.reduce((sum, p, u) => sum + p * cost(u, d.id), 0)]),
  );
  return DRAFTABLE_ARCHETYPES.map((unit, u) => {
    const against = (other: (id: string) => number): Mean[] =>
      ACTS.map((act) =>
        groupedMean(
          sample[act].map((d) => ({ group: d.seed, value: other(d.id) - cost(u, d.id) })),
        ),
      );
    const overNothing = against((id) => base!.get(id)!.cost);
    const overAverage = against((id) => average.get(id)!);
    return {
      unit,
      rarity: rarityForArchetype(unit),
      overNothing,
      overAverage,
      all: { overNothing: across(overNothing), overAverage: across(overAverage) },
    };
  });
}

/** The units an event gives and the draft doesn't have. */
export const GRANTED = [
  ...new Set(
    EVENTS.flatMap((event) =>
      Object.values(event.pages).flatMap((page) =>
        page.choices.flatMap((choice) =>
          choice.outcomes.flatMap((outcome) =>
            (outcome.effects ?? []).flatMap((e) => (e.op === 'grantUnit' ? [e.archetype] : [])),
          ),
        ),
      ),
    ),
  ),
].filter((unit) => !DRAFTABLE_ARCHETYPES.includes(unit));

/** Those units, each over the deck without it, by act. */
export async function readGranted(
  { info, doors }: Supply,
  n: number,
  bot: BotName,
  options: MeasureOptions,
): Promise<{ unit: Archetype; overNothing: Mean[] }[]> {
  const sample = doorsByAct(doors, n);
  const all = ACTS.flatMap((act) => sample[act]);
  const [base, ...added] = await measureAll(
    [undefined, ...GRANTED].map((unit) => ({
      supply: info,
      options: { bot, ...(unit === undefined ? {} : { change: { unit, over: RECRUIT_OVER } }) },
      doors: all,
    })),
    options,
  );
  return GRANTED.map((unit, u) => ({
    unit,
    overNothing: ACTS.map((act) =>
      groupedMean(
        sample[act].map((d) => ({
          group: d.seed,
          value: base!.get(d.id)!.cost - added[u]!.get(d.id)!.cost,
        })),
      ),
    ),
  }));
}

/** Each rarity's middle unit: the median worth over the average. */
export function middles(units: readonly UnitWorth[]): Map<UnitRarity, number> {
  return new Map(
    RARITY_TIERS.map((tier) => {
      const sorted = units
        .filter((u) => u.rarity === tier)
        .map((u) => u.all.overAverage.mean)
        .sort((a, b) => a - b);
      const mid = sorted.length >> 1;
      return [tier, sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2];
    }),
  );
}

export function unitsText(units: readonly UnitWorth[]): string {
  const middle = middles(units);
  const nothing = ACTS.map((_, a) => meanOf(units.map((u) => u.overNothing[a]!.mean)).mean);
  return [
    'morale saved a fight    over the average draftable: all acts, 1, 2, 3                 over nothing: all acts, 1, 2, 3',
    ...RARITY_TIERS.flatMap((tier) => [
      `${tier}, middle ${middle.get(tier)!.toFixed(2)}`,
      ...units
        .filter((u) => u.rarity === tier)
        .sort((a, b) => b.all.overAverage.mean - a.all.overAverage.mean)
        .map(
          (u) =>
            `  ${u.unit.padEnd(14)}${[u.all.overAverage, ...u.overAverage].map(pm).join(' ')}   |${[u.all.overNothing, ...u.overNothing].map(pm).join(' ')}`,
        ),
    ]),
    `the units' plain mean over nothing, by act: ${nothing.map((v) => v.toFixed(2)).join(', ')}`,
  ].join('\n');
}

export interface ItemWorth {
  readonly item: string;
  readonly kind: 'daemon' | 'packet';
  readonly price: number;
  /** Morale saved a fight, by act and by the fight's kind. */
  readonly byAct: readonly Mean[];
  readonly byKind: Readonly<Record<EncounterKind, Mean>>;
  readonly all: Mean;
}

/** The daemons with a hook that does something in a fight. The others pay
 *  in bits or change what is on offer, which no single fight shows. */
export const FIGHTING_DAEMONS = DAEMONS.filter((d) =>
  (d.rules ?? []).some((r) => r.kind === 'hook' && r.effect.op !== 'gainBits'),
).map((d) => d.id);
/** The packets whose worth a fight has to show. A heal's is its amount. */
export const FIGHTING_PACKETS = PACKETS.filter((p) => p.effect.op !== 'healPool').map((p) => p.id);

export interface ItemsAsked {
  readonly only?: readonly string[];
  /** The game's data changed. A change to one daemon alone can't move the
   *  fights without it; one to a packet can, in runs that hold it, and one to
   *  something the two sides share does (`shared`). */
  readonly patch?: readonly Patch[];
  readonly shared?: boolean;
}

/** What each item saves a fight: a daemon in the fights as they came, `n` an
 *  act; a packet, which is fired once, in up to `n` of each act and kind,
 *  every kind counting the same. */
export async function readItems(
  { info, doors }: Supply,
  n: number,
  bot: BotName,
  options: MeasureOptions,
  { only, patch = [], shared = false }: ItemsAsked = {},
): Promise<ItemWorth[]> {
  const daemons = FIGHTING_DAEMONS.filter((id) => only?.includes(id) ?? true);
  const packets = FIGHTING_PACKETS.filter((id) => only?.includes(id) ?? true);
  const without = shared || packets.length > 0 ? patch : [];
  const cells = ACTS.flatMap((act) => KINDS.map((kind) => ({ act, kind })));
  const asCame = ACTS.flatMap((act) => doorsByAct(doors, n)[act]);
  const each = cells.flatMap(({ act, kind }) =>
    doors.filter((d) => d.act === act && d.kind === kind).slice(0, n),
  );
  // A packet for the map can't be fired from an event's page.
  const usable = (id: string): Door[] =>
    PACKETS.find((p) => p.id === id)!.usableIn.includes('preTurn')
      ? each
      : each.filter((d) => d.openedBy === 'node' || d.openedBy === 'event-node');
  // The run's own fight is one side of a daemon's comparison: with it where
  // the run owned it, without it where it didn't.
  const owners = new Map(
    asCame.map((d) => [d.id, (JSON.parse(unpack(d)) as RunSnapshot).daemonIds]),
  );
  const answers = await measureAll(
    [
      {
        supply: info,
        patch: without,
        options: { bot },
        doors: [
          ...new Set([...(daemons.length > 0 ? asCame : []), ...(packets.length > 0 ? each : [])]),
        ],
      },
      ...daemons.flatMap((daemon) =>
        [true, false].map((owned) => ({
          supply: info,
          patch: owned ? patch : without,
          options: { bot, change: { daemon, owned } },
          doors: asCame.filter(
            (d) => owners.get(d.id)!.includes(daemon) !== owned || (owned && patch.length > 0),
          ),
        })),
      ),
      ...packets.map((packet) => ({
        supply: info,
        patch,
        options: { bot, change: { packet } },
        doors: usable(packet),
      })),
    ],
    options,
  );
  const [base, ...rest] = answers;
  const reading = (
    item: string,
    kind: ItemWorth['kind'],
    price: number,
    fights: readonly Door[],
    saved: (id: string) => number,
  ): ItemWorth => {
    const of = (keep: (d: Door) => boolean): Mean =>
      groupedMean(fights.filter(keep).map((d) => ({ group: d.seed, value: saved(d.id) })));
    const byAct = ACTS.map((act) =>
      kind === 'daemon'
        ? of((d) => d.act === act)
        : across(KINDS.map((k) => of((d) => d.act === act && d.kind === k))),
    );
    const byKind = Object.fromEntries(
      KINDS.map((k) => [k, across(ACTS.map((act) => of((d) => d.act === act && d.kind === k)))]),
    ) as Record<EncounterKind, Mean>;
    return { item, kind, price, byAct, byKind, all: across(byAct) };
  };
  return [
    ...daemons.map((id, i) => {
      const [on, off] = [rest[i * 2]!, rest[i * 2 + 1]!];
      const price = PRICES.daemons.byId[id] ?? PRICES.daemons.default;
      const cost = (side: Map<string, Fight>, d: string): number =>
        (side.get(d) ?? base!.get(d)!).cost;
      return reading(id, 'daemon', price, asCame, (d) => cost(off, d) - cost(on, d));
    }),
    ...packets.map((id, i) => {
      const on = rest[daemons.length * 2 + i]!;
      const price = PRICES.packets.byId[id] ?? PRICES.packets.default;
      return reading(id, 'packet', price, usable(id), (d) => base!.get(d)!.cost - on.get(d)!.cost);
    }),
  ];
}

export function itemsText(items: readonly ItemWorth[]): string {
  return [
    `morale saved a fight          price${['all', 'act 1', 'act 2', 'act 3', ...KINDS].map((h) => h.padStart(14)).join('')}`,
    ...(['daemon', 'packet'] as const).flatMap((kind) => [
      kind === 'daemon'
        ? 'daemons, in the fights as they came'
        : 'packets, fired once in the fight',
      ...items
        .filter((i) => i.kind === kind)
        .sort((a, b) => b.all.mean - a.all.mean)
        .map(
          (i) =>
            `  ${i.item.padEnd(26)}${String(i.price).padStart(7)}${[i.all, ...i.byAct, ...KINDS.map((k) => i.byKind[k])].map((m) => ` ${pm(m)}`).join('')}`,
        ),
    ]),
  ].join('\n');
}

/** Each act's value pulled toward the mean of the three, by how much of the
 *  acts' spread over all rows is noise: one act alone reads a unit to about
 *  a tenth of a morale, which is as much as many units differ by. */
export function steadied(rows: readonly (readonly Mean[])[]): number[][] {
  const gaps = rows.flatMap((acts) => {
    const middle = across(acts).mean;
    return acts.map((m) => ({
      gap: m.mean - middle,
      noise: (m.se ** 2 * (acts.length - 1)) / acts.length,
    }));
  });
  const spread = gaps.reduce((sum, g) => sum + g.gap ** 2, 0);
  const noise = gaps.reduce((sum, g) => sum + g.noise, 0);
  const keep = Math.max(0, 1 - noise / spread);
  return rows.map((acts) => {
    const middle = across(acts).mean;
    return acts.map((m) => middle + keep * (m.mean - middle));
  });
}

/** What the valued chooser goes by (`valued.ts`), from the two readings. */
export function worthsOf(
  { info, doors }: Supply,
  units: readonly UnitWorth[],
  items: readonly ItemWorth[],
  granted: Awaited<ReturnType<typeof readGranted>>,
): Worths {
  const round = (v: number): number => Math.round(v * 100) / 100;
  const byAct = (values: readonly number[]): [number, number, number] =>
    values.map(round) as [number, number, number];
  // Over nothing is over the average, which is the surer reading, and the
  // average draftable's own worth over nothing in the act.
  const average = ACTS.map((_, a) =>
    units.reduce((sum, u) => sum + draftChance(u.unit) * u.overNothing[a]!.mean, 0),
  );
  const over = steadied(units.map((u) => u.overAverage));
  const daemons = items.filter((i) => i.kind === 'daemon');
  const steady = steadied(daemons.map((d) => d.byAct));
  const finished = ACTS.map(
    (act) =>
      new Set(info.runs.filter((r) => r.acts > act || r.outcome === 'complete').map((r) => r.seed)),
  );
  return {
    units: Object.fromEntries(
      units.map((u, i) => [u.unit, byAct(over[i]!.map((v, a) => v + average[a]!))]),
    ),
    granted: Object.fromEntries(granted.map((g) => [g.unit, byAct(steadied([g.overNothing])[0]!)])),
    daemons: Object.fromEntries(daemons.map((d, i) => [d.item, byAct(steady[i]!)])),
    packets: Object.fromEntries(
      items
        .filter((i) => i.kind === 'packet')
        .map((i) => [
          i.item,
          Object.fromEntries(KINDS.map((k) => [k, round(i.byKind[k].mean)])) as Record<
            EncounterKind,
            number
          >,
        ]),
    ),
    fights: byAct(
      ACTS.map((act, a) => {
        const seeds = finished[a]!;
        return doors.filter((d) => d.act === act && seeds.has(d.seed)).length / seeds.size;
      }),
    ),
  };
}
