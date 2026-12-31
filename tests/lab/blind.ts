/**
 * The lab run on a copy of the game whose numbers somebody else has changed,
 * without knowing which (round-15.5-spec.md, "The proof").
 *
 * On the game as it is, `npm run lab -- readings --write=<file>`. In the copy,
 * `supply`, then `moved --today=<that file>`: what is flagged there and not
 * today, and everything whose reading has moved. Then `ladders --today=<file>`
 * for each new flag's way back.
 *
 * The two games' runs start from the same seeds and go their own ways, so no
 * fight pairs with another and the two readings count as independent.
 */

import { headCommit } from './doors';
import { encounterFlags, itemFlags, unitFlags, type Flag } from './flags';
import type { Level } from './levels';
import type { Payoff } from './payoffs';
import { offersOf } from './reads';
import type { Mean } from './stats';
import type { ItemWorth, UnitWorth } from './worth';

/** What one supply reads, without the events: a fight shows none of them. */
export interface Kept {
  readonly commit: string;
  readonly levels: readonly Level[];
  readonly units: readonly UnitWorth[];
  readonly items: readonly ItemWorth[];
  /** What is only read over whole runs, taken from the game as it is. */
  readonly payoffs: readonly Payoff[];
}

export const keep = ({ levels, units, items, payoffs }: Omit<Kept, 'commit'>): Kept => ({
  commit: headCommit(),
  levels,
  units,
  items,
  payoffs,
});

/** The standard errors two readings have to lie apart. */
export const MOVED = 3;
/** Fewer fights than this don't say how unsure they are. */
const ENOUGH = 20;

export interface Moved extends Pick<Flag, 'kind' | 'id' | 'act'> {
  readonly today: Mean;
  readonly now: Mean;
  /** How many standard errors it moved by, up as well as down. */
  readonly by: number;
}

const nameOf = ({ kind, id, act }: Pick<Flag, 'kind' | 'id' | 'act'>): string =>
  `${kind}:${id}${act === undefined ? '' : `@${act}`}`;

/**
 * What each thing reads by itself: an encounter's cost, a unit over the
 * average draftable, and what an item saves for ten bits of its price. Not by
 * its middle, or a changed thing would move the others of its kind.
 */
function plainly(kept: Kept): Map<string, Pick<Flag, 'kind' | 'id' | 'act'> & { reads: Mean }> {
  const all = [
    ...kept.levels
      .filter((l) => l.search.n >= ENOUGH)
      .map((l) => ({
        kind: 'encounter' as const,
        id: l.encounter,
        act: l.act,
        reads: l.search,
      })),
    ...kept.units.map((u) => ({
      kind: 'unit' as const,
      id: u.unit as string,
      reads: u.all.overAverage,
    })),
    ...offersOf(kept)
      .filter((o) => o.group !== 'pays')
      .map((o) => ({
        kind: 'item' as const,
        id: o.item,
        reads: {
          ...o.saves,
          mean: (10 * o.saves.mean) / o.price,
          se: (10 * o.saves.se) / o.price,
        },
      })),
  ];
  return new Map(all.map((one) => [nameOf(one), one]));
}

/** Everything both games have, by how far it moved. */
export function movesOf(today: Kept, now: Kept): Moved[] {
  const before = plainly(today);
  return [...plainly(now)]
    .flatMap(([name, { reads, ...of }]): Moved[] => {
      const was = before.get(name)?.reads;
      if (was === undefined) return [];
      const apart = reads.mean - was.mean;
      // A heal is worth its amount, with nothing unsure about it.
      const se = Math.hypot(reads.se, was.se);
      const by = se > 0 ? apart / se : Math.abs(apart) < 1e-9 ? 0 : Math.sign(apart) * Infinity;
      return [{ ...of, today: was, now: reads, by }];
    })
    .sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
}

const flagsIn = (kept: Kept): Flag[] => [
  ...encounterFlags(kept.levels),
  ...unitFlags(kept.units),
  ...itemFlags(offersOf(kept)),
];

/** The flags `now` has and `today` hasn't, in that direction. */
export function newFlags(today: Kept, now: Kept): Flag[] {
  const had = new Set(flagsIn(today).map((f) => `${nameOf(f)} ${f.up}`));
  return flagsIn(now).filter((f) => !had.has(`${nameOf(f)} ${f.up}`));
}

const pm = ({ mean, se }: Mean): string => `${mean.toFixed(2)} ± ${se.toFixed(2)}`;

export function movedText(today: Kept, now: Kept): string {
  const moves = movesOf(today, now);
  const line = (m: Moved): string =>
    `  ${nameOf(m).padEnd(34)}${pm(m.today).padStart(15)} → ${pm(m.now).padStart(15)}  ${m.by.toFixed(1).padStart(6)}`;
  const far = moves.filter((m) => Math.abs(m.by) > MOVED);
  const fresh = newFlags(today, now);
  const kept = new Set(flagsIn(now).map((f) => `${nameOf(f)} ${f.up}`));
  const gone = flagsIn(today).filter((f) => !kept.has(`${nameOf(f)} ${f.up}`));
  const flagged = (flags: readonly Flag[]): string[] =>
    flags.length === 0 ? ['  none'] : flags.map((f) => `  ${nameOf(f)}: ${f.says}`);
  return [
    `today at ${today.commit}, this game at ${now.commit}; ${moves.length} things in both`,
    `moved by more than ${MOVED} standard errors: ${far.length}`,
    ...far.map(line),
    `flagged here and not today: ${fresh.length}`,
    ...flagged(fresh),
    `flagged today and not here: ${gone.length}`,
    ...flagged(gone),
    'the rest, the furthest first:',
    ...moves.filter((m) => Math.abs(m.by) <= MOVED).map(line),
  ].join('\n');
}
