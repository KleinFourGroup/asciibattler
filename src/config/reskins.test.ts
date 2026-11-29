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

describe('the soldier', () => {
  it('is the mercenary but for his name, his glyph and the draft', () => {
    const { name, glyph, draftable, ...body } = UNIT_DEFS.soldier!;
    const { name: parentName, glyph: parentGlyph, draftable: parentDraftable, ...parentBody } = UNIT_DEFS.mercenary!;
    expect(body).toEqual(parentBody);
    expect([name, glyph, draftable]).toEqual(['Soldier', 'S', false]);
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
