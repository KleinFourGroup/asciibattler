/** The signed difficulty curve, in morale a fight (round-15.5-spec.md, Open,
 *  call 1): act 2 costs a tenth more than act 1, act 3 a fifth. */

import type { EncounterKind } from '../../src/config/encounters';

type ByKind<T> = Readonly<Record<EncounterKind, T>>;

/** What an act's average fight aims at. Act 1's are §180's, before the curve. */
export const AIMS: ReadonlyArray<ByKind<number>> = [
  { normal: 3.5, elite: 11.3, boss: 12.3 },
  { normal: 3.9, elite: 12.4, boss: 13.5 },
  { normal: 4.2, elite: 13.6, boss: 14.8 },
];

/** Where a single encounter may lie before it is flagged. */
export const BANDS: ReadonlyArray<ByKind<readonly [number, number]>> = [
  { normal: [2, 6], elite: [6, 18], boss: [10, 30] },
  { normal: [2.2, 6.6], elite: [6.6, 19.8], boss: [11, 33] },
  { normal: [2.4, 7.2], elite: [7.2, 21.6], boss: [12, 36] },
];
