/**
 * The motes of a steal, the heal a blow gives its striker back (a
 * `unit:healed` with `stolenFrom`): how many leave a struck foe, where each
 * starts and how long it flies to the striker. Pure, so it is pinned headless
 * (stealLooks.test.ts) and BattleRenderer only places what it returns.
 */

/** How many motes a blow draws from one foe. */
export const MOTES_A_FOE = 3;

/** The motes' sizes as they leave the foe and as they reach the striker. */
export const MOTE_SIZE_FROM = 0.42;
export const MOTE_SIZE_TO = 0.2;

/** How wide the motes leave the foe, in tiles, and their bloom. */
const MOTE_SPREAD = 0.3;
export const MOTE_BLOOM = 1.2;

/** The first mote's flight; each after it is slower, so they arrive in turn. */
const MOTE_SECONDS = 0.32;
const MOTE_LAG_SECONDS = 0.07;

/**
 * Where mote `i` of a foe starts beside the foe's centre (an offset on the
 * ground, in world units) and how long it flies: spread across the line to the
 * striker, so they leave the foe as a fan and meet at the striker.
 */
export function stealMote(
  i: number,
  from: { readonly x: number; readonly z: number },
  to: { readonly x: number; readonly z: number },
): { readonly dx: number; readonly dz: number; readonly seconds: number } {
  const lx = to.x - from.x;
  const lz = to.z - from.z;
  const length = Math.hypot(lx, lz);
  // Across the line; on one spot (no line) it fans along x.
  const ax = length > 0 ? -lz / length : 1;
  const az = length > 0 ? lx / length : 0;
  const side = (i - (MOTES_A_FOE - 1) / 2) * MOTE_SPREAD;
  return { dx: ax * side, dz: az * side, seconds: MOTE_SECONDS + i * MOTE_LAG_SECONDS };
}
