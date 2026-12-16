import { describe, it, expect } from 'vitest';
import { RNG } from '../../core/RNG';
import { resolveWave } from './wave';
import { waveForTurn } from './sequencer';
import { getEncounter } from '../../config/encounters';
import { ARCHETYPE_CONFIG } from '../../sim/archetypes';
import type { UnitTemplate } from '../../sim/Unit';

/**
 * Rats' Nest fields every rat at the roster's highest level plus a fixed
 * step (a `roster` level cap), with a level budget large enough to reach
 * that cap on the rosters a run brings to it. Without the cap the rats'
 * level grew with the roster's mean faster than the squad did, so the
 * fight cost almost nothing at the start and the most late; the cap keeps
 * one step between the squad and the rats. The cap's delta and the count's
 * factor are read from the spec; what is pinned is that the budget never
 * falls short of the cap, so every rat stands at it.
 */

function roster(levels: number[]): UnitTemplate[] {
  return levels.map((level) => ({
    archetype: 'mercenary',
    level,
    stats: { ...ARCHETYPE_CONFIG.mercenary.baseStats },
    xp: 0,
  }));
}

const rats = getEncounter('rats-nest');

describe("Rats' Nest", () => {
  const { spec } = waveForTurn(rats!.waves, null, { poolFraction: 1 }, new RNG(1));

  it('is a forever loop of giant rats, capped at the roster', () => {
    expect(rats!.kind).toBe('normal');
    expect(rats!.waves).toHaveLength(1);
    expect(rats!.waves[0]!.kind).toBe('loop');
    expect(spec.units.map((u) => u.archetype)).toEqual(['giant_rat']);
    expect(spec.levelCap?.kind).toBe('roster');
  });

  // The starting roster, one unit promoted past it, a mid-act squad and a
  // late one with a wide spread, each with the hand it would field.
  const cases: { name: string; levels: number[]; hand: number }[] = [
    { name: 'the start, level 5', levels: [5, 5, 5, 5, 5, 5], hand: 6 },
    { name: 'one unit promoted to 8', levels: [5, 5, 5, 5, 5, 8], hand: 6 },
    { name: 'a first hand of 9 at level 5', levels: [5, 5, 5, 5, 5, 5, 5, 5, 5], hand: 9 },
    { name: 'mid-act, levels 6 to 8', levels: [6, 6, 7, 7, 7, 8], hand: 6 },
    { name: 'late, levels 8 to 11', levels: [8, 8, 9, 9, 10, 11], hand: 6 },
  ];
  for (const c of cases) {
    it(`puts every rat at the roster's highest level + the cap's delta: ${c.name}`, () => {
      if (spec.levelCap?.kind !== 'roster') throw new Error('not a roster cap');
      if (spec.count.kind !== 'hand') throw new Error('not a hand count');
      const cap = Math.max(...c.levels) + spec.levelCap.delta;
      const count = Math.round(spec.count.factor * c.hand);
      for (let s = 0; s < 10; s++) {
        const wave = resolveWave(spec, { roster: roster(c.levels), handSize: c.hand }, new RNG(s));
        expect(wave).toHaveLength(count);
        expect(wave.map((u) => u.level)).toEqual(Array.from({ length: count }, () => cap));
      }
    });
  }
});
