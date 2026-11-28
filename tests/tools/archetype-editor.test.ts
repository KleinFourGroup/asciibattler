/**
 * I4 — archetype editor formatter fidelity. The editor's Save writes the file
 * through `formatArchetypesJson`; these pin two guarantees:
 *
 *  1. Re-emitting the committed config reproduces `config/units.json`
 *     byte-for-byte (modulo line-ending / trailing-whitespace, which the repo
 *     doesn't yet normalize via .gitattributes) — so a Save with no edits is a
 *     no-op diff, and an edited Save touches only the lines the author changed.
 *  2. The formatted output round-trips back through the REAL game schema
 *     (`UnitDefsSchema`) to a value deep-equal to the source — the formatter
 *     drops/reorders nothing the loader cares about.
 *
 * Both derive from the live config + schema (never hardcoded archetype values),
 * so a future stat/archetype change keeps them honest.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  UNIT_DEFS,
  ALL_UNIT_DEFS,
  UnitDefSchema,
  UnitDefsSchema,
  CombatantUnitDefSchema,
  isNeutralUnitDef,
  resolveExtends,
  type UnitDef,
} from '../../src/config/units';
import { formatArchetypesJson } from '../../tools/archetype-editor/format';
import { editorCatalog, mergedCatalog, toChild } from '../../tools/archetype-editor/working';

/** Normalize line endings + trailing blank space so the assertion isn't
 *  hostage to how git checked the file out (no .gitattributes yet). */
function norm(s: string): string {
  return s.replace(/\r\n/g, '\n').replace(/\s+$/, '');
}

describe('formatArchetypesJson', () => {
  it('reproduces the committed config/units.json verbatim', () => {
    const onDisk = readFileSync(
      fileURLToPath(new URL('../../config/units.json', import.meta.url)),
      'utf8',
    );
    // §38d — format the FULL catalog (combatants + the neutral fold `wall` /
    // `half_cover`); `UNIT_DEFS` is now the combatant-only split view. The
    // editors' working set, so a child is written as the file holds it.
    expect(norm(formatArchetypesJson(editorCatalog()))).toBe(norm(onDisk));
  });

  it('round-trips through the game schema to a deep-equal config', () => {
    const reparsed = UnitDefsSchema.parse(resolveExtends(JSON.parse(formatArchetypesJson(editorCatalog()))));
    expect(reparsed).toEqual(ALL_UNIT_DEFS);
  });

  // §30d — the editor can author a created (not-yet-wired) archetype. The
  // formatter must emit the new key and EVERY entry must re-parse through the
  // per-entry `UnitDefSchema` (the validation the editor runs), including the
  // new entry's `draftable: false`.
  it('emits and per-entry round-trips a created archetype', () => {
    // Seed from the full catalog so the per-entry round-trip also covers the
    // neutral fold (`wall` / `half_cover`) through the formatter + schema.
    const created: Record<string, UnitDef> = structuredClone(ALL_UNIT_DEFS);
    created.necromancer = { ...structuredClone(UNIT_DEFS.mage), glyph: 'N', draftable: false };
    const parsed = JSON.parse(formatArchetypesJson(created)) as Record<string, unknown>;

    expect(Object.keys(parsed)).toContain('necromancer');
    for (const [key, entry] of Object.entries(parsed)) {
      expect(UnitDefSchema.safeParse(entry).success, key).toBe(true);
    }
    expect(CombatantUnitDefSchema.parse(parsed.necromancer).draftable).toBe(false);
  });

  // §61b — `rarity` follows the `draftable` emit convention: the default
  // `common` is omitted (so the pre-61d file stays byte-identical — the verbatim
  // test above covers that side), and a non-default tier survives the
  // format→parse round-trip (61d's assignments must not be stripped by a Save).
  it('emits a non-default rarity and round-trips it; omits the common default', () => {
    const edited: Record<string, UnitDef> = structuredClone(ALL_UNIT_DEFS);
    edited.mercenary = { ...structuredClone(UNIT_DEFS.mercenary), rarity: 'rare' };
    const text = formatArchetypesJson(edited);

    expect(text).toContain('"rarity": "rare"');
    // Emission count derived from the working set (not a hardcoded 1 — 61d
    // populated the catalog's tiers): every non-common combatant emits exactly
    // one line, every common stays omitted.
    const nonDefault = Object.values(edited).filter(
      (d) => !isNeutralUnitDef(d) && d.rarity !== 'common',
    ).length;
    expect(text.match(/"rarity"/g)).toHaveLength(nonDefault);
    const reparsed = UnitDefsSchema.parse(JSON.parse(text));
    expect(reparsed).toEqual(edited);
  });

  // §83f2 — `statusImmunities` (the §83b blocklist) emits on BOTH arms, only
  // when declared (the healer's shipped panic line rides the verbatim test
  // above, so the omit-when-absent side is already pinned); an edited Save on
  // a combatant AND a neutral round-trips through the game schema, and the
  // emission count derives from the working set, never a literal.
  it('emits statusImmunities on both arms and round-trips; omits when absent', () => {
    const edited: Record<string, UnitDef> = structuredClone(ALL_UNIT_DEFS);
    edited.mercenary = { ...structuredClone(UNIT_DEFS.mercenary), statusImmunities: ['burn'] };
    const neutralKey = Object.keys(ALL_UNIT_DEFS).find((k) => isNeutralUnitDef(ALL_UNIT_DEFS[k]!))!;
    edited[neutralKey] = {
      ...structuredClone(ALL_UNIT_DEFS[neutralKey]!),
      statusImmunities: ['poison'],
    };
    const text = formatArchetypesJson(edited);

    expect(text).toContain('"statusImmunities": ["burn"]');
    expect(text).toContain('"statusImmunities": ["poison"]');
    const declared = Object.values(edited).filter((d) => d.statusImmunities !== undefined).length;
    expect(text.match(/"statusImmunities"/g)).toHaveLength(declared);
    const reparsed = UnitDefsSchema.parse(JSON.parse(text));
    expect(reparsed).toEqual(edited);
  });
});

// A child (`extends`) in the editors' working set: written as its own keys,
// read back whole through the catalog's merge. A planted child, since what
// the file holds changes with the content.
describe('a child in the editors', () => {
  const trooper = {
    extends: 'mercenary',
    name: 'Trooper',
    draftable: false,
    baseStats: { strength: 1 },
  };

  it('is written as its parent, its name and the keys it gives, the stats it gives alone', () => {
    const working = { ...editorCatalog(), trooper: structuredClone(trooper) };
    const text = formatArchetypesJson(working);
    expect(text).toContain(
      [
        '  "trooper": {',
        '    "extends": "mercenary",',
        '    "name": "Trooper",',
        '    "draftable": false,',
        '    "baseStats": {',
        '      "strength": 1',
        '    }',
        '  }',
      ].join('\n'),
    );
    const reparsed = UnitDefsSchema.parse(resolveExtends(JSON.parse(text)));
    expect(reparsed.trooper).toEqual({
      ...UNIT_DEFS.mercenary,
      name: 'Trooper',
      draftable: false,
      baseStats: { ...UNIT_DEFS.mercenary!.baseStats, strength: 1 },
    });
  });

  it('the control: formatting the merged view, as a save did before, writes it whole', () => {
    const working = { ...editorCatalog(), trooper: structuredClone(trooper) };
    const flattened = formatArchetypesJson(mergedCatalog(working).view);
    expect(flattened).not.toContain('"extends"');
    expect(flattened).toContain('"abilities": ["sword"]');
    // The two saves differ, so the test above can tell them apart.
    expect(flattened).not.toBe(formatArchetypesJson(working));
  });

  it('toChild keeps only what differs: every combatant, made a child of the mercenary, resolves back to itself', () => {
    const mercenary = UNIT_DEFS.mercenary!;
    for (const [id, def] of Object.entries(UNIT_DEFS)) {
      if (id === 'mercenary') continue;
      const child = toChild(def, 'mercenary', mercenary);
      const resolved = UnitDefsSchema.parse(resolveExtends({ mercenary, [id]: child }));
      expect(resolved[id], id).toEqual(def);
    }
    // A unit that differs only in its name keeps its name alone.
    expect(toChild({ ...mercenary, name: 'Twin' }, 'mercenary', mercenary)).toEqual({
      extends: 'mercenary',
      name: 'Twin',
    });
  });

  it('a child that cannot resolve is reported, and the rest still show', () => {
    const working = { ...editorCatalog(), orphan: { extends: 'nobody', name: 'Orphan' } };
    const { view, errors } = mergedCatalog(working);
    expect(errors).toEqual(["units: 'orphan' extends unknown archetype 'nobody'"]);
    expect(view.orphan).toBeUndefined();
    expect(view.mercenary).toEqual(UNIT_DEFS.mercenary);
  });
});
