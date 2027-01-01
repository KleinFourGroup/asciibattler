/** What a fight is signed to be like: what it costs, and how long it goes on.
 *  The cost is in morale (round-15.5-spec.md, Open, call 1): act 1's by kind,
 *  and how much more each later act costs. */

import type { EncounterKind } from '../../src/config/encounters';

const ACT_ONE: Readonly<Record<EncounterKind, number>> = { normal: 4, elite: 8, boss: 12 };
const RISE: readonly number[] = [1, 1.1, 1.2];

/** How many turns a won fight of a kind takes on average, in every act. */
export const TURNS: Readonly<Record<EncounterKind, readonly [number, number]>> = {
  normal: [2.5, 3.25],
  elite: [4, 5],
  boss: [5, 6.5],
};

const tenths = (value: number): number => Math.round(value * 10) / 10;

/** What an act's average fight of a kind aims at, the act from 1. */
export const aimOf = (act: number, kind: EncounterKind): number =>
  tenths(ACT_ONE[kind] * RISE[act - 1]!);

/** Where a single encounter may lie before it is flagged: half its aim to
 *  one and a half times it. */
export const bandOf = (act: number, kind: EncounterKind): readonly [number, number] => {
  const aim = ACT_ONE[kind] * RISE[act - 1]!;
  return [tenths(aim * 0.5), tenths(aim * 1.5)];
};
