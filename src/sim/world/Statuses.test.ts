/**
 * The two ways off a unit, where a status with a def and a plain stat effect
 * part (the renderer hears of the first alone, since it drew only that); what
 * a unit's def keeps off it; and that the passes leave the fallen alone. What
 * each status does is `statusPeriodic.test.ts`'s, the auras' `aura.test.ts`'s
 * and the tiles' `tileEnterStatus.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { Statuses } from './Statuses';
import { World } from '../World';
import { TileGrid } from '../TileGrid';
import type { Ability } from '../abilities/Ability';
import type { Unit } from '../Unit';
import { scaledUnit } from '../archetypes';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import type { GameEvents } from '../../core/events';
import { statusDef } from '../../config/statuses';

function board() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1));
  const stand = (team: 'player' | 'enemy', x: number): Unit =>
    world.spawnUnit(scaledUnit('mercenary', 1), team, { x, y: 1 });
  const [unit] = [stand('player', 0), stand('enemy', 9)];
  const expired: GameEvents['status:expired'][] = [];
  bus.on('status:expired', (e) => expired.push(e));
  const applied: GameEvents['status:applied'][] = [];
  bus.on('status:applied', (e) => applied.push(e));
  return { world, unit: unit!, expired, applied };
}
/** A stat effect no def names, as a daemon or a packet stamps one. */
const plain = (expiresAtTick: number) =>
  ({
    key: 'hyped',
    magnitude: 1,
    mods: { strength: { add: 4 } },
    lifetime: { kind: 'ticks', expiresAtTick },
    merge: 'add',
  }) as const;

describe('Statuses', () => {
  it('tells of a status that runs out, and not of a plain stat effect', () => {
    const { world, unit, expired } = board();
    world.applyStatusEffect(unit, statusDef('frozen'), null, 1, 0.1);
    unit.addEffect(plain(1));
    expect(unit.effects).toHaveLength(2);
    for (let i = 0; i < 10 && unit.effects.length > 0; i++) world.tick();
    expect(unit.effects).toHaveLength(0);
    expect(expired).toEqual([{ unitId: unit.id, statusId: 'frozen', sourceUnitId: null }]);
  });

  it('tells of a status stripped, not of a plain stat effect, nor of one not there', () => {
    const { world, unit, expired } = board();
    world.applyStatusEffect(unit, statusDef('burn'), null);
    unit.addEffect(plain(99));
    world.removeStatusEffect(unit, 'hyped');
    world.removeStatusEffect(unit, 'frozen');
    expect(expired).toEqual([]);
    world.removeStatusEffect(unit, 'burn');
    expect(expired).toEqual([{ unitId: unit.id, statusId: 'burn', sourceUnitId: null }]);
    expect(unit.effects).toHaveLength(0);
  });

  it('keeps off a unit what its def does not take, and says nothing', () => {
    const { world, unit, applied } = board();
    const wall = world.spawnEnvironment({ archetype: 'wall', position: { x: 5, y: 5 } });
    const healer = world.spawnUnit(scaledUnit('healer', 1), 'player', { x: 3, y: 3 });
    const takes = (target: Unit, id: string): boolean => {
      applied.length = 0;
      world.applyStatusEffect(target, statusDef(id), null);
      expect(applied.map((e) => e.statusId)).toEqual(target.effects.map((e) => e.key));
      return target.effects.length > 0;
    };
    expect([takes(wall, 'panic'), takes(wall, 'burn')]).toEqual([false, true]);
    expect([takes(healer, 'panic'), takes(healer, 'burn')]).toEqual([false, true]);
    expect(takes(unit, 'panic')).toBe(true);
  });
});

describe('the passes', () => {
  /** The statuses over units standing on `kind`, on their own at tick 100. */
  function passes(kind: 'floor' | 'fire' | 'healing' = 'floor') {
    const { world, unit } = board();
    const mate = world.spawnUnit(scaledUnit('healer', 1), 'player', { x: 1, y: 1 });
    const tileGrid = new TileGrid(12, 12);
    for (const u of [unit, mate]) tileGrid.setKind(u.position, kind);
    const told: string[] = [];
    const healed: [number, number][] = [];
    const bus = new EventBus<GameEvents>();
    bus.on('status:ticked', (e) => told.push(`${e.statusId} ${e.amount}`));
    const statuses = new Statuses({
      bus,
      clock: { tick: 100 },
      units: [unit, mate],
      tileGrid,
      findUnit: (id) => [unit, mate].find((u) => u.id === id),
      admits: () => true,
      strikes: {
        dealDamage: (_attacker, target, damage) => ((target.currentHp -= damage), damage),
      },
      ledger: { recordHealing: (id, amount) => healed.push([id, amount]) },
    });
    /** Puts `id` on `unit` with its next tick due. */
    const due = (id: string, source: number | null): void => {
      statuses.applyStatusEffect(unit, statusDef(id), source);
      unit.effects.at(-1)!.nextTickAt = 100;
    };
    return { statuses, unit, mate, told, healed, due };
  }

  it('heals by the healer’s stat, and books it to the healer alone', () => {
    const { statuses, unit, mate, told, healed, due } = passes();
    unit.currentHp = 1;
    const magic = mate.effectiveStats.magic;
    expect(magic).toBeGreaterThan(0);
    due('blooming', mate.id);
    due('rejuvenate', null);
    statuses.applyPeriodicEffects();
    expect(told).toEqual([`blooming ${magic}`, 'rejuvenate 1']);
    expect(healed).toEqual([[mate.id, magic]]);
  });

  it('ticks nothing more on a unit a tick has felled', () => {
    const { statuses, unit, told, due } = passes();
    unit.currentHp = 1;
    due('burn', null);
    due('poison', null);
    statuses.applyPeriodicEffects();
    expect(told).toEqual(['burn 2']);
  });

  it.each(['fire', 'healing'] as const)('puts a %s tile’s status on the living alone', (kind) => {
    const { statuses, unit, mate } = passes(kind);
    unit.currentHp = 0;
    statuses.applyTileStatuses();
    expect(unit.effects).toEqual([]);
    expect(mate.effects.map((e) => e.key)).toEqual([kind === 'fire' ? 'burn' : 'rejuvenate']);
  });

  it('carries an aura from the living to the living', () => {
    const aura = {
      aura: { radius: 4, statusId: 'inspired', affects: ['allies'] },
    } as unknown as Ability;
    const lit = (fallen: 'carrier' | 'mate' | 'nobody'): number => {
      const { statuses, unit, mate } = passes();
      unit.abilities.push(aura);
      if (fallen === 'carrier') unit.currentHp = 0;
      if (fallen === 'mate') mate.currentHp = 0;
      statuses.applyAuraStatuses();
      return mate.effects.length;
    };
    expect([lit('nobody'), lit('carrier'), lit('mate')]).toEqual([1, 0, 0]);
  });

  it('hands a sustained healing on when its healer has fallen, and not before', () => {
    const { statuses, unit, mate } = passes();
    const aura = {
      aura: { radius: 4, statusId: 'blooming', affects: ['allies'] },
    } as unknown as Ability;
    mate.abilities.push(aura);
    statuses.applyStatusEffect(unit, statusDef('blooming'), unit.id);
    statuses.applyAuraStatuses();
    expect(unit.effects[0]!.sourceUnitId).toBe(unit.id);
    unit.effects[0]!.sourceUnitId = 77; // gone from the board
    statuses.applyAuraStatuses();
    expect(unit.effects[0]!.sourceUnitId).toBe(mate.id);
  });
});
