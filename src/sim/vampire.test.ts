import { describe, expect, it } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import type { Team, Unit, UnitStats } from './Unit';
import { AbilityBehavior } from './behaviors/AbilityBehavior';
import { EffectAbility } from './effects/EffectAbility';
import { parseAbilityDef } from './effects/schema';
import { createAbility } from './abilities/registry';
import abilitiesJson from '../../config/abilities.json';
import unitsJson from '../../config/units.json';
import encountersJson from '../../config/encounters.json';

/**
 * The vampire through his shipped Bite: `bite` is built as a kit is built,
 * and swung by `AbilityBehavior`. Expectations come off the raw config and
 * the HP the bodies lose.
 */

const BASE: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

function setup() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1), 16, 16);
  const healed: GameEvents['unit:healed'][] = [];
  bus.on('unit:healed', (e) => healed.push(e));
  const spawn = (team: Team, pos: GridCoord, stats: Partial<UnitStats> = {}): Unit =>
    world.spawnUnit({ archetype: 'mercenary', level: 1, stats: { ...BASE, ...stats }, xp: 0 }, team, pos);
  const vampire = (hp: number, strength = 4): Unit => {
    const u = spawn('player', { x: 7, y: 8 }, { strength });
    u.abilities.push(createAbility('bite'));
    u.behaviors.push(new AbilityBehavior());
    u.currentHp = hp;
    return u;
  };
  return { bus, world, spawn, vampire, healed };
}

/** Ticks until the foe has been bitten once (its HP down, or the bite dodged). */
function bite(world: World, until: () => boolean): void {
  for (let i = 0; i < 40 && !until(); i++) world.tick();
}

describe("the vampire's Bite", () => {
  const raw = (abilitiesJson as unknown as Record<string, { effects: { op: { kind: string; might?: number; fraction?: number } }[] }>).bite!;
  const might = raw.effects.find((e) => e.op.kind === 'damage')!.op.might!;

  it('drinks back all the HP it takes, named as a steal', () => {
    const { world, spawn, vampire, healed } = setup();
    const v = vampire(50);
    const foe = spawn('enemy', { x: 8, y: 8 });
    bite(world, () => foe.currentHp < 100);
    const took = 100 - foe.currentHp;
    expect(took).toBe(might + 4); // the raw might and his strength, no defense, no crit at these stats
    expect(v.currentHp).toBe(50 + took);
    expect(healed[0]).toEqual({ unitId: v.id, amount: took, healerId: v.id, stolenFrom: [foe.id] });
  });

  it('has nothing to drink at full HP, and shows no number', () => {
    const { world, spawn, vampire, healed } = setup();
    const v = vampire(100);
    const foe = spawn('enemy', { x: 8, y: 8 });
    bite(world, () => foe.currentHp < 100);
    expect(foe.currentHp).toBeLessThan(100); // the control
    expect(v.currentHp).toBe(100);
    expect(healed).toEqual([]);
  });

  it('drinks no more than it was missing', () => {
    const { world, spawn, vampire, healed } = setup();
    const v = vampire(97);
    const foe = spawn('enemy', { x: 8, y: 8 });
    bite(world, () => foe.currentHp < 100);
    expect(v.currentHp).toBe(100);
    expect(healed.map((e) => e.amount)).toEqual([3]);
  });

  it('is a strike a dodge stops, and drinks nothing off it', () => {
    const { bus, world, spawn, vampire, healed } = setup();
    const v = vampire(50);
    const foe = spawn('enemy', { x: 8, y: 8 });
    foe.abilities.push(new EffectAbility(parseAbilityDef({
      id: 'test_dodge', name: 'Test Dodge', cooldownSeconds: 1, rangeCells: 0, target: { kind: 'self' },
      timeline: [{ phase: 'recovery', seconds: 'fill' }],
      orphanPolicy: 'commit-at-cast', priority: 0, effects: [], dodge: { dodges: 1, strikes: 2 },
    })));
    foe.dodgeMeter = 1;
    let missed = 0;
    bus.on('unit:missed', () => missed++);
    bite(world, () => missed > 0);
    expect(missed).toBeGreaterThan(0); // the control
    expect(foe.currentHp).toBe(100);
    expect(v.currentHp).toBe(50);
    expect(healed).toEqual([]);
  });

  it('is the only lifesteal in the catalog, and takes all', () => {
    const steals = Object.entries(abilitiesJson as unknown as Record<string, { effects: { op: { kind: string; fraction?: number } }[] }>)
      .filter(([, d]) => d.effects.some((e) => e.op.kind === 'lifesteal'));
    expect(steals.map(([id]) => id)).toEqual(['bite']);
    expect(raw.effects.find((e) => e.op.kind === 'lifesteal')!.op.fraction).toBe(1);
  });
});

describe('the vampire in the game', () => {
  it('is a drafted rare with the Bite, and the Posse fields one in its first wave alone', () => {
    const vampire = (unitsJson as unknown as Record<string, { abilities: string[]; rarity: string; draftable?: boolean; glyph: string }>).vampire!;
    expect(vampire.abilities).toEqual(['bite']);
    expect(vampire.rarity).toBe('rare');
    expect(vampire.draftable).toBeUndefined(); // drafted by default
    const posse = (encountersJson as unknown as { id: string; waves: { body: { spec: { units: { archetype: string }[] } }[] }[] }[]).find((e) => e.id === 'darkMagicPosse')!;
    const waves = posse.waves[0]!.body.map((w) => w.spec.units.filter((u) => u.archetype === 'vampire'));
    expect(waves).toEqual([[expect.objectContaining({ count: { kind: 'fixed', value: 1 }, level: { kind: 'weight', weight: 0.5 }, power: 3 })], []]);
  });
});
