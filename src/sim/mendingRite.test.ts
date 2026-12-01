import { describe, expect, it } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { TICK_RATE } from '../config';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import type { Team, Unit, UnitStats } from './Unit';
import { AbilityBehavior } from './behaviors/AbilityBehavior';
import { createAbility } from './abilities/registry';
import { rangeForArchetype } from './archetypes';
import { abilityDetailParts } from '../ui/abilityDetail';
import abilitiesJson from '../../config/abilities.json';
import unitsJson from '../../config/units.json';

/**
 * The shaman through his shipped kit: the Mending Rite and the raise are built
 * as a kit is built and cast by `AbilityBehavior`. Expectations come off the
 * raw config and the HP the bodies gain. Every body has 100 HP at full.
 */

const BASE: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 4, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

interface RawAbility {
  cooldownSeconds: number;
  priority: number;
  target: { kind: string };
  effects: { op: { kind: string; might?: number; scaling?: string } }[];
}
const RAW = abilitiesJson as unknown as Record<string, RawAbility>;
const rite = RAW.mending_rite!;
const might = rite.effects[0]!.op.might!;

function setup(abilities: string[] = ['mending_rite'], speed = 0) {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1), 16, 16);
  const healed: GameEvents['unit:healed'][] = [];
  const starts: { id: string; tick: number }[] = [];
  bus.on('unit:healed', (e) => healed.push(e));
  bus.on('action:phase', (e) => {
    if (e.unitId === shaman.id && e.phase === 'windup') starts.push({ id: e.actionId, tick: world.currentTick });
  });
  const spawn = (team: Team, pos: GridCoord, stats: Partial<UnitStats> = {}): Unit =>
    world.spawnUnit({ archetype: 'mercenary', level: 1, stats: { ...BASE, ...stats }, xp: 0 }, team, pos);
  const shaman = spawn('player', { x: 8, y: 8 }, { speed });
  for (const id of abilities) shaman.abilities.push(createAbility(id));
  shaman.behaviors.push(new AbilityBehavior());
  const ally = spawn('player', { x: 0, y: 15 });
  const foe = spawn('enemy', { x: 15, y: 0 });
  return { world, spawn, shaman, ally, foe, healed, starts };
}
const run = (world: World, seconds: number): void => {
  for (let i = 0; i < seconds * TICK_RATE; i++) world.tick();
};

describe('the Mending Rite', () => {
  it('mends every ally on the board and himself by its might and his magic, and no foe', () => {
    const { world, shaman, ally, foe, healed } = setup();
    ally.currentHp = foe.currentHp = 50;
    shaman.currentHp = 97;
    run(world, 2);
    expect(ally.currentHp).toBe(50 + might + 4);
    expect(shaman.currentHp).toBe(100);
    expect(foe.currentHp).toBe(50);
    expect(healed).toEqual([
      { unitId: shaman.id, amount: 3, healerId: shaman.id, area: true },
      { unitId: ally.id, amount: might + 4, healerId: shaman.id, area: true },
    ]);
  });

  it('is not chanted with nobody on his side hurt', () => {
    const { world, foe, healed, starts } = setup();
    foe.currentHp = 50;
    run(world, 20);
    expect(starts).toEqual([]);
    expect(healed).toEqual([]);
  });

  it('goes before a raise when both are ready, and leaves the raise its turn when nobody is hurt', () => {
    const both = ['raise_dead', 'mending_rite'];
    const hurt = setup(both);
    hurt.ally.currentHp = 50;
    run(hurt.world, 1);
    expect(hurt.starts[0]!.id).toBe('mending_rite');
    const whole = setup(both);
    run(whole.world, 1);
    expect(whole.starts[0]!.id).toBe('raise_dead');
  });

  it('comes round on its own clock, whatever his speed', () => {
    for (const speed of [0, 40]) {
      const { world, ally, starts } = setup(['mending_rite'], speed);
      for (let i = 0; i < 30 * TICK_RATE; i++) {
        ally.currentHp = 50;
        world.tick();
      }
      expect(starts.length, `speed ${speed}`).toBe(3);
      expect(starts[1]!.tick - starts[0]!.tick, `speed ${speed}`).toBe(rite.cooldownSeconds * TICK_RATE);
    }
  });

  it('is an enemy shaman’s too, for his own side', () => {
    const { world, ally, spawn } = setup([]);
    const theirs = spawn('enemy', { x: 8, y: 2 });
    const mate = spawn('enemy', { x: 0, y: 0 });
    theirs.abilities.push(createAbility('mending_rite'));
    theirs.behaviors.push(new AbilityBehavior());
    ally.currentHp = mate.currentHp = 50;
    run(world, 2);
    expect(mate.currentHp).toBe(50 + might + 4);
    expect(ally.currentHp).toBe(50);
  });

  it('reads on the card as its heal over the whole board', () => {
    expect(abilityDetailParts('mending_rite', { ...BASE, magic: 4 })).toEqual([`${might + 4} heal`, 'whole board']);
  });
});

describe('the shaman in the game', () => {
  const units = unitsJson as unknown as Record<string, { abilities?: string[] }>;

  it('carries the rite beside the raise, and is the only one who does', () => {
    expect(units.shaman!.abilities).toEqual(['raise_dead', 'mending_rite']);
    const carriers = Object.entries(units).filter(([, u]) => u.abilities?.includes('mending_rite'));
    expect(carriers.map(([id]) => id)).toEqual(['shaman']);
    expect(Object.entries(RAW).filter(([, d]) => d.target.kind === 'board').map(([id]) => id)).toEqual(['mending_rite']);
  });

  it('holds the distance his raise gives him, the rite giving none', () => {
    expect(rangeForArchetype('shaman')).toBe(6);
  });
});
