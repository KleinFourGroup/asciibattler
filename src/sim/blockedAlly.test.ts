/**
 * Whom a unit boxes in, and the distance field that answers it. The field is
 * checked on random boards against a slower flood of the test's own:
 * relaxation over `x,y` keys until nothing changes, reading the board as the
 * test drew it and never the World.
 */

import { describe, it, expect } from 'vitest';
import { World } from './World';
import { TileGrid } from './TileGrid';
import { blockedAlly, distanceField, sceneryMask } from './blockedAlly';
import { spawnRubble, spawnWall } from './environment';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GridCoord } from '../core/types';
import type { Team, Unit, UnitStats } from './Unit';
import type { GameEvents } from '../core/events';

const STATS: UnitStats = {
  constitution: 100,
  strength: 0,
  ranged: 0,
  magic: 0,
  luck: 0,
  defense: 0,
  speed: 0,
  mobility: 0,
  power: 1,
};

const at = (x: number, y: number): string => `${x},${y}`;

const stand = (world: World, team: Team, position: GridCoord): Unit =>
  world.spawnUnit({ archetype: 'mercenary', level: 1, stats: STATS, xp: 0 }, team, position);

/** A board as drawn: which cells are shut, by what, and the World built so. */
function drawBoard(seed: number) {
  const rng = new RNG(seed);
  // Never square, so an index packed by the wrong side shows.
  const w = 7 + (seed % 5);
  const h = w + 2 + (seed % 3);
  const tiles = new TileGrid(w, h);
  const shut = new Set<string>();
  const bodies: { x: number; y: number; size: 1 | 2 }[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (shut.has(at(x, y))) continue;
      const roll = rng.next();
      if (roll < 0.12) {
        tiles.setKind({ x, y }, 'chasm');
        shut.add(at(x, y));
      } else if (roll < 0.16) {
        tiles.setKind({ x, y }, 'mud'); // dear to enter, and still one step
      } else if (roll < 0.36) {
        bodies.push({ x, y, size: 1 });
        shut.add(at(x, y));
      } else if (roll < 0.4 && x + 1 < w && y + 1 < h && !shut.has(at(x + 1, y))) {
        bodies.push({ x, y, size: 2 });
        for (const [dx, dy] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ] as const)
          shut.add(at(x + dx, y + dy));
      }
    }
  }
  const world = new World(new EventBus<GameEvents>(), new RNG(1), w, h, tiles);
  for (const b of bodies) {
    if (b.size === 1) spawnWall(world, { x: b.x, y: b.y });
    else spawnRubble(world, { x: b.x, y: b.y }, 2);
  }
  // Both sides' units stand about, and shut no cell.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!shut.has(at(x, y)) && rng.next() < 0.15) {
        stand(world, rng.next() < 0.5 ? 'player' : 'enemy', { x, y });
      }
    }
  }
  return { world, w, h, shut, rng };
}

/** Relax every open cell from its neighbours until a pass changes nothing. */
function slowField(starts: readonly GridCoord[], w: number, h: number, shut: ReadonlySet<string>) {
  const dist = new Map(starts.map((c) => [at(c.x, c.y), 0]));
  for (let changed = true; changed;) {
    changed = false;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (shut.has(at(x, y))) continue;
        for (let ny = y - 1; ny <= y + 1; ny++) {
          for (let nx = x - 1; nx <= x + 1; nx++) {
            const via = (dist.get(at(nx, ny)) ?? Infinity) + 1;
            if (via < (dist.get(at(x, y)) ?? Infinity)) {
              dist.set(at(x, y), via);
              changed = true;
            }
          }
        }
      }
    }
  }
  return dist;
}

describe('distanceField', () => {
  it('is the step distance to every cell of a random board, and -1 where none leads', () => {
    let walledOff = 0;
    let far = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const { world, w, h, shut, rng } = drawBoard(seed);
      const size = 1 + (seed % 2);
      const x0 = rng.int(0, w - size);
      const y0 = rng.int(0, h - size);
      const starts: GridCoord[] = [];
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) starts.push({ x: x0 + x, y: y0 + y });

      const field = distanceField(starts, world, sceneryMask(world));
      const want = slowField(starts, w, h, shut);
      const got: Record<string, number> = {};
      const expected: Record<string, number> = {};
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          got[at(x, y)] = field[y * w + x]!;
          expected[at(x, y)] = want.get(at(x, y)) ?? -1;
          if (!shut.has(at(x, y)) && !want.has(at(x, y))) walledOff++;
          far = Math.max(far, want.get(at(x, y)) ?? 0);
        }
      }
      expect(got, `board ${seed}`).toEqual(expected);
    }
    // The boards hold what the test is for: pockets no route reaches, and
    // routes longer than the board is wide.
    expect(walledOff).toBeGreaterThan(50);
    expect(far).toBeGreaterThan(11);
  });
});

describe('blockedAlly', () => {
  it('names the ally behind the unit in a corridor, and none for the unit behind it', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1), 8, 3);
    for (let x = 0; x < 8; x++) for (const y of [0, 2]) spawnWall(world, { x, y });
    const behind = stand(world, 'player', { x: 2, y: 1 });
    const boxed = stand(world, 'player', { x: 3, y: 1 });
    const ahead = stand(world, 'player', { x: 4, y: 1 });
    const enemy = stand(world, 'enemy', { x: 7, y: 1 });
    boxed.targetId = enemy.id;

    expect(blockedAlly(ahead, world, () => true)).toBe(boxed);
    // `boxed` has nowhere to go either way, and only `ahead` is in its way.
    expect(blockedAlly(behind, world, () => true)).toBeNull();
  });
});
