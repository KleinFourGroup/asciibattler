/**
 * The ring a cast over the whole board runs out from its caster (the Mending
 * Rite's). Its motes are placed by pure functions, so their paths are pinned
 * headless (healRing.test.ts) and BattleRenderer only draws what they return.
 */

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
