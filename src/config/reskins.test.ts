import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { UNIT_DEFS } from './units';

/**
 * The shipped reskins, each held to what it gives over its parent, with the
 * fights read from the raw encounters file.
 */

type RawEncounter = { id: string; waves: unknown };
const ENCOUNTERS = JSON.parse(readFileSync('config/encounters.json', 'utf8')) as RawEncounter[];

/** How many wave entries of an encounter name an archetype. */
function entriesOf(encounterId: string, archetype: string): number {
  const encounter = ENCOUNTERS.find((e) => e.id === encounterId);
  if (encounter === undefined) throw new Error(`no encounter '${encounterId}'`);
  return JSON.stringify(encounter.waves).split(`"archetype":"${archetype}"`).length - 1;
}

const RAW_UNITS = JSON.parse(readFileSync('config/units.json', 'utf8')) as Record<string, { baseStats: Record<string, number> }>;

describe('the draftee', () => {
  it('is the mercenary with a weaker body, out of the draft: the same kit, growth and power', () => {
    const { name, glyph, draftable, baseStats, ...rest } = UNIT_DEFS.draftee!;
    const { name: _n, glyph: _g, draftable: parentDraftable, baseStats: parentStats, ...parentRest } = UNIT_DEFS.mercenary!;
    expect(rest).toEqual(parentRest);
    expect([name, glyph, draftable]).toEqual(['Draftee', 'd', false]);
    expect(parentDraftable).toBe(true);
    expect(baseStats.power).toBe(parentStats.power);
    // Nothing above the mercenary's and something under it; what he gives is
    // what differs, in the file too.
    const keys = Object.keys(parentStats) as (keyof typeof parentStats)[];
    for (const k of keys) expect(baseStats[k], k).toBeLessThanOrEqual(parentStats[k]);
    const under = keys.filter((k) => baseStats[k] < parentStats[k]);
    expect(under.length).toBeGreaterThan(0);
    expect(Object.keys(RAW_UNITS.draftee!.baseStats).sort()).toEqual([...under].sort());
  });
});

describe('the soldier', () => {
  it('is the mercenary but for his name, his glyph and the draft', () => {
    const { name, glyph, draftable, ...body } = UNIT_DEFS.soldier!;
    const { name: parentName, glyph: parentGlyph, draftable: parentDraftable, ...parentBody } = UNIT_DEFS.mercenary!;
    expect(body).toEqual(parentBody);
    expect([name, glyph, draftable]).toEqual(['Soldier', '\uE023', false]);
    expect([parentName, parentGlyph, parentDraftable]).toEqual(['Mercenary', 'M', true]);
  });

  it('fills the ranks of the Warband Vanguard and of the Generalissimo, in place of mercenaries', () => {
    expect(entriesOf('warband-vanguard', 'soldier')).toBe(1);
    expect(entriesOf('generalissimo', 'soldier')).toBe(2);
    for (const id of ['warband-vanguard', 'generalissimo']) expect(entriesOf(id, 'mercenary'), id).toBe(0);
    // The control: a fight that keeps its mercenaries is counted.
    expect(entriesOf('artillery', 'mercenary')).toBe(1);
  });
});

describe('the Generalissimo', () => {
  type RawRecord = Record<string, unknown> & { baseStats?: object; growthRates?: object };
  const RAW = RAW_UNITS as unknown as Record<string, RawRecord>;

  it('is the officer as he was before the Sidearm, under his own name, out of the draft', () => {
    const boss = UNIT_DEFS.generalissimo!;
    const officer = UNIT_DEFS.officer!;
    expect([boss.name, boss.draftable]).toEqual(['Generalissimo', false]);
    expect([officer.name, officer.draftable]).toEqual(['Officer', true]);
    // The cane for the Sidearm, no `ranged` to fire it with, and no retarget
    // when a target is lost from sight: the rest is the officer's.
    expect(boss.abilities).toEqual(['cane', 'inspire']);
    expect([boss.baseStats.ranged, boss.growthRates.ranged, boss.retargetOnLosLoss]).toEqual([0, 0, false]);
    const strip = (u: typeof boss) => {
      const { name: _n, draftable: _d, abilities: _a, retargetOnLosLoss: _r, baseStats, growthRates, ...rest } = u;
      const { ranged: _b, ...stats } = baseStats;
      const { ranged: _g, ...growth } = growthRates;
      return { ...rest, stats, growth };
    };
    expect(strip(boss)).toEqual(strip(officer));
  });

  it('gives his kit and body in his own record, so a change to the officer leaves him alone', () => {
    const own = RAW.generalissimo!;
    const parent = RAW.officer!;
    expect(own.extends).toBe('officer');
    // Only the glyph and the rarity come from the officer: every other key
    // the officer's record gives, his gives too, and each stat block whole.
    const inherited = Object.keys(parent).filter((k) => !(k in own));
    expect(inherited.sort()).toEqual(['glyph', 'rarity']);
    expect(Object.keys(own.baseStats!).sort()).toEqual(Object.keys(parent.baseStats!).sort());
    expect(Object.keys(own.growthRates!).sort()).toEqual(Object.keys(parent.growthRates!).sort());
  });

  it("leads each of his fight's three stages, at power 3, where the officer led", () => {
    const encounter = ENCOUNTERS.find((e) => e.id === 'generalissimo')!;
    const bosses = JSON.stringify(encounter.waves).match(/\{"archetype":"[a-z_]+"[^{}]*(\{[^{}]*\}[^{}]*)*"boss":true\}/g) ?? [];
    expect(bosses).toHaveLength(3);
    for (const b of bosses) expect(JSON.parse(b)).toMatchObject({ archetype: 'generalissimo', power: 3 });
    expect(entriesOf('generalissimo', 'officer')).toBe(0);
  });
});
