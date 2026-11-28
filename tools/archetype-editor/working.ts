/**
 * The unit editors' working set, shared by the archetype editor and the
 * blacklist editor. A child that names a parent in `extends` is kept as the
 * file holds it, its own keys alone (`UnitChildRecord`), so a save writes only
 * what differs; every other record is the parsed def, its defaults filled, as
 * the editors always kept it. The merged view resolves each child over its
 * parent for the forms, the previews and the pools.
 *
 * Node-safe (the config module and types only), so the round trip is tested
 * headless (tests/tools/archetype-editor.test.ts).
 */

import unitsJson from '../../config/units.json';
import {
  ALL_UNIT_DEFS,
  GROWTH_KEYS,
  isNeutralUnitDef,
  isUnitChild,
  resolveExtends,
  type CombatantUnitDef,
  type UnitChildRecord,
  type UnitDef,
} from '../../src/config/units';

/** A record of the working set: a parsed def, or a child's own keys. */
export type EditorRecord = UnitDef | UnitChildRecord;
export type EditorCatalog = Record<string, EditorRecord>;

/** The working set as the committed file holds it, in its key order. */
export function editorCatalog(
  rawFile: Readonly<Record<string, unknown>> = unitsJson,
  parsed: Readonly<Record<string, UnitDef>> = ALL_UNIT_DEFS,
): EditorCatalog {
  const out: EditorCatalog = {};
  for (const [key, record] of Object.entries(rawFile)) {
    out[key] = isUnitChild(record) ? structuredClone(record) : structuredClone(parsed[key]!);
  }
  return out;
}

/**
 * Every record whole: each child resolved over its parent, the rest as they
 * are. One child at a time, so a child mid-edit that cannot resolve (its
 * parent deleted, its name emptied) is reported in `errors` and left out,
 * and the others still show.
 */
export function mergedCatalog(working: EditorCatalog): {
  view: Record<string, UnitDef>;
  errors: string[];
} {
  const view: Record<string, UnitDef> = {};
  const errors: string[] = [];
  for (const [key, record] of Object.entries(working)) {
    if (!isUnitChild(record)) {
      view[key] = record;
      continue;
    }
    const pair: Record<string, unknown> = { [key]: record };
    const parent = working[record.extends];
    if (parent !== undefined) pair[record.extends] = parent;
    try {
      view[key] = resolveExtends(pair)[key] as UnitDef;
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }
  return { view, errors };
}

/** The keys a child may give, past `extends` and `name`, in the file's order. */
const CHILD_KEYS = [
  'description',
  'glyph',
  'abilities',
  'targeting',
  'draftable',
  'rarity',
  'movementBehavior',
  'retargetOnLosLoss',
  'statusImmunities',
] as const;

/**
 * A whole unit made a child of `parentId`: it keeps its name and only the
 * keys, and the stats, that differ from the parent's.
 */
export function toChild(def: CombatantUnitDef, parentId: string, parent: CombatantUnitDef): UnitChildRecord {
  const child: UnitChildRecord = { extends: parentId, name: def.name };
  const own = child as Record<string, unknown>;
  for (const key of CHILD_KEYS) {
    if (JSON.stringify(def[key]) !== JSON.stringify(parent[key])) own[key] = structuredClone(def[key]);
  }
  const base: Record<string, number> = {};
  for (const [stat, value] of Object.entries(def.baseStats)) {
    if (parent.baseStats[stat as keyof typeof parent.baseStats] !== value) base[stat] = value;
  }
  if (Object.keys(base).length > 0) child.baseStats = base;
  const growth: Record<string, number> = {};
  for (const stat of GROWTH_KEYS) {
    if (parent.growthRates[stat] !== def.growthRates[stat]) growth[stat] = def.growthRates[stat];
  }
  if (Object.keys(growth).length > 0) child.growthRates = growth;
  return child;
}

/** Whether `id` can be a parent: a combatant that is not itself a child. */
export function canParent(working: EditorCatalog, id: string): boolean {
  const record = working[id];
  return record !== undefined && !isUnitChild(record) && !isNeutralUnitDef(record);
}
