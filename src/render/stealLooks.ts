/**
 * The look and the sound of a steal, the heal a blow gives its striker back
 * (a `unit:healed` with `stolenFrom`), each in arms for the user to choose in
 * play: the number's colour, the motes, the cue, and whether an idol's or a
 * packet's steal (`byRule`) shows at all. Pure, so the motes' paths are pinned
 * headless (stealLooks.test.ts) and BattleRenderer only places what it returns.
 * The board panel's `steal…` dials set the arms, a dev seam that goes when the
 * look is signed.
 */

export interface StealArms {
  /** The number over the striker. */
  readonly number: 'cyan' | 'red';
  /** `drawn`: red motes from the struck foe to the striker. `twinkle`: the
   *  ability heal's cyan burst on the striker. */
  readonly motes: 'drawn' | 'twinkle';
  /** `tick`: the heal's. `sip`: a soft sip of its own. */
  readonly sound: 'tick' | 'sip' | 'none';
  /** Whether a battle rule's steal (an idol's, a packet's) shows: `every`
   *  blow as the Bite's does, or not at all, its HP bar moving alone. */
  readonly rule: 'every' | 'none';
}

/** The arms an untouched game shows. */
export const STEAL_ARMS: StealArms = { number: 'cyan', motes: 'drawn', sound: 'tick', rule: 'every' };

let arms: StealArms = STEAL_ARMS;

export function stealArms(): StealArms {
  return arms;
}

export function setStealArms(next: StealArms): void {
  arms = next;
}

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
