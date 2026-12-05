/**
 * The aura carriers: Inspire and Drive reach the carrier's allies
 * and not the carrier, whose base stats carry its own aura's amount instead,
 * so its card shows what it fights with. Spawned as a battle spawns them
 * (`spawnUnit` and `wireSpawned`, the catalog's abilities), on a bare board.
 * Expectations are read from the config, never written as numbers.
 */

import { describe, it, expect } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { scaledUnit, abilityIdsForArchetype } from './archetypes';
import { createMovementBehavior } from './behaviors/registry';
import { ABILITY_DEFS } from '../config/abilities';
import { STATUS_DEFS } from '../config/statuses';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import type { Unit } from './Unit';
import type { Archetype } from './archetypes';

const CARRIERS: readonly Archetype[] = ['officer', 'generalissimo', 'commissar'];

const freshWorld = (): World => new World(new EventBus<GameEvents>(), new RNG(1), 24, 24);

function spawn(world: World, archetype: Archetype, position: GridCoord, level = 1): Unit {
  const unit = world.spawnUnit(scaledUnit(archetype, level), 'player', position);
  world.wireSpawned(unit, createMovementBehavior(archetype), true);
  return unit;
}

/** The status the archetype's one aura sustains. */
function auraStatus(archetype: Archetype): string {
  const auras = abilityIdsForArchetype(archetype).flatMap((id) => {
    const aura = ABILITY_DEFS[id]!.aura;
    return aura ? [aura.statusId] : [];
  });
  expect(auras, `${archetype}'s auras`).toHaveLength(1);
  return auras[0]!;
}

describe('the aura carriers', () => {
  it('Inspire and Drive affect allies alone, leaving their carrier out', () => {
    for (const id of ['inspire', 'drive']) expect(ABILITY_DEFS[id]!.aura!.affects, id).toEqual(['allies']);
  });

  it('a lone carrier fights at its base stats, at level 1 and 5, without its own status', () => {
    for (const archetype of CARRIERS) {
      for (const level of [1, 5]) {
        const world = freshWorld();
        const carrier = spawn(world, archetype, { x: 5, y: 5 }, level);
        for (let i = 0; i < 3; i++) world.tick();
        const where = `${archetype} at level ${level}`;
        expect(carrier.effects.map((e) => e.key), where).not.toContain(auraStatus(archetype));
        expect(carrier.effectiveStats, where).toEqual(carrier.stats);
      }
    }
  });

  it("two officers in range each fight at a lone officer's numbers plus the other's Inspire", () => {
    const loneWorld = freshWorld();
    const lone = spawn(loneWorld, 'officer', { x: 5, y: 5 });
    const world = freshWorld();
    const a = spawn(world, 'officer', { x: 5, y: 5 });
    const b = spawn(world, 'officer', { x: 7, y: 5 }); // Chebyshev 2, inside Inspire's radius
    expect(2).toBeLessThanOrEqual(ABILITY_DEFS.inspire!.aura!.radius as number);
    for (let i = 0; i < 3; i++) {
      loneWorld.tick();
      world.tick();
    }
    const mods = STATUS_DEFS.inspired!.statMods!;
    for (const officer of [a, b]) {
      expect(officer.effectiveStats.mobility).toBe(lone.effectiveStats.mobility + mods.mobility!.add!);
      expect(officer.effectiveStats.defense).toBe(lone.effectiveStats.defense + mods.defense!.add!);
    }
  });
});
