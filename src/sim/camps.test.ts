/**
 * The World camp registry: install semantics (the presence gate that
 * carries the byte-identity exit gate), hostility reads/writes, and the
 * active-neutral predicate. Serialization round-trips live in
 * tests/integration/snapshot-roundtrip.test.ts (the round-trip home).
 */

import { describe, it, expect } from 'vitest';
import { World, type CampInstance } from './World';
import { isCombatant, sameSide } from './Unit';
import { spawnCamps } from './battleSetup';
import { spawnWall } from './environment';
import { LEVELING } from '../config/leveling';
import { getCamp } from '../config/camps';
import { SIM } from '../config/sim';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GameEvents } from '../core/events';
import { twoBanditSquatters } from '../../tests/camps.fixture';

twoBanditSquatters();

const freshWorld = (): World => new World(new EventBus<GameEvents>(), new RNG(1));

const instance = (id: number, patch: Partial<CampInstance> = {}): CampInstance => ({
  id,
  defId: 'bandit-squatters',
  anchor: { x: 4, y: 4 },
  hostileTo: new Set(),
  pending: [{ archetype: 'bandit', level: 1 }],
  killedBy: null,
  ...patch,
});

describe('installCamps (the presence gate)', () => {
  it('an empty install is a free no-op: nothing stored, campRng stays null', () => {
    const world = freshWorld();
    world.installCamps([], new RNG(99));
    expect(world.campRng).toBeNull();
    expect(world.campsList()).toEqual([]);
    const wire = world.toJSON();
    expect(wire.camps).toEqual([]);
    expect(wire.campRng).toBeNull();
  });

  it('a naked World never creates a campRng (no unconditional fork — the stream guard)', () => {
    // The load-bearing half of the presence gate: constructing a World must
    // not advance `rng` for a camp stream. Two same-seeded worlds, one of
    // which never hears about camps, keep identical primary streams.
    const a = new World(new EventBus<GameEvents>(), new RNG(7));
    const b = new World(new EventBus<GameEvents>(), new RNG(7));
    b.installCamps([], new RNG(99));
    expect(a.rng.toJSON()).toEqual(b.rng.toJSON());
    expect(a.combatRng.toJSON()).toEqual(b.combatRng.toJSON());
  });

  it('stores instances + the stream; campById/campsList resolve in id order', () => {
    const world = freshWorld();
    world.installCamps([instance(2), instance(1, { defId: 'ghoul-nest' })], new RNG(5));
    expect(world.campRng).not.toBeNull();
    expect(world.campById(1)?.defId).toBe('ghoul-nest');
    expect(world.campById(2)?.defId).toBe('bandit-squatters');
    expect(world.campById(3)).toBeUndefined();
    expect(world.campsList().map((c) => c.id)).toEqual([1, 2]);
  });

  it('a second install throws; duplicate instance ids throw', () => {
    const world = freshWorld();
    world.installCamps([instance(1)], new RNG(5));
    expect(() => world.installCamps([instance(2)], new RNG(6))).toThrow(/already installed/);
    const fresh = freshWorld();
    expect(() => fresh.installCamps([instance(1), instance(1)], new RNG(5))).toThrow(
      /duplicate camp instance/,
    );
  });
});

describe('hostility reads/writes', () => {
  it('markCampHostile is camp-wide, per-faction, idempotent; reads degrade false', () => {
    const world = freshWorld();
    world.installCamps([instance(1)], new RNG(5));
    expect(world.campHostileTo(1, 'player')).toBe(false);
    world.markCampHostile(1, 'player');
    world.markCampHostile(1, 'player'); // idempotent by Set semantics
    expect(world.campHostileTo(1, 'player')).toBe(true);
    expect(world.campHostileTo(1, 'enemy')).toBe(false);
    // Unknown ids: reads degrade to passive, writes throw (a wiring bug).
    expect(world.campHostileTo(9, 'player')).toBe(false);
    expect(() => world.markCampHostile(9, 'player')).toThrow(/unknown camp instance/);
  });
});

describe('spawnCamps (the setup-time roll)', () => {
  it('registers one instance per spawn tile: ids 1..n, anchors, count-expanded pending', () => {
    const world = freshWorld();
    spawnCamps(world, [{ x: 3, y: 3 }, { x: 8, y: 8 }], [{ campId: 'ghoul-nest' }], 42, 1);
    expect(world.campRng).not.toBeNull();
    const camps = world.campsList();
    expect(camps.map((c) => c.id)).toEqual([1, 2]);
    expect(camps[0]!.anchor).toEqual({ x: 3, y: 3 });
    expect(camps[1]!.anchor).toEqual({ x: 8, y: 8 });
    // Pending derives from the catalog def (balance-proof: computed, not
    // hardcoded — count expands, each member at the squad's level, 1 here,
    // plus its own delta). The
    // HEAD of each expansion is PRIMED onto the grid at setup, so pending
    // holds the tail; the primed member stands on the anchor.
    const def = getCamp('ghoul-nest')!;
    const expected = def.units.flatMap((u) =>
      Array.from({ length: u.count ?? 1 }, () => ({
        archetype: u.archetype,
        level: 1 + (u.levelDelta ?? 0),
      })),
    );
    expect(camps[0]!.pending).toEqual(expected.slice(1));
    const primed = world.units.filter((u) => u.campId === 1);
    expect(primed).toHaveLength(1);
    expect(primed[0]!.archetype).toBe(expected[0]!.archetype);
    expect(primed[0]!.position).toEqual({ x: 3, y: 3 });
    expect(camps[0]!.hostileTo.size).toBe(0);
    expect(camps[0]!.killedBy).toBeNull();
  });

  it("stands every member at the squad's level plus its delta, between 1 and the cap", () => {
    const at = (squadLevel: number): number[] => {
      const world = freshWorld();
      spawnCamps(world, [{ x: 3, y: 3 }], [{ campId: 'ghoul-nest' }], 42, 1, true, [], squadLevel);
      const seated = world.units.filter((u) => u.campId !== null).map((u) => u.level);
      return [...seated, ...world.campsList()[0]!.pending.map((p) => p.level)];
    };
    const deltas = getCamp('ghoul-nest')!.units.flatMap((u) =>
      Array.from({ length: u.count ?? 1 }, () => u.levelDelta ?? 0),
    );
    expect(deltas.some((d) => d > 0)).toBe(true);
    expect(at(7)).toEqual(deltas.map((d) => 7 + d));
    expect(at(-40)).toEqual(deltas.map(() => 1));
    expect(at(LEVELING.levelCap)).toEqual(deltas.map(() => LEVELING.levelCap));
  });

  it('is deterministic per terrainSeed (the weighted roll included)', () => {
    const refs = [{ campId: 'bandit-squatters' }, { campId: 'ghoul-nest', weight: 3 }];
    const tiles = [{ x: 2, y: 2 }, { x: 9, y: 9 }, { x: 5, y: 9 }];
    const a = freshWorld();
    const b = freshWorld();
    // Different worldSeeds on purpose: camp IDENTITY rides terrainSeed only
    // (a signed per-encounter call) — worldSeed feeds only the pull.
    spawnCamps(a, tiles, refs, 1234, 7);
    spawnCamps(b, tiles, refs, 1234, 8);
    expect(a.campsList().map((c) => c.defId)).toEqual(b.campsList().map((c) => c.defId));
  });

  it('empty campSpawns is a free no-op; spawns without a camps list throw loud', () => {
    const world = freshWorld();
    spawnCamps(world, [], [], 42, 1);
    expect(world.campRng).toBeNull();
    expect(() => spawnCamps(freshWorld(), [{ x: 3, y: 3 }], [], 42, 1)).toThrow(
      /camps list is empty/,
    );
    expect(() =>
      spawnCamps(freshWorld(), [{ x: 3, y: 3 }], [{ campId: 'no-such-camp' }], 42, 1),
    ).toThrow(/unknown camp/);
  });
});

describe('spawnCamps with camps already cleared this encounter', () => {
  const tiles = [{ x: 2, y: 2 }, { x: 9, y: 9 }, { x: 5, y: 9 }];
  const refs = [{ campId: 'bandit-squatters' }, { campId: 'ghoul-nest' }, { campId: 'wolf-den' }];
  /** The camps the seed gives each tile, by a board with none cleared. */
  const standing = (seed: number): (readonly [number, string])[] => {
    const world = freshWorld();
    spawnCamps(world, tiles, refs, seed, 1);
    return world.campsList().map((c) => [c.id, c.defId] as const);
  };

  it('leaves the cleared one out, and the others keep their number, kind and tile', () => {
    // Over seeds, so a roll that shifted for the camps after the gap shows.
    for (let seed = 1; seed <= 20; seed++) {
      const all = standing(seed);
      for (const gone of [1, 2, 3]) {
        const world = freshWorld();
        spawnCamps(world, tiles, refs, seed, 1, true, [gone]);
        expect(world.campsList().map((c) => [c.id, c.defId])).toEqual(all.filter(([id]) => id !== gone));
        for (const c of world.campsList()) expect(c.anchor).toEqual(tiles[c.id - 1]);
        expect(world.units.some((u) => u.campId === gone)).toBe(false);
      }
    }
  });

  it('all cleared is a board with no camps: no stream, no pull', () => {
    const mutable = SIM as { enemyPullChance: number };
    const original = SIM.enemyPullChance;
    mutable.enemyPullChance = 1;
    try {
      const world = freshWorld();
      spawnCamps(world, tiles, refs, 42, 1, true, [1, 2, 3]);
      expect(world.campRng).toBeNull();
      expect(world.units).toHaveLength(0);
      world.tick();
      expect(world.objectiveFor('enemy').mode).toBe('atWill');
    } finally {
      mutable.enemyPullChance = original;
    }
  });

  it('the enemy is pulled only onto a camp that stands', () => {
    const mutable = SIM as { enemyPullChance: number };
    const original = SIM.enemyPullChance;
    mutable.enemyPullChance = 1;
    try {
      for (let worldSeed = 1; worldSeed <= 20; worldSeed++) {
        const world = freshWorld();
        spawnCamps(world, tiles, refs, 42, worldSeed, true, [2]);
        world.drainCommands();
        const order = world.objectiveFor('enemy');
        if (order.mode !== 'engage' || order.target.kind !== 'neutral') throw new Error('no pull at chance 1');
        expect([1, 3]).toContain(world.findUnit(order.target.unitId)!.campId);
      }
    } finally {
      mutable.enemyPullChance = original;
    }
  });
});

describe('the portal-drip drain', () => {
  const dripWorld = (): World => {
    const world = freshWorld();
    // bandit-squatters: 2×1×1 bandits — the pure single-tile drip case.
    spawnCamps(world, [{ x: 5, y: 5 }], [{ campId: 'bandit-squatters' }], 42, 1);
    return world;
  };

  it('the FIRST member is PRIMED at setup: instant, no lockout, targetable pre-countdown', () => {
    const world = dripWorld();
    // Before any tick: the head-of-queue member already stands on the anchor
    // (like the initial teams, at the user's call).
    const spawned = world.units.filter((u) => u.campId !== null);
    expect(spawned.length).toBe(1);
    const u = spawned[0]!;
    expect(u.team).toBe('camp');
    expect(u.campId).toBe(1);
    expect(u.position).toEqual({ x: 5, y: 5 });
    expect(u.team).toBe('camp');
    // The spawnFromQueue mirror: real stats + behaviors — but NO spawn
    // lockout (instant, exactly like a setup-time team placement).
    expect(u.derived.maxHp).toBeGreaterThan(0);
    expect(u.behaviors.length).toBe(2);
    expect(u.abilities.length).toBeGreaterThan(0);
    expect(u.activeAction).toBeNull();
    expect(world.campById(1)!.pending.length).toBe(1);
  });

  it('the SECOND member still drips through the portal: lockout + fade, one per free-anchor tick', () => {
    const world = dripWorld();
    const first = world.units.find((u) => u.campId !== null)!;
    first.position = { x: 1, y: 1 }; // vacate the portal
    world.tick();
    const second = world.units.find((u) => u.campId !== null && u.id !== first.id)!;
    expect(second.position).toEqual({ x: 5, y: 5 });
    expect(second.activeAction?.action.id).toBe('spawn');
    expect(second.activeAction?.finishTick).toBe(world.currentTick + SIM.spawnDurationTicks);
    expect(world.campById(1)!.pending.length).toBe(0);
  });

  it('an occupied anchor waits; vacating it drips the next member', () => {
    const world = dripWorld();
    world.tick();
    const first = world.units.find((u) => u.campId !== null)!;
    // The anchor is occupied by the first member — the queue holds.
    world.tick();
    expect(world.units.filter((u) => u.campId !== null).length).toBe(1);
    expect(world.campById(1)!.pending.length).toBe(1);
    // Vacate (the wander's job; teleported here) → the drip resumes.
    first.position = { x: 1, y: 1 };
    world.tick();
    expect(world.units.filter((u) => u.campId !== null).length).toBe(2);
    expect(world.campById(1)!.pending.length).toBe(0);
    // Drained: further ticks spawn nothing more.
    world.units.find((u) => u.campId !== null)!.position = { x: 2, y: 2 };
    world.tick();
    expect(world.units.filter((u) => u.campId !== null).length).toBe(2);
  });

  it('a blocked anchor (wall) spawns nothing and keeps pending intact', () => {
    const world = freshWorld();
    spawnWall(world, { x: 5, y: 5 });
    spawnCamps(world, [{ x: 5, y: 5 }], [{ campId: 'bandit-squatters' }], 42, 1);
    for (let i = 0; i < 5; i++) world.tick();
    expect(world.units.filter((u) => u.campId !== null).length).toBe(0);
    expect(world.campById(1)!.pending.length).toBe(2);
  });
});

describe('a camp member among the teams (isCombatant, sameSide)', () => {
  it('the combatants are the player and the enemy alone', () => {
    expect(isCombatant('player')).toBe(true);
    expect(isCombatant('enemy')).toBe(true);
    expect(isCombatant('camp')).toBe(false);
    expect(isCombatant('scenery')).toBe(false);
  });

  it('a camp member and scenery stand on one side; each combatant on its own', () => {
    expect(sameSide('camp', 'scenery')).toBe(true);
    expect(sameSide('scenery', 'camp')).toBe(true);
    expect(sameSide('camp', 'camp')).toBe(true);
    expect(sameSide('scenery', 'scenery')).toBe(true);
    expect(sameSide('player', 'player')).toBe(true);
    expect(sameSide('player', 'enemy')).toBe(false);
    for (const other of ['camp', 'scenery'] as const) {
      expect(sameSide('player', other)).toBe(false);
      expect(sameSide(other, 'enemy')).toBe(false);
    }
  });
});
