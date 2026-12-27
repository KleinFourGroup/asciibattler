# Layout Editor

A standalone Vite page for painting hand-authored encounter layouts and
saving them straight into `config/layouts.json` (or exporting a snippet to
paste by hand).

## Launch

```bash
npm run dev
```

then open <http://localhost:5173/tools/layout-editor/> in a browser.

The editor is **not** included in the production build — `vite build`
only bundles the game entry. The `tools/` tree is served as static
files by the Vite dev server and never lands in `dist/`.

## Layers

Authoring is split across four radio-toggled layers. Only the active
layer accepts edits; the others render dimmed so the overall composition
stays visible.

- **Terrain** — paints surface tile kinds, one a cell. The sub-tool radio
  picks among water, chasm, fire, healing, deep water, hills, ice, sand and
  mud; the legend, last in the side pane, says what each does.
- **Neutral units** — paints solid entities sitting on top of the floor.
  Sub-tool radio:
  - `wall` (#) — blocks pathing AND line of sight.
  - `half-cover` (╥) — blocks pathing; LOS-transparent (ranged shots
    pass through).
  - Their **Look**: stone, or the forest's, which plays the same. A wall
    may be a tree (conifer, broadleaf, club, or mixed trees, each cell's
    tree by a hash of the cell) and a half cover the shrub (`♧`). A tree
    or shrub is indestructible, so the HP box is off while one is picked;
    it saves as `archetype` on the coord.
  - `rubble` (▄) — a destructible block of 1 to 3 cells a side, one a
    click: the cell clicked is its bottom-left corner.
  - `totem` — scenery with an aura, of the kind picked beside it.
- **Spawn regions** — paints into the active region (see below). Each
  region holds 1 to 10 tiles and carries an `availability` flag
  (`player` / `enemy` / `both`).
- **Camps** — paints the tiles a camp drips through, and edits the weighted
  list of camps they roll from.

A cell holds one terrain kind and, on top of it, at most one neutral: a
wall may stand on water, and painting one leaves the other.

## Controls

- **W / H** dropdowns — set the arena width and height (8–32 each).
  Resizing preserves cells that still fit; any content outside the new
  bounds is dropped and surfaced as a validation warning. Spawn regions
  also reset to the per-size procedural default when dimensions change.
- **Left-click + drag** — paint with the active layer's selected kind.
  The stroke kind is fixed at mousedown and applies to every cell the
  cursor crosses until the next global mouseup.
- **Right-click + drag** — erase **only the active layer's content**.
  Right-click on a wall while the terrain layer is active is a no-op;
  right-click on water while neutral-units is active is also a no-op.
  Sub-tool also scopes the erase: `erase-fire` only clears fire cells
  and leaves water/chasm/healing untouched.
- **Symmetry** — repeats every stroke, painting and erasing, on every
  layer: left-right, top-bottom, both, a half turn about the centre, or a
  quarter turn on a square board. It acts on new strokes, not on what is
  already there. A mirrored spawn tile goes to the region nearest it: the
  other side's, or the active one where that lies across the line. Mixed
  trees still pick each cell's tree by its cell, and a rubble block that
  would overlap its own image isn't placed.
- **Brush** — 1 to 5 cells wide, square, for terrain, walls and half cover;
  the rest place one thing at a time. An even width reaches one further
  right and up. Symmetry repeats the whole brush.
- **Mid-stroke switches** — clicking another sub-tool radio or another
  region pill while a paint stroke is in progress synchronously commits
  the current stroke before swapping.

## Spawn regions

The spawn-regions layer is interactive. A pill row above the grid shows
each region's index, current tile count, and color swatch.

- **Pill click** — set the active region.
- **+ Add region** — append an empty region with `'both'` availability
  and make it active.
- **Delete region** — removes the active region. Disabled at the
  schema minimum (`MIN_SPAWN_REGIONS = 2`).
- **Availability radio** (player / enemy / both) — mutates the active
  region in place.
- **Left-click** paints into the active region, up to 10 tiles; an 11th
  evicts the oldest (drag-paint trails the cursor).
- **Right-click** removes a tile from the active region.

Each region's color comes from a fixed 4-color palette (amber / blue /
red / green) indexed by region position mod 4. Multi-region tile
overlap renders as stacked corner badges (one per region membership).

## Themes

The Metadata card has a **Theme** dropdown. Floor cells in the editor re-tint live via a CSS variable
to preview the in-game palette — a single representative color per
theme (the terrain kinds keep their own colours
whatever the theme). The in-game faceted-prism gradient can't be
replicated cheaply in CSS, so the editor preview is a flat
approximation.

## Y-axis orientation

The editor renders `y=0` at the BOTTOM of the grid, matching the game
camera (`gridToWorld` maps `cell.y=0` to `+Z`, the near edge of the
camera frame). If you load an asymmetric layout authored elsewhere with
the standard top-left convention, it'll appear vertically mirrored —
that's the editor matching the game, not a bug.

## Validation

The panel mirrors the same invariants `config/layouts.ts` (zod) and
`layouts.test.ts` enforce:

- Required metadata: `id`, `name`, `description`, `theme`.
- `id` is a slug (letters / digits / underscore / hyphen) and doesn't
  collide with an existing entry.
- One neutral a cell. A totem or a camp tile stands clear of every other
  neutral, chasms and deep water, and a totem clear of spawn tiles too.
- Spawn regions: each region 1 to 10 tiles, no duplicates within a
  region, and none where a unit can't stand.
- At least `MIN_SPAWN_REGIONS = 2` regions.
- At least one valid `(player, enemy)` region pair where the two
  regions differ (subsumes "≥1 player-available" and "≥1
  enemy-available" rules, AND catches the degenerate "one 'both'
  region" case where the enemy pool would be empty after the player
  draws).
- Connectivity: a path exists between the centroids of the first two
  spawn regions (using the same king's-move neighborhood `Pathfinding`
  uses in-game; walls / chasms / half-covers block, fire / healing /
  water are passable).
- Resize-clip warning: count of cells dropped on the most recent W/H
  change.

## Save to config (M5)

The **Save to config** button writes the current layout straight into
`config/layouts.json` via the dev-only `/__save-config` Vite endpoint
(the same save path the I4 archetype editor uses; the endpoint allowlists
`layouts.json`). No copy-paste round-trip.

- Save is enabled only when validation has **no errors** and the required
  metadata (`id` slug, `name`, `description`) is present.
- A **new `id`** appends a new array entry. An **existing `id`** overwrites
  that entry **in place** (array order is preserved — `LAYOUT_IDS` order seeds
  `rng.pick` determinism, so entries are never reordered) behind a one-click
  confirm.
- The whole file is re-emitted through the canonical formatter
  ([format.ts](format.ts)), so a no-edit re-save is a byte-identical no-op
  diff and an edited save touches only the lines you changed.
  ([tests/tools/layout-editor.test.ts](../../tests/tools/layout-editor.test.ts)
  pins that against the committed file.)

Saving rewrites a file the editor imports, so Vite reloads the editor tab. The
editor **masks** this: it stashes the just-saved layout (`sessionStorage`) and
the next boot re-loads it into the canvas and re-shows the confirmation — so a
save feels seamless. An open game tab is a separate HMR client and hot-reloads
to pick up the new layout.

Workflow:

1. Paint and fill metadata until validation is clean (Save enables).
2. Click **Save to config** (confirm if overwriting).
3. The editor reloads and lands back on the saved layout; an open game tab
   already shows it. Optionally `npm test` to re-run the `layouts.test.ts`
   suite.

## Export (offline fallback)

For when Save isn't available (no dev server, or you want the snippet
elsewhere), the Export panel keeps a live single-entry JSON snippet matching
the `config/layouts.json` schema. **Copy** puts it on the clipboard;
**Download** saves it as `<id>.json`. Paste it into `config/layouts.json` as a
new array entry (**append only**, never reorder), then `npm test`.

## Punted / future work

- **Test-play button.** A standalone editor can't easily swap a
  painted layout into the live game without URL-encoded handoff or
  localStorage shared state. Skipped for now; revisit if it becomes
  load-bearing.
- **Pick weight / hop-depth gating fields.** Add when there's a
  concrete picker rule to implement.
