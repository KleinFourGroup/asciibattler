/**
 * Totems: scenery that carries an aura. A neutral def's `abilities` are
 * attached at spawn (`World.spawnEnvironment`) and run by the aura pass, and
 * a totem, having no owner, reads `affects` from the player's side
 * (`relationToCaster`): its allies are the player's units, its hostiles the
 * enemy's and every camp member whose camp fights the player. As a target it
 * is scenery to every caster. Each totem is spawned as a layout spawns
 * scenery; the units round it are built by hand with no behaviours, so
 * nothing moves. Expectations are read from the config.
 */

import { describe, it, expect } from 'vitest';
import { World } from './World';
import { Unit, type Team, type UnitArchetype, type UnitStats } from './Unit';
import type { ObjectiveTeam } from './objective';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { deriveStats } from './stats';
import { ABILITY_DEFS } from '../config/abilities';
import { NEUTRAL_DEFS } from '../config/units';
import { secondsToTicks } from '../config';
import { chebyshev } from './movement';
import { relationToCaster, isCombatTargetable } from './effects/targeting';
import { hostileCandidate, validNeutralObjectiveTarget } from './Targeting';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';

const STATS: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 2,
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

function tickFor(world: World, seconds: number): void {
  for (let i = 0; i < secondsToTicks(seconds); i++) world.tick();
}

/** The aura a totem def carries, read from the config. */
function auraOf(totem: string) {
  const id = NEUTRAL_DEFS[totem]!.abilities![0]!;
  return ABILITY_DEFS[id]!.aura!;
}

/**
 * A board round a totem at (5, 5): one unit of each standing a cell or two
 * from it, and an enemy and a player's unit at the far corner. Camp 1 fights
 * the player, camp 2 the enemy alone, so from the player's side camp 1 is
 * hostile and camp 2 neutral. Every unit is wounded by 10, so a heal shows.
 */
function board(totemArchetype: string) {
  const world = new World(new EventBus<GameEvents>(), new RNG(1), 16, 16);
  const totem = world.spawnEnvironment({ archetype: totemArchetype, position: { x: 5, y: 5 } });
  const u = {
    player: makeUnit('player', { x: 4, y: 5 }),
    enemy: makeUnit('enemy', { x: 6, y: 5 }),
    hostileCamp: makeUnit('camp', { x: 5, y: 7 }, 'wolf', 1),
    neutralCamp: makeUnit('camp', { x: 7, y: 7 }, 'wolf', 2),
    rubble: makeUnit('scenery', { x: 3, y: 3 }, 'rubble_1x1'),
    farPlayer: makeUnit('player', { x: 15, y: 0 }),
    farEnemy: makeUnit('enemy', { x: 15, y: 15 }),
  };
  world.placeUnits(...Object.values(u));
  const hostility: Record<1 | 2, ObjectiveTeam[]> = { 1: ['player'], 2: ['enemy'] };
  world.installCamps(
    ([1, 2] as const).map((id) => ({
      id, defId: 'wolf-den', anchor: { x: 0, y: id }, hostileTo: new Set(hostility[id]), pending: [], killedBy: null,
    })),
    new RNG(2),
  );
  for (const unit of Object.values(u)) unit.currentHp = unit.derived.maxHp - 10;
  return { world, totem, u };
}

function carries(unit: Unit, statusId: string): boolean {
  return unit.effects.some((e) => e.key === statusId);
}

describe('totems', () => {
  it('a totem spawns with its def\'s auras, and they survive a snapshot round trip', () => {
    const { world, totem } = board('totem_healing');
    expect(totem.team).toBe('scenery');
    expect(totem.abilities.map((a) => a.id)).toEqual(NEUTRAL_DEFS.totem_healing!.abilities);
    const wire = JSON.parse(JSON.stringify(world.toJSON()));
    const restored = World.fromJSON(wire, new EventBus<GameEvents>());
    expect(restored.findUnit(totem.id)!.abilities.map((a) => a.id)).toEqual(NEUTRAL_DEFS.totem_healing!.abilities);
    tickFor(restored, 1);
    const enemy = restored.units.find((x) => x.team === 'enemy' && chebyshev(x.position, totem.position) <= 1)!;
    expect(carries(enemy, auraOf('totem_healing').statusId)).toBe(true);
  });

  it('the healing totem mends the enemy and a camp that fights the player within its radius, and no one else', () => {
    const aura = auraOf('totem_healing');
    expect(aura.affects).toEqual(['hostiles']);
    const radius = aura.radius as number;
    const { world, totem, u } = board('totem_healing');
    for (const [key, unit] of Object.entries(u)) {
      expect(chebyshev(totem.position, unit.position) <= radius, key).toBe(!key.startsWith('far'));
    }
    const before = new Map(Object.values(u).map((unit) => [unit.id, unit.currentHp]));
    const totemHp = totem.currentHp;

    tickFor(world, 3);

    const mended = { enemy: u.enemy, hostileCamp: u.hostileCamp };
    const unmended = {
      player: u.player, neutralCamp: u.neutralCamp, rubble: u.rubble, farEnemy: u.farEnemy, farPlayer: u.farPlayer,
    };
    for (const [key, unit] of Object.entries(mended)) {
      expect(carries(unit, aura.statusId), key).toBe(true);
      expect(unit.currentHp, key).toBeGreaterThan(before.get(unit.id)!);
    }
    for (const [key, unit] of Object.entries(unmended)) {
      expect(carries(unit, aura.statusId), key).toBe(false);
      expect(unit.currentHp, key).toBe(before.get(unit.id));
    }
    expect(carries(totem, aura.statusId)).toBe(false);
    expect(totem.currentHp).toBe(totemHp);
  });

  it('the wellspring mends every enemy wherever it stands, and none of the player\'s units', () => {
    const aura = auraOf('totem_wellspring');
    expect(aura.radius).toBe('board');
    expect(aura.affects).toEqual(['hostiles']);
    expect(aura.statusId).toBe('wellwater');
    const { world, u } = board('totem_wellspring');
    tickFor(world, 1);
    for (const key of ['enemy', 'farEnemy', 'hostileCamp'] as const) expect(carries(u[key], aura.statusId), key).toBe(true);
    for (const key of ['player', 'farPlayer', 'neutralCamp', 'rubble'] as const) {
      expect(carries(u[key], aura.statusId), key).toBe(false);
    }
  });

  it('the frailty totem lowers the defense of the player\'s units within its radius alone', () => {
    const aura = auraOf('totem_frailty');
    expect(aura.affects).toEqual(['allies']);
    const { world, u } = board('totem_frailty');
    tickFor(world, 1);
    expect(carries(u.player, aura.statusId)).toBe(true);
    expect(u.player.effectiveStats.defense).toBeLessThan(STATS.defense);
    for (const key of ['enemy', 'farPlayer', 'hostileCamp', 'neutralCamp'] as const) {
      expect(carries(u[key], aura.statusId), key).toBe(false);
      expect(u[key].effectiveStats.defense, key).toBe(STATS.defense);
    }
  });

  it('under frailty a unit with no defense takes a point more from each strike', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1), 16, 16);
    world.spawnEnvironment({ archetype: 'totem_frailty', position: { x: 5, y: 5 } });
    const bare: UnitStats = { ...STATS, defense: 0 };
    const target = new Unit({
      id: nextId++, team: 'player', archetype: 'mercenary' as UnitArchetype, glyph: 'M',
      stats: bare, derived: deriveStats(bare, 1), position: { x: 4, y: 5 },
    });
    const attacker = makeUnit('enemy', { x: 15, y: 15 });
    world.placeUnits(target, attacker);
    expect(world.applyDamage(attacker.id, target, 5, { crit: false })).toBe(5);
    tickFor(world, 1);
    expect(target.effectiveStats.defense).toBe(-1);
    expect(world.applyDamage(attacker.id, target, 5, { crit: false })).toBe(6);
  });

  it('as a target a totem is scenery to every caster: hit by an order or an area, never sought', () => {
    const { world, totem, u } = board('totem_healing');
    // The player's view is its aura's alone: no caster reads the totem as its own.
    expect(relationToCaster(totem, u.enemy, world)).toBe('neutrals');
    expect(relationToCaster(totem, u.player, world)).toBe('neutrals');
    expect(relationToCaster(totem, u.hostileCamp, world)).toBe('allies');
    expect(isCombatTargetable(totem)).toBe(true);
    expect(validNeutralObjectiveTarget(world, totem.id)).toBe(totem.id);
    expect(hostileCandidate(u.player, totem, world)).toBe(false);
    expect(hostileCandidate(u.enemy, totem, world)).toBe(false);
  });
});
