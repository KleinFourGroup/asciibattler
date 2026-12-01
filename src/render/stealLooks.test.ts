import { describe, expect, it } from 'vitest';
import { MOTES_A_FOE, STEAL_ARMS, setStealArms, stealArms, stealMote } from './stealLooks';

/**
 * The steal's arms and the drawn motes' paths: where each leaves the foe and
 * how long it flies, worked out on the ground.
 */

describe('the steal\'s arms', () => {
  it("are the cut's leans until the panel sets them", () => {
    expect(stealArms()).toEqual({ number: 'cyan', motes: 'drawn', sound: 'tick', rule: 'every' });
    expect(stealArms()).toBe(STEAL_ARMS);
    setStealArms({ number: 'red', motes: 'twinkle', sound: 'none', rule: 'none' });
    expect(stealArms().number).toBe('red');
    setStealArms(STEAL_ARMS);
  });
});

describe("the motes' way from a foe to its striker", () => {
  const foe = { x: 3, z: 4 };

  it('fan across the line, evenly about it, and leave along neither end of it', () => {
    const striker = { x: 5, z: 4 }; // the line runs along x
    const motes = Array.from({ length: MOTES_A_FOE }, (_, i) => stealMote(i, foe, striker));
    expect(motes.every((m) => Math.abs(m.dx) < 1e-9)).toBe(true); // across x is z alone
    expect(motes.map((m) => m.dz)).toEqual([-0.3, 0, 0.3]);
    expect(motes.reduce((sum, m) => sum + m.dz, 0)).toBeCloseTo(0, 9);
  });

  it('is across the line whichever way the striker stands', () => {
    for (const striker of [{ x: 3, z: 6 }, { x: 1, z: 2 }, { x: 6, z: 1 }]) {
      for (let i = 0; i < MOTES_A_FOE; i++) {
        const m = stealMote(i, foe, striker);
        expect(m.dx * (striker.x - foe.x) + m.dz * (striker.z - foe.z)).toBeCloseTo(0, 9);
      }
    }
  });

  it('flies in turn, the first the quickest, all under half a second', () => {
    const flights = Array.from({ length: MOTES_A_FOE }, (_, i) => stealMote(i, foe, { x: 5, z: 4 }).seconds);
    expect([...flights].sort((a, b) => a - b)).toEqual(flights);
    expect(new Set(flights).size).toBe(MOTES_A_FOE);
    expect(Math.max(...flights)).toBeLessThan(0.5);
  });

  it('is finite with no line at all, the striker on its foe', () => {
    for (let i = 0; i < MOTES_A_FOE; i++) {
      const m = stealMote(i, foe, foe);
      expect(Number.isFinite(m.dx) && Number.isFinite(m.dz)).toBe(true);
    }
  });
});
