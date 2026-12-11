/**
 * The unit catalog: every kind of unit, combatant or neutral. Source of truth
 * at `config/units.json`, validated at load, so a malformed entry fails
 * before any gameplay runs rather than falling back to defaults.
 *
 * A combatant gives its display name, glyph, abilities (ids checked against
 * the ability catalog), base stats, growth rates and targeting.
 * - `baseStats` — the nine stats in canonical order: the direct-combat
 *   stats (constitution, strength, ranged, magic, luck, defense), then the
 *   cadence stats speed and mobility, and power.
 *   `STAT_CAP` catches typos and is not a design limit.
 * - `growthRates` — per stat but power, 0 to 1: the chance the stat rises by
 *   1 on one simulated level-up of a player's recruit (`simulateLevelUps`),
 *   and the per-level increment of an enemy (`scaleStats`). At 0 the stat
 *   never grows, as a melee unit's ranged stays 0. Power has no growth: it
 *   is the unit's weight in the chip rule, fixed per archetype (and per
 *   encounter entry), so it neither rolls nor scales with level.
 *
 * A unit's move cooldown is the one `STATS.baseMoveCooldownSeconds` scaled
 * by its mobility, so a slow unit is one with low or negative mobility. Its
 * attack cadence and range come from its abilities, its range being the
 * largest of theirs (`rangeForArchetype`, `src/sim/archetypes.ts`).
 *
 * A new archetype is data: its entry in the JSON, by hand or in the archetype
 * editor, which the open record validates and whose id resolves everywhere.
 * The other places that hold something about every unit, each with what
 * fails when a newcomer misses it, are ARCHITECTURE's "A new archetype". It
 * joins `REQUIRED_UNIT_IDS` only if game code names it by literal.
 */

import { z } from 'zod';
import { prose } from '../i18n/prose';
import { loadProse } from '../i18n/locale';
import unitsJson from '../../config/units.json';
import { knownTargetingIds } from '../sim/targetingStrategies';
import { ABILITY_DEFS } from './abilities';

/** Defensive cap to catch a designer typo (e.g. 500 instead of 5). */
const STAT_CAP = 99;

/**
 * The rarity tiers in ascending order, which matters: `rarityWeights` is
 * checked exhaustive over it and the tier roll walks it. The top tier is
 * `legendary`, since `elite` names an encounter kind. A unit's rarity is
 * looked up from its archetype id, so offers, rosters and snapshots carry
 * only the id.
 */
export const RARITY_TIERS = ['common', 'uncommon', 'rare', 'legendary'] as const;
const RaritySchema = z.enum(RARITY_TIERS);
export type UnitRarity = z.infer<typeof RaritySchema>;

const BaseStatsSchema = z.object({
  constitution: z.number().int().nonnegative().max(STAT_CAP),
  strength: z.number().int().nonnegative().max(STAT_CAP),
  ranged: z.number().int().nonnegative().max(STAT_CAP),
  magic: z.number().int().nonnegative().max(STAT_CAP),
  luck: z.number().int().nonnegative().max(STAT_CAP),
  // Flat subtractive mitigation; 0 is no armour.
  defense: z.number().int().nonnegative().max(STAT_CAP),
  // Attack cadence.
  speed: z.number().int().nonnegative().max(STAT_CAP),
  // Signed, unlike the rest: 0 is the base move cooldown, positive is
  // faster, negative slower (the slowest shipped units sit at −14). The lower
  // bound mirrors the typo cap.
  mobility: z.number().int().min(-STAT_CAP).max(STAT_CAP),
  // The unit's weight in the chip rule (`config/health.json`): under the
  // shipped casualty rule, what its fall costs its side's pool.
  power: z.number().int().nonnegative().max(STAT_CAP),
});

// Every stat but power (the header says why). Strict, so a `power` growth
// left in the JSON fails at load rather than being dropped unread.
const GrowthRatesSchema = z
  .object({
    constitution: z.number().min(0).max(1),
    strength: z.number().min(0).max(1),
    ranged: z.number().min(0).max(1),
    magic: z.number().min(0).max(1),
    luck: z.number().min(0).max(1),
    defense: z.number().min(0).max(1),
    speed: z.number().min(0).max(1),
    mobility: z.number().min(0).max(1),
  })
  .strict();

/** The stats with a growth rate, in the schema's order: the editors' growth
 *  fields and the stat sheet's growth ranks. The level-up draws keep their own
 *  list (`src/sim/leveling.ts`), since its order is the draws' order. */
export const GROWTH_KEYS = Object.keys(GrowthRatesSchema.shape) as readonly (keyof z.infer<
  typeof GrowthRatesSchema
>)[];

// An archetype's ability ids are checked against the ability catalog, whose
// ids the ability registry's own load check holds equal to its factories.
// Asking the registry instead would import the sim's effects layer, which
// imports this module back (gotcha #114).
const ABILITY_IDS = Object.keys(ABILITY_DEFS);
/** The ids of a kit's abilities that carry a dodge; one at most, since a unit
 *  has one `dodgeMeter` and `World.applyDamage` reads the first. */
const dodgesOf = (ids: readonly string[]): string[] => ids.filter((id) => ABILITY_DEFS[id]?.dodge !== undefined);
const AbilityIdSchema = z.string().refine((id) => ABILITY_IDS.includes(id), {
  message: `unknown ability id; known: [${ABILITY_IDS.join(', ')}]`,
});
/**
 * Whether an ability is one a neutral may carry: a pure aura, on its carrier
 * (`self`) with no effects, whose `affects` leaves out `self`. Scenery has no
 * behaviours, so an ability that acts would never fire, and the aura pass
 * never covers scenery, so `self` would reach no one. The archetype
 * editor offers a neutral only these.
 */
export const isNeutralAura = (id: string): boolean => {
  const def = ABILITY_DEFS[id];
  return (
    def?.aura !== undefined &&
    def.target.kind === 'self' &&
    def.effects.length === 0 &&
    !def.aura.affects.includes('self')
  );
};

// The archetype's targeting policy, checked against the strategy registry
// (`src/sim/targetingStrategies.ts`) at load.
const TARGETING_IDS = knownTargetingIds();
const TargetingIdSchema = z.string().refine((id) => TARGETING_IDS.includes(id), {
  message: `unknown targeting id; known: [${TARGETING_IDS.join(', ')}]`,
});

// Exported for the archetype editor (tools/archetype-editor/), which checks an
// edited config against the schema the game boots on, so the two cannot
// disagree; no sim, snapshot or fuzz code reads these exports.
//
// An entry is a combatant (this schema: abilities and a stat block) or a
// neutral (`NeutralUnitDefSchema`: a wall, half-cover or rubble, with no
// abilities). The two are told apart by their required fields, with no
// discriminant key. `isNeutralUnitDef` (below) is the runtime narrow; the
// combatant-typed view is `CONFIGS` in `archetypes.ts`, so combatant readers
// never see the union.
export const CombatantUnitDefSchema = z.object({
  // The display name. The key stays the id everywhere (serialization, URL
  // params, errors); the UI reads `nameForArchetype`.
  name: prose(),
  // A line of flavour, optional: on the unit's full card and, under its
  // name, at the head of an enemy card's tooltip
  // (`descriptionForArchetype`).
  description: prose().optional(),
  glyph: z.string().length(1),
  abilities: z
    .array(AbilityIdSchema)
    .min(1)
    .refine((ids) => dodgesOf(ids).length <= 1, { message: 'a kit holds one dodge at most' }),
  baseStats: BaseStatsSchema,
  growthRates: GrowthRatesSchema,
  // Required, so every archetype names its targeting policy.
  targeting: TargetingIdSchema,
  // Whether the archetype appears in recruit offers (`rollOffer` samples
  // `DRAFTABLE_UNIT_DEFS`). True by default, so a new archetype joins the
  // draft; units the player meets but never drafts, such as the enemy casters
  // and the summoned ghoul, set it false. The editor's formatter writes the
  // key only when false.
  draftable: z.boolean().default(true),
  // The draft tier, `common` when absent; the editor's formatter writes it
  // only when not common. The weighted sampler and the card's accent read it.
  // Combatants only: a neutral is never drafted, and its strict schema refuses
  // the key.
  rarity: RaritySchema.default('common'),

  // The fields below are looked up from the def by id at spawn, as glyph and
  // targeting are, so none is in a snapshot.
  //
  // An axis-aligned N×N body, N from 1 to 4; `position` is its corner.
  footprint: z.number().int().min(1).max(4).default(1),
  // The occupancy plane (`src/sim/occupancy.ts`). Every shipped unit is on
  // `ground`.
  layer: z.enum(['ground', 'air']).default('ground'),
  // The statuses this unit can receive; absent, all of them.
  statusSusceptibility: z.array(z.string()).optional(),
  // The statuses it can never receive (`applyStatusEffect` checks both
  // lists). A blocklist, so a new status applies to everyone and an immunity
  // is an opt-out per status, such as the healer's to panic.
  statusImmunities: z.array(z.string()).optional(),
  // `movementBehavior`: the movement selector (absent, `standard`; `support`
  // is the healer's; `behaviors/registry.ts`). `retargetOnLosLoss`: drop a
  // target unseen too long, as ranged units do (absent, false;
  // `Targeting.ts`).
  movementBehavior: z.enum(['standard', 'support']).optional(),
  retargetOnLosLoss: z.boolean().optional(),
});

/**
 * The hues a neutral's body may name (`color` on its def). The render maps
 * each to a palette entry, so a palette can move it: `stone` is the plain
 * wall's grey, `crackedStone` the breakable's ochre, `wood` a totem's brown.
 */
export const NEUTRAL_COLORS = ['stone', 'crackedStone', 'wood'] as const;
export type NeutralColor = (typeof NEUTRAL_COLORS)[number];

/**
 * A neutral entry: a wall, half-cover, rubble or a totem. No growth or stat
 * block: a glyph, and an `hp` pool if it can be destroyed.
 * `blocksLineOfSight` belongs to the kind (a wall is opaque, half-cover is
 * not), so it is on the def and not the spawn call.
 */
export const NeutralUnitDefSchema = z
  .object({
    glyph: z.string().length(1),
    // Its body's hue (`NEUTRAL_COLORS`). Absent, a totem is wood and the
    // rest of the scenery stone, or cracked stone when it can be broken
    // (`neutralColor`).
    color: z.enum(NEUTRAL_COLORS).optional(),
    // A totem's auras: pure auras alone (`isNeutralAura`), attached at spawn
    // (`World.spawnEnvironment`) and run by the aura pass. A totem has no
    // owner, so it reads `affects` from the player's side
    // (`relationToCaster`). Absent on every other neutral.
    abilities: z
      .array(AbilityIdSchema)
      .min(1)
      .refine((ids) => ids.every(isNeutralAura), {
        message: "a neutral carries pure auras alone: target 'self', no effects, and 'self' not in affects",
      })
      .optional(),
    // Its presence is destructibility: a neutral with `hp` can be destroyed
    // and targeted in combat (rubble, a destructible wall); one without
    // cannot (a wall). `isCombatTargetable` keys off it, and
    // `spawnEnvironment` gives an hp-less neutral a nominal max HP that
    // nothing targets. The cap catches typos.
    hp: z.number().int().positive().max(999).optional(),
    // Walls block ranged sight (the default); half-cover does not.
    blocksLineOfSight: z.boolean().default(true),
    // An axis-aligned N×N body, as on a combatant.
    footprint: z.number().int().min(1).max(4).default(1),
    // Whether units fire at it unprompted, below every reachable hostile, so
    // blocking rubble gets chipped away. A second axis beside `hp`: walls,
    // half-cover and a destructible wall leave it false and are hit only when
    // ordered or caught in an area. A new debris kind opts in with one line.
    autoTarget: z.boolean().default(false),
    // As on a combatant: absent, all statuses; a wall takes burn and frozen,
    // not poison or bleed.
    statusSusceptibility: z.array(z.string()).optional(),
    // As on a combatant. Redundant beside the allowlist for a neutral, but
    // present so the union's shared `statusImmunities` typechecks without a
    // guard per arm.
    statusImmunities: z.array(z.string()).optional(),
  })
  // Strict, because `hp` is optional: without it a combatant, its extra keys
  // stripped, would satisfy this arm. Strict makes the structural discriminant
  // real rather than a matter of which arm is tried first.
  .strict();

// The per-entry schema: a combatant or a neutral. `z.union` tries the
// combatant arm first; a neutral entry, with no `abilities` or `baseStats`,
// fails it and falls to the neutral arm.
export const UnitDefSchema = z.union([CombatantUnitDefSchema, NeutralUnitDefSchema]);

// An open `string → UnitDef` record: the catalog is the one source of which
// unit kinds exist, checked entry by entry, so the editor can author a new
// kind as data. The ids the game builds by literal have no compile-time
// guarantee, so `assertRequiredUnitsPresent` and `assertSummonRefsResolve`
// (below) check them at load. `z.record` keeps the JSON's key order, so the
// archetype editor's formatter round-trips.
export const UnitDefsSchema = z.record(z.string(), UnitDefSchema);

export type CombatantUnitDef = z.infer<typeof CombatantUnitDefSchema>;
export type NeutralUnitDef = z.infer<typeof NeutralUnitDefSchema>;
export type UnitDef = z.infer<typeof UnitDefSchema>;
export type UnitDefsConfig = Record<string, UnitDef>;
export type GrowthRates = z.infer<typeof GrowthRatesSchema>;

/**
 * The union's runtime narrow: it splits the catalog into `UNIT_DEFS` and
 * `NEUTRAL_DEFS` (below) and serves the spawn path and the status filter. It
 * tests `baseStats`, which every combatant carries and no neutral does, and
 * not `hp`, which an indestructible neutral lacks.
 */
export function isNeutralUnitDef(def: UnitDef): def is NeutralUnitDef {
  return !('baseStats' in def);
}

/** The stat blocks a child merges stat by stat over its parent's. */
const MERGED_STAT_BLOCKS = ['baseStats', 'growthRates'] as const;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * A child as the file holds it (`resolveExtends`): its parent's id, its own
 * name, and any other combatant key it gives, its stat blocks partial. The
 * editors keep a child in this shape, so a save writes only what differs.
 */
export type UnitChildRecord = {
  extends: string;
  name: string;
  baseStats?: Partial<CombatantUnitDef['baseStats']>;
  growthRates?: Partial<GrowthRates>;
} & Partial<Omit<CombatantUnitDef, 'name' | 'baseStats' | 'growthRates'>>;

/** Whether a raw catalog record names a parent in `extends`. */
export function isUnitChild(record: unknown): record is UnitChildRecord {
  return isRecord(record) && 'extends' in record;
}

/**
 * Resolves `extends` in the raw catalog, before the parse, so every reader of
 * the parsed catalog sees whole records. A child names its parent's id in
 * `extends` and gives only what differs: `baseStats` and `growthRates` merge
 * stat by stat over the parent's, and every other key it gives replaces the
 * parent's whole, so a child's `abilities` is its whole kit. It must give its
 * own `name`, so no reskin is shown under its parent's. Throws for an unknown
 * parent, a parent that is itself a child (one level only), a parent that is
 * not a combatant, and a key the combatant schema does not know (a child is
 * what differs, so an unknown key is a typo).
 *
 * A record without `extends` is passed through as it is, the same object, so
 * a catalog with no child parses as it did before the merge existed. The
 * result keeps the input's key order. The archetype editor and the blacklist
 * editor work on the raw records and call this for the merged view.
 */
export function resolveExtends(raw: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const known = new Set(Object.keys(CombatantUnitDefSchema.shape));
  const out: Record<string, unknown> = {};
  for (const [id, record] of Object.entries(raw)) {
    if (!isRecord(record) || !('extends' in record)) {
      out[id] = record;
      continue;
    }
    const { extends: parentId, ...own } = record;
    if (typeof parentId !== 'string') {
      throw new Error(`units: '${id}' has an 'extends' that is not an archetype id`);
    }
    const parent = raw[parentId];
    if (!isRecord(parent)) {
      throw new Error(`units: '${id}' extends unknown archetype '${parentId}'`);
    }
    if ('extends' in parent) {
      throw new Error(`units: '${id}' extends '${parentId}', which extends another; one level only`);
    }
    if (!('baseStats' in parent)) {
      throw new Error(`units: '${id}' extends '${parentId}', which is not a combatant`);
    }
    if (typeof own.name !== 'string') {
      throw new Error(`units: '${id}' extends '${parentId}' but gives no name of its own`);
    }
    for (const key of Object.keys(own)) {
      if (!known.has(key)) throw new Error(`units: '${id}' gives '${key}', which a combatant does not have`);
    }
    const merged: Record<string, unknown> = { ...structuredClone(parent), ...structuredClone(own) };
    for (const block of MERGED_STAT_BLOCKS) {
      const mine = own[block];
      if (isRecord(mine)) merged[block] = { ...(parent[block] as Record<string, unknown>), ...mine };
    }
    out[id] = merged;
  }
  return out;
}

/**
 * The full catalog, combatants and neutrals in `config/units.json` key order:
 * the file's faithful mirror, its children resolved (`resolveExtends`),
 * walked by the archetype editor's formatter and the round-trip tests.
 */
export const ALL_UNIT_DEFS: UnitDefsConfig = UnitDefsSchema.parse(resolveExtends(unitsJson));
// A combatant's `name` is prose (a neutral has none), addressed as
// `units.<archetype>.name`. UNIT_DEFS and NEUTRAL_DEFS are views over the same
// objects, so resolving in place reaches every reader.
export const UNITS_PROSE = loadProse('units', UnitDefsSchema, ALL_UNIT_DEFS);

/**
 * The catalog split by kind. `UNIT_DEFS` is the combatant catalog most readers
 * want (stats, abilities, growth), with no union to narrow; `NEUTRAL_DEFS`
 * holds the walls, half-cover and rubble, read by the spawn path and the
 * status filter. Both are views over the one parse.
 */
export const UNIT_DEFS: Record<string, CombatantUnitDef> = Object.fromEntries(
  Object.entries(ALL_UNIT_DEFS).filter(
    (e): e is [string, CombatantUnitDef] => !isNeutralUnitDef(e[1]),
  ),
);
export const NEUTRAL_DEFS: Record<string, NeutralUnitDef> = Object.fromEntries(
  Object.entries(ALL_UNIT_DEFS).filter((e): e is [string, NeutralUnitDef] => isNeutralUnitDef(e[1])),
);

/**
 * Whether a neutral can take combat damage: whether its def has an `hp` pool.
 * Combatants and camp members are not neutral defs, so `isCombatTargetable`
 * checks the team first. It is keyed by the archetype id, which is serialized, so it
 * re-derives on a snapshot load with no state of its own. An unknown id has no
 * def and no hp, so it is indestructible.
 */
export function isDestructibleNeutral(archetype: string): boolean {
  return NEUTRAL_DEFS[archetype]?.hp !== undefined;
}

/**
 * The hue a neutral's def names, else wood for a totem, else null: the
 * render then gives stone, or cracked stone to a breakable. A totem's body is
 * wood whatever it gives, so it reads as an object on the board, not a
 * side; its aura's ring and motes, in the status's hue, and its glyph say
 * what it does. Keyed by the archetype id, as the predicates above; `defs`
 * is the catalog unless a test hands in its own.
 */
export function neutralColor(
  archetype: string,
  defs: Readonly<Record<string, NeutralUnitDef>> = NEUTRAL_DEFS,
): NeutralColor | null {
  const def = defs[archetype];
  if (def === undefined) return null;
  // A totem is a neutral carrying an aura (`TOTEM_IDS`'s test).
  return def.color ?? ((def.abilities?.length ?? 0) > 0 ? 'wood' : null);
}

/**
 * The totems: the neutrals that carry an aura, in the catalog's order. A
 * layout's `totems` list places one of these; a neutral may carry nothing
 * but a pure aura (the schema's refine), so carrying any ability is the test.
 */
export const TOTEM_IDS: readonly string[] = Object.keys(NEUTRAL_DEFS).filter(
  (id) => (NEUTRAL_DEFS[id]!.abilities?.length ?? 0) > 0,
);

/** Whether an archetype is a totem (`TOTEM_IDS`). */
export function isTotemArchetype(archetype: string): boolean {
  return TOTEM_IDS.includes(archetype);
}

/**
 * Whether units fire at this neutral unprompted (its def's `autoTarget`), a
 * question apart from `isDestructibleNeutral`. Keyed by the archetype id, so it
 * needs no snapshot state.
 */
export function isAutoTargetNeutral(archetype: string): boolean {
  return NEUTRAL_DEFS[archetype]?.autoTarget === true;
}

/**
 * Boot check: the ids code names by literal exist, since with an open string
 * id a typo, rename or removal would otherwise surface only at spawn.
 * `mercenary` and `archer` are named by the dev board's fixtures, and
 * `mercenary` by two editors under `tools/` (characters, encounters).
 * Summon targets have their own check below.
 */
const REQUIRED_UNIT_IDS = ['mercenary', 'archer'] as const;
(function assertRequiredUnitsPresent(): void {
  for (const id of REQUIRED_UNIT_IDS) {
    if (!(id in UNIT_DEFS)) {
      throw new Error(
        `config/units.json is missing required unit '${id}' (hard-referenced by run/enemy-comp code)`,
      );
    }
  }
})();

/**
 * Boot check: every `summon` op in the ability catalog names an archetype in
 * this catalog, so a typo fails at startup and not at cast. It lives here,
 * where the valid ids are; config/abilities is already loaded and never
 * imports this module. `summon` is a top-level op only, so there is no
 * recursion.
 */
(function assertSummonRefsResolve(): void {
  const archetypeIds = new Set(Object.keys(UNIT_DEFS));
  for (const def of Object.values(ABILITY_DEFS)) {
    for (const entry of def.effects) {
      if (entry.op.kind !== 'summon') continue;
      const archetype = entry.op.summon.archetype;
      if (!archetypeIds.has(archetype)) {
        throw new Error(`ability '${def.id}': summon references unknown archetype '${archetype}'`);
      }
    }
  }
})();
