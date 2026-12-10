/**
 * Unit editor (I4 · §30d · §38e). Standalone Vite page — visit
 * http://localhost:5173/tools/archetype-editor/ after `npm run dev`. Not in
 * the production build (no rollupOptions.input entry).
 *
 * Edits `config/units.json` — the whole §38 `UnitDef` catalog: the COMBATANT
 * archetypes (glyph, abilities, targeting, `draftable`, the 11-stat `baseStats`,
 * the parallel `growthRates`) AND the NEUTRAL entries (walls / half-cover /
 * future rubble — a glyph, a flat `hp` pool, `blocksLineOfSight`, and the
 * `statusSusceptibility` allow-filter). The tool gives us what the copy-paste
 * loop didn't:
 *
 *  1. **Live schema validation.** Every edit re-runs the SAME per-entry
 *     `UnitDefSchema` the game boots on (imported from `src/config/units.ts`) —
 *     a `z.union` of the combatant + neutral shapes — so "is this valid?" can't
 *     drift from the game's load-time parse. Save is disabled while invalid.
 *     (Validates PER ENTRY rather than the whole-config `z.record`, which would
 *     silently strip a new, not-yet-referenced key.)
 *  2. **Live derived-stat preview** (combatants) via the REAL game functions
 *     (`deriveStats`, `resolveCadenceTicks`, `scaleStats`,
 *     `scalingStatValue`), so the numbers are correct for ANY archetype,
 *     including a freshly-created one.
 *  3. **Save to disk** via the dev-only `/__save-config` endpoint. Copy / Download
 *     stay as offline fallbacks.
 *
 *  §38e — the KEYSTONE payoff. Pre-§38 an archetype was a CLOSED typed vocabulary,
 *  so creating one needed code edits the tool couldn't perform (the `Archetype`
 *  union, the `UnitDefsSchema` key, a `glyphs.ts` glyph) — the old "Wire-up" panel
 *  emitted those edits to paste. §38c relaxed the union to an open catalog id and
 *  §38e-1 made unit glyphs catalog-derived, so creating a unit is now **pure
 *  DATA, no code edit**: the Wire-up panel is GONE, replaced by a Font-atlas
 *  budget indicator (the one real limit left — the atlas grid caps the glyph
 *  count). "+ New" clones the active entry (combatant or neutral); Save writes the
 *  file; a reload spawns + renders it.
 *
 * Schema-driven where it counts: the base-stat fields enumerate from
 * `STAT_LABELS` and the growth fields from `GROWTH_KEYS` (power has none),
 * the ability/targeting choices from the live registries, and the
 * status-susceptibility choices from `STATUS_DEFS`, so a future stat / ability /
 * status surfaces here with no edit.
 */

import '../../src/fonts.css';
import './editor.css';
import {
  CombatantUnitDefSchema,
  GROWTH_KEYS,
  RARITY_TIERS,
  UnitDefSchema,
  isNeutralUnitDef,
  isNeutralAura,
  isUnitChild,
  type CombatantUnitDef,
  type GrowthRates,
  type NeutralUnitDef,
  type UnitDef,
} from '../../src/config/units';
import type { UnitStats } from '../../src/sim/Unit';
import { abilityDetailParts } from '../../src/ui/abilityDetail';
import { STAT_LABELS } from '../../src/ui/statLabels';
import { knownTargetingIds } from '../../src/sim/targetingStrategies';
import { ABILITY_DEFS, abilityDef, damageOpOf, healOpOf } from '../../src/config/abilities';
import { STATUS_DEFS } from '../../src/config/statuses';
import { STATS } from '../../src/config/stats';
import { ticksToSeconds } from '../../src/config';
import { critChanceFor, deriveStats } from '../../src/sim/stats';
import { scalingStatValue } from '../../src/sim/effects/resolveScalars';
import { isPassive } from '../../src/sim/effects/schema';
import { resolveCadenceTicks } from '../../src/sim/effects/timeline';
import { scaleStats } from '../../src/sim/leveling';
import { atlasCellsFor, ATLAS_CELL_BUDGET } from '../../src/render/glyphs';
import { FONT_STACK } from '../../src/render/fontSubset';
import { formatArchetypesJson } from './format';
import { canParent, editorCatalog, mergedCatalog, toChild, type EditorCatalog } from './working';

// Keys are open (a new unit can be created), so the working set is a plain record
// keyed by string, validated per-entry against `UnitDefSchema` (the union).
type ArchetypeKey = string;
type StatKind = 'base' | 'growth';

/** A new unit's key must be a clean snake_case identifier (matches every existing
 *  key + a valid catalog id). */
const KEY_PATTERN = /^[a-z][a-z0-9_]*$/;

const STAT_ORDER = Object.keys(STAT_LABELS) as (keyof UnitStats)[];
// The ability catalog's ids, in `config/abilities.json`'s order.
const ABILITY_IDS = Object.keys(ABILITY_DEFS);
const TARGETING_IDS = knownTargetingIds();
// §38e — the statuses a neutral can opt into for its `statusSusceptibility`
// allow-filter, straight off the live registry so a new status surfaces here.
const STATUS_IDS = Object.keys(STATUS_DEFS);

/** Short label for a damage/heal op's scaling stat (the per-ability output hint —
 *  derived from the op, not a per-archetype map, so a new archetype Just Works). */
const SCALING_LABEL: Record<string, string> = {
  strength: 'STR',
  ranged: 'RNG',
  magic: 'MAG',
  none: 'flat',
};

// ---- State ----
// `working` is a deep, mutable clone of the committed catalog; the form mutates
// it, the schema validates it, the formatter emits it. "Revert all" builds it
// again from the committed file (`editorCatalog`). §38e: the working set is the
// FULL catalog (combatants + neutrals), keyed by string, so neutrals are editable
// too — the old combatant-only `UNIT_DEFS` clone + verbatim NEUTRAL_DEFS re-attach
// on Save is gone.
//
// A child (`extends`) is kept as the file holds it, its own keys alone
// (`working.ts`), so Save writes only what differs. `view` is every record
// whole, each child resolved over its parent: the form, the previews and the
// atlas read it, and every edit goes to `working` through `setField` and
// `setStat`, then `remerge` rebuilds `view`.
let working: EditorCatalog = editorCatalog();
let view: Record<string, UnitDef> = {};
let mergeErrors: string[] = [];
remerge();
let activeKey: ArchetypeKey = Object.keys(working)[0]!;
let previewLevel = 1;
let lastValid = true;

// ---- DOM ----
const editorRoot = mustQuery<HTMLElement>('#editor-root');
const tabsEl = mustQuery<HTMLDivElement>('#tabs');
const newBtn = mustQuery<HTMLButtonElement>('#new-btn');
const deleteBtn = mustQuery<HTMLButtonElement>('#delete-btn');
const kindBadgeEl = mustQuery<HTMLSpanElement>('#kind-badge');
const glyphEl = mustQuery<HTMLInputElement>('#glyph');
const glyphPreviewEl = mustQuery<HTMLSpanElement>('#glyph-preview');
const glyphCodeEl = mustQuery<HTMLSpanElement>('#glyph-code');
// The glyph previews draw from the game's own faces (src/fonts.css), so a
// drawn glyph shows as the game shows it.
editorRoot.style.setProperty('--font-glyphs', `${FONT_STACK}, ui-monospace, monospace`);
// §61g — the player-facing display name (required on every combatant).
const displayNameEl = mustQuery<HTMLInputElement>('#display-name');
// The optional line of flavour; empty removes it.
const descriptionEl = mustQuery<HTMLInputElement>('#description');
const draftableEl = mustQuery<HTMLInputElement>('#draftable');
// §61b — options enumerate from RARITY_TIERS (the schema-driven discipline), so
// a future tier surfaces here with no edit.
const rarityEl = mustQuery<HTMLSelectElement>('#rarity');
for (const tier of RARITY_TIERS) {
  const opt = document.createElement('option');
  opt.value = tier;
  opt.textContent = tier;
  rarityEl.appendChild(opt);
}
// The parent a child extends: none, or a combatant that is not itself a child.
const parentEl = mustQuery<HTMLSelectElement>('#parent');
const abilitiesEl = mustQuery<HTMLDivElement>('#abilities');
const targetingEl = mustQuery<HTMLDivElement>('#targeting');
// §38e — neutral-only controls.
const neutralHpEl = mustQuery<HTMLInputElement>('#neutral-hp');
const neutralLosEl = mustQuery<HTMLInputElement>('#neutral-los');
const neutralAurasEl = mustQuery<HTMLDivElement>('#neutral-auras');
const restrictSusEl = mustQuery<HTMLInputElement>('#restrict-sus');
const susceptibilityEl = mustQuery<HTMLDivElement>('#susceptibility');
const immunitiesEl = mustQuery<HTMLDivElement>('#immunities');
const baseStatsEl = mustQuery<HTMLDivElement>('#base-stats');
const growthRatesEl = mustQuery<HTMLDivElement>('#growth-rates');
const previewEl = mustQuery<HTMLDListElement>('#preview');
const atlasEl = mustQuery<HTMLParagraphElement>('#atlas');
const validationEl = mustQuery<HTMLUListElement>('#validation');
const exportEl = mustQuery<HTMLTextAreaElement>('#export');
const previewLevelEl = mustQuery<HTMLInputElement>('#preview-level');
const saveBtn = mustQuery<HTMLButtonElement>('#save-btn');
const revertBtn = mustQuery<HTMLButtonElement>('#revert-btn');
const saveStatusEl = mustQuery<HTMLParagraphElement>('#save-status');
const copyBtn = mustQuery<HTMLButtonElement>('#copy-btn');
const downloadBtn = mustQuery<HTMLButtonElement>('#download-btn');

const baseInputs = new Map<keyof UnitStats, HTMLInputElement>();
const growthInputs = new Map<keyof GrowthRates, HTMLInputElement>();
const abilityChecks = new Map<string, HTMLInputElement>();
const targetingRadios = new Map<string, HTMLInputElement>();
const susChecks = new Map<string, HTMLInputElement>();
/** A neutral's aura checkboxes: the abilities the catalog lets a neutral carry. */
const neutralAuraChecks = new Map<string, HTMLInputElement>();
const immChecks = new Map<string, HTMLInputElement>();
// The form block of each key a child may give, and of each stat (keyed
// `baseStats.<stat>` / `growthRates.<stat>`), marked inherited or the child's
// own by `markInherited`.
const fieldBlocks = new Map<string, HTMLElement>();
const statBlocks = new Map<string, HTMLElement>();

// ---- Narrowing helpers ----
// The combatant-only handlers are wired to controls only shown in combatant mode
// (and the neutral ones vice versa), so in practice these never throw — they're
// the TS narrow over the `UnitDef` union. They read the merged `view`; a write
// goes through `setField` or `setStat`.
function activeCombatant(): CombatantUnitDef {
  const a = view[activeKey];
  if (a === undefined || isNeutralUnitDef(a)) throw new Error(`archetype-editor: "${activeKey}" is neutral`);
  return a;
}
function activeNeutral(): NeutralUnitDef {
  const a = working[activeKey];
  if (a === undefined || isUnitChild(a) || !isNeutralUnitDef(a)) {
    throw new Error(`archetype-editor: "${activeKey}" is a combatant`);
  }
  return a;
}
/** The active unit, whole: its `view` record, or for a child that cannot
 *  resolve mid-edit, its parent's (the form shows something; validation
 *  names the fault). */
function activeView(): UnitDef {
  const a = view[activeKey];
  if (a !== undefined) return a;
  const own = working[activeKey];
  const parent = own !== undefined && isUnitChild(own) ? view[own.extends] : undefined;
  return parent ?? Object.values(view)[0]!;
}
/** Whether the active unit is a child. */
function activeIsChild(): boolean {
  return isUnitChild(working[activeKey]);
}

// ---- Writes ----
/** Rebuilds `view` from `working`. */
function remerge(): void {
  const merged = mergedCatalog(working);
  view = merged.view;
  mergeErrors = merged.errors;
}
/** Writes one key of the active unit's record, its own key for a child;
 *  `undefined` deletes it, which for a child inherits the parent's again. */
function setField(field: string, value: unknown): void {
  const record = working[activeKey] as Record<string, unknown>;
  if (value === undefined) delete record[field];
  else record[field] = value;
  remerge();
}
/** Writes one stat; for a child, into its partial block, and `undefined`
 *  clears it back to the parent's (an emptied block is dropped). */
function setStat(block: 'baseStats' | 'growthRates', stat: string, value: number | undefined): void {
  const record = working[activeKey] as unknown as Record<string, Record<string, number> | undefined>;
  if (activeIsChild()) {
    const own = { ...(record[block] ?? {}) };
    if (value === undefined) delete own[stat];
    else own[stat] = value;
    if (Object.keys(own).length > 0) record[block] = own;
    else delete record[block];
  } else if (value !== undefined) {
    record[block]![stat] = value;
  }
  remerge();
}

// ---- Build (structure is constant; values sync per unit) ----
buildTabs();
buildStatInputs();
buildAbilityChecks();
buildNeutralAuraChecks();
buildTargetingRadios();
buildSusceptibilityChecks();
buildImmunityChecks();
buildResetButtons();
attachIdentity();
attachPreviewControls();
attachButtons();
selectArchetype(activeKey);

function buildTabs(): void {
  tabsEl.innerHTML = '';
  for (const key of Object.keys(working) as ArchetypeKey[]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tab';
    btn.dataset.key = key;
    btn.addEventListener('click', () => selectArchetype(key));
    tabsEl.appendChild(btn);
  }
}

function buildStatInputs(): void {
  baseStatsEl.innerHTML = '';
  growthRatesEl.innerHTML = '';
  for (const key of STAT_ORDER) baseInputs.set(key, makeStatField(baseStatsEl, key, 'base'));
  for (const key of GROWTH_KEYS) growthInputs.set(key, makeStatField(growthRatesEl, key, 'growth'));
}

function makeStatField(
  parent: HTMLElement,
  key: keyof UnitStats,
  kind: StatKind,
): HTMLInputElement {
  const wrap = document.createElement('label');
  wrap.className = 'stat-field';
  const name = document.createElement('span');
  name.className = 'stat-name';
  name.textContent = STAT_LABELS[key];
  name.title = key;
  const input = document.createElement('input');
  input.type = 'number';
  if (kind === 'base') {
    input.step = '1';
    // mobility is the lone signed stat (negative = slower than baseline).
    input.min = key === 'mobility' ? '-99' : '0';
    input.max = '99';
  } else {
    input.step = '0.05';
    input.min = '0';
    input.max = '1';
  }
  input.addEventListener('input', () => onStatInput(key, kind, input));
  wrap.appendChild(name);
  wrap.appendChild(input);
  parent.appendChild(wrap);
  return input;
}

function buildAbilityChecks(): void {
  abilitiesEl.innerHTML = '';
  for (const id of ABILITY_IDS) {
    const label = document.createElement('label');
    label.className = 'inline';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = id;
    cb.addEventListener('change', onAbilityChange);
    label.appendChild(cb);
    // Yb QoL: show the config display name; keep the raw id as the hover title
    // for disambiguation (mirrors the stat rows' `name.title = key`).
    label.append(` ${abilityDef(id).name}`);
    label.title = id;
    abilitiesEl.appendChild(label);
    abilityChecks.set(id, cb);
  }
}

/** One checkbox per ability a neutral may carry (`isNeutralAura`, the
 *  catalog's own rule), so the editor can't offer one the schema refuses. */
function buildNeutralAuraChecks(): void {
  neutralAurasEl.innerHTML = '';
  for (const id of ABILITY_IDS.filter(isNeutralAura)) {
    const label = document.createElement('label');
    label.className = 'inline';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = id;
    cb.addEventListener('change', () => {
      const ids = [...neutralAuraChecks].filter(([, box]) => box.checked).map(([key]) => key);
      const a = activeNeutral();
      if (ids.length > 0) a.abilities = ids;
      else delete a.abilities;
      refreshDerived();
    });
    label.appendChild(cb);
    label.append(` ${abilityDef(id).name}`);
    label.title = id;
    neutralAurasEl.appendChild(label);
    neutralAuraChecks.set(id, cb);
  }
}

function buildTargetingRadios(): void {
  targetingEl.innerHTML = '';
  for (const id of TARGETING_IDS) {
    const label = document.createElement('label');
    label.className = 'inline';
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'targeting';
    radio.value = id;
    radio.addEventListener('change', () => {
      if (!radio.checked) return;
      setField('targeting', id);
      markInherited();
      refreshDerived();
    });
    label.appendChild(radio);
    label.append(` ${id}`);
    targetingEl.appendChild(label);
    targetingRadios.set(id, radio);
  }
}

// §38e — the neutral `statusSusceptibility` allow-filter: one checkbox per known
// status id. Only consulted when the "Restrict statuses" toggle is on (absent ⇒
// susceptible to all — the schema default a combatant relies on).
function buildSusceptibilityChecks(): void {
  susceptibilityEl.innerHTML = '';
  for (const id of STATUS_IDS) {
    const label = document.createElement('label');
    label.className = 'inline';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = id;
    cb.addEventListener('change', onSusceptibilityChange);
    label.appendChild(cb);
    label.append(` ${id}`);
    susceptibilityEl.appendChild(label);
    susChecks.set(id, cb);
  }
}

/** The glyph field's text as a glyph: one character, or `U+` and a code
 *  point's hex, the way to enter a drawn glyph that no keyboard types. Null
 *  for anything else. */
function glyphFromField(text: string): string | null {
  const hex = /^U\+([0-9A-Fa-f]{4,6})$/.exec(text.trim());
  if (hex) {
    const cp = parseInt(hex[1]!, 16);
    return cp <= 0x10ffff ? String.fromCodePoint(cp) : null;
  }
  return [...text].length === 1 ? text : null;
}

/** The large preview beside the field, in the game's faces, and its code point. */
function refreshGlyphPreview(): void {
  const glyph = activeView().glyph;
  glyphPreviewEl.textContent = glyph;
  glyphCodeEl.textContent = [...glyph]
    .map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
    .join(' ');
}

function attachIdentity(): void {
  // Glyph is shared by both shapes (a common union field), so no narrow needed.
  // A `U+` code point being typed waits for the field's change to land.
  glyphEl.addEventListener('input', () => {
    const glyph = glyphFromField(glyphEl.value);
    if (glyph === null && /^U\+/i.test(glyphEl.value.trim())) return;
    setField('glyph', glyph ?? glyphEl.value);
    refreshGlyphPreview();
    refreshTabs();
    markInherited();
    refreshDerived();
  });
  glyphEl.addEventListener('change', () => {
    const glyph = glyphFromField(glyphEl.value);
    setField('glyph', glyph ?? glyphEl.value);
    if (glyph !== null) glyphEl.value = glyph;
    refreshGlyphPreview();
    refreshTabs();
    markInherited();
    refreshDerived();
  });
  draftableEl.addEventListener('change', () => {
    setField('draftable', draftableEl.checked);
    markInherited();
    refreshDerived();
  });
  rarityEl.addEventListener('change', () => {
    setField('rarity', rarityEl.value as CombatantUnitDef['rarity']);
    markInherited();
    refreshDerived();
  });
  displayNameEl.addEventListener('input', () => {
    setField('name', displayNameEl.value);
    refreshDerived(); // an empty name fails the schema → validation surfaces it
  });
  descriptionEl.addEventListener('input', () => {
    setField('description', descriptionEl.value.trim() === '' ? undefined : descriptionEl.value);
    markInherited();
    refreshDerived();
  });
  parentEl.addEventListener('change', () => {
    reparent(parentEl.value);
  });
  // ── Neutral fields ──────────────────────────────────────────────────────────
  neutralHpEl.addEventListener('input', () => {
    const n = Number.parseInt(neutralHpEl.value, 10);
    activeNeutral().hp = Number.isFinite(n) && n >= 1 ? n : 1;
    refreshDerived();
  });
  neutralLosEl.addEventListener('change', () => {
    activeNeutral().blocksLineOfSight = neutralLosEl.checked;
    refreshDerived();
  });
  restrictSusEl.addEventListener('change', () => {
    const a = activeNeutral();
    if (restrictSusEl.checked) a.statusSusceptibility = currentCheckedSusceptibility();
    else delete a.statusSusceptibility;
    editorRoot.classList.toggle('sus-restricted', restrictSusEl.checked);
    refreshDerived();
  });
}

function attachPreviewControls(): void {
  previewLevelEl.addEventListener('input', () => {
    const n = Number.parseInt(previewLevelEl.value, 10);
    previewLevel = Number.isFinite(n) && n >= 1 ? n : 1;
    refreshPreview();
  });
}

function attachButtons(): void {
  newBtn.addEventListener('click', createArchetype);
  deleteBtn.addEventListener('click', deleteArchetype);
  saveBtn.addEventListener('click', () => void save());
  revertBtn.addEventListener('click', revert);
  copyBtn.addEventListener('click', () => {
    void navigator.clipboard.writeText(exportEl.value);
    flash(copyBtn, 'Copied!');
  });
  downloadBtn.addEventListener('click', () => {
    const blob = new Blob([`${exportEl.value}\n`], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'units.json';
    a.click();
    URL.revokeObjectURL(url);
  });
}

// ---- Edit handlers ----
function onStatInput(key: keyof UnitStats, kind: StatKind, input: HTMLInputElement): void {
  const raw = input.value.trim();
  const num = kind === 'base' ? Number.parseInt(raw, 10) : Number.parseFloat(raw);
  const value = Number.isFinite(num) ? num : 0;
  // A growth field exists only for a `GROWTH_KEYS` stat (`buildStatInputs`).
  setStat(kind === 'base' ? 'baseStats' : 'growthRates', key, value);
  markInherited();
  refreshDerived();
}

function onAbilityChange(): void {
  // Rebuilt in the catalog's order, deterministic. Order matters only for a
  // tie between two abilities' proposals, which no unit has.
  setField('abilities', ABILITY_IDS.filter((id) => abilityChecks.get(id)!.checked));
  markInherited();
  refreshDerived();
}

function onSusceptibilityChange(): void {
  // Only meaningful while restricting (the checkboxes are hidden otherwise). Store
  // in registry order — deterministic + matches the hand-authored file.
  if (!restrictSusEl.checked) return;
  activeNeutral().statusSusceptibility = currentCheckedSusceptibility();
  refreshDerived();
}

/** The ticked susceptibility ids, in `STATUS_DEFS` order. */
function currentCheckedSusceptibility(): string[] {
  return STATUS_IDS.filter((id) => susChecks.get(id)!.checked);
}

// §83f2 — the `statusImmunities` BLOCKLIST (the susceptibility allow-filter's
// complement, §83b): one checkbox per known status, on BOTH arms (the schema
// carries the field on each). Nothing ticked ⇒ the key is OMITTED (the file
// convention — never an empty array), so an untouched archetype's Save stays
// a no-op diff.
function buildImmunityChecks(): void {
  immunitiesEl.innerHTML = '';
  for (const id of STATUS_IDS) {
    const label = document.createElement('label');
    label.className = 'inline';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.value = id;
    cb.addEventListener('change', onImmunityChange);
    label.appendChild(cb);
    label.append(` ${id}`);
    immunitiesEl.appendChild(label);
    immChecks.set(id, cb);
  }
}

function onImmunityChange(): void {
  // Registry order — deterministic + matches the hand-authored healer line.
  const picked = STATUS_IDS.filter((id) => immChecks.get(id)!.checked);
  setField('statusImmunities', picked.length > 0 ? picked : undefined);
  markInherited();
  refreshDerived();
}

// ---- A child: its parent, its inherited fields, their resets ----
/** A reset (↺) on each block a child may give, shown on its own keys: it
 *  deletes the key, so the parent's value shows again. */
function buildResetButtons(): void {
  const blocks: [string, HTMLElement | null][] = [
    ['glyph', glyphEl.closest('label')],
    ['draftable', draftableEl.closest('label')],
    ['rarity', rarityEl.closest('label')],
    ['description', descriptionEl.closest('.field-row')],
    ['abilities', abilitiesEl.closest('.field-row')],
    ['targeting', targetingEl.closest('.field-row')],
    ['statusImmunities', immunitiesEl.closest('.field-row')],
  ];
  for (const [field, el] of blocks) {
    if (el === null) throw new Error(`archetype-editor: no form block for "${field}"`);
    fieldBlocks.set(field, el);
    addReset(el, () => setField(field, undefined));
  }
  const stats: ['baseStats' | 'growthRates', Map<string, HTMLInputElement>][] = [
    ['baseStats', baseInputs],
    ['growthRates', growthInputs],
  ];
  for (const [block, inputs] of stats) {
    for (const [stat, input] of inputs) {
      const el = input.closest('label');
      if (el === null) throw new Error(`archetype-editor: no form block for "${block}.${stat}"`);
      statBlocks.set(`${block}.${stat}`, el);
      addReset(el, () => setStat(block, stat, undefined));
    }
  }
}

function addReset(block: HTMLElement, clear: () => void): void {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'reset-btn';
  btn.textContent = '↺';
  btn.title = "Inherit the parent's value";
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    clear();
    syncForm();
    refreshTabs();
    refreshDerived();
  });
  block.appendChild(btn);
}

/** For a child, each block it gives marked `own` (its reset shown) and each
 *  it inherits marked `inherited` (muted); for any other unit, neither. */
function markInherited(): void {
  const own = working[activeKey];
  const child = own !== undefined && isUnitChild(own);
  const record = (own ?? {}) as Record<string, unknown>;
  editorRoot.classList.toggle('is-child', child);
  for (const [field, el] of fieldBlocks) {
    const given = child && record[field] !== undefined;
    el.classList.toggle('inherited', child && !given);
    el.classList.toggle('own', given);
  }
  for (const [path, el] of statBlocks) {
    const [block, stat] = path.split('.') as [string, string];
    const given = child && (record[block] as Record<string, number> | undefined)?.[stat] !== undefined;
    el.classList.toggle('inherited', child && !given);
    el.classList.toggle('own', given);
  }
}

/** The parent select's options: none, and every combatant that is not a
 *  child, the active unit aside. A unit another extends cannot become a
 *  child itself, one level only, so its select is disabled. */
function refreshParentOptions(): void {
  const own = working[activeKey];
  const extended = Object.values(working).some((r) => isUnitChild(r) && r.extends === activeKey);
  parentEl.innerHTML = '';
  parentEl.add(new Option('— none —', ''));
  for (const id of Object.keys(working)) {
    if (id !== activeKey && canParent(working, id)) parentEl.add(new Option(id, id));
  }
  parentEl.value = own !== undefined && isUnitChild(own) ? own.extends : '';
  parentEl.disabled = extended;
  parentEl.title = extended ? 'Other units extend this one, so it cannot extend another.' : '';
}

/** Makes the active unit a child of `parentId`, keeping only what differs
 *  from the parent, or with '' makes a child whole again, as it stands. */
function reparent(parentId: string): void {
  const whole = activeCombatant();
  if (parentId === '') {
    working[activeKey] = structuredClone(whole);
  } else {
    const parent = view[parentId];
    if (parent === undefined || isNeutralUnitDef(parent)) return;
    working[activeKey] = toChild(whole, parentId, parent);
  }
  remerge();
  buildTabs();
  selectArchetype(activeKey);
}

// ---- Refresh ----
function selectArchetype(key: ArchetypeKey): void {
  activeKey = key;
  syncForm();
  refreshTabs();
  refreshDerived();
}

/** Push `working[activeKey]` into every form control + toggle the kind-scoped
 *  sections (combatant stats/abilities vs neutral hp/LOS/susceptibility). */
function syncForm(): void {
  const a = activeView();
  glyphEl.value = a.glyph;
  refreshGlyphPreview();
  // §83f2 — immunities are a shared field: sync before the arm split below.
  for (const [id, cb] of immChecks) cb.checked = a.statusImmunities?.includes(id) ?? false;
  const neutral = isNeutralUnitDef(a);
  editorRoot.classList.toggle('kind-neutral', neutral);
  editorRoot.classList.toggle('kind-combatant', !neutral);
  const own = working[activeKey];
  kindBadgeEl.textContent = neutral
    ? '(neutral)'
    : own !== undefined && isUnitChild(own)
      ? `(reskin of ${own.extends})`
      : '(combatant)';
  refreshParentOptions();
  markInherited();

  if (neutral) {
    neutralHpEl.value = String(a.hp);
    neutralLosEl.checked = a.blocksLineOfSight;
    const restrict = a.statusSusceptibility !== undefined;
    restrictSusEl.checked = restrict;
    editorRoot.classList.toggle('sus-restricted', restrict);
    for (const [id, cb] of susChecks) cb.checked = restrict && a.statusSusceptibility!.includes(id);
    for (const [id, cb] of neutralAuraChecks) cb.checked = (a.abilities ?? []).includes(id);
    return;
  }

  editorRoot.classList.remove('sus-restricted');
  displayNameEl.value = a.name;
  descriptionEl.value = a.description ?? '';
  draftableEl.checked = a.draftable;
  rarityEl.value = a.rarity ?? 'common';
  for (const key of STAT_ORDER) baseInputs.get(key)!.value = String(a.baseStats[key]);
  for (const key of GROWTH_KEYS) growthInputs.get(key)!.value = String(a.growthRates[key]);
  for (const [id, cb] of abilityChecks) cb.checked = a.abilities.includes(id);
  for (const [id, radio] of targetingRadios) radio.checked = a.targeting === id;
}

function refreshTabs(): void {
  for (const btn of Array.from(tabsEl.children) as HTMLButtonElement[]) {
    const key = btn.dataset.key as ArchetypeKey;
    btn.textContent = `${view[key]?.glyph ?? '?'}  ${key}`;
    btn.classList.toggle('active', key === activeKey);
  }
  deleteBtn.disabled = Object.keys(working).length <= 1; // never delete the last
}

function refreshDerived(): void {
  refreshValidation();
  refreshAtlas();
  refreshExport();
  refreshPreview();
}

function refreshValidation(): void {
  // Validate PER ENTRY against `UnitDefSchema` (the combatant|neutral union). The
  // whole-config `UnitDefsSchema` is a `z.record` that would silently STRIP an
  // entry that fails structural checks, so we parse each entry and path the issues
  // by key, plus guard the key naming the formatter / Save will write verbatim.
  validationEl.innerHTML = '';
  // A child that cannot resolve (its parent gone, its name emptied) is named
  // by the merge; one that resolves is checked whole, as the game parses it.
  const issues: string[] = [...mergeErrors];
  for (const [key, a] of Object.entries(working)) {
    if (!KEY_PATTERN.test(key)) {
      issues.push(`${key}: key must be snake_case (a–z, 0–9, _, starting with a letter)`);
    }
    const whole = view[key];
    if (isUnitChild(a) && whole === undefined) continue;
    const result = isUnitChild(a) ? CombatantUnitDefSchema.safeParse(whole) : UnitDefSchema.safeParse(a);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push(`${key}.${issue.path.join('.') || '(root)'}: ${issue.message}`);
      }
    }
  }
  // §38e — an over-budget atlas would crash the FontAtlas build on the next
  // reload (unit glyphs are catalog-derived now), so it BLOCKS Save.
  const cells = atlasCellsFor(Object.values(view).map((d) => d.glyph));
  if (cells > ATLAS_CELL_BUDGET) {
    issues.push(
      `font atlas: ${cells}/${ATLAS_CELL_BUDGET} cells — over budget; reuse a glyph or grow the FontAtlas grid before saving.`,
    );
  }
  lastValid = issues.length === 0;
  if (lastValid) addValidation('ok', 'Valid — matches the game schema. Safe to save.');
  else for (const i of issues) addValidation('error', i);
  saveBtn.disabled = !lastValid;
}

/** §38e — the Font-atlas budget indicator that replaced the closed-union wire-up
 *  panel: how many atlas cells the working catalog's glyphs occupy, plus a
 *  duplicate-glyph nudge (two units sharing a glyph render identically). */
function refreshAtlas(): void {
  const glyphs = Object.values(view).map((d) => d.glyph);
  const cells = atlasCellsFor(glyphs);
  const over = cells > ATLAS_CELL_BUDGET;

  const activeGlyph = activeView().glyph;
  const sharedBy = Object.entries(view)
    .filter(([, d]) => d.glyph === activeGlyph)
    .map(([k]) => k);
  const dup = sharedBy.length > 1 ? ` · glyph "${activeGlyph}" shared by ${sharedBy.join(', ')}` : '';

  atlasEl.textContent =
    `${cells} / ${ATLAS_CELL_BUDGET} atlas cells used` +
    (over ? ' — OVER budget; Save blocked until a glyph is freed.' : '') +
    (over ? '' : dup);
  atlasEl.className = over ? 'hint err' : 'hint';
}

function refreshExport(): void {
  // §38e — `working` is the FULL catalog now (combatants + neutrals in file key
  // order), so the formatter emits the whole `units.json` directly — no verbatim
  // NEUTRAL_DEFS re-attach.
  exportEl.value = formatArchetypesJson(working);
}

function refreshPreview(): void {
  const a = activeView();
  previewEl.innerHTML = '';

  // §38e — a NEUTRAL has no stats/abilities to derive; show its intrinsic fields.
  if (isNeutralUnitDef(a)) {
    addPreview('Kind', 'neutral (wall / cover / rubble)');
    addPreview('HP', String(a.hp));
    addPreview('Blocks line of sight', a.blocksLineOfSight ? 'yes' : 'no');
    addPreview(
      'Susceptible to',
      a.statusSusceptibility === undefined
        ? 'all statuses (no restriction)'
        : a.statusSusceptibility.length
          ? a.statusSusceptibility.join(', ')
          : 'nothing (immune)',
    );
    addPreview('Immune to', a.statusImmunities?.join(', ') ?? 'nothing');
    return;
  }

  const base = a.baseStats as UnitStats;
  const stats: UnitStats =
    previewLevel <= 1 ? { ...base } : scaleStats(base, a.growthRates, previewLevel - 1);
  const hasAbilities = a.abilities.length > 0;
  const range = hasAbilities
    ? Math.max(...a.abilities.map((id) => abilityDef(id).rangeCells))
    : 0;
  const derived = deriveStats(stats, range);

  addPreview('Stats @ Lv ' + previewLevel, STAT_ORDER.map((k) => `${STAT_LABELS[k]} ${stats[k]}`).join('  '));
  addPreview('Max HP', String(derived.maxHp));
  addPreview('Range', hasAbilities ? String(range) : '— (no ability)');
  addPreview('Move cadence', cadence(derived.moveCooldownTicks));
  // I6 — combat profile is PER-ABILITY (might / critBase + the critable
  // gate), computed by the REAL game helpers. Reads the
  // output stat off the op's `scaling` (the post-Y source of truth) instead of a
  // per-archetype switch, so the numbers are correct for any archetype, new ones
  // included.
  for (const id of a.abilities) addPreview(`Ability · ${id}`, abilityOutputLine(id, stats));
  // §83f2 — the blocklist reads beside the kit (the healer's "panic" identity line).
  addPreview('Immune to', a.statusImmunities?.join(', ') ?? 'nothing');
}

/** The per-ability preview line: the resolved output (damage/heal via the op's
 *  own scaling), crit, and any status rider — robust for any archetype. A passive
 *  reads as the card's detail does and has no cadence. */
function abilityOutputLine(id: string, stats: UnitStats): string {
  const def = abilityDef(id);
  if (isPassive(def)) return `passive · ${abilityDetailParts(id, stats).join(' · ')}`;
  const kinds = def.effects.map((e) => e.op.kind);

  // A self-target reposition (the dash): no damage; flat motion + cooldown
  // (the motion window is the timeline's authored seconds).
  if (def.target.kind === 'self' && kinds.includes('move')) {
    const motionSeconds = def.timeline.reduce((s, p) => s + (p.seconds === 'fill' ? 0 : p.seconds), 0);
    return `leap ${def.rangeCells} · ${motionSeconds}s motion · cd ${def.cooldownSeconds}s`;
  }

  // The sim's cadence, which honours `speedScaled` (a flat cooldown ignores speed).
  const ticks = resolveCadenceTicks(def, stats.speed);
  const damageOp = damageOpOf(id);
  const op = damageOp ?? healOpOf(id);

  let head: string;
  if (op) {
    const scaleVal = scalingStatValue(op.scaling, stats);
    const effect = damageOp ? 'dmg' : 'heal';
    head = `${op.might + scaleVal} ${effect} (${op.might} + ${scaleVal} ${SCALING_LABEL[op.scaling] ?? op.scaling})`;
  } else {
    // No top-level damage/heal (chain / summon / pure applyStatus): name the verb.
    head = kinds.includes('chain') ? 'chain' : kinds.includes('summon') ? 'summon' : kinds.join('+');
  }

  const statusIds = def.effects.flatMap((e) => (e.op.kind === 'applyStatus' ? [e.op.statusId] : []));
  const range = def.target.kind === 'board' ? 'whole board' : `rng ${def.rangeCells}`;
  const parts = [`${head} · ${range} · ${cadence(ticks)}`];
  if (damageOp) {
    if (damageOp.critable) parts.push(`crit ${pct(critChanceFor(damageOp.critBase, stats.luck))} (×${STATS.critMult})`);
  }
  if (statusIds.length) parts.push(`applies ${statusIds.join('/')}`);
  for (const e of def.effects) if (e.op.kind === 'lifesteal') parts.push(`drains ${pct(e.op.fraction)}`);
  return parts.join(' · ');
}

// ---- Save / revert ----
async function save(): Promise<void> {
  if (!lastValid) return;
  saveStatusEl.textContent = 'Saving…';
  saveStatusEl.className = 'hint';
  try {
    const res = await fetch('/__save-config', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ file: 'units.json', content: exportEl.value }),
    });
    const data: { ok?: boolean; error?: string } = await res.json().catch(() => ({}));
    if (res.ok && data.ok) {
      saveStatusEl.textContent =
        `Saved to config/units.json at ${new Date().toLocaleTimeString()}. ` +
        `An open game tab hot-reloads the new values.`;
      saveStatusEl.className = 'hint ok';
    } else {
      saveStatusEl.textContent = `Save failed: ${data.error ?? res.statusText}`;
      saveStatusEl.className = 'hint err';
    }
  } catch (err) {
    saveStatusEl.textContent = `Save failed: ${String(err)} — is the dev server running?`;
    saveStatusEl.className = 'hint err';
  }
}

function revert(): void {
  working = editorCatalog();
  remerge();
  // The key set may have changed (a created / deleted unit) — rebuild the tabs
  // and re-anchor `activeKey` if it no longer exists.
  if (!(activeKey in working)) activeKey = Object.keys(working)[0]!;
  buildTabs();
  selectArchetype(activeKey);
  saveStatusEl.textContent = 'Reverted to the committed config (not yet saved).';
  saveStatusEl.className = 'hint';
}

// ---- Create / delete ----
function createArchetype(): void {
  const key = window.prompt('New unit id (snake_case, e.g. "necromancer" or "boulder"):')?.trim();
  if (!key) return;
  if (key in working) {
    window.alert(`"${key}" already exists.`);
    return;
  }
  if (!KEY_PATTERN.test(key)) {
    window.alert('Id must be snake_case: a–z, 0–9, _, starting with a letter.');
    return;
  }
  // Seed from the active entry — a convenient starting point to tweak, and it
  // inherits the active entry's KIND (clone a combatant tab for a new archetype,
  // a wall tab for a new neutral). Its glyph duplicates until changed (the atlas
  // indicator flags the collision). A child's clone is a second child of the
  // same parent.
  working[key] = structuredClone(working[activeKey]!);
  remerge();
  buildTabs();
  selectArchetype(key);
  saveStatusEl.textContent =
    `Created "${key}" (cloned from "${activeKey}"). Edit its glyph + fields, then Save — no code edit needed.`;
  saveStatusEl.className = 'hint';
}

function deleteArchetype(): void {
  if (Object.keys(working).length <= 1) return; // never delete the last
  if (!window.confirm(`Delete "${activeKey}" from the editor? (Nothing is written until you Save.)`)) {
    return;
  }
  const deleted = activeKey;
  delete working[activeKey];
  remerge();
  activeKey = Object.keys(working)[0]!;
  buildTabs();
  selectArchetype(activeKey);
  saveStatusEl.textContent = `Deleted "${deleted}" in the editor. Save writes the file.`;
  saveStatusEl.className = 'hint';
}

// ---- Small helpers ----
function addPreview(term: string, value: string): void {
  const dt = document.createElement('dt');
  dt.textContent = term;
  const dd = document.createElement('dd');
  dd.textContent = value;
  previewEl.appendChild(dt);
  previewEl.appendChild(dd);
}

function addValidation(level: 'ok' | 'error', text: string): void {
  const li = document.createElement('li');
  li.className = level;
  li.textContent = text;
  validationEl.appendChild(li);
}

function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}

/** Cooldown ticks → a readable cadence string (seconds + per-second rate). */
function cadence(ticks: number): string {
  const seconds = ticksToSeconds(ticks);
  return `every ${seconds.toFixed(2)}s (${ticks} ticks, ${(1 / seconds).toFixed(2)}/s)`;
}

function flash(btn: HTMLButtonElement, label: string): void {
  const original = btn.textContent;
  btn.textContent = label;
  window.setTimeout(() => {
    btn.textContent = original;
  }, 800);
}

function mustQuery<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`archetype-editor: missing element "${selector}"`);
  return el;
}
