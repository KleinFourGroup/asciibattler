/**
 * The look and the sound of a heal over the whole board (the Mending Rite), in
 * arms for the user to choose in play: the cast's cue, and the ring that runs
 * out from its caster. The ring's motes are placed by pure functions, so their
 * paths are pinned headless (healRing.test.ts) and BattleRenderer only draws
 * what they return. The board panel's `mend…` dials set the arms, a dev seam
 * that goes when the look is signed.
 */

export interface MendArms {
  /** `cue`: one sound a cast, the mended bodies silent. `ticks`: no cue, the
   *  heal's tick for each mended body. */
  readonly sound: 'cue' | 'ticks';
  /** `ring`: a cyan ring run out over the board. `plain`: the numbers and the
   *  twinkles alone, which both arms draw. */
  readonly look: 'ring' | 'plain';
}

/** The arms an untouched game shows. */
export const MEND_ARMS: MendArms = { sound: 'cue', look: 'ring' };

let arms: MendArms = MEND_ARMS;

export function mendArms(): MendArms {
  return arms;
}

export function setMendArms(next: MendArms): void {
  arms = next;
}

/** How many motes the ring is drawn with. */
export const RING_MOTES = 64;

/** How long the ring takes to the corner of the board farthest from its
 *  caster, and so its speed. */
const RING_SECONDS = 0.8;

export const RING_MOTE_SIZE = 0.6;
export const RING_MOTE_BLOOM = 1.6;
/** How far above the ground the ring runs, in world units. */
export const RING_LIFT = 0.35;

interface GroundPoint {
  readonly x: number;
  readonly z: number;
}

/**
 * Where mote `i` ends, as an offset from the caster on the ground, and how long
 * it flies there: straight out to the board's edge, every mote at one speed, so
 * until each reaches its edge they stand on one circle. `half` is half the
 * board's width and depth, the board being centred on the origin.
 */
export function ringMote(
  i: number,
  caster: GroundPoint,
  half: GroundPoint,
): { readonly dx: number; readonly dz: number; readonly seconds: number } {
  const angle = ((i + 0.5) / RING_MOTES) * Math.PI * 2;
  const ux = Math.cos(angle);
  const uz = Math.sin(angle);
  const length = Math.max(0, Math.min(rayToEdge(caster.x, ux, half.x), rayToEdge(caster.z, uz, half.z)));
  const farthest = Math.hypot(half.x + Math.abs(caster.x), half.z + Math.abs(caster.z));
  return { dx: ux * length, dz: uz * length, seconds: RING_SECONDS * (length / farthest) };
}

/** The distance along one axis' share of a ray to the edge it heads for. */
function rayToEdge(at: number, step: number, half: number): number {
  if (step === 0) return Infinity;
  return ((step > 0 ? half : -half) - at) / step;
}
