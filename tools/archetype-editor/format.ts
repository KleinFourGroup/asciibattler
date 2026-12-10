/**
 * Pure formatter for `config/units.json` — the archetype editor's Save /
 * Copy / Download all emit through here so a saved file is byte-for-byte the
 * shape a hand-edit would produce (no noisy whitespace diffs). Extracted from
 * the editor UI and node-safe (types, a label map and the growth keys) so it
 * can be unit-tested against the committed file
 * (tests/tools/archetype-editor.test.ts).
 *
 * Mirrors the existing file exactly: 2-space indent, the `glyph / abilities /
 * targeting / baseStats / growthRates` key order, the `abilities` array inline
 * on one line, and the base stats emitted in the canonical `STAT_LABELS` order
 * (CON·STR·RNG·MAG·LCK·DEF·SPD·MOB·POW), the growth rates in the schema's
 * `GROWTH_KEYS` order, the same less power. Driving the orders off those two
 * — `STAT_LABELS` the source the recruit/promotion cards iterate — means a
 * future stat addition flows through the formatter with no edit here.
 */

import { GROWTH_KEYS, isUnitChild, type UnitChildRecord, type UnitDef } from '../../src/config/units';
import { STAT_LABELS } from '../../src/ui/statLabels';

const STAT_ORDER = Object.keys(STAT_LABELS) as (keyof typeof STAT_LABELS)[];

/** A child's keys past `extends` and `name`, before its stat blocks, in the
 *  combatant arm's order. */
const CHILD_SCALAR_KEYS = [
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

/** Emit the `"stat": value,` lines for one stat block, in `order`. */
function statLines(block: Readonly<Record<string, number>>, order: readonly string[]): string[] {
  return order.map((key, i) => {
    const sep = i === order.length - 1 ? '' : ',';
    return `      ${JSON.stringify(key)}: ${JSON.stringify(block[key])}${sep}`;
  });
}

/**
 * Format a full archetypes config (the whole file, all archetypes) to a JSON
 * string matching `config/units.json`'s layout. No trailing newline — the
 * save endpoint appends one (matching every other editor's emit convention).
 *
 * Typed as `Record<string, UnitDef>` (not the fixed-key `UnitDefsConfig`)
 * so §30d's editor can emit a working set that includes a NOT-YET-WIRED new
 * archetype key — the formatter only iterates keys + reads each entry's fields,
 * so it's agnostic to which keys exist.
 */
export function formatArchetypesJson(config: Record<string, UnitDef | UnitChildRecord>): string {
  const keys = Object.keys(config);
  const parts: string[] = ['{'];
  keys.forEach((name, i) => {
    const a = config[name]!;
    const tail = i === keys.length - 1 ? '' : ',';
    parts.push(`  ${JSON.stringify(name)}: {`);
    // A child (`extends`): its parent, its name, then only the keys it gives,
    // in the combatant arm's order below, its stat blocks only the stats it
    // gives. Every key it holds is written, whatever its value, so a child's
    // `draftable: true` under a parent's `false` survives a save.
    if (isUnitChild(a)) {
      const fields = [`    "extends": ${JSON.stringify(a.extends)}`, `    "name": ${JSON.stringify(a.name)}`];
      for (const key of CHILD_SCALAR_KEYS) {
        if (a[key] !== undefined) fields.push(`    ${JSON.stringify(key)}: ${JSON.stringify(a[key])}`);
      }
      const blocks = [
        ['baseStats', a.baseStats, STAT_ORDER],
        ['growthRates', a.growthRates, GROWTH_KEYS],
      ] as const;
      for (const [block, stats, order] of blocks) {
        if (stats === undefined) continue;
        const given = order.filter((k) => (stats as Record<string, number>)[k] !== undefined);
        fields.push(
          [`    ${JSON.stringify(block)}: {`, ...statLines(stats as Record<string, number>, given), '    }'].join('\n'),
        );
      }
      parts.push(fields.join(',\n'));
      parts.push(`  }${tail}`);
      return;
    }
    // §38d — a NEUTRAL entry (wall / half-cover / rubble) is a glyph + optional
    // `hp`, no abilities/stat blocks. §40b: discriminate on `baseStats` (a
    // combatant-only key), NOT `hp` — `hp` became OPTIONAL (HP-presence =
    // destructibility), so an hp-less wall must still route here. Matches
    // `isNeutralUnitDef`; stays a types-only node-safe module. Fields in canonical
    // order; only a present `hp` (destructible rubble), the non-default
    // `blocksLineOfSight: false` (half-cover), a non-default `footprint`, and a
    // present `statusSusceptibility` are emitted, so the file diff stays minimal and
    // a re-parse fills the omitted defaults back.
    if (!('baseStats' in a)) {
      const fields = [`    "glyph": ${JSON.stringify(a.glyph)}`];
      // A totem's auras, emitted only when present, after the glyph (the
      // schema's order), inline as a combatant's are.
      if (a.abilities !== undefined) fields.push(`    "abilities": ${JSON.stringify(a.abilities)}`);
      // §40b — emit `hp` only when the neutral carries one (destructible rubble);
      // an hp-less wall / half-cover is indestructible and omits it.
      if (a.hp !== undefined) fields.push(`    "hp": ${JSON.stringify(a.hp)}`);
      if (a.blocksLineOfSight === false) fields.push(`    "blocksLineOfSight": false`);
      // §40a — a multi-tile rubble neutral declares its footprint (N∈2..4). The
      // default 1 (walls / half-cover / 1×1 rubble) stays omitted so their file
      // diff is untouched and a re-parse fills it back. Canonical order: after
      // blocksLineOfSight, before statusSusceptibility (the schema field order).
      if ((a.footprint ?? 1) !== 1) fields.push(`    "footprint": ${JSON.stringify(a.footprint)}`);
      // §40b — auto-target eligibility (rubble). Default false (walls / cover) stays
      // omitted so their file diff is untouched; a re-parse fills it back.
      if (a.autoTarget === true) fields.push(`    "autoTarget": true`);
      if (a.statusSusceptibility !== undefined)
        fields.push(`    "statusSusceptibility": ${JSON.stringify(a.statusSusceptibility)}`);
      // §83f2 — the blocklist on the NEUTRAL arm (schema order: last), emitted
      // only when declared; no shipped neutral carries one, so the file diff is
      // untouched. (83b shipped the combatant-arm emit below; this closes the
      // gap the editor's shared "Immune to" row would otherwise expose — a
      // neutral's immunity silently dropped on Save.)
      if (a.statusImmunities !== undefined)
        fields.push(`    "statusImmunities": ${JSON.stringify(a.statusImmunities)}`);
      parts.push(fields.join(',\n'));
      parts.push(`  }${tail}`);
      return;
    }
    // §61g — the display name: required on every combatant, emitted FIRST
    // (identity before mechanics — matches the committed file's field order).
    parts.push(`    "name": ${JSON.stringify(a.name)},`);
    // The line of flavour, optional with no default, emitted only when set,
    // so the file diff is exactly the archetypes that carry one.
    if (a.description !== undefined)
      parts.push(`    "description": ${JSON.stringify(a.description)},`);
    parts.push(`    "glyph": ${JSON.stringify(a.glyph)},`);
    parts.push(`    "abilities": ${JSON.stringify(a.abilities)},`);
    parts.push(`    "targeting": ${JSON.stringify(a.targeting)},`);
    // §29-close: `draftable` defaults to true and is emitted ONLY when false (the
    // enemy disruptors + the summon-only minion), so the player-draftable
    // archetypes keep their original lines and the file diff is exactly the
    // exclusions. A re-parse fills the absent default back to true.
    if (a.draftable === false) parts.push(`    "draftable": false,`);
    // §61b — `rarity` defaults to `common` and is emitted ONLY when non-default
    // (the `draftable` convention): the untiered entries keep their original
    // lines, and 61d's assignments are exactly the file diff. A re-parse fills
    // the absent default back to `common`.
    if (a.rarity !== undefined && a.rarity !== 'common')
      parts.push(`    "rarity": ${JSON.stringify(a.rarity)},`);
    // §38c — the branch-killer capability fields, emitted only when present.
    // Optional with no schema default, so an absent field re-parses to absent
    // — the file diff stays exactly the archetypes that declare one.
    if (a.movementBehavior !== undefined)
      parts.push(`    "movementBehavior": ${JSON.stringify(a.movementBehavior)},`);
    if (a.retargetOnLosLoss !== undefined)
      parts.push(`    "retargetOnLosLoss": ${JSON.stringify(a.retargetOnLosLoss)},`);
    // §83b — the status blocklist (susceptibility's complement), emitted only
    // when declared, so the file diff stays exactly the archetypes carrying an
    // immunity (today: the healer's panic line). The editor UI landed at 83f2.
    if (a.statusImmunities !== undefined)
      parts.push(`    "statusImmunities": ${JSON.stringify(a.statusImmunities)},`);
    parts.push(`    "baseStats": {`);
    parts.push(...statLines(a.baseStats, STAT_ORDER));
    parts.push(`    },`);
    parts.push(`    "growthRates": {`);
    parts.push(...statLines(a.growthRates, GROWTH_KEYS));
    parts.push(`    }`);
    parts.push(`  }${tail}`);
  });
  parts.push('}');
  return parts.join('\n');
}
