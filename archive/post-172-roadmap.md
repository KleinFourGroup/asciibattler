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

**Status: Round 14 closed 2026-12-23, its last step, 181f, signed 2026-12-23.**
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

## Phase 178 — totems ✅ (closed 2026-12-11)

A totem is scenery that carries an aura, read from the player's side, in
wood with no glow: Mend, the Wellspring (`wellwater`, a heal every 2 s)
and frailty (radius 2, 1 s); a layout places them and names its trees
and shrub, and the editor paints them; the user's four layouts in every
pool, the old layouts' totems gone; the bots leave totems
(`archive/worklog-phase-178.md`).

- ☑ **178a — the seam** (`none`): a neutral def's aura abilities, read
  from the player's side.
- ☑ **178b, 178c and 178c-post — the look** (`stop`, then `batch`, read
  good at 178o): `⚕ ☥ ☨`, the dashed plate, the board aura's motes,
  frailty's indigo, every ring kept on the board.
- ☑ **178c.5 — defense below 0** (`none`): frailty reaches a unit at 0.
- ☑ **178d — totems on layouts, and the editors** (`batch`, read good).
- ☑ **178e — the forest's half cover** (`batch`, read good): `♧`.
- ☑ **178f to 178h** (`batch`): superseded at 178j's stop.
- ☑ **178i — the bots' totem rule** (`none`): built, unwired at 178n.
- ☑ **178j — the numbers and the play** (`stop`): signed as a re-cut,
  the user's four layouts in.
- ☑ **178k — the new layouts in, the old totems out** (`none`).
- ☑ **178l — authored trees and shrubs** (`batch`, read good).
- ☑ **178m — a neutral's colour, a totem's wood** (`batch`, read good).
- ☑ **178n — the Wellspring's own status; the rule unwired** (`none`).
- ☑ **178o — the numbers and the play on the new layouts** (`stop`):
  frailty at radius 2 lingering 1 s; the user's shrine breakable, and
  their trees.

## Phase 179 — camps as a wager ✅ (closed 2026-12-14)

A camp pays once a fight and is worth fearing; when the last enemy falls
with one standing, the player presses on with the squad as it stands or
withdraws. Camps bigger and level with the squad, the three worst paying an
idol, a captive or an elite's purse; no level budget (Run v53, World v46;
`archive/worklog-phase-179.md`).

- ☑ **179a — the probe** (`none`): no deficit by the time a camp holds the
  squad, which 179c found costs nothing.
- ☑ **179b — the dial** (`none`): `?campLevel=` and `?campExtra=`, dev-only.
- ☑ **179c — the read** (`stop`): the wager is what is missing; the re-cut.
- ☑ **179d — a dead camp stays dead** (`batch`, read good at 179g).
- ☑ **179e — the stuck squad** (`batch`, read good at 179g): 80 stuck
  presses of 1,730 down to 39, the bar of 8 missed and read as good.
- ☑ **179f — press on, the sim** (`none`): the bots withdraw.
- ☑ **179g and 179g-post — press on, the screen** (`stop`, read good): a
  click on a camp's unit presses on; names without prizes.
- ☑ **179h — the sizes and the prizes** (`stop`, read good): a level budget
  signed out 2026-12-14.

## Phase 180 — the closing board ✅ (closed 2026-12-17)

The closing board read against §171's, line for line, with the prior
table v12 and the roster table v11 carrying the druid. Tavern closes, and
Rats' Nest closes in every level group with its rats at the roster's
highest level + 24; Bloom's aura mends allies only. The sheet re-pinned
at 180g and 180i, 0 FAIL and 9 WARN; the slowdown split on one machine
(`archive/worklog-phase-180.md`).

- ☑ **180a — a row a turn** (`none`): `fights.csv` in every batch.
- ☑ **180b — the prior table v12** (`none`): the druid's row; no grant pair.
- ☑ **180c — the desk read and the census** (`none`): the druid the uncommons' second free row.
- ☑ **180d — the board and the derive on the box** (`none`): integrity PASS on 17 rows; the derive ties the deployed vector.
- ☑ **180e — the roster table v11** (`none`): the druid drafted by all three characters.
- ☑ **180f — the board read** (`stop`, the decision point): Tavern closes; Rats' Nest under level 6 takes a lever; every lean signed.
- ☑ **180g — the sheet amended** (`stop`): the deploy row's transactions and the Queen re-pinned.
- ☑ **180h — content changes** (`stop`): Bloom's aura to allies only; Rats' Nest's rats at the roster's highest level + 24.
- ☑ **180i — the verify board** (`none` → `stop`): Rats' Nest closes; the King re-pinned at 0.625.

## Phase 181 — the close ✅ (closed 2026-12-23)

Round 14's exit met by every clause and Round 15's charter standing with
the balance audit written in, over Rounds 9 to 14; `0.7.0` uploaded, a
`0.6.0` run refused; the process read in two tranches (the three keep-test
rows kept, the 12-worker cap into AGENTS' routing row, 30 s for every unit
test, no rule about compactions; TODO's open and unplaced rows each given
a round); the archive. Each step's record is
`archive/worklog-phase-181.md`.

The cut, signed 2026-12-17 (the audit and the leans in WORKLOG §181, "The
kickoff's audit"):

- ☑ **181a — the round's exit by clause, and Round 15's charter against the code** (`stop`): signed 2026-12-23, the exit met by every clause, §179's plants shown by a probe; Round 15's charter standing with the balance audit written in, over Rounds 9 to 14 (WORKLOG 181a).
- ☑ **181b — `0.7.0`, the tag and the zip** (`none`): `fff5ce3f`, tagged `v0.7.0`, `asciibattler-0.7.0_fff5ce3.zip` checked; a real `0.6.0` run refused in the pane, a `0.7.0` run continued, a fight won and a camp pressed on; the changelog drafted, with two seeds for the smoke.
- ☑ **181c — the smoke, the upload and the playtest** (`stop`, the user's): read 2026-12-23, uploaded, the reads good on the user's word; `main` and `v0.7.0` pushed.
- ☑ **181d — the process read** (`stop`, in two tranches): both signed 2026-12-23; the three rules kept, the 12-worker cap into AGENTS' routing row and a 30 s limit for the unit suite; TODO's open and unplaced rows each given a round (WORKLOG 181d).
- ☑ **181e — the list built as signed** (`none`): the limit (`319383b4`), the routing row, TODO's and META-ROADMAP's rows (WORKLOG 181e).
- ☑ **181f — the archive and the round's close** (`stop`): signed 2026-12-23, the close as built at `6b368c27`; `main` pushed (WORKLOG 181f).
