/**
 * The look and the sound of a dodged strike (`unit:missed`), each in two arms
 * for the user to choose in play: the word over the dodger, a whoosh, a quick
 * sidestep, and the dodge's meter as a thin bar. Pure, so the sidestep's pose
 * is pinned headless (dodgeLooks.test.ts) and BattleRenderer only places what
 * it returns. The board panel's `dodge…` dials set the arms, a dev seam that
 * goes when the look is signed.
 */

export interface DodgeArms {
  /** The word over the dodger. */
  readonly word: 'dodge' | 'miss';
  /** Whether a whoosh plays, over the swing's own cue. */
  readonly sound: boolean;
  /** Whether the dodger's sprite steps aside and back. */
  readonly body: boolean;
  /** Whether a carrier's meter shows as a thin bar over its HP bar. */
  readonly meter: boolean;
}

/** The arms an untouched game shows. */
export const DODGE_ARMS: DodgeArms = { word: 'dodge', sound: true, body: true, meter: false };

let arms: DodgeArms = DODGE_ARMS;

export function dodgeArms(): DodgeArms {
  return arms;
}

export function setDodgeArms(next: DodgeArms): void {
  arms = next;
}

/** The sidestep's whole length, out and back. */
export const SIDESTEP_SECONDS = 0.26;

/** How far the sprite steps at its farthest, in tiles. */
export const SIDESTEP_TILES = 0.34;

/** The share of the sidestep spent going out; the rest is the way back. */
const OUT_SHARE = 0.35;

/**
 * How far out the sidestep is at `t` (0 to 1 over `SIDESTEP_SECONDS`), 0 on
 * its cell and 1 at its farthest: out fast and easing, back slower. It is 0
 * at both ends, so the sprite ends on its cell.
 */
export function sidestepAt(t: number): number {
  const u = Math.min(1, Math.max(0, t));
  if (u < OUT_SHARE) {
    const a = u / OUT_SHARE;
    return 1 - (1 - a) * (1 - a);
  }
  const b = (u - OUT_SHARE) / (1 - OUT_SHARE);
  return (1 - b) * (1 - b) * (1 + 2 * b);
}

/**
 * The way the dodger steps, a unit vector on the ground: across the line the
 * strike came along, always to the same side of it. With no line (the
 * striker gone, or on its cell) it steps along the x axis.
 */
export function sidestepDirection(
  from: { readonly x: number; readonly y: number } | null,
  at: { readonly x: number; readonly y: number },
): { readonly x: number; readonly z: number } {
  const dx = from ? at.x - from.x : 0;
  const dz = from ? at.y - from.y : 0;
  const len = Math.hypot(dx, dz);
  if (len === 0) return { x: 1, z: 0 };
  // `+ 0` so a straight line's zero is never −0.
  return { x: -dz / len + 0, z: dx / len + 0 };
}
