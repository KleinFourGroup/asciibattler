import { describe, it, expect } from 'vitest';
import { resolveExtends, UnitDefsSchema } from './units';

/**
 * `extends` in the unit catalog (`resolveExtends`): a child gives what
 * differs from its parent, its stat blocks merged stat by stat and every
 * other key replaced whole. Explicit literal records, not the shipped
 * catalog, so the rules are pinned whatever the file holds.
 */

const parent = () => ({
  name: 'Parent',
  glyph: 'P',
  abilities: ['sword'],
  targeting: 'nearest',
  rarity: 'uncommon',
  baseStats: {
    constitution: 22, strength: 3, ranged: 0, magic: 0, luck: 3,
    defense: 2, speed: 6, mobility: 4, power: 1,
  },
  growthRates: {
    constitution: 0.8, strength: 0.21, ranged: 0, magic: 0, luck: 0.3,
    defense: 0.1, speed: 0.3, mobility: 0.26,
  },
});

const wall = () => ({ glyph: '#' });

describe('resolveExtends', () => {
  it('a child is its parent with what it gives: stat blocks by stat, other keys whole', () => {
    const raw = {
      parent: parent(),
      child: {
        extends: 'parent',
        name: 'Child',
        abilities: ['club'],
        draftable: false,
        baseStats: { strength: 9 },
        growthRates: { luck: 0.5 },
      },
    };
    const out = resolveExtends(raw);
    const child = out.child as Record<string, unknown>;
    expect(child).toEqual({
      ...parent(),
      name: 'Child',
      abilities: ['club'], // replaced, not appended
      draftable: false,
      baseStats: { ...parent().baseStats, strength: 9 },
      growthRates: { ...parent().growthRates, luck: 0.5 },
    });
    expect('extends' in child).toBe(false);
    // It parses as a combatant, its rarity inherited and its draft flag its own.
    const parsed = UnitDefsSchema.parse(out);
    expect(parsed.child).toMatchObject({ name: 'Child', rarity: 'uncommon', draftable: false });
  });

  it('a child that gives no stat block inherits the parent’s whole', () => {
    const out = resolveExtends({ parent: parent(), child: { extends: 'parent', name: 'Child' } });
    expect((out.child as { baseStats: unknown }).baseStats).toEqual(parent().baseStats);
  });

  it('a record without extends is passed through as the same object, in the input’s key order', () => {
    const raw = { wall: wall(), parent: parent(), child: { extends: 'parent', name: 'Child' }, last: wall() };
    const out = resolveExtends(raw);
    expect(out.wall).toBe(raw.wall);
    expect(out.parent).toBe(raw.parent);
    expect(out.last).toBe(raw.last);
    expect(Object.keys(out)).toEqual(['wall', 'parent', 'child', 'last']);
  });

  it('leaves the parent untouched and shares nothing with it', () => {
    const raw = { parent: parent(), child: { extends: 'parent', name: 'Child', baseStats: { strength: 9 } } };
    const out = resolveExtends(raw);
    const child = out.child as { abilities: string[]; baseStats: { strength: number } };
    child.abilities.push('club');
    child.baseStats.strength = 1;
    expect(raw.parent).toEqual(parent());
  });

  it.each([
    ['an unknown parent', { child: { extends: 'nobody', name: 'Child' } }, /extends unknown archetype 'nobody'/],
    [
      'a parent that is itself a child',
      { parent: parent(), mid: { extends: 'parent', name: 'Mid' }, child: { extends: 'mid', name: 'Child' } },
      /which extends another; one level only/,
    ],
    ['a neutral parent', { wall: wall(), child: { extends: 'wall', name: 'Child' } }, /which is not a combatant/],
    ['a child with no name of its own', { parent: parent(), child: { extends: 'parent' } }, /gives no name of its own/],
    [
      'a key a combatant does not have',
      { parent: parent(), child: { extends: 'parent', name: 'Child', basestats: { strength: 9 } } },
      /gives 'basestats', which a combatant does not have/,
    ],
    ['an extends that is not an id', { parent: parent(), child: { extends: 3, name: 'Child' } }, /not an archetype id/],
  ])('refuses %s', (_label, raw, message) => {
    expect(() => resolveExtends(raw)).toThrow(message);
  });
});
