import { describe, expect, it } from 'vitest';
import { MEND_ARMS, RING_MOTES, mendArms, ringMote, setMendArms } from './healRing';

/**
 * The board heal's arms and its ring's motes: where each ends and how long it
 * flies, worked out on a board centred on the origin.
 */

describe("the board heal's arms", () => {
  it("are the cut's leans until the panel sets them", () => {
    expect(mendArms()).toEqual({ sound: 'cue', look: 'ring' });
    expect(mendArms()).toBe(MEND_ARMS);
    setMendArms({ sound: 'ticks', look: 'plain' });
    expect(mendArms()).toEqual({ sound: 'ticks', look: 'plain' });
    setMendArms(MEND_ARMS);
  });
});

describe("the ring's motes", () => {
  const half = { x: 8, z: 5 }; // a 16 by 10 board
  const casters = [{ x: 0, z: 0 }, { x: 6.5, z: -3.5 }, { x: -7.5, z: 4.5 }];
  const ring = (caster: { x: number; z: number }) =>
    Array.from({ length: RING_MOTES }, (_, i) => ringMote(i, caster, half));

  it('each end on an edge of the board, and none past it', () => {
    for (const caster of casters) {
      for (const m of ring(caster)) {
        const x = caster.x + m.dx;
        const z = caster.z + m.dz;
        expect(Math.abs(x)).toBeLessThanOrEqual(8 + 1e-9);
        expect(Math.abs(z)).toBeLessThanOrEqual(5 + 1e-9);
        expect(Math.min(8 - Math.abs(x), 5 - Math.abs(z))).toBeCloseTo(0, 9);
      }
    }
  });

  it('fly at one speed, the same all round, so the ring is a circle till it meets an edge', () => {
    for (const caster of casters) {
      const speeds = ring(caster).map((m) => Math.hypot(m.dx, m.dz) / m.seconds);
      for (const v of speeds) expect(v).toBeCloseTo(speeds[0]!, 6);
    }
  });

  it('leave in every direction, evenly', () => {
    const angles = ring({ x: 0, z: 0 }).map((m) => Math.atan2(m.dz, m.dx)).sort((a, b) => a - b);
    const gaps = angles.slice(1).map((a, i) => a - angles[i]!);
    for (const g of gaps) expect(g).toBeCloseTo((2 * Math.PI) / RING_MOTES, 9);
  });

  it('would take 0.8 seconds to the far corner, and no mote takes longer', () => {
    for (const caster of casters) {
      const motes = ring(caster);
      const v = Math.hypot(motes[0]!.dx, motes[0]!.dz) / motes[0]!.seconds;
      const corners = [-8, 8].flatMap((x) => [-5, 5].map((z) => Math.hypot(x - caster.x, z - caster.z)));
      expect(Math.max(...corners) / v).toBeCloseTo(0.8, 6);
      for (const m of motes) expect(m.seconds).toBeLessThanOrEqual(0.8 + 1e-9);
    }
  });

  it('are finite and stay put for a caster on the very edge', () => {
    for (const m of ring({ x: 8, z: 0 })) {
      expect(Number.isFinite(m.dx) && Number.isFinite(m.dz) && m.seconds >= 0).toBe(true);
      expect(8 + m.dx).toBeLessThanOrEqual(8 + 1e-9);
    }
  });
});
