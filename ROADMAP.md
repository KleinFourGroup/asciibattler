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

## Phase 177 — the aura healer

The flags' first consumer, a plain unit, so a flaw in them shows before
the totems: an aura sustaining `rejuvenate` on allies, neutrals and
itself, flat, its numbers, its rarity by the protocol and a prior-table
row. With it, Inspire and Drive drop `self`, and the officer's, the
generalissimo's and the commissar's base stats rise by their aura's
amount, so a card shows what its carrier fights with (174a). **Risk:**
low-medium. **Predicted:** config only; the corpus moves with a new
draftable and where two Inspire carriers meet. **Reads, foreseen:** the
glyph a `stop`; the kit `batch`; Inspire and Drive `batch`; the numbers
and the play a `stop`.

The cut, signed 2026-12-05 with its five leans (WORKLOG §177: the audit,
the exits, the leans):

- ☑ **177a — Inspire and Drive without `self`** (`batch`, read good at 177b):
  both auras on allies; the officer and the generalissimo MOB 5 DEF 2,
  the commissar SPD 8 with MOB 3 DEF 1 given; every moved journal holds
  a fighting carrier, the corpus rebaselined.
- ☑ **177b — the aura healer's name and glyph** (`stop`): the druid,
  a plain `D`, signed 2026-12-06; a magic radical parked in TODO with
  its triggers (WORKLOG 177b).
- ◐ **177c — the aura healer** (`batch`, read at 177d's play): the druid
  `D` and Verdure (`rejuvenate` on allies, neutrals and self, `rangeCells`
  its radius), the checklist; the corpus rebaselined (WORKLOG 177c).
  Verdure is Bloom since 177d-post.
- ☐ **177d — the numbers and the play** (`stop`): the radius, stats,
  rarity and price with a local probe; the user's play. The numbers
  signed 2026-12-06: the aura on a status of its own healing the druid's
  magic every 2 s, the druid on the healer's magic; radius 3, uncommon,
  base 32 (WORKLOG 177d).
- ◐ **177d-post — Bloom** (`stop`, read at 177d's play): Verdure renamed
  Bloom (the user's pick), sustaining Blooming, a heal of the druid's
  magic every 2 s; the druid on magic 4 and growth 0.4; a card reads a
  scaled status's applier, and a periodic aura status passes to the live
  carrier; the corpus rebaselined (WORKLOG 177d-post).

## Phase 178 — totems

The neutral def takes abilities and the spawn attaches them; the layout
schema and the layout editor place a totem, the enemy's; the healing
totem and the global one on layouts; the bots' totem rule as 174a signs;
the forest's half cover beside them (TODO). **Risk:** medium.
**Predicted:** no snapshot bump; no stream; the corpus moves on the
layouts that gain a totem. **Reads, foreseen:** the seam `none`; the
glyphs and the half cover a `stop`; the board aura's look a `stop`; each
totem layout `batch`; the play a `stop`.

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
