# BALANCE.md's header: sections moved out

Sections of [BALANCE.md](../BALANCE.md)'s header that no session works
from any more, moved here verbatim to keep the header under its
700-line cap (`tests/docs.test.ts`). Each keeps a pointer where it
stood. A section comes back only if a session works from it again.

## Moved at 150a (2026-11-05), from the header at `a3a94395`

Three sections of the Phase X sweep (2026-06-21): why the authored
encounters replaced the global knobs, the sweep's funnel and its
`--preset` tiers (the presets' live sizes are `PRESETS` in
`tests/fuzz/search.ts`), and the sweep's mechanics. Their two links
are repointed from this folder; the text is otherwise as it stood.

### What changed (why this supersedes the old protocol)

The old sweep tuned **2–3 global constants** (`budgetFactor`, `swarmMaxMultiplier`,
`enemyArcherRatio` in `config/difficulty.json`) by mutating the live `DIFFICULTY`
object in-process between grid points. Phase V replaced the random wave generator
with **authored encounters** (a frozen JSON catalog). So three things move:

- **Unit of balance** = the **encounter** (in a layout, at a hop), not the run.
- **Lever** = a global/per-run multiplier the wave resolver reads, driven in
  ISOLATION per encounter (then baked into that encounter's budget) — so the
  encounter stays the unit of balance even though the lever itself is global.
- **Mechanism** = a **global/per-run difficulty multiplier** (`config/difficulty.json`
  default + a `RunConfig` per-run override — the future difficulty-system seam), NOT a
  field on the frozen encounter JSON. The sweep mutates this in-memory global while
  forcing one encounter (`--encounter`), so a global lever yields a clean
  per-encounter read; the tuned value is then **baked into that encounter's authored
  wave-spec budget** (see [The lever](../BALANCE.md#the-lever--the-per-run-difficulty-multipliers)).

**Keep the bones, swap the lever.** The signal, funnel, tiers, train/test split,
tune-against-a-stable-baseline, and the bot-is-a-lower-bound caveat all still apply.

### The funnel + tiers (carried forward)

Broad-cheap → narrow-expensive, now per-encounter:

1. **Broad** — forced-encounter, coarse multiplier grid (`waveSize × levelBudget`,
   e.g. `0.5:2.0`), light tier → flag the off-band / flat encounters.
2. **Medium** — narrow the grid around each flagged encounter's target.
3. **Heavy** — finalists, **full-length** reads (`--hops=11`), the OP/archetype read + the in-situ check.
4. **Overnight verify** — held-out seeds (`--seed-offset`).

Tiers size the *per-point* search (total = points × tier). **Time-estimate-first**:
time point 1 and project before committing (point 1 is often the cheapest corner →
re-time mid-sweep).

> **68b — the two-act variants:** post-67 "full length" means the two-act walk
> (11+11); the tier table's hop counts are single-sector probe lengths and
> `--hops=11` is the CONTINUITY shape (see BALANCE.md's Protocol v2). `--sector-hops=N`
> gives an N+N two-act read at any tier (run / search / sweep, `--jobs`-safe)
> and SUPPRESSES the tier's own hop count. Which instruments flip to two-act
> defaults is a §68d/e signing decision, not a plumbing default.

| tier      | vectors | train seeds | hops       | typical use             |
|-----------|---------|-------------|------------|-------------------------|
| quick     | 50      | 8           | 4          | single-config check     |
| medium    | 60      | 16          | 6          | narrowed grid           |
| heavy     | 120     | 30          | full (11)  | finalists               |
| overnight | 500     | 200         | full (11)  | the verify              |

### Mechanics

- **The override mechanism (the X fix):** the sweep mutates the **in-memory global
  difficulty multiplier** (`DIFFICULTY.waveSizeMultiplier` / `levelBudgetMultiplier`,
  or the `RunConfig` per-run override) per grid point, while forcing a single
  encounter (`--encounter`) — so a global lever yields a clean per-encounter read.
  This REVIVES the old mutate-`DIFFICULTY` trick (the frozen encounter JSON is never
  touched); making the multipliers first-class engine primitives is what keeps it
  clean *and* doubles as the future difficulty system's groundwork. The tuned value is
  then hand-baked into the encounter's wave-spec budget.
- **Determinism:** seeded sampler → `(samplerSeed, grid, tier)` reproduces.
- **Two levels of overfitting:** (1) *weights→seeds* — train/test split (select on
  train, score the winner on held-out test); (2) *config→seeds* — reserve a **fresh
  seed range** (`--seed-offset`) for the final verify, never tuned against.
  `--seed-offset` is an X1/X2 build (it was the long-missing prereq from H7d).
- **Re-baseline after any config change** — the balance-proof tests recompute from
  the config modules, so a clean change needs no test edits; commit the tuned config
  + re-run the suite (main + `fuzz:smoke`).

## Moved at 193d (2027-01-01), from the header at `0abec540`

The protocols of the balance board and what it stood on: its signed sheet,
the prior table, the roster table and the searched weight vector. The fight
lab replaced them (`archive/worklog-phase-193.md`, 193c, has what each was
for and what does its work now), and their files were deleted with this
move, so they are in git at that commit. The links are repointed from this
folder, and the headings are one level down; the text is otherwise as it
stood.

### Two paragraphs of the primer

**§90 (2026-09-03): the seam pool is a DIAGNOSTIC, no longer a band.**
With `health.seamHealFloor` shipped at 1.0 every act opens on a full
pool (the casualty experiment's independent-acts frame), so the pool
crossing the boundary no longer sets act 2's entry state. The column
(`poolAtSectorEnd`) keeps recording the PRE-floor value — act-1
attrition, the seam-hazard tail as it was — and the sheet's seam
band (`seams`, by act) still checks that number; its verdict now reads
"how much act 1 cost", not "how act 2 opens". Whether the row stays,
retires, or re-signs is the §92 lineage draft's call (the sheet is
user-signed; the field was deliberately left untouched at §90).

**The board and the sheet.** The signed sheet is the user-signed
statement of what the game SHOULD measure like; the executable board is
the instrument set that re-measures it. A **FAIL** breaches a signed
band; a **WARN** is drift against a reference value — a watch, not a
verdict. References re-pin at observed reality with the user's
signature; signed bands move only by explicit signing-session decision.
Every consequential change re-runs the full board.

### Protocol v2 (§68) — the three-character re-anchor

Everything above and below still holds; v2 ADDS the doctrine the Cluster-4
world needs (three characters, rarity-weighted drafting, two sectors, draw
mechanics) and mechanizes the parts of the old protocol that lived in prose.

#### The per-character doctrine

- **Per-batch isolation, never mixed batches** (the 68 shape-lock): a batch
  forces ONE character (`--character=<id>`, explicit-Soldier default) and its
  outputs are labeled with it. No per-character reporter bucketing exists or
  is needed — the batch IS the bucket.
- **The Soldier is the continuity anchor**: every historical number (§52,
  §53g, §57h, §60e) was measured on the implicit pre-63 Soldier, so
  cross-round comparisons run Soldier-only. Priest/Gambler get their own
  signed bands at the §68d re-anchor (the §60e signing precedent); until a
  band is signed per character, a Priest/Gambler read is exploratory.
- ⚠ **The precedence trap**: `--roster` REPLACES the character's roster and
  `--daemon=<id>` its daemon (only blacklist + weight overrides survive) —
  so a force-comp probe on a character is partially character-blind. Every
  such read says so ("Gambler-minus-roster") in its log line.
- **Run shape**: `--hops=11` is the CONTINUITY shape (the pre-67 full
  length, now a bounded single-sector probe — what the historical numbers
  mean). The canonical full game is the map's walk (11+11+11 since 145g,
  11+11 before); `--sector-hops=N` is its cheap read (N per act). A read's
  shape is part of its label; never compare across shapes without saying so.

#### The consumption contract (§60c, formalized)

A balance read on a mechanic counts ONLY when the measuring arm demonstrably
consumes it — "the bot had access" is not consumption (the §60c grant-dead
catch; re-taught twice by 68a's Cull inversion + fire-loop wedge). The
current consumption story, per mechanism:

| Mechanism | Consumed by | Since |
|---|---|---|
| redraw / empower grants | `--redraw=level:2 --empower=level:hi` policies | §60c |
| battle commands | the audition searcher (`--searcher --audition`) | §57 |
| packet fires (incl. Surge/Cull) | the fire-group vectors + the 68a polarity/firability fixes | 68a |
| characters | `--character=<id>` per-batch isolation | §63d/68 |
| draw size | `--draw-add=<n>` (the persistent-fold arm) | §65d |
| daemons (incl. the §64 drafting three) | **forced arms** (`--daemon=<id>`) or `--grant` pairs — the port scorer buys blind BY DESIGN (flat value) | 68 |
| any acquirable's price/value | `--grant=<id>` paired same-seed arms → realized marginal value | 68b |
| totems (breaking one) | none: the bots leave totems. `decideTotemFocus` (`src/bot/totemRule.ts`) is kept for a probe to call ahead of its driver; force a layout with `--layout=<id>` | §178 |

**The realized-value instrument**: `--grant=<id>` (run mode) hands the run
any daemon/packet/unit free at construction; an inert grant is byte-identical
(pinned), so `with − without` on paired seeds IS the item's realized value.
Price against that, never against paper value (the Mars lesson).

**The new-mechanic shipping checklist** — every future mechanic ships with
(cut at its phase kickoff, like the snapshot-bump prediction):
1. its **forced/isolation dial** (the `--encounter=` analog),
2. its **consumption story** (which arm reads it — or an explicit
   "grant-dead until X" label on every interim read),
3. its **realized-value hook** (grantable via `--grant`? earn sites
   source-labeled?),
4. its **board-impact prediction** (which board rows move, which re-sign).

#### The executable board

The signed sheet is now an ARTIFACT the machine checks, not prose you
remember: [tests/fuzz/board/signed-sheet.json](../tests/fuzz/board/signed-sheet.json)
(the user-signed numbers + provenance) + the instrument set in
[tests/fuzz/board/board.ts](../tests/fuzz/board/board.ts).

- `npm run balance:board -- --plan [--jobs=N]` — print the batch commands
  (the box path: feed them to box-batch.sh; push first).
- `npm run balance:board -- --run [--only=a,b] [--jobs=N]` — run locally
  (⚠ the full board is ~5 searcher batches — prefer the box).
- `npm run balance:board -- --report` — diff every summary.csv vs the sheet:
  **FAIL** = a signed-band breach · **WARN** = reference drift (an observed
  §60e value ± tolerance, not a verdict) · exit 1 on any FAIL. The files hold
  means only; a cohort off the instrument's arm is refused (use `computeMetrics`).

**The amendment rule executes**: "every fix re-runs the full board" (§54e)
means `--plan` → the box → `--report` stamped with HEAD + batch id into
the run log. Amendments follow the 75l ritual: REFERENCE values re-pin at
observed reality with the user's signature; SIGNED bands move only by
explicit signing-session decision, never by re-pin.

#### Run-layer rollout arbitration — SHIPPED (§§69–72)

The §57 lesson (stop encoding judgment; let cheap rollouts arbitrate)
applied to the run layer — built and signed 2026-08-04. The realistic-bot
arm carries `--arbitrate`: candidate enumeration + truncated K=2-style
rollouts at all SIX decision sites (port buys · daemon picks · packet
fires · redraws · node choice · events, the 74g sixth site). This retired
the consumption contract's treadmill BY CONSTRUCTION — a new mechanic is
consumed because the rollout measures its effect. The hand-written scored
policies remain the validated CHEAP TIER inside the rollout (the 72f
direct test: paired Δ exactly 0.000), and decisions.csv is the standing
decision-grade instrument. **The null arm is the doctrine's own pick**
wherever the doctrine acts: the base's node, the nominee event, accepting
a reward daemon and, since 150g, the empower (`level:hi`), the redraw
(`level:2`) and the base's fire; a challenger, abstaining included, must
beat it by ε. With "pass" as the null at those four the ARM lost to
doctrine on every ceiling shape (2026-11-05); `--arb-null=pass` runs that
arm. The port site's null stays "stop buying". Detail: the instrument
registry below + BALANCE §§69–72f +
[archive/rollout-arbitration-spec.md](rollout-arbitration-spec.md).
*(The §68 accumulated brief that used to live here was that round's input
list — consumed by §§69–72; its one still-standing doctrine, noise-vs-bias,
is promoted to Caveats.)*

#### The instrument registry (the 68h retirement sweep, 2026-07-29, USER-SIGNED)

Every measurement instrument carries a stamp so a fresh session knows what
anchors reads vs what merely still exists. **doctrine** = the standing kit
(default arms, board rows, the re-anchor machinery); **niche** = kept and
valid for its stated purpose, opt-in, NEVER a default balance anchor;
**deprecated** = do not use (none needed the stamp at this sweep).

| Instrument | Stamp | Purpose / re-open trigger |
|---|---|---|
| the realistic-bot arm (`--searcher --audition --redraw=level:2 --empower=level:hi` + the §68 dials) · the executable board · `--grant` pairs · `--character` isolation · `--draw-add` · paired same-seed A/Bs · the `--per-*` telemetry | **doctrine** | the consumption table above is the authoritative list; the board runs it |
| `--scripts` arm (§54 traffic scripts) | **niche** | leave-one-out script ablation only; superseded as the skill anchor by the audition searcher (§57h) |
| `--k-telemetry` (§57 per-seed K evaluation) | **niche** | re-open only if the locked K=2 is ever re-tuned |
| `--objective` strategies (one proclivity, inline or a JSON file) | **niche** | a fixed objective proclivity on a run; never a run-layer balance input (the arena that tuned them was deleted in Round 8.5, §125d) |
| coverage bot (`--objective=coverage`) | **niche** | crash/churn coverage; kept separate from measurement (the O5 separation) |
| 53g human fixtures | **niche** (replay test RETIRED at 68h; shape test deleted at 126a) | the fixture stays (`tests/gauntlet/fixtures/53g-human-traces.json`, read by [tests/gauntlet/traceMine.ts](../tests/gauntlet/traceMine.ts)); the ~80% human ceiling stays citable (§53g); a future human gauntlet re-records on the then-current engine and re-opens replay regression |

### The board integrity protocol (86e, 2026-08-29, USER-SIGNED)

The executable board's report is a **three-way split** — VERDICT / DRIFT
/ INSTRUMENT HEALTH, with an unchecked PER ACT table after DRIFT (143b) —
and the board is **fail-closed**: it can (and does) exit non-zero.

- **VERDICT — measurement integrity, gates the exit.** Missing dir ·
  unparseable summary · empty arm-match · n under 40 · duplicate seeds ·
  rows ≠ the manifest's seed window · provenance (no `manifest.json`, a
  corrupt one, `head=null`, a DIRTY tree, a manifest argv that is not the
  instrument's arm) · an N/A on any checked row · a cross-dir HEAD split —
  every one FAILs and exits 1. **A board that can't prove what it measured
  is VOID**; fix the measurement before reading the drift table.
- **DRIFT** — the reference bands vs the signed sheet, WARN semantics
  unchanged (a `signed`-grade band would still FAIL; none exist by the 68d
  design — signatures live on the sheet).
- **HEALTH** — self-checks that never gate: the 84f2 inert-class tripwire
  and the 86e3 **skill gradient** (below).
- **Provenance** rides every batch as `manifest.json` (86e1: machine
  `head` + `dirty` + verbatim argv + seed window; written by serial runs,
  the `--jobs` parent, and `--merge-stages`, which also refuses to merge
  stages from proven-different heads). `--allow-unmanifested` downgrades
  exactly the missing-manifest check to WARN — **for reading pre-86e1
  archives only**, loud in the report header; it never excuses a dirty
  tree or a head split. A decision-feeding read on today's code has no
  reason to use it.
- **HEAD discipline**: all dirs in one board read must name ONE head
  (FAIL otherwise — the n=120 SAME-HEAD protocol, machine-checked);
  measurement-HEAD ≠ the evaluating tree's HEAD only WARNs (fetch-then-
  report is legitimate), but **any re-pin cites the measurement HEAD**.
- **The skill gradient (86e3)**: `anchor-random` + `anchor-greedy` — the
  two bare registry baselines on the act-1 shape, no arm flags — ride
  EVERY full board (~a minute total; checkless rows). HEALTH checks
  random < greedy < the best act-1 ARM row; an INVERSION means the
  instrument is broken, not the balance. The bare-baseline gap is narrow
  (0.200 vs 0.225 at the 86e3 maiden read, n=40), so since 150c the
  random < greedy leg reads against its noise: on the anchors' shared
  seeds, an exact sign test on the seeds one won and the other lost,
  WARN only when random wins more of them at one-sided p < 0.05; a tie
  or a flip inside the noise reads ok. The ARM-vs-anchor legs are the
  load-bearing ones. **At amendment/re-pin boards the
  searched-UPPER leg is additionally a FRESH `--search` derive** (the
  85g5 frozen-vector lesson: a deployed vector's ceiling drifts), not
  just the standing arb rows.
- `--only` scopes verdict+drift to the selection under a loud
  ⚠ PARTIAL BOARD banner — a legitimate smoke read, **never a signing
  board**.

### The derived-artifact registry (88d2, 2026-09-01, USER-SIGNED)

Some committed files are MEASUREMENTS of the catalog and the arm, not
hand-authored truth — and a measurement goes stale silently when the thing
it measured moves. The exhibit that named this section: 88c daemonized the
miner packet into Dis Pater, he entered every daemon pool, and the prior
table had no row for him — so the fold priced the game's strongest-class
daemon at ZERO through a whole amendment board, an arb-only degradation
that read as a balance cluster (BALANCE 2026-09-01 §88d). One rule: **a
catalog or arm change re-derives every artifact that measured it, in the
same phase** — and the tripwire fires on `npm test` when it doesn't (the
guard rides the forgetful path, not the path where the artifact already
has someone's attention).

| Artifact | Measures | Invalidated by | Rebuild recipe | Tripwire |
|---|---|---|---|---|
| [tests/fuzz/board/prior-table.json](../tests/fuzz/board/prior-table.json) (v12, measured @`3f3b7f1a` — 180b, by the recipe at §180's HEAD (23 draftable units: the druid in; Round 14's camps, totems and layouts), 45 items, 41 over the floor, Diana (66), Janus (73), the Leech Jar (62) and Minerva (66) under it, every draftable with a row; v11, the table 180b's bank ran under, is in git at `61ad291b`; v11, measured @`c00fd459` — 171b, by the recipe at §171's HEAD (22 draftable units: the vampire and the commissar in; the Leech Jar and Leech in the pools; the round's kits), 44 items, 40 over the floor, Diana (72), Dis Pater (67), Hecate (72) and Janus (71) under it, every draftable with a row; v10, the table 171b's bank ran under, is in git at `000cd3b1`; v10, measured @`c339879d` — 162a, by the recipe at §161.5's HEAD (20 draftable units: the grenadier, the ninja, the telekinetic and the cavalier in; the adventurer's Snag, the ronin's whirlwind), 40 items, 38 over the floor, Mercury (77) and Minerva (70) under it, every draftable with a row; v9, the table 162a's bank ran under, is in git at `5ca1b705`; v9, measured @`07ce8ed5` — 154g, by the recipe after §154's kits (blind, the officer's +1 DEF, Hecate +4 MAG, the area locks retuned and unhasted, the wolf's Harry), 36 items, 35 over the floor, Hecate under it at 65; v8, the table 154a's ARM rows and v9's bank ran under, is in git at `07ce8ed5`; v8, measured @`3f051b43` — 153g, by the recipe at §153's tuned act 1, power by rarity at 1/1/2/3, 36 items, 34 over the floor, Diana and Hecate measured for the first time; v7, the table 153c's and 153f's ARM rows ran under, is in git at `3f051b43`; v7, 151b: v6's three batches rebuilt under the catalog without the bandit in the draft, `unit:bandit`'s row dropped and every other row as v6; v6, measured @`4c4fecec` — 150h, under the ARM with doctrine's pick as the null, on the three-act map, committed before the board that runs under it; v5, measured @`4d3fa22` off the 94h signing board's shadow leg, is kept as [tests/fuzz/fixtures/prior-table-v5.json](../tests/fuzz/fixtures/prior-table-v5.json): every ARM row from that signing to 150g's ran under it, and `--prior-table=<file>` with `--arb-null=pass` hands those rows back; v4, measured @`7dc07a3` at 92g, is kept as [tests/fuzz/fixtures/prior-table-v4.json](../tests/fuzz/fixtures/prior-table-v4.json), the table the 94h signing board's arbitrated rows ran under; v3 @`251514d` was the survivors era) | per acquirable item (`daemon:*` · `packet:*` · `unit:*`), the paired long-horizon holding margin under the deployed ARM — the §85 fold input | any acquirable-catalog MEMBERSHIP change (`daemons.json` · `packets.json` · a `units.json` `draftable` flip · a character blacklist); any ARM-semantics change (λ_prior, the walker, the deployed vector — the 85h deployed-semantics rule: measure under what ships); any sim/run change that plausibly moves item values (re-measure at the next amendment board) | the 85g2b shape on the TRAIN bank under the deploy vector, seeds 1001 to 1120: `scripts/box-drive.sh <queue>` with three lines, `--count=40 --seed-offset=1000` (then 1040, 1080) `--character=soldier --strategy=tests/fuzz/fixtures/92c2-winner.json` + the ARM + `--shadow-horizon=run --jobs=8` (v6: 4 h 38 min of `cpx42`, 31.2 CPU-hours; v8: 5 h 4 min, 33.7; v9: 4 h 54 min, 32.3; v10: 4 h 34 min, 30.9; v11: 5 h 34 min, 36.5; v12: 6 h 5 min, 40.1) → `npm run prior:table -- <the three batch dirs> --note=…` → commit the table with its run-log entry | [tests/prior-table-coverage.test.ts](../tests/prior-table-coverage.test.ts): every acquirable id has a row or an explicit PENDING acknowledgment (config-derived; `daemon:mars` = the soldier's start idol, structurally unmeasurable on an all-soldier bank) · no stale rows · PENDING honesty. Rides `npm test`. |
| [tests/fuzz/board/roster-table.json](../tests/fuzz/board/roster-table.json) (v11, measured @`81e38688` — 180e, off §180's closing board's eight ARM rows, under the prior table v12 with Round 14's druid draftable, 28,039 battles in 52 buckets, 2.5 MB; the druid drafted by all three characters (in 1,479 battles: soldier 1,114, priest 226, gambler 139), so its PENDING acknowledgment is gone; v10, measured @`8eac10f5` — 171e, off §171's closing board's eight ARM rows, under the prior table v11 with Round 13's vampire and commissar draftable, 27,682 battles in 52 buckets, 2.5 MB; each newcomer drafted by all three characters (the vampire in 902 battles: soldier 661, priest 114, gambler 127; the commissar in 529: soldier 354, priest 95, gambler 80), so their PENDING acknowledgments are gone; v9, measured @`5f277acc` — 162d, off §162's closing board's eight ARM rows, under the prior table v10 with Round 12's four newcomers draftable, 26,985 battles in 52 buckets, 2.4 MB; each newcomer drafted by all three characters (the grenadier in 1,973 battles, the ninja 1,508, the telekinetic 784, the cavalier 386), so their PENDING acknowledgments are gone; v8, measured @`5d3bcba8` — 155b, off §155's closing board's eight ARM rows, under the prior table v9 with the officer's base mobility 3, 27,485 battles in 52 buckets, 2.4 MB; the officer in 856 of its battles across all three characters (soldier 585, priest 153, gambler 118), so no PENDING acknowledgment; v7, 151b: v6's eight sidecars rebuilt under the catalog without the bandit in the draft, the 66 battles holding him dropped, 28,485 battles in 52 buckets, every other row as v6; v6, measured @`8a63a20e` — 150h, off §150's board's eight ARM rows, the ARM with doctrine's pick as the null, 28,551 battles in 52 buckets, 2.6 MB; written a row a line since 135a, its provenance naming the sector ids by position, since a bucket key holds a sector's index; the officer in 24 of its battles, all the soldier's, the first ARM rows to draft him since rule C, so his PENDING acknowledgment is gone; v5 @`3476d272` was 146f, 25,657 battles in 52 buckets, the officer PENDING; v4 @`d4b2af3a` was 146c, 23,471 battles in 52 buckets, the first on three acts; v3 @`4d3fa22` was 94h, 21,221 battles in 41 buckets on two acts, v2 @`9c6c60d` was 92h, v1 @`8c47b73` was 87c, survivors era) | per (character, sector, hop) the REALIZED roster distribution under the 8 ARM board rows — the `--roster=sampled` source | any change to recruitment / draft pools / prices / the archetype catalog / the ARM | the 87b capture cohort → `npm run roster:table -- <board-dir>/arb-regen <board-dir>/arb-deploy <board-dir>/arb-priest-regen <board-dir>/arb-priest-deploy <board-dir>/arb-gambler-regen <board-dir>/arb-gambler-deploy <board-dir>/arb-walk-regen <board-dir>/arb-walk-deploy`, the eight ARM rows named, since every board row carries `rosters.csv` and the CLI sweeps every one under a directory it is given | `tests/roster-table-coverage.test.ts` (135b), the prior tripwire's twin: every draftable archetype in a recorded roster or acknowledged PENDING, no archetype a player can no longer hold (the draftable, and what an event grants, a reward table holds or a character starts with), every bucket inside the characters and the map, and the sector ids the map walks; `makeRosterSampler` refuses a sector mismatch at launch as well |
| [tests/fuzz/fixtures/85g5-finalist-56.json](../tests/fuzz/fixtures/85g5-finalist-56.json) (the DEPLOYED searched vector) | the searched-upper ceiling on the act-1 shape, at derive time | a frozen vector's ceiling DRIFTS with every balance change (the pre55ReachRef lesson, 83f→85g5) | at every amendment/re-pin board, a FRESH `--search` derive as the ceiling READ (the `88d2-derive.queue` line with the board's flags since §180: `--search --refine --searcher --audition --redraw=level:2 --empower=level:hi --preset=heavy --vectors=96 --seeds=32 --sampler-seed=85 --seed-offset=1000 --jobs=8`, its fetch checking `best-strategy.json`, a search line's own artifact since 135c, 8 h 18 min of `cpx42` at 180d), then its vector paired with the deployed one on the board's `walk-deploy` line, seeds 1 to 120 each, the derived file sent with `--carry` (39 min at 180d); DEPLOYING a new vector is its own decision — the 85g5 arbitrated-selection cohort + a sheet re-anchor | the board integrity protocol's fresh-derive requirement (above); no test — a derive is a box run |
| [tests/fuzz/board/signed-sheet.json](../tests/fuzz/board/signed-sheet.json) | NOT derived — the hand-signed refs + bands | — (amended at board runs, user-signed) | — | the board's DRIFT table |

### The protocol — the 5-step loop

The method the user converged on (2026-06-21):

1. **Derive optimal strategy.** A *lot* of runs → `--search` for the best-achievable
   **run-level** weight vector (roster / recruit / redraw / empower). One strategy
   per run, held **fixed** for step 2.
2. **Telemetry batch.** Fix the step-1 strategy; gather **per-encounter /
   per-layout / per-hop pool-damage** telemetry. **Force encounters**
   (`--encounter=<id>`) for sample size — a natural run hits a given encounter far
   below uniform, and there are now many encounters diluting it.
3. **ID off-band / wrong-gradient encounters** (pool damage + gradient).
4. **Drive the per-run multipliers in isolation** (`waveSize` / `levelBudget`, under
   `--encounter`) to find each encounter's in-band value, then **bake it into that
   encounter's wave-spec budget** (the lever returns to 1.0 — it's an experiment knob
   + the future difficulty source, not persisted per-encounter content).
   1. Encounter×layout combos that *resist* tuning → **turn off the combo** (the
      encounter `layouts` fit-filter).
   2. Hop gates that resist → adjust the sector pool `minHop`.
5. **Verify** — redo 1+2 on **held-out seeds** (`--seed-offset`, never tuned against).

#### Isolation AND in-situ — they answer different questions

- **Forced isolation** (`--encounter=<id>`, controlled player state): *"is this
  encounter well-formed?"* — the tractable, ~1-D-per-knob tuning read for step 4.
- **In-situ** (full run): *"how does it land where it actually appears?"* —
  full-length runs read materially harder than short runs (depth compounding; a
  favorable map compounds across an encounter's turns). The step-5 verify is
  in-situ. **Don't tune *only* in isolation.**

#### Strategy staleness

Step-4 multiplier changes shift the optimum, so the step-1 strategy goes stale
*within* a pass. Fine **if** step 5 re-derives — don't iterate step 4 many times
against a frozen strategy.

### The rarity verification protocol (standing since §88c, 2026-08-31)

For every new draftable archetype (Round 9 on) and any tier/price
re-read:

1. **Desk-first.** The read consumes the committed prior table's
   recruit-site rows. **meanDelta is the disposition metric** (the
   paired final-pool margin); valuePerHop is the FOLD's currency only —
   per-hop normalization overweights late-run picks (the 88a
   divergence: ρ-vs-price +0.400 on meanΔ, −0.105 on v/hop). Rows at
   n≥80 are signable; no box time while rows are signable.
2. **Thin rows** get the targeted `--grant` paired same-seed arm at
   n=80 (fresh seed window, box-drive, ONE HEAD, one shared control —
   never pool sign tests across arms sharing a control).
3. **Free vs relative — read both, conflate neither.** The grant
   measures ABSOLUTE free-endowment value; the shadow's site rows
   measure value RELATIVE to the site's alternatives with
   price/opportunity cost riding. Negative recruit row at free
   acquisition = a KIT question (price cannot fix it — hand dilution).
   Negative shadow row + null grant read = a PRICE question (the
   miner decomposition).
4. **Fired items: check the fire rate first.** A never-fired item's
   value rows measure price only (miner: 0.0%). Run-duration packets
   are guard-banned (packets.test.ts); any beyond-encounter fired
   payoff needs a horizon story before its numbers are trusted.
5. **Dispositions per archetype** — hold / re-tier / re-price / named
   watch — are user-signed; config edits verify per-ID; any change
   rides the round's amendment board run (fully MANIFESTED, one HEAD).

### A paragraph of "The lever" and a line of "Commands"

The fold's table can be named too (`--prior-table=<file>`; the registry row
for the prior table says why). A batch run under the flag fails `--report`'s arm check,
so it is compared with its archive byte for byte.

- `npm run balance:board -- --plan | --run | --report` — the executable board
  (the doctrine instrument set diffed vs the signed sheet). *(built — 68c)*
