/**
 * Pure formatter for `config/layouts.json` — the layout editor's Save / Copy /
 * Download all emit through here so a saved file is byte-for-byte the shape a
 * hand-edit would produce (no noisy whitespace diffs). Extracted from the
 * editor UI and node-safe (a type-only import) so it can be unit-tested against
 * the committed file (tests/tools/layout-editor.test.ts) — the sibling of the
 * I4 archetype-editor formatter.
 *
 * Canonical shape (mirrors the committed file post-M5 normalization): 2-space
 * indent, the `id / name / description / gridW / gridH / theme / walls /
 * [water] / [halfCovers] / [rubble] / [totems] / [campSpawns] / [camps] / [chasms] /
 * [fires] / [healings] / [deepWater] / [hills] / [ice] / [sand] / [mud] /
 * spawns` key order,
 * `walls` always present (empty → an open+close bracket pair), the optional
 * terrain arrays emitted only when non-empty, and **every coord on its own
 * line** (the editor's long-standing emit — the 4-per-line packing some
 * hand-authored entries used to carry was normalized away in M5 so a single
 * deterministic formatter reproduces the whole file).
 */

import type { LayoutDef } from '../../src/config/layouts';

interface Coord {
  readonly x: number;
  readonly y: number;
}

/** One coord per line: `<pad>{ "x": N, "y": M }<sep>`. */
function formatCoords(coords: readonly Coord[], pad: string): string[] {
  return coords.map((c, i) => {
    const sep = i === coords.length - 1 ? '' : ',';
    return `${pad}    { "x": ${c.x}, "y": ${c.y} }${sep}`;
  });
}

/** Emit `<pad>"<key>": [` … coords … `<pad>],` for a terrain coord array. */
function coordArrayBlock(key: string, coords: readonly Coord[], pad: string): string[] {
  return [`${pad}  "${key}": [`, ...formatCoords(coords, pad), `${pad}  ],`];
}

/**
 * §40g-3 — one wall / half-cover coord per line, emitting an optional per-instance
 * `hp` only when present (the §40c destructibility toggle: `hp` ⇒ a destructible
 * `wall_destructible` / `half_cover_destructible`, absent ⇒ the indestructible
 * default). A bare `{ "x": N, "y": M }` therefore round-trips unchanged — every
 * shipped wall today is hp-less. A tree's or the shrub's `archetype`, likewise
 * only when present, never beside an `hp`. Key order within a coord: x, y,
 * hp, archetype.
 */
function formatNeutralCoords(
  coords: readonly { x: number; y: number; hp?: number | undefined; archetype?: string | undefined }[],
  pad: string,
): string[] {
  return coords.map((c, i) => {
    const sep = i === coords.length - 1 ? '' : ',';
    let body = `"x": ${c.x}, "y": ${c.y}`;
    if (c.hp !== undefined) body += `, "hp": ${c.hp}`;
    if (c.archetype !== undefined) body += `, "archetype": ${JSON.stringify(c.archetype)}`;
    return `${pad}    { ${body} }${sep}`;
  });
}

/** §40g-3 — the `coordArrayBlock` variant for a neutral (wall / half-cover) array,
 *  routing through `formatNeutralCoords` so per-instance `hp` survives the emit. */
function neutralCoordArrayBlock(
  key: string,
  coords: readonly { x: number; y: number; hp?: number | undefined; archetype?: string | undefined }[],
  pad: string,
): string[] {
  return [`${pad}  "${key}": [`, ...formatNeutralCoords(coords, pad), `${pad}  ],`];
}

/**
 * §40d — one rubble coord per line, emitting `size` / `hp` only when present so a
 * bare 1×1 default reads as a plain `{ "x": N, "y": M }` (matching the optional-
 * field convention). Key order within a coord: x, y, size, hp.
 */
function formatRubbleCoords(
  coords: readonly { x: number; y: number; size?: number | undefined; hp?: number | undefined }[],
  pad: string,
): string[] {
  return coords.map((c, i) => {
    const sep = i === coords.length - 1 ? '' : ',';
    let body = `"x": ${c.x}, "y": ${c.y}`;
    if (c.size !== undefined) body += `, "size": ${c.size}`;
    if (c.hp !== undefined) body += `, "hp": ${c.hp}`;
    return `${pad}    { ${body} }${sep}`;
  });
}

/**
 * Format one layout object's lines at a given base indent (the indent of the
 * opening `{`). Used both standalone (indent 0 — the editor's export snippet)
 * and as an array element (indent 2 — the whole-file save). The closing `}`
 * carries NO trailing comma; a caller emitting an array adds it for non-last
 * entries.
 */
export function formatLayoutLines(layout: LayoutDef, indent = 0): string[] {
  const pad = ' '.repeat(indent);
  const parts: string[] = [];
  parts.push(`${pad}{`);
  parts.push(`${pad}  "id": ${JSON.stringify(layout.id)},`);
  parts.push(`${pad}  "name": ${JSON.stringify(layout.name)},`);
  parts.push(`${pad}  "description": ${JSON.stringify(layout.description)},`);
  parts.push(`${pad}  "gridW": ${layout.gridW},`);
  parts.push(`${pad}  "gridH": ${layout.gridH},`);
  // theme is REQUIRED in the schema — emit unconditionally.
  parts.push(`${pad}  "theme": ${JSON.stringify(layout.theme)},`);
  // walls is always present (even when empty: an open+close bracket pair). §40g-3 —
  // routes through the neutral formatter so a per-instance `hp` (a destructible wall)
  // is emitted; a bare wall stays `{x,y}`.
  parts.push(...neutralCoordArrayBlock('walls', layout.walls, pad));
  // The optional terrain arrays, in the committed file's order, only when set.
  if (layout.water && layout.water.length > 0) parts.push(...coordArrayBlock('water', layout.water, pad));
  // §40g-3 — half-covers likewise carry an optional destructibility `hp`.
  if (layout.halfCovers && layout.halfCovers.length > 0)
    parts.push(...neutralCoordArrayBlock('halfCovers', layout.halfCovers, pad));
  // §40d — rubble, grouped with the other neutral obstacles (after half-cover).
  if (layout.rubble && layout.rubble.length > 0)
    parts.push(`${pad}  "rubble": [`, ...formatRubbleCoords(layout.rubble, pad), `${pad}  ],`);
  // The totems, after the other neutrals: one per line, its archetype after
  // its cell.
  if (layout.totems && layout.totems.length > 0) {
    parts.push(`${pad}  "totems": [`);
    layout.totems.forEach((t, i) => {
      const sep = i === layout.totems!.length - 1 ? '' : ',';
      parts.push(`${pad}    { "x": ${t.x}, "y": ${t.y}, "archetype": ${JSON.stringify(t.archetype)} }${sep}`);
    });
    parts.push(`${pad}  ],`);
  }
  // §75i — the 75a camp seams, in the schema's declaration order (after rubble,
  // before chasms). `campSpawns` is a plain coord array; each `camps` ref is a
  // leaf on one line, `weight` emitted only when present (omitted = 1, the
  // sector-pool convention the schema documents).
  if (layout.campSpawns && layout.campSpawns.length > 0)
    parts.push(...coordArrayBlock('campSpawns', layout.campSpawns, pad));
  if (layout.camps && layout.camps.length > 0) {
    parts.push(`${pad}  "camps": [`);
    layout.camps.forEach((ref, i) => {
      const sep = i === layout.camps!.length - 1 ? '' : ',';
      let body = `"campId": ${JSON.stringify(ref.campId)}`;
      if (ref.weight !== undefined) body += `, "weight": ${ref.weight}`;
      parts.push(`${pad}    { ${body} }${sep}`);
    });
    parts.push(`${pad}  ],`);
  }
  if (layout.chasms && layout.chasms.length > 0) parts.push(...coordArrayBlock('chasms', layout.chasms, pad));
  if (layout.fires && layout.fires.length > 0) parts.push(...coordArrayBlock('fires', layout.fires, pad));
  if (layout.healings && layout.healings.length > 0)
    parts.push(...coordArrayBlock('healings', layout.healings, pad));
  // §37f — the five §37b terrain tiles, same optional-when-non-empty convention.
  if (layout.deepWater && layout.deepWater.length > 0)
    parts.push(...coordArrayBlock('deepWater', layout.deepWater, pad));
  if (layout.hills && layout.hills.length > 0)
    parts.push(...coordArrayBlock('hills', layout.hills, pad));
  if (layout.ice && layout.ice.length > 0) parts.push(...coordArrayBlock('ice', layout.ice, pad));
  if (layout.sand && layout.sand.length > 0) parts.push(...coordArrayBlock('sand', layout.sand, pad));
  if (layout.mud && layout.mud.length > 0) parts.push(...coordArrayBlock('mud', layout.mud, pad));
  parts.push(`${pad}  "spawns": [`);
  layout.spawns.forEach((region, i) => {
    const sep = i === layout.spawns.length - 1 ? '' : ',';
    parts.push(`${pad}    {`);
    parts.push(`${pad}      "availability": ${JSON.stringify(region.availability)},`);
    parts.push(`${pad}      "tiles": [`);
    parts.push(
      ...region.tiles.map((c, j) => {
        const tileSep = j === region.tiles.length - 1 ? '' : ',';
        return `${pad}        { "x": ${c.x}, "y": ${c.y} }${tileSep}`;
      }),
    );
    parts.push(`${pad}      ]`);
    parts.push(`${pad}    }${sep}`);
  });
  parts.push(`${pad}  ]`);
  parts.push(`${pad}}`);
  return parts;
}

/**
 * Format a single layout to a standalone JSON object string (indent 0) — the
 * editor's Copy / Download export snippet, ready to paste into the array.
 */
export function formatLayoutJson(layout: LayoutDef): string {
  return formatLayoutLines(layout, 0).join('\n');
}

/**
 * Format the whole layouts array to a string matching `config/layouts.json`.
 * No trailing newline — the dev-server save endpoint appends one (matching
 * every other editor's emit convention).
 */
export function formatLayoutsJson(layouts: readonly LayoutDef[]): string {
  if (layouts.length === 0) return '[]';
  const parts: string[] = ['['];
  layouts.forEach((layout, i) => {
    const lines = formatLayoutLines(layout, 2);
    // The last line is the entry's closing `}`; non-last entries get a comma.
    if (i < layouts.length - 1) lines[lines.length - 1] += ',';
    parts.push(...lines);
  });
  parts.push(']');
  return parts.join('\n');
}
