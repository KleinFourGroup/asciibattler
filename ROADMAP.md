# ROADMAP — Round 14 (Neutrals), post-§172

The active PLAN (it stays a plan for its whole life). The macro order is
[META-ROADMAP.md](META-ROADMAP.md) (Round 13 The unit kit ✅ CLOSED
2026-12-04); findings + rationale land in [WORKLOG.md](WORKLOG.md); live
status is HANDOFF's 🧭 Cursor. Sub-steps are cut at each phase kickoff
(AGENTS "The planning stack"), never here, and each cut step declares
its read (`none` · `batch` · `stop`; AGENTS "Reads are cut, not
improvised"). Prior round's plan:
[archive/post-163-roadmap.md](archive/post-163-roadmap.md) (Round 13)
with its spec, its per-phase worklogs (`archive/worklog-phase-165.md` to
`-172.md`) and its session reports beside it; before it
[archive/post-156-roadmap.md](archive/post-156-roadmap.md) (Round 12).

**Status: Round 14 under way; the spec, the cut and the design signed 2026-12-04.**
The spec is [round-14-spec.md](round-14-spec.md). The charter, the
decision points, the exit and the release are in META-ROADMAP
§"Round 14 — Neutrals", amended at the spec's sign; its riders are
TODO's "Round 14", the derive ceiling with its closing board and the
compactions' read at its close.

## Phase 173 — the kickoff ✅ (closed 2026-12-04)

The spec and the phases, signed by the user (`archive/worklog-phase-174.md` §173).

- ☑ **The spec and the phases** — signed 2026-12-04: the spec
  ([round-14-spec.md](round-14-spec.md)), with C1, C2, B3 and E1
  settled and the charter amended to them, and §174 to §181 below, with
  174a and its read.

## Phase 174 — the design ✅ (closed 2026-12-04)

Both tranches signed by the user (`archive/worklog-phase-174.md` §174; the exceptions to the
leans are listed under the spec's "Open").

- ☑ **174a — the design** — signed 2026-12-04: the split as four values
  with its bar; the flags as four names, `self` among them; totems an
  aura only; the aura healer as the healer; a level offset per sector.

## Phase 175 — the split, a trial ✅ (closed 2026-12-04)

`Team` as `ObjectiveTeam | 'camp' | 'scenery'`, with `isCombatant` and
`sameSide`, proven byte-identical under the declared mapping; the user's
verdict, kept (`archive/worklog-phase-175.md` §175).

- ☑ **175a — the before-picture**: 102 sites by question, the reach,
  the cold-read probe before.
- ☑ **175b — the mapped replay**: 34 of 34; neither oracle sees scenery
  and a camp member compared by side (TODO).
- ☑ **175c — the split**: World v45; the suite, the mapped replay and
  the fuzz diff, each with a caught control; the corpus rebaselined.
- ☑ **175d — the after-picture and the verdict**: every scenery and
  camp-member answer by the team word; kept.

## Phase 176 — `affects` as flags ✅ (closed 2026-12-05)

`affects` a list of `hostiles`, `neutrals`, `allies` and `self`, every
shipped value migrated exactly, the filter told the unit and the caster;
the camp-anchor revert cut. No snapshot bump, the corpus 0 of 34 at both
steps (`archive/worklog-phase-176.md`).

- ☑ **176a — the flags** (`batch`, the editor) — read at §177's cut: the
  Affects checkboxes overran their column, fixed in 176a-post2, read good
  at 177b's stop; the fuzz diff identical, 13 plants caught, four
  blind to both proofs and held by `affects.test.ts`; 176a-post, the heal
  refusal's words.
- ☑ **176b — the camp-anchor revert cut** (`batch`) — read at §177's cut,
  good; its flipped test's control caught.

## Phase 177 — the aura healer ✅ (closed 2026-12-06)

The druid `D`, uncommon, its Bloom an aura of radius 3 sustaining
Blooming, a heal of its magic every 2 s, on allies, itself and neutral
camps, level with the healer by a local probe; Inspire and Drive on
allies alone, their carriers' stats raised; a card reads a scaled
status's applier, and a periodic aura status passes to the live carrier
(`archive/worklog-phase-177.md`).

- ☑ **177a — Inspire and Drive without `self`** (`batch`, read good at
  177b): the carriers' stats raised; the corpus rebaselined.
- ☑ **177b — the aura healer's name and glyph** (`stop`): the druid, a
  plain `D`; a magic radical parked in TODO.
- ☑ **177c — the aura healer** (`batch`, read good at 177d's play): the
  druid and its aura; the corpus rebaselined.
- ☑ **177d — the numbers and the play** (`stop`): the aura on a status of
  its own healing the druid's magic, radius 3, uncommon, base 32; the
  play read good.
- ☑ **177d-post — Bloom** (`stop`, read good at the play): the name the
  user picked, the readout and the hand-over; the corpus rebaselined.

## Phase 178 — totems

The neutral def takes abilities and the spawn attaches them; the layout
schema and the layout editor place a totem, the enemy's; the healing
totem and the global one on layouts; the bots' totem rule as 174a signs;
the forest's half cover beside them (TODO). **Risk:** medium.
**Predicted:** no snapshot bump; no stream; the corpus moves on the
layouts that gain a totem. The cut signed 2026-12-10, as revised: a
totem is scenery with an aura, read from the player's side (WORKLOG
§178, "The cut signed, as revised").

- ☑ **178a — the seam** (`none`): the neutral def takes aura abilities,
  the spawn attaches them, a totem reads its aura from the player's side;
  three totems' defs and the frailty status at placeholders, on no
  layout; the corpus 0 of 34, the fuzz diff identical.
- ☑ **178b — the totems' look and the forest's half cover** (`stop`):
  the glyphs, the colour, the bloom and the mark. Signed as put: `⚕ ☥ ☨`,
  the forest's `♧`, the status's hue, a little bloom, the dashed plate.
- ☑ **178c — the board aura's look** (`stop`, read with 178b): arms
  behind a dev switch. Signed: motes to each unit reached.
- ◐ **178c-post — the signed look landed** (`batch`), with frailty's
  own hue and every aura's ring kept on the board, both signed at the
  stop. *Read,* on `bp=board-totems`: `⚕ ☥ ☨` in their status's hue, a
  soft glow, dashed plates; the wellspring's motes to each enemy; the
  healing totem's ring stopping at the board's edge; frailty's pip
  indigo. Wrong is a totem in cracked stone, a ring past the edge, or a
  mote to your units.
- ☑ **178c.5 — defense below 0** (`none`, seen at 178h's read):
  inserted at the stop, so frailty reaches a unit at 0 defense; every
  reader of defense measured first. The strike its one reader; the
  corpus 0 of 34, the fuzz diff identical.
- ◐ **178d — totems on layouts, and the editors** (`batch`, the
  editors): a layout's `totems`; the layout editor's tool; the archetype
  editor's Abilities for a neutral. *Read,* at `/tools/layout-editor/`,
  Neutral units, "totem": place, move and erase a totem of each kind
  and save (a save writes `config/layouts.json`; revert it after); at
  `/tools/archetype-editor/`, a totem's tab ticks its aura under Auras.
  Wrong is a totem accepted on a wall or a spawn tile, or a save that
  drops a totem or its aura.
- ◐ **178e — the forest's half cover** (`batch`): a procedural forest
  board's windows, one look, so no hash. The corpus 0 of 34, since no
  event names scenery (WORKLOG 178e). *Read,*
  `?seed=11&layout=procedural&character=soldier&firstNode=elite`, the
  first battle: two `♧` in the tree lines, at the middle columns, played
  as cover, shot over and walked around. Wrong is a `╥` left in a
  forest window, or a `♧` on a board that isn't a procedural forest.
- ☑ **178f — the healing totem on `desertFortress`** (`batch`, superseded at the 178j stop: the totem leaves at 178k, so the read is not taken): at
  (7,8), the courtyard's centre; at radius 3 no centre cell reaches the
  towers' posts, for 178j (WORKLOG 178f). *Read,*
  `?seed=11&layout=desertFortress&character=soldier&firstNode=elite`:
  the ring round the totem; the enemy's units inside it tick green and
  yours don't; a focus order breaks it, and the ticking stops about 4 s
  later. Wrong is a unit of yours healed, the totem struck with no
  order, or healing after it falls.
- ☑ **178g — the board totem on `river`** (`batch`, superseded at the 178j stop: the totem leaves at 178k, so the read is not taken): at (1,10), the
  enemy's bank. A finding for 178i: on one fight, focusing it across
  the river lost a fight that at will won (WORKLOG 178g). *Read,*
  `?seed=11&layout=river&character=soldier`: `☥` in the far corner
  of the enemy's bank; every enemy ticks green wherever it stands and
  none of yours does. Wrong is a unit of yours healed, or an enemy
  without the green while it stands.
- ☑ **178h — the frailty totem on `junctionAmbush`** (`batch`, superseded at the 178j stop: the totem leaves at 178k, so the read is not taken): at
  (5,5), the junction's corner, within 3 of every spawn cell (WORKLOG
  178h). *Read,* `?seed=11&layout=junctionAmbush&character=soldier`:
  `☨` beside your spawn; each of your units in reach wears frailty's
  indigo pip (the card shows base stats, so not the lost point), no
  enemy does, and a unit that leaves
  keeps it about 4 s. Wrong is an enemy frail, or a unit of yours frail
  long after leaving.
- ☑ **178i — the bots' totem rule** (`none`): every standing totem
  focused, nearest first, gating the driver while one stands; identical
  on totem-free boards for the searcher and the scripts, with a planted
  control (WORKLOG 178i).
- ☑ **178j — the numbers and the play** (`stop`): the desk estimate
  and the paired probe, with five variants (WORKLOG 178j, BALANCE
  2026-12-10). Signed 2026-12-11 as a re-cut: the user's four layouts
  replace 178f to 178h's placements, and the play moves to 178o (WORKLOG,
  "The 178j stop, signed as a re-cut").
- ☑ **178k — the new layouts in, the old totems out** (`none`): the
  user's four in every pool at weight 1; the three old layouts as before
  178f (WORKLOG 178k).
- ☐ **178l — authored trees and shrubs** (`batch`).
- ☐ **178m — a neutral's colour, a totem's wood** (`batch`).
- ☐ **178n — the Wellspring's own status; the rule unwired** (`none`).
- ☐ **178o — the numbers and the play on the new layouts** (`stop`).

## Phase 179 — camps by level

Step zero is the read: a squad typical of each act alone against each
camp, timed to the clear with its HP lost, a local probe with its bar
written before it runs, and a dev dial for the user's play. The
mechanism only if the deficit read signs one. **Risk:** low-medium.
**Predicted:** no draw and no bump; the corpus moves on runs with a camp
past act 1. **Reads, foreseen:** the probe `none`; the deficit read a
`stop`; the mechanism `batch`; its numbers a `stop`.

## Phase 180 — the closing board

The derive ceiling's like-with-like run (TODO); the prior table and the
roster table rebuilt, clearing the druid's PENDING rows (WORKLOG 177c);
the rarity protocol's desk read; the board line for line against §171's,
paired on its seeds; the current system's last full reading before
Round 15's balance audit. **Risk:** medium (sized at its kickoff).
**Exit:** the board read and signed.

## Phase 181 — the close

`0.7.0` and its upload, the round's exit by clause, Round 15's charter
against the code with the balance audit placed in it, the process read
with the compactions' read, and the archive.
