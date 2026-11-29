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
