/**
 * The druid: its aura, Bloom, sustains `blooming` on its allies, itself and
 * the members of a camp that doesn't fight its team, and on no one else;
 * `blooming` heals by the druid's magic, and a second druid takes it over
 * when the first falls; and its support movement holds within the aura's
 * radius of a wounded ally, since the aura's `rangeCells` is written as that
 * radius. The druid is spawned as a battle spawns it (`spawnUnit` and
 * `wireSpawned`); the units round it are built by hand with no behaviors, so
 * nothing moves but the druid. Expectations are read from the config.
 */

import { describe, it, expect } from 'vitest';
import { World } from './World';
import { Unit, type Team, type UnitArchetype, type UnitStats } from './Unit';
import type { ObjectiveTeam } from './objective';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { deriveStats } from './stats';
import { scaledUnit } from './archetypes';
import { createMovementBehavior } from './behaviors/registry';
import { ABILITY_DEFS } from '../config/abilities';
import { STATUS_DEFS } from '../config/statuses';
import { UNIT_DEFS } from '../config/units';
import { secondsToTicks } from '../config';
import { chebyshev } from './movement';
import { readUnitStatuses } from './statusReadout';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';

const STATS: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

let nextId = 100;
function makeUnit(team: Team, pos: GridCoord, archetype = 'mercenary', campId?: number): Unit {
  return new Unit({
    id: nextId++, team, archetype: archetype as UnitArchetype, glyph: 'M',
    stats: STATS, derived: deriveStats(STATS, 1), position: pos,
    ...(campId !== undefined ? { campId } : {}),
  });
}

function spawnDruid(world: World, position: GridCoord, level = 1): Unit {
  const druid = world.spawnUnit(scaledUnit('druid', level), 'player', position);
  world.wireSpawned(druid, createMovementBehavior('druid'), true);
  return druid;
}

/** Wounds a unit by `by` below its max. */
function wound(unit: Unit, by: number): void {
  unit.currentHp = unit.derived.maxHp - by;
}

function tickFor(world: World, seconds: number): void {
  for (let i = 0; i < secondsToTicks(seconds); i++) world.tick();
}

const BLOOM = ABILITY_DEFS.bloom!;
const RADIUS = BLOOM.aura!.radius as number;
const BLOOMING = STATUS_DEFS[BLOOM.aura!.statusId]!;

describe('the druid', () => {
  it('carries Bloom alone, an aura on allies, neutrals and itself, its rangeCells its radius', () => {
    expect(UNIT_DEFS.druid?.abilities).toEqual(['bloom']);
    expect(BLOOM.effects).toEqual([]);
    expect(BLOOM.target.kind).toBe('self');
    expect(BLOOM.aura?.statusId).toBe('blooming');
    expect(BLOOM.aura?.affects).toEqual(['allies', 'neutrals', 'self']);
    expect(BLOOM.rangeCells).toBe(RADIUS);
  });

  it('mends an ally, a neutral camp member and itself, and not an enemy, a hostile camp member, scenery or an ally past its radius', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1), 16, 16);
    const druid = spawnDruid(world, { x: 5, y: 5 });
    const u = {
      ally: makeUnit('player', { x: 6, y: 5 }),
      far: makeUnit('player', { x: 5 + RADIUS + 1, y: 5 }),
      enemy: makeUnit('enemy', { x: 4, y: 5 }),
      neutral: makeUnit('camp', { x: 5, y: 7 }, 'wolf', 2),
      hostile: makeUnit('camp', { x: 7, y: 7 }, 'wolf', 1),
      rubble: makeUnit('scenery', { x: 3, y: 3 }, 'rubble_1x1'),
      // Every shipped scenery def takes burn and frozen alone
      // (`statusSusceptibility`), which keeps blooming off the rubble by
      // itself; this piece's archetype lists nothing, so only the aura pass's
      // skip of scenery keeps it out.
      bareScenery: makeUnit('scenery', { x: 7, y: 3 }),
    };
    world.placeUnits(...Object.values(u));
    // The first camp fights the player, the second no one.
    const hostility: Record<1 | 2, ObjectiveTeam[]> = { 1: ['player'], 2: [] };
    world.installCamps(
      ([1, 2] as const).map((id) => ({
        id, defId: 'test-den', anchor: { x: 0, y: id }, hostileTo: new Set(hostility[id]), pending: [], killedBy: null,
      })),
      new RNG(2),
    );
    for (const unit of [druid, ...Object.values(u)]) wound(unit, 10);
    // Every unit but the far ally stands inside the radius.
    for (const [key, unit] of Object.entries(u)) {
      expect(chebyshev(druid.position, unit.position) <= RADIUS, key).toBe(key !== 'far');
    }
    const before = new Map([druid, ...Object.values(u)].map((unit) => [unit.id, unit.currentHp]));

    tickFor(world, 3);

    const mended = { druid, ally: u.ally, neutral: u.neutral };
    const unmended = { far: u.far, enemy: u.enemy, hostile: u.hostile, rubble: u.rubble, bareScenery: u.bareScenery };
    for (const [key, unit] of Object.entries(mended)) {
      expect(unit.effects.map((e) => e.key), key).toContain('blooming');
      expect(unit.currentHp, key).toBeGreaterThan(before.get(unit.id)!);
    }
    for (const [key, unit] of Object.entries(unmended)) {
      expect(unit.effects.map((e) => e.key), key).not.toContain('blooming');
      expect(unit.currentHp, key).toBe(before.get(unit.id));
    }
  });

  /**
   * The druid at full health, a wounded ally at the radius and an enemy
   * beside that ally. Returns the druid's distance to the ally after three
   * seconds.
   */
  function holdDistance(): number {
    const world = new World(new EventBus<GameEvents>(), new RNG(1), 16, 16);
    const druid = spawnDruid(world, { x: 3, y: 5 });
    const ally = makeUnit('player', { x: 3 + RADIUS, y: 5 });
    const enemy = makeUnit('enemy', { x: 4 + RADIUS, y: 5 });
    world.placeUnits(ally, enemy);
    wound(ally, 50);
    tickFor(world, 3);
    return chebyshev(druid.position, ally.position);
  }

  it('holds at its radius beside a wounded ally, and walks in when its rangeCells is 0 (the control)', () => {
    expect(holdDistance()).toBe(RADIUS);
    const shipped = ABILITY_DEFS.bloom!;
    try {
      ABILITY_DEFS.bloom = { ...shipped, rangeCells: 0 };
      expect(holdDistance()).toBeLessThan(RADIUS);
    } finally {
      ABILITY_DEFS.bloom = shipped;
    }
  });

  /** Each blooming tick on `unit`: its tick, amount and source. */
  function bloomTicks(
    bus: EventBus<GameEvents>,
    world: World,
    unit: Unit,
  ): { tick: number; amount: number; source: number | null }[] {
    const out: { tick: number; amount: number; source: number | null }[] = [];
    bus.on('status:ticked', (e) => {
      if (e.unitId === unit.id && e.statusId === BLOOMING.id) {
        out.push({ tick: world.currentTick, amount: e.amount, source: e.sourceUnitId });
      }
    });
    return out;
  }

  it("heals by the druid's magic on the status's cadence, and the card reads that number", () => {
    const periodic = BLOOMING.periodic!;
    expect(periodic.op).toMatchObject({ kind: 'heal', scaling: 'magic', might: 0 });
    for (const level of [1, 9]) {
      const bus = new EventBus<GameEvents>();
      const world = new World(bus, new RNG(1), 16, 16);
      const druid = spawnDruid(world, { x: 5, y: 5 }, level);
      const ally = makeUnit('player', { x: 6, y: 5 });
      // An enemy far off, so the battle runs.
      world.placeUnits(ally, makeUnit('enemy', { x: 15, y: 15 }));
      wound(ally, 80);
      const ticks = bloomTicks(bus, world, ally);
      tickFor(world, 3 * periodic.everySeconds + 0.5);
      const magic = druid.effectiveStats.magic;
      // The healer's magic and growth: 4 at level 1, and 4 + 0.4 × 8 at 9.
      expect(magic, `level ${level}`).toBe(Math.round(4 + 0.4 * (level - 1)));
      expect(ticks.map((t) => t.amount), `level ${level}`).toEqual([magic, magic, magic]);
      expect(ticks[1]!.tick - ticks[0]!.tick).toBe(secondsToTicks(periodic.everySeconds));
      const [card] = readUnitStatuses(ally.effects, world.currentTick, { sources: world });
      expect(card!.statusId).toBe(BLOOMING.id);
      expect(card!.potencyPerSec).toBe(magic / periodic.everySeconds);
    }
  });

  it('is taken over by a second druid when the first falls, so it keeps healing', () => {
    const bus = new EventBus<GameEvents>();
    const world = new World(bus, new RNG(1), 16, 16);
    const first = spawnDruid(world, { x: 3, y: 5 });
    const second = spawnDruid(world, { x: 7, y: 5 });
    const ally = makeUnit('player', { x: 5, y: 5 });
    world.placeUnits(ally, makeUnit('enemy', { x: 15, y: 15 }));
    const ticks = bloomTicks(bus, world, ally);
    tickFor(world, 1);
    expect(ally.effects.find((e) => e.key === BLOOMING.id)?.sourceUnitId).toBe(first.id);

    first.currentHp = 0;
    tickFor(world, 0.5);
    expect(world.findUnit(first.id)).toBeUndefined();
    wound(ally, 80);
    const before = ally.currentHp;
    ticks.length = 0;
    tickFor(world, 2 * BLOOMING.periodic!.everySeconds);

    expect(ally.effects.find((e) => e.key === BLOOMING.id)?.sourceUnitId).toBe(second.id);
    expect(ticks.length).toBeGreaterThan(0);
    for (const t of ticks) expect(t).toMatchObject({ amount: second.effectiveStats.magic, source: second.id });
    expect(ally.currentHp).toBe(before + ticks.length * second.effectiveStats.magic);
  });
});
