import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { DODGE_ARMS, SIDESTEP_SECONDS, sidestepAt, sidestepDirection } from './dodgeLooks';
import { SpriteAnimator } from './animation/SpriteAnimator';
import type { SpriteHandle, SpriteRenderer } from './SpriteRenderer';
import { DIALS, defaultDials } from '../dev/boardPanel/state';

/**
 * The look of a dodged strike: the sidestep's pose, the way it goes, and how
 * it lies over a slide or a shove without moving where either ends. The sprite
 * renderer is a stand-in that keeps positions and nothing else.
 */

const STEPS = Array.from({ length: 101 }, (_, i) => i / 100);

describe("the sidestep's pose", () => {
  it('starts and ends on the cell, and goes all the way out once', () => {
    expect(sidestepAt(0)).toBe(0);
    expect(sidestepAt(1)).toBe(0);
    const values = STEPS.map(sidestepAt);
    const peak = values.indexOf(Math.max(...values));
    expect(values[peak]).toBeCloseTo(1, 2);
    // Out to the peak without turning back, then back without turning out.
    for (let i = 1; i <= peak; i++) expect(values[i]!).toBeGreaterThan(values[i - 1]!);
    for (let i = peak + 1; i < values.length; i++) expect(values[i]!).toBeLessThan(values[i - 1]!);
  });

  it('is quicker out than back', () => {
    const peak = STEPS.findIndex((t) => sidestepAt(t) > 0.999);
    expect(peak).toBeLessThan(50);
  });

  it('never jumps: no step of a hundredth moves it a fifth of the way', () => {
    for (let i = 1; i < STEPS.length; i++) {
      expect(Math.abs(sidestepAt(STEPS[i]!) - sidestepAt(STEPS[i - 1]!)), `at ${STEPS[i]}`).toBeLessThan(0.2);
    }
  });

  it('holds its ends outside the range', () => {
    expect(sidestepAt(-1)).toBe(0);
    expect(sidestepAt(2)).toBe(0);
  });
});

describe('the way it goes', () => {
  it('is a whole step across the line the strike came along, whatever the line', () => {
    const lines = [[3, 0], [0, 3], [-2, 0], [0, -4], [1, 1], [-2, 1], [3, -5]];
    for (const [dx, dz] of lines) {
      const d = sidestepDirection({ x: 5, y: 5 }, { x: 5 + dx!, y: 5 + dz! });
      expect(d.x * dx! + d.z * dz!, `${dx},${dz}`).toBeCloseTo(0, 10);
      expect(Math.hypot(d.x, d.z), `${dx},${dz}`).toBeCloseTo(1, 10);
    }
  });

  it('with no line to step across it still steps', () => {
    expect(sidestepDirection(null, { x: 2, y: 2 })).toEqual({ x: 1, z: 0 });
    expect(sidestepDirection({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual({ x: 1, z: 0 });
  });
});

describe('the sidestep over what the sprite is doing', () => {
  const handle = { id: 1 } as unknown as SpriteHandle;

  function stage(at: [number, number, number]) {
    const pos = new Map<SpriteHandle, THREE.Vector3>([[handle, new THREE.Vector3(...at)]]);
    const sprites = {
      getPosition: (h: SpriteHandle, out: THREE.Vector3) => (pos.has(h) ? out.copy(pos.get(h)!) : null),
      updateSprite: (h: SpriteHandle, o: { position?: THREE.Vector3 }) => {
        if (o.position) pos.get(h)?.copy(o.position);
      },
    } as unknown as SpriteRenderer;
    const animator = new SpriteAnimator(sprites);
    const step = (): void => animator.startSidestep(handle, 0, 1, 0.5, SIDESTEP_SECONDS, sidestepAt);
    const run = (seconds: number, each = (_p: THREE.Vector3): void => {}): void => {
      for (let t = 0; t < seconds; t += 0.01) {
        animator.update(0.01);
        each(pos.get(handle)!);
      }
    };
    return { animator, pos, step, run, at: () => pos.get(handle)! };
  }

  it('a standing sprite steps aside and ends on its cell', () => {
    const s = stage([3, 1, 4]);
    s.step();
    let far = 0;
    s.run(SIDESTEP_SECONDS + 0.05, (p) => { far = Math.max(far, p.z - 4); });
    expect(far).toBeGreaterThan(0.49);
    expect(s.at().distanceTo(new THREE.Vector3(3, 1, 4))).toBeLessThan(1e-9);
  });

  it('a slide in flight goes on under it and ends where it was going', () => {
    const s = stage([0, 0, 0]);
    s.animator.startGroundLerp(handle, new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), 0.4);
    s.run(0.1);
    s.step();
    let far = 0;
    s.run(0.4, (p) => { far = Math.max(far, Math.abs(p.z)); });
    expect(far).toBeGreaterThan(0.4);
    expect(s.at().distanceTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(1e-9);
  });

  it('a shove started in it lunges from the cell and comes back to it', () => {
    const s = stage([2, 0, 2]);
    s.step();
    s.run(0.08);
    s.animator.startShove(handle, 1, 0, 0.5, 0.07, 0.13);
    s.run(0.5);
    expect(s.at().distanceTo(new THREE.Vector3(2, 0, 2))).toBeLessThan(1e-9);
  });

  it('a second one over the first ends on the cell too', () => {
    const s = stage([2, 0, 2]);
    s.step();
    s.run(0.08);
    s.step();
    s.run(0.5);
    expect(s.at().distanceTo(new THREE.Vector3(2, 0, 2))).toBeLessThan(1e-9);
  });

  it('a move started in it goes from where the sprite stands', () => {
    const s = stage([0, 0, 0]);
    s.step();
    s.run(0.08);
    const from = s.at().clone();
    expect(from.z).toBeGreaterThan(0.1);
    s.animator.startGroundLerp(handle, from, new THREE.Vector3(1, 0, 0), 0.3);
    s.animator.update(0.001);
    expect(s.at().distanceTo(from)).toBeLessThan(0.02);
    s.run(0.4);
    expect(s.at().distanceTo(new THREE.Vector3(1, 0, 0))).toBeLessThan(1e-9);
  });

  it('cancelled, it leaves the sprite where it is and writes nothing more', () => {
    const s = stage([0, 0, 0]);
    s.step();
    s.run(0.08);
    const at = s.at().clone();
    s.animator.cancel(handle);
    s.run(0.3);
    expect(s.at().equals(at)).toBe(true);
  });
});

describe('the arms', () => {
  it('the dials at their defaults are the arms an untouched game shows', () => {
    const d = defaultDials();
    expect({ word: d.dodgeWord, sound: d.dodgeSound, body: d.dodgeBody, meter: d.dodgeMeter }).toEqual(DODGE_ARMS);
    expect(DIALS.dodgeWord.options).toEqual(['dodge', 'miss']);
  });
});
