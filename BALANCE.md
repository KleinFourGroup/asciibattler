# Balance protocol (per-encounter)

The method for **measuring and fixing balance** in the authored-encounter world
(Phase X onward). The pre-X record — the H7c→Phase-O global-knob sweeps that derived
the `1.25 × 1.5` band — is archived at
[archive/balance-h7c-O-log.md](archive/balance-h7c-O-log.md); its *methodology*
(best-achievable + gradient, the funnel, tiers, overfitting guards, the dwm caveat)
is carried forward + adapted below, the funnel, tiers and overfitting guards since
150a in [archive/balance-header.md](archive/balance-header.md), so you don't need
to read it to work.

> Read [HANDOFF.md](HANDOFF.md) first.

## The primer — the concepts in plain English

A deliberately NUMBER-FREE orientation for re-grounding after time away
(added at 83-pre2). The rule for this section, per the one-fact-one-home
guard: concepts only — every live number, band, and status lives in the
signed sheet ([tests/fuzz/board/signed-sheet.json](tests/fuzz/board/signed-sheet.json)),
the run log below, and the ROADMAP riders. If a sentence here ever needs
a number, it's in the wrong place.

**What's being balanced.** A run is a budget problem: the player's
encounter health pool is a bank of hit points that every fight chips.
The "difficulty" of a fight = how much pool it costs (**pool damage**),
not whether the skirmish was technically won. The run's overall shape is
that budget flowing through the acts: how much pool crosses each act
boundary (**seam pool**), what fraction of runs make it to the final
fight (**terminal reach**), and what fraction of those die there (**the
wall**). Win rate is deliberately DERIVED from reach and wall rather
than tuned directly — get reach and wall right and winning takes care
of itself.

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

**Why a gradient beats a win rate.** A win rate alone can't tell a fair
game from a coin flip. The health metric is the **skill gradient**: the
gap between what the best-found strategy achieves and what a dumb
baseline achieves. A flat gradient means decisions don't matter — broken
regardless of the win rate.

**Why a bot.** The sim is deterministic: same seed, same run, byte for
byte. That buys the whole method. Two configurations compared on the
SAME seeds differ only because of the change (**paired same-seed A/B**),
and any acquirable can be handed to a run free at start to measure what
it actually converts to in outcomes (**realized value** — price against
that, never against paper value). The bot is a LOWER BOUND on human
play: absolute numbers are bot-anchored; relative reads — deltas,
gradients, bands — travel.

**The arms.** An **arm** is a bot configuration. The **realistic-bot
arm** is the doctrine skill anchor: it searches for strategies,
auditions candidates in cheap tryout battles, consumes the grant
mechanics, and — since the arbitration round — makes its run-layer
decisions (buys · daemon picks · packet fires · redraws · node choices ·
events) by rolling each candidate out a short horizon and keeping the
best. The hand-written scoring policies survive INSIDE that as the
validated cheap tier. Every other arm is a control or a probe, never an
anchor — the instrument registry stamps which is which.

**The board and the sheet.** The signed sheet is the user-signed
statement of what the game SHOULD measure like; the executable board is
the instrument set that re-measures it. A **FAIL** breaches a signed
band; a **WARN** is drift against a reference value — a watch, not a
verdict. References re-pin at observed reality with the user's
signature; signed bands move only by explicit signing-session decision.
Every consequential change re-runs the full board.

**Two kinds of reads.** Forced **isolation** answers "is this encounter
well-formed?"; **in-situ** answers "how does it land in a real run?" —
tune with the first, verify with the second. The same split exists one
level down: **run-grade** telemetry judges a knob by end-of-run
outcomes; **decision-grade** telemetry (the per-decision sidecar) judges
it at the moment it's chosen, with far more samples per batch. They
measure different horizons — a passive whose value accrues over a whole
run can look worthless at decision grade while being genuinely valuable
at run grade (**horizon blindness**). Attribute to the right horizon;
never average them.

**The habits that keep reads honest** (each learned the hard way — the
Caveats section below is the enforceable list):

- Confirm the deficit before authoring the mechanism story, and name
  the exact baseline batch the comparison runs against.
- Small samples support directions, not verdicts; per-item claims wait
  for the sample-size floor.
- Before signing a magnitude, bracket the dose at two points — response
  curves here are steeper than intuition.
- A flat metric is only evidence after something uncensored moved.
- Probe-shaped runs produce probe-shaped win rates; read probes for
  their decisions, read balance from natural shapes.

*(What changed, the Phase X turn from global knobs to authored
encounters, moved to [archive/balance-header.md](archive/balance-header.md)
at 150a.)*

## Protocol v2 (§68) — the three-character re-anchor

Everything above and below still holds; v2 ADDS the doctrine the Cluster-4
world needs (three characters, rarity-weighted drafting, two sectors, draw
mechanics) and mechanizes the parts of the old protocol that lived in prose.

### The per-character doctrine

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

### The consumption contract (§60c, formalized)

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

### The executable board

The signed sheet is now an ARTIFACT the machine checks, not prose you
remember: [tests/fuzz/board/signed-sheet.json](tests/fuzz/board/signed-sheet.json)
(the user-signed numbers + provenance) + the instrument set in
[tests/fuzz/board/board.ts](tests/fuzz/board/board.ts).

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

### Run-layer rollout arbitration — SHIPPED (§§69–72)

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
[archive/rollout-arbitration-spec.md](archive/rollout-arbitration-spec.md).
*(The §68 accumulated brief that used to live here was that round's input
list — consumed by §§69–72; its one still-standing doctrine, noise-vs-bias,
is promoted to Caveats.)*

### The instrument registry (the 68h retirement sweep, 2026-07-29, USER-SIGNED)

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
| 53g human fixtures | **niche** (replay test RETIRED at 68h; shape test deleted at 126a) | the fixture stays (`tests/gauntlet/fixtures/53g-human-traces.json`, read by [tests/gauntlet/traceMine.ts](tests/gauntlet/traceMine.ts)); the ~80% human ceiling stays citable (§53g); a future human gauntlet re-records on the then-current engine and re-opens replay regression |

## The board integrity protocol (86e, 2026-08-29, USER-SIGNED)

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

## The derived-artifact registry (88d2, 2026-09-01, USER-SIGNED)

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
| [tests/fuzz/board/prior-table.json](tests/fuzz/board/prior-table.json) (v12, measured @`3f3b7f1a` — 180b, by the recipe at §180's HEAD (23 draftable units: the druid in; Round 14's camps, totems and layouts), 45 items, 41 over the floor, Diana (66), Janus (73), the Leech Jar (62) and Minerva (66) under it, every draftable with a row; v11, the table 180b's bank ran under, is in git at `61ad291b`; v11, measured @`c00fd459` — 171b, by the recipe at §171's HEAD (22 draftable units: the vampire and the commissar in; the Leech Jar and Leech in the pools; the round's kits), 44 items, 40 over the floor, Diana (72), Dis Pater (67), Hecate (72) and Janus (71) under it, every draftable with a row; v10, the table 171b's bank ran under, is in git at `000cd3b1`; v10, measured @`c339879d` — 162a, by the recipe at §161.5's HEAD (20 draftable units: the grenadier, the ninja, the telekinetic and the cavalier in; the adventurer's Snag, the ronin's whirlwind), 40 items, 38 over the floor, Mercury (77) and Minerva (70) under it, every draftable with a row; v9, the table 162a's bank ran under, is in git at `5ca1b705`; v9, measured @`07ce8ed5` — 154g, by the recipe after §154's kits (blind, the officer's +1 DEF, Hecate +4 MAG, the area locks retuned and unhasted, the wolf's Harry), 36 items, 35 over the floor, Hecate under it at 65; v8, the table 154a's ARM rows and v9's bank ran under, is in git at `07ce8ed5`; v8, measured @`3f051b43` — 153g, by the recipe at §153's tuned act 1, power by rarity at 1/1/2/3, 36 items, 34 over the floor, Diana and Hecate measured for the first time; v7, the table 153c's and 153f's ARM rows ran under, is in git at `3f051b43`; v7, 151b: v6's three batches rebuilt under the catalog without the bandit in the draft, `unit:bandit`'s row dropped and every other row as v6; v6, measured @`4c4fecec` — 150h, under the ARM with doctrine's pick as the null, on the three-act map, committed before the board that runs under it; v5, measured @`4d3fa22` off the 94h signing board's shadow leg, is kept as [tests/fuzz/fixtures/prior-table-v5.json](tests/fuzz/fixtures/prior-table-v5.json): every ARM row from that signing to 150g's ran under it, and `--prior-table=<file>` with `--arb-null=pass` hands those rows back; v4, measured @`7dc07a3` at 92g, is kept as [tests/fuzz/fixtures/prior-table-v4.json](tests/fuzz/fixtures/prior-table-v4.json), the table the 94h signing board's arbitrated rows ran under; v3 @`251514d` was the survivors era) | per acquirable item (`daemon:*` · `packet:*` · `unit:*`), the paired long-horizon holding margin under the deployed ARM — the §85 fold input | any acquirable-catalog MEMBERSHIP change (`daemons.json` · `packets.json` · a `units.json` `draftable` flip · a character blacklist); any ARM-semantics change (λ_prior, the walker, the deployed vector — the 85h deployed-semantics rule: measure under what ships); any sim/run change that plausibly moves item values (re-measure at the next amendment board) | the 85g2b shape on the TRAIN bank under the deploy vector, seeds 1001 to 1120: `scripts/box-drive.sh <queue>` with three lines, `--count=40 --seed-offset=1000` (then 1040, 1080) `--character=soldier --strategy=tests/fuzz/fixtures/92c2-winner.json` + the ARM + `--shadow-horizon=run --jobs=8` (v6: 4 h 38 min of `cpx42`, 31.2 CPU-hours; v8: 5 h 4 min, 33.7; v9: 4 h 54 min, 32.3; v10: 4 h 34 min, 30.9; v11: 5 h 34 min, 36.5; v12: 6 h 5 min, 40.1) → `npm run prior:table -- <the three batch dirs> --note=…` → commit the table with its run-log entry | [tests/prior-table-coverage.test.ts](tests/prior-table-coverage.test.ts): every acquirable id has a row or an explicit PENDING acknowledgment (config-derived; `daemon:mars` = the soldier's start idol, structurally unmeasurable on an all-soldier bank) · no stale rows · PENDING honesty. Rides `npm test`. |
| [tests/fuzz/board/roster-table.json](tests/fuzz/board/roster-table.json) (v11, measured @`81e38688` — 180e, off §180's closing board's eight ARM rows, under the prior table v12 with Round 14's druid draftable, 28,039 battles in 52 buckets, 2.5 MB; the druid drafted by all three characters (in 1,479 battles: soldier 1,114, priest 226, gambler 139), so its PENDING acknowledgment is gone; v10, measured @`8eac10f5` — 171e, off §171's closing board's eight ARM rows, under the prior table v11 with Round 13's vampire and commissar draftable, 27,682 battles in 52 buckets, 2.5 MB; each newcomer drafted by all three characters (the vampire in 902 battles: soldier 661, priest 114, gambler 127; the commissar in 529: soldier 354, priest 95, gambler 80), so their PENDING acknowledgments are gone; v9, measured @`5f277acc` — 162d, off §162's closing board's eight ARM rows, under the prior table v10 with Round 12's four newcomers draftable, 26,985 battles in 52 buckets, 2.4 MB; each newcomer drafted by all three characters (the grenadier in 1,973 battles, the ninja 1,508, the telekinetic 784, the cavalier 386), so their PENDING acknowledgments are gone; v8, measured @`5d3bcba8` — 155b, off §155's closing board's eight ARM rows, under the prior table v9 with the officer's base mobility 3, 27,485 battles in 52 buckets, 2.4 MB; the officer in 856 of its battles across all three characters (soldier 585, priest 153, gambler 118), so no PENDING acknowledgment; v7, 151b: v6's eight sidecars rebuilt under the catalog without the bandit in the draft, the 66 battles holding him dropped, 28,485 battles in 52 buckets, every other row as v6; v6, measured @`8a63a20e` — 150h, off §150's board's eight ARM rows, the ARM with doctrine's pick as the null, 28,551 battles in 52 buckets, 2.6 MB; written a row a line since 135a, its provenance naming the sector ids by position, since a bucket key holds a sector's index; the officer in 24 of its battles, all the soldier's, the first ARM rows to draft him since rule C, so his PENDING acknowledgment is gone; v5 @`3476d272` was 146f, 25,657 battles in 52 buckets, the officer PENDING; v4 @`d4b2af3a` was 146c, 23,471 battles in 52 buckets, the first on three acts; v3 @`4d3fa22` was 94h, 21,221 battles in 41 buckets on two acts, v2 @`9c6c60d` was 92h, v1 @`8c47b73` was 87c, survivors era) | per (character, sector, hop) the REALIZED roster distribution under the 8 ARM board rows — the `--roster=sampled` source | any change to recruitment / draft pools / prices / the archetype catalog / the ARM | the 87b capture cohort → `npm run roster:table -- <board-dir>/arb-regen <board-dir>/arb-deploy <board-dir>/arb-priest-regen <board-dir>/arb-priest-deploy <board-dir>/arb-gambler-regen <board-dir>/arb-gambler-deploy <board-dir>/arb-walk-regen <board-dir>/arb-walk-deploy`, the eight ARM rows named, since every board row carries `rosters.csv` and the CLI sweeps every one under a directory it is given | `tests/roster-table-coverage.test.ts` (135b), the prior tripwire's twin: every draftable archetype in a recorded roster or acknowledged PENDING, no archetype a player can no longer hold (the draftable, and what an event grants, a reward table holds or a character starts with), every bucket inside the characters and the map, and the sector ids the map walks; `makeRosterSampler` refuses a sector mismatch at launch as well |
| [tests/fuzz/fixtures/85g5-finalist-56.json](tests/fuzz/fixtures/85g5-finalist-56.json) (the DEPLOYED searched vector) | the searched-upper ceiling on the act-1 shape, at derive time | a frozen vector's ceiling DRIFTS with every balance change (the pre55ReachRef lesson, 83f→85g5) | at every amendment/re-pin board, a FRESH `--search` derive as the ceiling READ (the `88d2-derive.queue` line with the board's flags since §180: `--search --refine --searcher --audition --redraw=level:2 --empower=level:hi --preset=heavy --vectors=96 --seeds=32 --sampler-seed=85 --seed-offset=1000 --jobs=8`, its fetch checking `best-strategy.json`, a search line's own artifact since 135c, 8 h 18 min of `cpx42` at 180d), then its vector paired with the deployed one on the board's `walk-deploy` line, seeds 1 to 120 each, the derived file sent with `--carry` (39 min at 180d); DEPLOYING a new vector is its own decision — the 85g5 arbitrated-selection cohort + a sheet re-anchor | the board integrity protocol's fresh-derive requirement (above); no test — a derive is a box run |
| [tests/fuzz/board/signed-sheet.json](tests/fuzz/board/signed-sheet.json) | NOT derived — the hand-signed refs + bands | — (amended at board runs, user-signed) | — | the board's DRIFT table |


## The signal (gradient first — unchanged)

- **best-achievable** = max over searched strategy-weight vectors of the outcome
  (`npm run fuzz -- --search`). A near-*upper* bound on play quality for our linear
  policy class, and a **lower bound on true best play** (linear, static weights — a
  human exceeds it by an unknown margin; aim ceilings conservatively).
- **skill gradient** = best-achievable − baseline (`pure-random` / `greedy`). **THE
  health metric.** Flat (everyone wins) = the foregone-conclusion failure we tune
  *away* from; steep = skill matters. A "fine" win rate with a flat gradient is
  still broken.
- Per encounter, ask **both**: is it **in-band** AND does it have **gradient**?
  "Too easy / too hard" is shorthand for "off-band **OR** wrong-gradient."
- **"Too hard" per the bot ≠ too hard by design.** The OP read is a mercenary+ranged
  duopoly; an encounter that punishes that comp may read hard to the bot while being
  *good* design (it forces diversity). Before nerfing, separate hard-for-everyone
  from hard-for-the-duopoly.

## The metric — pool damage

The per-encounter difficulty signal is **pool damage taken** (HP chipped off the
player's encounter health pool over the encounter). Continuous + low-variance +
comparable across encounters — unlike a binary win/loss. Keep three things distinct
(they diverge under the no-attrition pool model):

- **pool damage** — the *tuning* signal: how much the encounter costs you.
- **wave-win rate** — per-wave; a lost wave chips the pool, it does **not** end the run.
- **run-death contribution** — does the run END here? The *design* sanity check.

**The sector-key rule (72b audit, gotcha #120):** `hop` is PER-SECTOR
everywhere in this codebase — every positional aggregation keys
`(sector, hop)`, never bare hop (the funnel, layout×hop, encounter
instances, the wall arithmetic — all verified/repaired at the 72b
sweep). The ONE deliberate exception: the per-item decision table
pools an item's decisions across sectors/hops BY DESIGN (item
identity). That is correct for item value — but before concluding an
item's value from a pooled Δ on a walk batch, remember act-1 and
act-2 decisions are mixed; when an act split matters (do act-2
patches convert differently?), split on the decisions.csv `sector`
column first — it is already there.

Tune on pool damage; sanity-check against run-death.

## The economy metrics (§52)

The Cluster-3 metric family, defined at the §52 close and measured since
the micro round (current values: the signed sheet's bank/fires/tx refs +
the dated run-log entries):

- **bits-per-hop** — total bits earned ÷ hops survived; the earn-curve
  signal. Split by source (win bounty vs daemon tally) when provenance
  matters — the 51a labeled portions make that free.
- **spend mix** — fraction of earned bits spent, split by sink (units /
  daemons / packets / removal), plus the **terminal bank** (bits held at
  run end — §50g's "dies holding ~50" read is the founding data point).
- **transaction rate** — fraction of runs that ever buy + purchases/run
  (§50g: ~24% / ~0.4). The transaction-starvation guard: a price read at
  near-zero transactions is not a price read (sweep `path.port` first).

Like win rate, these are STRATEGY-TIER metrics — read them at the anchors
AND the optimum; an earn/spend number quoted without its tier is noise.

## The protocol — the 5-step loop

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

### Isolation AND in-situ — they answer different questions

- **Forced isolation** (`--encounter=<id>`, controlled player state): *"is this
  encounter well-formed?"* — the tractable, ~1-D-per-knob tuning read for step 4.
- **In-situ** (full run): *"how does it land where it actually appears?"* —
  full-length runs read materially harder than short runs (depth compounding; a
  favorable map compounds across an encounter's turns). The step-5 verify is
  in-situ. **Don't tune *only* in isolation.**

### Strategy staleness

Step-4 multiplier changes shift the optimum, so the step-1 strategy goes stale
*within* a pass. Fine **if** step 5 re-derives — don't iterate step 4 many times
against a frozen strategy.

## The lever — the per-run difficulty multipliers

First-class **engine primitives** (X1 — shipped), NOT harness-only — the groundwork
for the future difficulty system. They live on the **run**, not the encounter:

- **`waveSize`** — scales the resolved wave **count** `C` (`resolveTotalCount` in
  [wave.ts](src/run/encounters/wave.ts)). The **action-economy** axis (more bodies).
- **`levelBudget`** — scales the resolved **level budget** `L`
  (`resolveLevelBudget`). The **individual-strength** axis (more total levels).
- Each defaults to **1.0**, sweep range **0.5–2.0**, applied to **every wave** the
  encounter fields (a boss applies it across all `stages`).
- **Source = the run, not the encounter.** The global default lives in
  `config/difficulty.json` (`waveSizeMultiplier` / `levelBudgetMultiplier`); a per-run
  override lives on `RunConfig` (the seam a future difficulty level / hop-ramp /
  ascension sets). `resolveDifficultyMultipliers` resolves `override ?? default`;
  `Run` threads the result into `WaveContext` at resolve time. There is deliberately
  **no per-encounter multiplier field** — the encounter's authored wave-spec budget
  stays its single source of truth.
- **Tuning bakes, it doesn't persist a multiplier.** The sweep drives the lever in
  isolation to find an in-band value, then that value is **baked into the encounter's
  wave-spec `factor`/`value`** and the lever returns to 1.0.

These are the two independent axes the resolver already separates (the K2 lesson:
count and strength are different levers, and **count hits the early game hardest**).

**Since §117 there are four multipliers and a difficulty system over them.** `bits`
(48f) scales every earn and `enemyMorale` (117a) the encounter's enemy pool; neither
rides `WaveContext`. The run's **Escalation level** (`RunConfig.escalation`, the
harness's `--escalation=<0..5>`, [config/escalation.json](config/escalation.json))
is the system this seam was left for: a level's factors multiply onto the four, and
the level, unlike the overrides, is saved in the run's snapshot, so `--escalation`
is legal with `--arbitrate`. The ladder's first read is the 2026-10-08 smoke in the
run log. The fold's table can be named too (`--prior-table=<file>`; the registry row
for the prior table says why). A batch run under the flag fails `--report`'s arm check,
so it is compared with its archive byte for byte.

**`levelBudget` × `levelCap` saturates.** A capped wave can't spend extra budget
(it clamps to `n·cap`), so a `levelBudget` sweep **plateaus** on a capped encounter.
To make the strength axis bite on a spike encounter, **uncap it** (the X groundwork's
per-wave `levelCap`, absent = uncapped). This is exactly why "uncap the spikes"
(Ronin-and-Mages, the boss) pairs with the multiplier work.

### Escape hatches (step 4.1 / 4.2 — both already in the data model)

- **Encounter `layouts?`** fit-filter — prune a brutal encounter×layout combo
  (intersected against the sector's layout pool). **Guard:** a boot check keeps every
  (sector, reachable hop, kind) with ≥1 eligible encounter + non-empty layout
  intersection, so you can't silently prune to empty.
- **Sector pool `minHop`** — gate an encounter off the early/late hops where it's
  mis-sized.

### Global `difficulty.json` still exists

It holds the four per-run multipliers and `startingBits`; the random wave's seven
keys (`budgetFactor`, `swarmMaxMultiplier`, `enemyArcherRatio`, …) went with
`rollEnemyWave` at §125e, as no run fielded it. For authored encounters the
per-encounter multipliers are the **finer, primary** instrument; fold the global
multipliers in only if the pool-ratio confound (below) demands it.

## Per-kind target bands — signed 2026-12-30, Round 15.5

Morale a fight costs, for act 1's average fight of each kind: **normal
4 · elite 8 · boss 12**, at a pool of 40; act 2 a tenth more, act 3 a
fifth more, each encounter within ½× to 1½× its kind's aim in its act.
The tables are [round-15.5-spec.md](round-15.5-spec.md)'s, Open, call 1,
and `tests/lab/curve.ts` holds them for `npm run lab -- levels`, which
reads every encounter against them. It replaces 4 · 12 · 20 (2026-11-05)
and X3's 3 · 6 · 10 at a pool of 20. A boss is judged across its whole
fight (`stages`). The RUN-shape bands are the signed sheet's.

Turns a won fight takes, on average over its kind in every act: **normal
2.5 to 3.25 · elite 4 to 5 · boss 5 to 6.5** (signed at §94, kept at
193c). The lab's page marks an act's average that is surely outside them;
a single encounter's turns are shown and not marked.

## The rarity verification protocol (standing since §88c, 2026-08-31)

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

*(The funnel + tiers and Mechanics, the Phase X sweep's funnel, its
`--preset` tiers and its internals, moved to
[archive/balance-header.md](archive/balance-header.md) at 150a.)*

## Caveats

- **Conserved difficulty (`waveSize` ↔ `levelBudget`):** the same total enemy power
  can spread wide (many weak bodies → action-economy pressure) or concentrate (few
  strong → individual threat). **Sweep them together** — they trade off. (The X
  analog of the old `budgetFactor` ↔ `swarmMaxMultiplier` conservation.)
- **Pool-ratio confound:** the no-attrition pools (`playerHealthMax` /
  `enemyHealthMax`, chip multipliers in `config/health.json`) can dominate win rate
  over per-turn difficulty. If a multiplier sweep **plateaus off-band** at the
  extremes, the *pools* are the lever — fold `health.json` in.
- **Bot lower-bound:** the search can't reach every comp (the composition blind-spot
  history). "No sampled strategy beats it" ≠ "unwinnable." Trust the BAND from any
  tier; trust the **OP/archetype** read only at FULL length. The margin is
  QUANTIFIED: the audition-searcher arm reads **~60% vs the ~80% human
  ceiling** (§57h, which halved the §52 ~50pt gap) — treat every ABSOLUTE
  win-rate target as bot-anchored; relative reads (gradients, bands,
  deltas) stay valid. The per-character workflow, consumption contract,
  and machine-checked sheet live in Protocol v2 above.
- **Noise vs bias (§68 doctrine, promoted at the 83-pre1 sweep):** for
  every pre/post comparison, n fixes SAMPLING NOISE (the n=80 floor) and
  arbitration fixes BIAS — don't conflate them when explaining a moved
  number.
- **Probes arbitrate, cells attribute (§55/§56 doctrine, promoted 2026-07-21):**
  the per-cell spot-check board is an ATTRIBUTION instrument — cell boards are
  volatile at 3-seed granularity under engine changes (§56e-pre: ~42% of probe
  seeds flipped outcome from a half-window timing shift, moving cells in BOTH
  directions). A cell read never arbitrates a global tuning call; the paired
  probe does. Diagnose on the targeted A/B, but **every fix re-runs the FULL
  board before commit** — the §54e amendment's 3-cell attribution fix regressed
  3 OTHER cells.
- **Mine the trace data before hardcoding introspection (§54c):** the trace
  table beat design intuition twice (the human's assassination tool is the
  leashed engage, not focus-mode — 3/197; "artillery" by capability needed
  reach 6, not 4). Check what the human actually does before encoding an
  assumption into a script or scorer.
- **A flat metric is only evidence after an uncensored covariate moved
  (§68e, promoted 2026-07-29):** before declaring a knob dead OR a metric
  trustworthy, check that at least one uncensored covariate responded. The
  five-point plagueSpreaders dose-response read taken/inst flat (15.7–18.2)
  while enemy-deaths/wave swung 6.7↔30.7 across the same points — the
  treatment was live and the RULER was right-censored (the per-instance
  pool-damage arrival-pin, the 2026-07-28 elite-censoring caveat). "The
  metric worked on the last read" says nothing about this population's
  sampling shape. And when censoring is the problem, prefer de-censoring
  the DESIGN (control the arrival state — the `--first-node=elite`
  precedent) over patching the estimator.
- **A decision-grade comparison names its baseline BATCH (promoted
  2026-08-04):** config-identical, by id — never "the last table in
  BALANCE." The 72e draw read almost published "empower Pick% rises 4→11"
  against a 72c-era table; the true config-identical baseline (the 72d2
  batch) read 14.3, flipping the conclusion to "the bigger hand DILUTES
  empower."
- **The horizon-blindness rule (promoted 2026-08-04):** before buffing a
  knob to move a DECISION-grade needle, check the knob's value lands
  INSIDE the rollout horizon; if not, judge it at run grade. 72e's two
  structural nulls in one cycle: port prices (bits abundant → price not
  binding; the horizon captures ~1 fire of stocked value) and elite cache
  chance (passives outlive rollouts; untaken elites never roll) — while
  the run-grade needle (act-1 shopper 0.65→0.80) carried the cuts'
  receipt. Run-grade and decision-grade instruments measure different
  horizons; attribute accordingly, never average them.
- **Probe-shape win rates are SHAPE artifacts, never balance signals
  (promoted 2026-08-04):** `--elite-chance=1` punishes the firer to
  0.15–0.175 — fresh-roster hop-2 elites are brutal. Read probe arms for
  their decisions; read balance from the natural shapes.
- **Bot-derived design bands apply the ~75%-of-human skill ratio at
  DESIGN time (promoted 2026-08-04):** the 72b terminal-reach band was
  trimmed 50–60 → 40–50 by the user on human-overperformance grounds —
  the ratio belongs in the proposal, not just the measurement.
- **Unmeasured elasticity → a two-point dose bracket before signing a
  magnitude (promoted 2026-08-04):** the 72f wall tune measured walls
  0.15–0.235 wanting 30–35; ×1.25 landed mid-band while ×1.5 cratered
  the finale (walls 0.69–0.74, wins ~0.13). Nobody guesses that
  steepness from the baseline — the bracket is one box-hour of
  insurance on every magnitude sign.
- **Fixed-hand probes over-weight fixed-hand channels (promoted
  2026-08-21):** 83b's Probe B guaranteed the healer on the board
  every fight, so the keystone-disable channel read as half the gap;
  live, draw dilution delivered ~15%. When a probe FIXES a variable
  the live game rolls, every channel touching it inherits the fix as
  an over-weight — probes rank stories, paired live batches size them.
- **Identical AGGREGATES on two forced arms prove nothing about the
  forcing (promoted 2026-08-21):** 83d's first-contact pair tied
  EXACTLY (0.492 both, 16:16) with 106/120 per-seed trajectories
  diverged — a genuine dead heat, one `git diff args` away from a
  false "forcing failed" alarm. Verify a forcing via per-seed
  trajectory divergence (totalTicks) + the batch args files, never
  via the aggregate.
- **decisions.csv null-arm semantics are PER-SITE (promoted
  2026-08-21):** at eventChoice null = the random NOMINEE (a boon IS
  taken; challenger pickRate counts only OVERRIDES); at rewardDaemon
  the polarity flips (null = accept). Read the site's `arbitrate*`
  header before interpreting a pick table — the 83e "boons declined"
  mis-read shipped and was corrected same-day off the user's
  disbelief check.
- **Cross-HEAD pooling is void (promoted 2026-08-21):** the n=120
  protocol's "free first 40" must come from SAME-HEAD batches (83a
  corrected its pooling; 83e/83f re-ran fresh baselines rather than
  pair against the ca4b042 confirms — and the n=120 walk twins then
  reproduced them exactly, which is what a sim-inert commit looks
  like when PROVEN rather than assumed).
- **Exact zeros across a candidate class are an instrument smell, not a
  finding (promoted 2026-09-02):** the v1-era prior table read 0.000 on
  nine packet rows at n=47–67 because the rollout clone could not USE
  what it was given (the spend column proved the candidate applied;
  the score never moved). The 84f2 inert-class tripwire — per site ×
  candidate class, the fraction of decisions whose candidate score
  differs from the null; 0% = structurally inert — is the one-column
  lint for the whole "clone can't use it" class and rides every
  default-arm batch (a WARN in the board's HEALTH section).

## Parallelism + the dwm leak (unchanged, environmental)

- **`--jobs=N`** (vector-level `child_process` sharding) — `jobs=1 ≡ jobs=N` is
  byte-identical (proven); purely wall-clock. Default ON for any multi-point sweep;
  size **~cores/2** for headroom. A lone `--search` / tiny grid stays single-process.
- ⚠️ **`dwm.exe` committed-memory leak** can kill burst child-spawning
  (`0xC0000142`) on a degraded Windows session. **Reboot before any heavy/overnight
  `--jobs` run**; `--jobs=1` is immune (it never spawns a child). Full post-mortem:
  [archive/dwm-leak-diagnosis.md](archive/dwm-leak-diagnosis.md). The overnight
  verify stays VPS-deferred for this reason.

## Commands

> The per-encounter flags below are **X2 — BUILT** (X2a–X2c, 2026-06-21).

- `npm run fuzz -- --search [--preset=quick|medium|heavy|overnight] [--jobs=N]` —
  best-achievable + gradient. *(built)*
- `npm run fuzz -- --encounter=<id> …` — force one encounter at every node of its
  KIND (per-kind-bucket aware, Wb4); the clean per-encounter sample. Loud-validated
  against the catalog. *(built — X2b)*
- `npm run fuzz -- --balance-sweep --knob=difficulty.waveSizeMultiplier --range=0.5:2.0:N \`
  `--knob2=difficulty.levelBudgetMultiplier --range2=0.5:2.0:N --encounter=<id> --tier=… [--jobs=N]`
  — the difficulty-multiplier grid (the GLOBAL `DIFFICULTY` lever under `--encounter`
  isolation; the knobs are X1's live `difficulty.json` keys, so the existing sweep
  engine drives them — no per-encounter field). For a boss/elite, add `--hops=2
  --roster=<leveled>` so every run is that fight. *(built — X2a/X1)*
- `npm run fuzz -- --per-encounter | --per-layout | --per-hop` — pool-damage +
  outcome rollups (`--per-encounter` = X2a: player pool damage TAKEN per instance +
  per wave, keyed by encounter id; the other two pre-built).
- Every batch writes `fights.csv`, a row a turn: the encounter, the layout, the
  squad's size and mean level entering it, who won, what it charged the player's
  pool, and the camps standing and who cleared them
  ([tests/fuzz/fights.ts](tests/fuzz/fights.ts)). One visit to an encounter is the
  rows that share seed, strategy, sector and hop: `playerCharge` summed over them is
  the cost the per-kind bands compare, and a last `enemyPoolAfter` of 0 is a win.
- `--seed-offset=N` — base the eval seeds past the tuned range (the config-overfit
  holdout); run / search / sweep. *(built — X2c)*
- `--sector-hops=N` — N hops per act, N+N+N since 145g (67c); run / search /
  sweep incl. `--jobs` shard children; suppresses preset hop counts; excludes
  `--hops` (flag-level bail). *(built — 68b)*
- `--grant=<id>[,<id>…]` — hand the run any daemon/packet/unit free at
  construction (run mode; inert grants byte-identical). The paired
  marginal-value instrument — see Protocol v2. *(built — 68b)*
- `npm run balance:board -- --plan | --run | --report` — the executable board
  (the doctrine instrument set diffed vs the signed sheet). *(built — 68c)*

---

## Run log

*(Append per change: what changed → band / gradient / per-encounter pool-damage
deltas. The pre-X H7c→O log lives at
[archive/balance-h7c-O-log.md](archive/balance-h7c-O-log.md).)*

- **2026-06-21 — protocol overhauled for authored encounters.** Old global-knob log
  archived. Phase X reshaped to build-then-sweep: X1 the `waveSize`/`levelBudget`
  multipliers as first-class engine primitives, X2 the per-encounter harness
  (`--encounter`, per-encounter pool-damage telemetry, the in-memory multiplier
  sweep, `--seed-offset`), X3 the 5-step sweep above. Decisions locked: gradient >
  win rate; metric = pool damage; multiplier range 0.5–2.0 applied per-encounter to
  all waves; per-kind bands data-first (tentative elite 2× / boss 4×); build
  `--seed-offset` for the held-out verify.
- **2026-06-21 — X1 shipped: the lever as a per-run seam, not a per-encounter field.**
  `waveSizeMultiplier` / `levelBudgetMultiplier` added to `config/difficulty.json`
  (default 1.0) + a `RunConfig` per-run override (the future difficulty-system seam);
  `resolveDifficultyMultipliers` resolves `override ?? default`, `Run` threads it into
  `WaveContext`, the resolver scales `C` (`resolveTotalCount`) and `L`
  (`resolveLevelBudget`, saturating against `levelCap`). **Model revised from the
  overhaul's first cut** (a per-encounter multiplier field on the Encounter schema):
  the lever is global/per-run and tuning BAKES into the wave-spec budget, keeping the
  encounter's authored budget its single source of truth — so X1 touches no encounter
  schema. Proven **1.0 ≡ pre-X1 byte-identical** (fuzz:smoke 205); the encounter
  editor gains a preview-only difficulty slider. Sweep readings still to come (X2/X3).
- **2026-06-21 — X2 shipped: the per-encounter balance harness** (X2a `99acbf7`
  per-encounter pool-damage telemetry + `--per-encounter`; X2b `3a0f66c`
  `--encounter=<id>` force-select, per-kind aware, via a `RunConfig.forcedEncounterId`
  seam; X2c `cce21f4` `--seed-offset=N` held-out holdout). The metric is **player
  pool damage taken** (the chip's `enemy` field × `HEALTH.chipMultiplier`), reported
  per instance + per wave. **The multiplier sweep needed no new build** — X1 made
  `waveSize`/`levelBudget` live `DIFFICULTY` keys, so `--balance-sweep
  --knob=difficulty.waveSizeMultiplier --encounter=<id>` already works. First read
  (greedy, 8 seeds, natural full runs, UNTUNED): elites `brigand-champions` ~16 /
  `warband-vanguard` ~12 and the boss `bandit-king` ~24 lead per-instance pool
  damage; normals span `adventurer-with-guards` ~11 down to `highwaymen` ~0. NOT a
  tuning pass — just the harness's first sanity read; the X3 5-step sweep is next.
  **X2d** extended `--hops`/`--roster` to the plain run mode (was sweep/search-only),
  so a boss/elite isolation telemetry read works standalone (`--encounter=bandit-king
  --hops=2 --roster=<leveled> --per-encounter` → 12 boss instances vs 1 in a full run).
- **2026-06-21 — X3 the band RE-DERIVATION (the 5-step sweep).** The pre-X band was
  **invalidated, not perturbed** — the heavy full-length `--search` of the authored
  catalog won **0.0% held-out / 6.7% train**: near-unwinnable end-to-end, the gradient
  flat AT THE FLOOR. Root cause: the old `1.25 × 1.5` band was tuned for SINGLE random
  waves, but authored encounters `loop` over their `healthPool` (~3 waves each), so the
  same per-wave budget × N waves ran far over the 20-pool. Per-kind bands set
  **data-first WITH the user** (player pool 20, ~2–3 rests × 5, ~8–10 fights/run):
  **normal ≈ 3 · elite ≈ 6 (2×) · boss ≈ 10 (~3×)** pool-damage-taken/instance; scope
  = **content only** (bake into wave-spec budgets + `healthPool`; the pool/rest economy
  held fixed); the easy normals **brought up** into band.
  - **Method:** coarse knockdown vs a fixed reference → **re-derive** the optimal on the
    rebalanced content (`--search` heavy, jobs=8) → fine-tune vs the true gradient →
    **held-out verify** (`--seed-offset=5000`). The lever is the per-encounter
    `count.factor`/`levelBudget.factor`/`healthPool`; **pool damage is super-linear** in
    the per-wave budget (winning the wave craters it), so spikes need aggressive cuts.
  - **Result (optimal in-situ):** win rate **0% → 36.9%** (greedy 13.1%) — a **+24pt
    skill gradient** where there was none; smooth funnel (hops 0–9 ≤9% death) with the
    boss as the climactic wall (hop 10 ≈ 43–55%). Per-encounter, baseline → final
    pool-damage: warband 20.2→~7, boss 19.0→**8.5**, adventurer-with-guards 11.3→2.8,
    brigand-champions 9.7→~6–8, brigands 7.0→2.5; the easy normals raised
    highwaymen 0.3→2.2 / deserters 0.9→2.9 / ronin-vs-mages 1.6→1.4. **Held-out verify
    (offset 5000): bands HOLD out-of-sample** — normals 2.2–3.4, boss 10.8; best-
    achievable ~37% train. Config is NOT seed-overfit.
  - **Two planned items the data RETIRED:** the deferred **"uncap the spikes"** — the
    boss/ronin-vs-mages were *over* budget, not under, so uncapping (which RAISES
    difficulty) was exactly wrong; **no uncaps applied** (ronin re-capped after an
    overshoot to 7.7). And the **brigands anchor** (pinned faithful to `rollEnemyWave`)
    was retuned — X is "the conscious retune point" the anchor test itself named — and
    `brigands.test.ts` re-baselined to assert its own authored spec (derived from config,
    not the old generator).
  - **Elites stay under-sampled in-situ** (the optimal skips the optional detours);
    forced isolation (greedy, leveled roster) put both ≈ 2.4× a normal — leaning slightly
    hard, acceptable for optional detours (`warband` is mage-driven by design). Their
    final feel is a playtest call. **Test fix:** post-X3 some normals pool deeper than
    `HEALTH.enemyHealthMax` (highwaymen 10 / deserters 9), so the `winEncounter` test
    helper's one-chip default (8) no longer cleared them → defaulted to clear any pool
    (`resolveTurn` floors `enemyHealth` at 0, so over-chipping is safe).
- **2026-06-27 — §33 the Cluster-1 balance closer: the §29-archetype showcase
  content tuned into band.** Four draft encounters built on the §29 afflicter/
  summoner/chain roster were stabilized (`ce45ca5` — banditQueen's reversed stage
  thresholds fixed 0.33↔0.66 so its middle stage actually runs; catalog-enumeration
  tests updated; the levelCapMigration proof scoped to the 9 pre-migration ids) then
  tuned **encounter-local only** (the user chose NOT to touch the global §31c summon
  scaling — Shaman's math is untouched). Forced-isolation reads (greedy, leveled
  rosters, `--jobs=1`), baseline → final pool-damage/instance:
  - **darkMagicPosse** (normal, shaman flood): **25 → ~6.1**. The dominant lever was
    the fixed shaman counts (count.factor is INERT on an all-`fixed` wave — only
    `weight` units draw from `C`); cut shaman 5→1 / 3→1, corrupter 2→1, `levelBudget`
    1.25→1. At its minimal-content floor it still reads ~2× band — the summon-flood +
    confusion/poison disruption hard-counters the bot's mercenary+ranged duopoly (the
    "hard-for-the-duopoly ≠ hard-by-design" caveat; greedy is a lower bound, so ~6 by
    the bot ≈ ~3–4 by diverse human play). Left as the deliberately-hard "scary" road
    fight — **final feel is a playtest call.**
  - **elementalTrio** (normal): **8.3 → ~2.5**. `count.factor` 1.5→1 all waves +
    catapult 2→1; `levelBudget` 1.25→1 on waves 1–2, kept 1.25 on the ice_mage/catapult
    climax (beefier casters over more bodies, on-theme).
  - **plagueDoctors** (normal): **1.5 → ~3.8** (brought UP) — corrupter 2→3,
    `count.factor` 1.5 (more ghoul fillers).
  - **banditQueen** (boss): **4.5 → ~11.1** (brought UP) — `healthPool` 8→20, matching
    `bandit-king`; reads a touch under king's ~14.4 at the same boss roster, fitting an
    alternate boss. Config + tests only, no snapshot bump; 1403 main + 210 fuzz:smoke
    green. **Pending: the user's playtest + the 33c held-out (`--seed-offset`) verify.**
- **2026-06-27 — §33c the STRATEGY RE-DERIVATION + drift fold-in (the closer's verify;
  `e059574`). User playtested & LOVED.** The §29 draft pool grew **9→18 archetype
  dimensions** since X3 (reaver/corrupter/stormcaller/shaman are `draftable`), so the
  X3-derived optimum was **structurally stale** — its per-archetype strategy vector
  couldn't even express a preference over the new picks (the recruitable-content thread
  the user flagged). Re-derived the optimum (heavy `--search`, jobs=8) on the current
  content:
  - **Run health (in-situ, 120 seeds):** optimum **25.0%** / greedy **10.0%** →
    **+15pt gradient**; smooth funnel (hops 0–9 ≤10% death), boss wall hop 10 **51.6%**
    (X3's 43–55% target). shaman/corrupter/reaver are FAVORED picks; the optimum shifted
    OFF the merc+ranged duopoly to a magic/constitution caster-summoner comp — **none OP**
    (win didn't run away; §31c's summon-OP fear unrealized). **The duopoly DISSOLVED
    rather than re-monocultured** → 33c's "duopoly fold-in" is resolved by the new content;
    no separate tuning.
  - **Drift fold-in (forced-isolation tuning calibrated to the RE-DERIVED optimum —
    greedy-isolation mis-rated elementalTrio 2.5 vs the optimum's 0.5):** isolation
    PDmg/instance baseline → final — elementalTrio 0.5→**2.7**, brigand-champions
    2.1→**6.6** (OLD elite softened by the new optimum), bandit-king 6.4→**10.0** (OLD boss
    softened), banditQueen 11.6→**10.7**, plagueDoctors **3.8** + darkMagicPosse **6.7**
    (the two intentionally-spicy §29 showcases, left slightly hot). Levers: `healthPool` /
    `levelBudget` / `count.factor` (the §33b lesson — `count.factor` inert on all-`fixed`
    waves).
  - **⭐ Isolation vs in-situ (the round that taught the lesson):** optional-detour elites
    + climactic bosses read HOTTER in-situ than isolation (depth-compounding premium,
    X3-consistent — X3's own "elites leaning slightly hard, acceptable"). An in-situ trim
    round chased **small-sample NOISE** (elites appear ~16–31× in-situ vs 60–71× in
    isolation; trims moved nothing reliably) and was **reverted** — tune to the stable
    isolation read, accept the in-situ premium.
  - **Held-out verify (`--seed-offset=5000`):** win **24.2%** + bands hold out-of-sample
    (bosses banditQueen 12.4 / bandit-king 9.2; normals cluster ~2–4), **not seed-overfit.**
  - **The win-rate cost:** optimum win dropped **32.5%→~25%** — the honest consequence of
    folding the soft content UP into band. The bands are correct by construction; a softer
    overall run is the **global difficulty multiplier** (`waveSize`/`levelBudget`) /
    pool-rest economy — a run-level knob OUT of §33's content scope. **User playtested the
    rebalanced content & LOVED it** → no ease applied.
  Config-only (16 value swaps in `encounters.json`, no structural change); no snapshot
  bump. 1406 main + 210 fuzz:smoke green, typecheck clean. **§33 (33a→33b→33c) COMPLETE &
  user-confirmed; ▶ §34 Polish next** (34a double-KO soft-lock / 34b blank ability rows).
- **2026-06-29 — §36d the fuzz re-baseline under non-instant moves (the claim system).**
  Cluster-2 Phase 36 made moves NON-INSTANT (36b: the logical position flips at the 50%
  mark; a unit holds a *claim* on its destination across the open window) — a real
  combat-timing change (when melee connects / when targeting re-reads the still-arriving
  target), so the win-rate baseline gets re-read. **No config touched** since §33c, so this
  is a pure ENGINE delta against §33c's recorded greedy 10.0% (seeds 1–120). Method =
  hold the strategy FIXED (the reproducible `greedy`/`pure-random` baselines; the §33c
  *searched* optimum vector wasn't saved), change only the engine, measure.
  - **Occupancy invariant (§35d) HOLDS across the open claim window** — `assertOccupancy`
    on (no two units share a cell per plane after any tick) across the 12+12-seed committed
    smoke AND a broader 40+40-seed temp corpus (greedy + pure-random, non-instant moves +
    claims live; ~80 full runs, hundreds of thousands of ticks). The load-bearing safety
    property the claim/flip timing could have reopened is clean.
  - **Win rate — NO DETECTABLE SHIFT.** greedy **7.5%** / pure-random **15.8%** (in-sample,
    seeds 1–120) vs greedy **14.2%** / pure-random **11.7%** (held-out, `--seed-offset=5000`),
    **0 hangs** in all four 120-seed runs. The two greedy samples (7.5% / 14.2%) **bracket**
    §33c's 10.0%: a 6.7pt swing between two n=120 samples ⇒ greedy seed-variance is ±~3.5pt
    here, which swamps the in-sample −2.5pt. So the non-instant-move timing produced no
    win-rate move the bot can see (consistent with 36c being provably inert + 36b's flip
    being a subtle timing nudge). **Carried to §41:** the precise melee/ranged
    characterization + any rebalance, which gets the full `--search` re-derivation budget
    (re-saving the optimum vector this round retired). No config change, no snapshot bump;
    1458 main + 212 fuzz:smoke green. **▶ Phase 36 (36a→36d) COMPLETE; §37 Terrain next.**
- **2026-07-04 — §41 the closing balance pass: a documented NO-OP (the Cluster-2 closer).**
  The §35–40 spatial layer (occupancy core / non-instant move timing / terrain mods /
  multi-tile footprints / destructibles) reshaped board control + the to-hit layer, so the
  BALANCE.md loop was re-run scoped to what moved. **No config touched** — a pure ENGINE
  re-baseline like §36d. Method: heavy full-length `--search` (120 vectors / 30 train / 10
  test, jobs=16, ~11 min) re-derived the optimum (re-saved to `best-strategy.json` — §36d had
  retired the vector), then per-encounter / per-hop telemetry gathered UNDER THE FIXED OPTIMUM
  (BALANCE.md step 2 — NOT greedy) in-sample + held-out (`--seed-offset=5000`).
  - **Reproducible anchors — no win-rate shift.** greedy 13.3% (in) / 11.7% (held) ·
    pure-random 14.2% / 10.8% — all inside §36d's ±~3.5pt seed-variance band; balance-config
    unchanged since §36d, so this isolates §37+§39+§40 as balance-neutral. 0 hangs across 480
    runs (the labyrinth 15×15 slow maze did NOT hang).
  - **Optimum in-situ — healthier than §33c.** win **35.0%** (in) / **33.3%** (held) vs §33c
    ~25%; **+22pt** gradient over greedy; boss wall hop-10 death **48% / 42%** — dead-on §33c's
    43–55% design target; early funnel (hops 0–9) ≤9% death. The **§33 caster-summoner
    equilibrium HOLDS** (optimum favors shaman/reaver/ghoul; mercenary −0.83 / ranged −0.81 /
    mage −0.88 disfavored — NO merc+ranged relapse).
  - **The greedy-vs-optimum correction (the round's methodology re-learning of §33c).** The
    FIRST telemetry pass used greedy/pure-random and flagged banditQueen ~12.5 (boss, band ~10)
    + ronin-vs-mages ~5.4 (normal, band ~3). Re-gathered UNDER THE OPTIMUM both softened:
    banditQueen **10.0** on-band (greedy had inflated it ~+2.5 — the §33c "greedy mis-rated
    elementalTrio 2.5 vs the optimum's 0.5" trap). A forced-ISOLATION read of ronin
    (`--encounter=ronin-vs-mages` under the optimum, 642/634 instances) landed **3.4 / 3.4** —
    on the ~3 normal band; the in-situ ~4.25 is the in-situ premium §33c says to ACCEPT.
    bandit-king 9.9/8.1, elites clustered on/under band. **Every flag dissolved → no dial
    tuned.**
  - **Terrain-density content call — settled with data.** The §37 mod tiles are HEAVILY
    exposed, not dormant: the "The Start" pool (13 weight-units) puts ~31% of battles on a
    33–73%-modded map (icebergs 73% / isthmus 58% / desertFortress 57% / fetidPond 33% —
    ice/deep_water/sand/hills/mud), plus procedural's shallow_water. Balance stayed neutral
    anyway because terrain mods are **symmetric** (they apply to whichever unit stands on the
    tile). So the uniform-vs-curve question resolves: **KEEP the clustered authoring** —
    density is flavor, not a balance lever.
  - **Rubble HP (25/60/110, "UNTUNED")** stays a PLAYTEST-feel call — destructibles are too
    rare in natural runs to register in the sweep; out of the fuzz-neutral scope.
  - Docs-only close (BALANCE §41 + HANDOFF/ROADMAP/memory); no config, no snapshot bump; 1677
    main + 212 fuzz:smoke green. **▶ Phase 41 + Cluster 2 (Spatial & Movement) COMPLETE &
    user-confirmed; NEXT = Cluster 3 (Economy).**
- **2026-07-06 — §46b the Pathfinding-Audit closer spot-check: ACCEPT + RE-BASELINE, no
  config change (the ceiling moved, the floor didn't).** The §42–45 movement round
  (bias fixes / WaitAction / vacancy costs / wait-vs-sidestep / stable-route margin)
  shifted battle outcomes — the §45c fuzz probe filed the hint ("greedy runs go deeper"),
  and this scoped re-run of the §41 methodology quantifies it. Method: heavy `--search`
  re-derive (preset=heavy 120/30/10, jobs=16, samplerSeed=1 — the SAME 120 candidates +
  train seeds as §41) → anchors + telemetry UNDER THE FIXED OPTIMUM, in-sample + held-out
  (`--seed-offset=5000`), 120 runs/batch → forced-isolation reads for everything the
  natural tables flagged. **1,440 measured runs, 0 hangs.**
  - **Anchors — the floor is STABLE.** greedy 10.0 (in) / 14.2 (held) vs §41's 13.3/11.7 ·
    pure-random 12.5 / 14.2 vs 14.2/10.8 — all four inside the ±~3.5pt seed-variance band.
  - **The ceiling is NOT — real engine drift, isolated on a fixed strategy.** §41's own
    winning vector, re-run unchanged: win **25.0% (in) / 24.2% (held)** vs its §41 reads
    35.0/33.3 — **−10.0/−9.1pt, consistent across BOTH seed sets** (so not seed noise, and
    the anchors rule out a floor shift). A fresh search over the *identical* candidate pool
    recovers in-sample to **30.8%** but only **22.5%** held-out: best-achievable now reads
    ~31/~24 vs §41's 35/33. Part staleness (§41's vector was tuned to pre-§45 movement),
    part a genuinely harder top end. **Skill gradient stays steep: +20.8pt in-sample**
    (30.8 vs greedy 10.0; §41 +22) — the health metric holds.
  - **Why (the mechanism, briefly):** §45's cooperation is symmetric, but its benefit
    isn't uniform — big melee-heavy teams pushing chokepoints gain the most from queue
    conversion + no-dither lanes, and at the wall that's the ENEMY (boss waves field 7–8
    units vs the player's 6). Fights resolve more decisively; runs go deeper (greedy avg
    hop 7.22, capped draws down); the bot's linear policy finds less edge at the top.
  - **Per-encounter bands — HOLD; the natural-table boss spikes were sample noise.**
    Normals/elites on-band in natural runs (ronin-vs-mages 3.3/4.7 ≈ its accepted in-situ
    premium; elites 4.0–6.3 vs band ≈6). The bosses flagged in natural runs (banditQueen
    12.6/**15.2**, n=37/24) → forced isolation under the fixed optimum (n=79 in / 66 held):
    **bandit-king 10.6/10.4 · banditQueen 11.8/10.3 — ON the ≈10 band** (banditQueen's
    in-sample +1.8 ≈ an in-situ-premium-sized residual, held-out on-band). **No off-band
    encounter → no dial, per protocol.**
  - **Boss wall (hop-10 death): 53% (in) / 59% (held)** vs the 43–55% design target and
    §41's 48/42%. In-sample inside; held-out 4pt above. With both bosses ON-band in
    isolation, the elevation is the weaker-arriving-optimum effect, not boss overweight —
    tuning boss budgets down would push them UNDER band. **Filed as the WATCH ITEM for
    Cluster 3's balance pass** (run-level economy — pool/rest — is the native lever if the
    top end should come back up; re-read the wall there).
  - **The §33 equilibrium HOLDS as a class — and rotated within it.** No merc+ranged
    relapse (new optimum: mercenary −0.26 / mage −0.60 / ronin −0.89 disfavored; ranged
    ~0.1 neutral). But the favored SET moved: §41's reaver/shaman/ghoul → warlock 0.99 /
    ghoul 0.93 / ice_mage 0.89 / corrupter 0.76 / banshee 0.76 / stormcaller 0.70. Same
    candidate pool, same train seeds, different winner — §45 changed which casters shine
    (better lanes reward backline-heavy comps). Content-neutral; noted for Cluster 4
    (Drafting) flavor awareness.
  - **Early funnel ≤9%/hop (hops 0–9), 0 hangs, labyrinth included.** Capped draws 12–23
    per 120 — in family with §41.
  - **VERDICT: the §45 movement layer is balance-ACCEPTED, not balance-neutral** (contrast
    §41's spatial layer, which WAS neutral): every design target holds (bands · gradient ·
    equilibrium-class · funnel · in-sample wall), the one edge-high number (held-out wall
    59%) is filed for Cluster 3, and the §46b readings become the comparison baseline going
    forward (fixed-vector probes: re-run `best-strategy.json` before/after any future
    engine round — the cheapest ceiling-drift instrument this round leaves behind).
    Docs-only close; no config, no snapshot bump.

- **2026-07-09 — §48g the Rewards-phase closer re-baseline: STABLE — the reward economy is
  outcome-neutral at launch numbers (fixed-vector probe flat; anchors within noise).** §48
  is an engine round twice over: two new run-level RNG streams shift every per-encounter
  fork (48b, append-after-daemonRng), and the reward economy itself now grants loot
  daemons mid-run (the harness accept-all policy takes them). Method: the §46b
  fixed-vector doctrine — 4 × 120-run batches (greedy + pure-random anchors · §41's
  winning vector re-run unchanged, in-sample + `--seed-offset=5000` held-out), 480
  measured runs, **0 hangs**, capped draws 11–19/120 (in family).
  - **The fixed-vector probe is FLAT: 25.0% (in) / 25.0% (held) vs §46b's 25.0/24.2** —
    the cheapest ceiling-drift read says the ceiling didn't move. Anchors: greedy 12.5%
    (§46b 10.0) · pure-random 14.2% (§46b 12.5) — both +~2pt, inside the ±~3.5pt
    seed-variance band and directionally consistent with free loot idols.
  - **Why so quiet:** bits have NO spend surface until §50 ports, so the only
    outcome-coupled reward is the daemon drop — elite-gated at chance 0.35 through a
    7-idol table that owned-exclusion thins further. The economy's outcome lever arrives
    with ports; today's rewards are mostly banked potential. (Per-daemon splits shifted
    seat-to-seat as the stream re-alignment re-dealt arms — expected, not signal.)
  - **Natural-table spot reads (greedy, small-n — hints per protocol, not dials):**
    bosses banditQueen 9.1 / bandit-king 9.0 PDmg/inst (≈10 band holds); elites 6.0–10.0
    vs band ≈6 (warband-vanguard's 10.0 at n=18 is the §46b-style natural-run spike —
    forced isolation owns the verdict if §52 cares); normals 2.3–4.5 vs band ≈3.
  - **VERDICT: re-baseline ACCEPTED, no config change.** The 48g batches
    (`tests/fuzz/output/48g-{greedy,random,fixed-in,fixed-held}`) supersede §46b as the
    comparison baseline; the boss-wall watch item (held-out 59% at §46b) stays FILED for
    §52's cluster-closing pass, where `bitsMultiplier` (48f) + ports give run-level
    economy its first real levers.

- **2026-07-10 — §49h the Packets-phase closer sweep: HEALTHY, deliberately light — NOT a
  re-baseline (the 48g batches stay the comparison baseline).** §49's outcome coupling is
  one notch below §48's: every battle stream is untouched (the fire engine is run-level;
  `passIsFinal` is validation-only, the 49d bots were already strict-compliant), and the
  only outcome-coupled config change is reward-table dilution — `daemon-cache`'s daemon
  odds drop 7/8 → 7/11 with the three packet entries (slightly fewer loot idols per
  elite), and `bits-small` stops being a zero-draw singleton (one new `rewardRng` draw per
  sample; isolated stream, reward outcomes only). Packets themselves are OUTCOME-INERT in
  the harness — the fuzz policy accepts-if-room but never fires (the noted future
  fire-policy arm, possible since 49d precisely because pass/fire state is engine-level).
  Method: the standard 20-seed sweep (`npm run fuzz`), not the 480-run fixed-vector
  protocol — proportional to the coupling (the §47-close precedent: no BALANCE entry at
  all; §49 gets the spot read because a table shape DID change).
  - **greedy 20.0% / pure-random 15.0%, 0 hangs, capped draws 2–3/20** — vs the 48g
    n=120 anchors (12.5 / 14.2), inside the n=20 binomial band (±~8pt); no directional
    read at this n, and none sought. The health signals (hangs, caps) are the sweep's
    real payload: both clean.
  - **VERDICT: phase close ACCEPTED, no config change.** Packet drop weights ship rough
    BY DESIGN — §52's cluster-closing pass owns the tuning, with the fire-policy fuzz arm
    as its instrument if packet POWER (not just drop rate) needs measuring; the boss-wall
    watch item stays FILED there too.

- **2026-07-10 — §50g the Ports-phase closer re-baseline: STABLE — ports + the purchase
  policy are outcome-neutral at anchor level, and the spend surface is BARELY COUPLED in
  bot play (the §52 headline).** §50 is an engine round twice over (Run v33→v35: the port
  node kind regenerates map-kind assignments on some paths — battles → ports — and two new
  port streams append; the 50c 200-seed oracle proved structure/rest/elite/boss placement
  byte-identical, so only kind + streams moved) AND the harness gains its first SPEND
  behavior (the 50g purchase policy: buys daemons → units → packets-if-room, default-on,
  the reward accept-all analog). The 48g CSVs were stale for comparison since 50c; these
  batches supersede them as the comparison baseline. Method: two 120-run anchors
  (`tests/fuzz/output/50g-{greedy,random}`); the FIXED-VECTOR probe is deliberately absent
  — the §41 winning vector's weights file predates the `port` path-weight key and fails
  `loadWeightsFile` (the 50c carry), so the probe re-runs at §52 after `--search`
  regenerates it. New summary.csv columns (appended last): `portPurchases` + `finalBits`.
  - **greedy 12.5% / pure-random 10.8%, 0 hangs, capped draws 25 / 14 per 120** — vs the
    48g anchors 12.5 / 14.2: greedy EXACT, random −3.4pt (inside the ±~3.5pt band).
    Ports replacing some battles + buys changing rosters did not move the anchor ceiling.
  - **The purchase read (the §52 pre-instrumentation earning its keep): only ~24% of runs
    ever buy (29/120 greedy, 28/120 random), ~0.4 purchases/run, and runs die holding
    ~50 bits on average.** Two compounding causes, both named for §52: the scored/greedy
    path weighting carries `port: 0` (ports are optional detours the bots don't seek),
    and prices sit high relative to mid-run bank (~1 daemon ≈ 3–4 normal-win bounties).
    §52 must sweep `path.port` alongside prices + `bitsMultiplier`, or the price read is
    transaction-starved.
  - Per-daemon splits (n=10–25/bucket) remain seat-level noise — no read taken (the 48g
    discipline); the daemon-price spread (50f) gets its verdict from §52's forced arms if
    sought.
  - **VERDICT: re-baseline ACCEPTED, no config change.** Prices ship launch-rough BY
    DESIGN (50a/f); the boss-wall watch item (held-out 59%, §46b) stays FILED for §52,
    which now owns: the fixed-vector regeneration + probe, the `path.port` weight sweep,
    prices + `bitsMultiplier` at the optimum, and the packet fire-policy arm decision.

- **2026-07-11 — §52 the Economy-cluster closer: NO MEASUREMENT RUN — the pass's result
  is a CALIBRATION FINDING about the instrument, not a tuning read on the game.**
  Method: the kickoff code-reality audit + the user's playtest report; zero batches,
  deliberately — a heavy `--search` against the current bot would derive an optimum the
  next round immediately replaces (dead compute), and prices tuned at a fictional
  optimum are fictional prices.
  - **The finding: bot best-achievable ~30% (§46b ~31 in / ~24 held) vs the user's
    native win rate ~80% (self-report, error bars honest) — a ~50pt human–bot gap.**
    Localized by ELIMINATION: the user wins usually without recruiting and without
    daemon mechanics, so the run-level strategy layer isn't the edge — the battle-layer
    objective handling is (J4's static proclivity draw vs closed-loop human control).
  - **The human edge is TRAFFIC MANAGEMENT, not targeting** (user introspection,
    worklog §52): un-jamming melee stuck behind own ranged (fall back → re-sort →
    re-engage), stopping short of hazard terrain, choke holding, the spiral
    opposite-spawn burn cheese (attrition wins without fighting), focus fire mainly as
    cohesion (catapults the one assassination target). The §42–46 round's residual:
    unit-level cooperation is fixed; composition-level traffic is objective-layer work.
  - **The human's ~20% losses are REACTION-TIME cells** (spawn-in-range alpha strikes:
    funnel / adjacent-spiral vs ronin+mages; artillery company on strafing funnel;
    junction ambush) — a loss mode a tick-0 bot is IMMUNE to. Expect per-fixture sign
    flips in paired comparisons; that's signal, not noise.
  - **Consequences:** every ABSOLUTE bot-anchored target — including the boss-wall
    43–55% design target the §46b rider measures against — needs re-derivation once a
    realistic bot exists; RELATIVE reads (gradients, per-encounter bands, before/after
    deltas) remain valid, so the run log's history stands. The bot-lower-bound caveat
    (protocol header) now carries the quantified margin.
  - **The rider: RE-SCOPED, not resolved-by-tuning** — the boss-wall verdict moves to
    the interstitial round's re-anchoring phase, per the §52 charter's own escape
    clause ("resolved or re-scoped"). Alongside it move: the fixed-vector probe
    regeneration, the `path.port` sweep, prices + `bitsMultiplier`, packet drop
    weights, the fire-policy arm, and the expressive economy-strategy design (one
    scored vector; recruit-scorer reuse for port units) — the full agenda: worklog §52.
  - **VERDICT: Cluster 3 closes with economy numbers launch-rough BY DESIGN**, awaiting
    the interstitial's realistic optimum (rung ladder: recorder + gauntlet → reactive
    traffic scripts → gated portfolio rollout search → economy expressiveness → the
    real balance pass). The 50g anchor batches stay the comparison baseline; the
    economy metric family above is defined and waiting for its first data.

- **2026-07-12 — §53e the GAUNTLET bot baseline (micro round, Rung 0). ⚠ SUPERSEDED
  same day as the 53g comparator by §53e.2 below (the STANDARD-ROSTER context);
  this fresh-team table stays as the contrast row (`npm run gauntlet -- --fresh`).**
  Method: `npm run gauntlet` — the 10 shape-locked cells (worklog §53) × 3
  fixed seeds × objective arms `none`/`random`; run-level strategy `greedy`
  (`path:elite` for the elite cell); `daemon=none` (no pre-turn choices — the
  paired-seed contract); each cell a minimal run (`hops=2`; elite `hops=4` —
  a 3-hop map can NEVER host an elite, the scatter min-spacing; seeds
  scan-verified). "cleared" = the target encounter's node was advanced past.
  ⚠ **Context caveat:** cells run vs FRESH seed-rolled default starting
  teams at full pool — easier than the mid-run contexts the killer cells
  were reported in. The paired human read (53g) shares the exact context, so
  the comparison stands; do NOT read these as run-level rates.

  | cell | arm | cleared | draws | deaths | avg ticks |
  |---|---|---|---|---|---|
  | alpha-funnel | none | 3/3 | 0 | 24 | 1635 |
  | alpha-funnel | random | 3/3 | 0 | 32 | 2178 |
  | alpha-spiral | none | 3/3 | 0 | 33 | 834 |
  | alpha-spiral | random | 3/3 | 1 | 40 | 941 |
  | artillery-funnel | none | 3/3 | 0 | 24 | 2606 |
  | artillery-funnel | random | 3/3 | 0 | 13 | 1924 |
  | junction-elite | none | 2/3 | 0 | 57 | 1068 |
  | junction-elite | random | 2/3 | 0 | 68 | 1418 |
  | unjam-corridors | none | 3/3 | 0 | 28 | 1848 |
  | unjam-corridors | random | 3/3 | 0 | 18 | 1748 |
  | fire-edge | none | 3/3 | 1 | 67 | 1861 |
  | fire-edge | random | 3/3 | 0 | 58 | 1784 |
  | choke-isthmus | none | 3/3 | 0 | 8 | 1254 |
  | choke-isthmus | random | 3/3 | 0 | 9 | 1047 |
  | stall-spiral | none | 3/3 | 0 | 10 | 419 |
  | stall-spiral | random | 3/3 | 0 | 23 | 581 |
  | focus-river | none | 3/3 | 0 | 20 | 960 |
  | focus-river | random | 3/3 | 0 | 7 | 556 |
  | boss-fortress | none | 2/3 | 0 | 58 | 1487 |
  | boss-fortress | random | 0/3 | 0 | 80 | 1800 |

  - **Reads:** the bot CLEARS every normal cell 3/3 on both arms — at
    fresh-team strength, cell *clearing* is not the discriminator; the
    discriminating signals are **deaths** (8–68 across cells), **draws**,
    **ticks**, and the elite/boss cells (elite 2/3 both arms; boss `none`
    2/3 vs `random` 0/3 — the only arm gradient, and it points the expected
    direction). The 53g human session reads PAIRED per-cell deltas on these
    same seeds; per-fixture sign flips on the reaction-time cells are
    expected signal (§52).
  - Raw rows: `tests/gauntlet/output/gauntlet.csv` (regenerate:
    `npm run gauntlet -- --csv`); the human-session URL list:
    `npm run gauntlet -- --urls`.

- **2026-07-12 — §53e.2 THE gauntlet bot baseline: the STANDARD mid-run roster +
  pool damage taken as the primary metric (user-locked; supersedes §53e as the
  53g comparator).** The fresh-team context saturated (§53e); the user's real
  context is the default starting comp leveled (~no recruiting): the STANDARD
  ROSTER = 6 mercenary + 4 ranged at levels 7–8 with one ranged 9 ("something
  higher thrown in"), baked into the cells (`tests/gauntlet/cells.ts`) and the
  53g URLs alike — the game's own relative enemy-budget scaling supplies the
  hardness, no fictional difficulty multiplier. **Primary metric = player pool
  damage taken** across the target encounter (telemetry pool chips — the
  established tuning signal, X3-band-comparable: normal≈3 / elite≈6 / boss≈10).
  Known simplification: in <50% of real runs the user recruits a healer/shaman
  (rogues on Laverna runs) — the standard comp stays majority-shape; real comp
  frequencies come from recorded FULL runs later in the round.

  | cell | arm | pool dmg | cleared | draws | deaths | avg ticks |
  |---|---|---|---|---|---|---|
  | alpha-funnel | none | 12.7 | 2/3 | 0 | 41 | 2008 |
  | alpha-funnel | random | 12.0 | 2/3 | 0 | 40 | 2103 |
  | alpha-spiral | none | 8.7 | 3/3 | 0 | 43 | 901 |
  | alpha-spiral | random | 9.3 | 3/3 | 0 | 43 | 955 |
  | artillery-funnel | none | 0.3 | 3/3 | 0 | 12 | 1587 |
  | artillery-funnel | random | 0.0 | 3/3 | 0 | 11 | 1623 |
  | junction-elite | none | 16.3 | 1/3 | 0 | 70 | 1006 |
  | junction-elite | random | 10.7 | 1/3 | 0 | 52 | 903 |
  | unjam-corridors | none | 4.0 | 3/3 | 0 | 34 | 2059 |
  | unjam-corridors | random | 2.3 | 3/3 | 0 | 29 | 2097 |
  | fire-edge | none | 10.7 | 2/3 | 0 | 80 | 2125 |
  | fire-edge | random | 9.0 | 3/3 | 0 | 65 | 1842 |
  | choke-isthmus | none | 0.0 | 3/3 | 0 | 10 | 1090 |
  | choke-isthmus | random | 0.0 | 3/3 | 0 | 8 | 1029 |
  | stall-spiral | none | 4.0 | 3/3 | 0 | 25 | 521 |
  | stall-spiral | random | 2.0 | 3/3 | 0 | 21 | 512 |
  | focus-river | none | 0.0 | 3/3 | 0 | 8 | 468 |
  | focus-river | random | 6.3 | 3/3 | 0 | 27 | 1028 |
  | boss-fortress | none | 19.3 | 0/3 | 0 | 52 | 1294 |
  | boss-fortress | random | 24.7 | 0/3 | 0 | 64 | 1458 |
  | unjam-labyrinth† | none | 0.0 | 3/3 | 0 | 10 | 1660 |
  | unjam-labyrinth† | random | 4.3 | 3/3 | 0 | 33 | 2820 |

  † added 53g-pre (user call, same protocol/roster — worklog §53g-pre): the
  maze variant of unjam, `brigands` × `labyrinth` (seeds 1101–1103) — same
  encounter as `unjam-corridors`, only the layout swapped (a clean layout
  A/B). Read: **labyrinth punishes bad traffic orders more than passivity**
  — the passive arm walks the intentional slow maze clean (0.0, but slow),
  while random objectives bleed (4.3, 33 deaths, ~70% longer battles); the
  inverse of `focus-river`'s arm split. The user reports a distinct human
  strategy here vs corridors — the paired traces should show its shape.

  - **Reads: the gradient is BACK, and it points at the §52 killers.** Pool
    damage spans 0.0–24.7. The named killer cells sit far above band:
    `alpha-funnel` ~12 (4× the normal band), `alpha-spiral` ~9 (3×),
    `junction-elite` 10.7–16.3 (vs elite≈6, and only 1/3 cleared), the boss
    19.3–24.7 (2× boss band, 0/3 cleared). The traffic showcases are mild
    (unjam/stall ~2–4) to zero (choke, focus-none) — consistent with §52's
    localization: the bot survives easy traffic but bleeds where traffic
    management IS the fight. One surprise: `artillery-funnel` collapses to
    ~0.2 at leveled strength — the catapult wave may be a fresh-team-only
    threat (a §57 tuning note, not a gauntlet defect).
  - These arm-labeled rows are the 53g paired comparator: the human plays the
    SAME cells/seeds/roster; the read is per-cell pool-damage deltas + the
    cleared column on the elite/boss cells.

- **2026-07-13 — §53g THE HUMAN BASELINE (the paired-seed session; the ~80%
  self-report RETIRES).** The user played all 11 cells × 3 seeds in the native
  browser over the `--urls` list (standard roster, `daemon=none`, recorder on);
  ingest validated **104/104 unique turns replay byte-identical** (fixture:
  `tests/gauntlet/fixtures/53g-human-traces.json`, era `e5c8a0fd`, guarded by
  `humanFixture.test.ts`). Method: traces joined to cells by worldSeed against
  deterministic bot re-runs of each cell's RunConfig; layout+enemy-composition
  fingerprint fallback where the human's path diverged the RNG (junction 407,
  boss 1003); per-turn pool damage reconstructed from `battle:ended.
  survivorPower` on replay. Bot columns = §53e.2 above.

  | cell | human dmg | bot none | bot random | human cleared | bot cleared (none) | human cmds/enc |
  |---|---|---|---|---|---|---|
  | alpha-funnel | 13.3 | 12.7 | 12.0 | 2/3 | 2/3 | 6.7 |
  | alpha-spiral | 3.3 | 8.7 | 9.3 | 3/3 | 3/3 | 3.0 |
  | artillery-funnel | 1.3 | 0.3 | 0.0 | 3/3 | 3/3 | 8.0 |
  | junction-elite | 6.7† | 16.3 | 10.7 | 2/3 | 1/3 | 5.0 |
  | unjam-corridors | 2.3 | 4.0 | 2.3 | 3/3 | 3/3 | 10.3 |
  | fire-edge | **0.0** | 10.7 | 9.0 | 3/3 | 2/3 | 6.0 |
  | choke-isthmus | 0.0 | 0.0 | 0.0 | 3/3 | 3/3 | 4.0 |
  | stall-spiral | 0.7 | 4.0 | 2.0 | 3/3 | 3/3 | 5.3 |
  | focus-river | 3.3 | 0.0 | 6.3 | 3/3 | 3/3 | 4.7 |
  | unjam-labyrinth | 1.7 | 0.0 | 4.3 | 3/3 | 3/3 | 10.0 |
  | boss-fortress | 23.0‡ | 19.3 | 24.7 | **0/2**‡ | 0/3 | 10.5 |

  † seed 416 recorded as DEFEATED at pool damage 20 (= playerHealthMax): the
  ledger shows 19 across six turns and the user confirmed the seventh, fatal
  turn resolved as a loss but its trace was lost to a fast tab-close.
  ‡ two completed attempts, both full-pool defeats; the third abandoned after
  one lost turn (the user declined to finish: "I don't think it's winnable").

  - **⭐ The headline: the human–bot gap is LOCALIZED, not uniform.** Decisive
    human edge exactly where §52 predicted — the traffic cells: `fire-edge`
    **0.0 vs 10.7** (the round's cleanest single number), `junction-elite`
    6.7 & 2/3 vs 16.3 & 1/3, `alpha-spiral` 3.3 vs 8.7, `stall-spiral` 0.7 vs
    4.0. Near-PARITY on the pure-geometry killer (`alpha-funnel` 13.3 vs 12.7
    — the adjacent-spawn alpha strike kills humans too) and at the boss.
  - **⭐ The boss wall is NOT a bot artifact: the human is 0-for-3.** User
    diagnosis on record (worklog §53g): the mercenary wave alone is brutal,
    and the final stage's mage AoE is unanswerable because the desert sand's
    slow means melee can never close. §57's boss-wall rider verdict must
    treat this as CONTENT tuning, not bot realism — the 43–55% target is
    unreachable by anyone today.
  - **The null-action finding (a §54 design input):** on the slow-terrain
    cells the PASSIVE bot beats the human — `unjam-labyrinth` 0.0 vs 1.7,
    `focus-river` 0.0 vs 3.3 (and §53e.2's labyrinth arm-split showed random
    orders bleeding 4.3). Intervention has negative marginal value there;
    the traffic scripts' arbitration needs "do nothing" as a first-class arm.
  - **Command intensity tracks the traffic cells:** ~10 commands/encounter on
    corridors/labyrinth/boss vs ~3–5 on the rest — the user's clicking
    concentrates exactly where the §54 script families live.
  - **The ~80% self-report retires with credit:** measured 28/30 non-boss
    encounters cleared (93%) and 28/33 overall (85%) — the per-cell rows
    above are the anchor now.
  - ⚠ Caveats on record: the SPIRAL SPAWN SCRAMBLE (user report — spawn
    geometry is seed-rolled, so the spiral cells' why-labels are approximate;
    alpha-spiral 201/203's instant clears were likely non-adjacent spawns
    while 202's LLW/10-dmg was the real alpha geometry); the RING EVICTION
    incident (session + retries overran cap 80 — recovered via the
    mid-session partial export + a 4-URL top-up; protocol for future
    sessions: `clearTraces()` at session start + export mid-session).

- **2026-07-13 — §54 THE PAIRED RE-MEASURE (54i): the five traffic scripts
  vs the passive anchor vs the human, all 11 cells × 3 seeds.** Protocol:
  `npm run gauntlet -- --arms=none,scripts --csv` (the 54i `scripts` arm =
  `trafficScripts: true`, the standard registry in priority order
  terrain-edge hold › unjam › choke hold › cohesion focus › attrition
  stall; greedy strategy, `path:elite` on the elite cell; STANDARD roster;
  CSV: `tests/gauntlet/output/gauntlet.csv`). **The `none` rows reproduce
  §53e.2 EXACTLY — method validity; the anchors stayed frozen through the
  whole build.** Human column = §53g. Residual = scripts − human (negative
  = the bot BEATS the human).

  | cell | human | bot none | bot scripts | Δ vs none | residual |
  |---|---|---|---|---|---|
  | alpha-funnel | 13.3 | 12.7 | 10.7 | −2.0 | **−2.6** |
  | alpha-spiral | 3.3 | 8.7 | 7.3 | −1.4 | +4.0 |
  | artillery-funnel | 1.3 | 0.3 | 1.3 | +1.0 | 0.0 |
  | junction-elite | 6.7 | 16.3 | 18.0 | +1.7 | **+11.3** |
  | unjam-corridors | 2.3 | 4.0 | 3.0 | −1.0 | +0.7 |
  | fire-edge | 0.0 | 10.7 | 7.0 | −3.7 & 3/3 | **+7.0** |
  | choke-isthmus | 0.0 | 0.0 | 0.0 | 0 | 0.0 |
  | stall-spiral | 0.7 | 4.0 | 0.0 | −4.0 | **−0.7** |
  | focus-river | 3.3 | 0.0 | 0.0 | 0 | **−3.3** |
  | unjam-labyrinth | 1.7 | 0.0 | 0.0 | 0 | **−1.7** |
  | boss-fortress | 23.0 | 19.3 | 20.7 | +1.4 | −2.3 |

  - **⭐ The headline: on the six traffic showcases the human–bot gap
    closes ~81%** (none-vs-human 10.7 total → scripts-vs-human 2.0), and
    the scripts bot sits AT-OR-BETTER-THAN-HUMAN on **7 of 11 cells**
    (funnel, artillery, isthmus, stall, river, labyrinth, boss). fire-edge
    — the round's cleanest single number — moves 10.7 → 7.0 with the clear
    going 2/3 → 3/3 and deaths 80 → 55; alpha-spiral deaths drop 43 → 27
    at 30% faster; stall-spiral 4.0 → 0.0 beats the human's 0.7.
  - **⭐ The RESIDUAL — §55's gate input — is concentrated in THREE cells,
    each with an attributed cause on record (worklog §54d–h):**
    `junction-elite` **+11.3** (and +1.7 vs passive — the unjam melee
    fall-back cost in the ambush layout, the one cell the scripts made
    WORSE than doing nothing); `fire-edge` **+7.0** (the human's 0.0 is
    edge-perfection; −1.7 of it is banked as the
    `EDGE_HOLD_APPROACH_STEPS` 3→~5 widening candidate, worklog §54h);
    `alpha-spiral` **+4.0** (jam-management depth). Everything else is
    ≤ +0.7 or bot-better.
  - **Known costs held, on record:** artillery +1.0 vs passive (the 54g
    focus-engage residual); labyrinth deaths 10→14 at +16% ticks, pool
    0.0 HELD (the 54e transient-spike threshold candidate); boss +1.4
    (content wall — the human is 0-for-3 there too, §53g).
  - **§55 framing:** priority + thresholds alone got 81% of the traffic
    gap with a null-discipline record of zero damage-regressions on the
    slow-terrain cells the passive bot already won. What a scoring layer
    must beat is now quantified per cell — and the three residual cells
    are exactly where dumb-deterministic arbitration runs out (junction's
    fall-back-vs-fight tradeoff, fire-edge's edge-perfection, the
    spiral's jam depth).
    **⚠ SUPERSEDED AS THE GATE INPUT by §55-pre below** (user re-framing:
    the gauntlet is the instrument, not the target — the gate question is
    whether the BALANCE TESTER moves toward human-real numbers).

- **2026-07-14 — §55-pre THE FIXED-VECTOR PROBE WITH SCRIPTS: scripts-on
  REGRESSES full-run win rate — the §55 gate re-scoped on this reading.**
  Method: the §46b/§48g fixed-vector doctrine — the §46b winning vector
  re-run unchanged (`55pre-vector.json` = `best-strategy.json` + a neutral
  `path.port: 0` patch; the saved vector predates §50 ports — schema
  requires the axis now; ⚠ the vector is STALE wrt the §49–52 economy, so
  absolute levels aren't §48g-comparable — the OFF arms are the new
  baseline, the ON−OFF delta is the read), 120 runs/arm, full length,
  in-sample (seeds 1–120) + held-out (`--seed-offset=5000`), greedy
  anchors; scripts arm = the new fuzz `--scripts` flag (run-mode only).

  | arm | scripts OFF | scripts ON | Δ win rate |
  |---|---|---|---|
  | fixed vector, in-sample | 27.5% (avgHop 8.03) | 24.2% (7.05) | **−3.3** |
  | fixed vector, held-out | 38.3% (8.04) | 23.3% (7.45) | **−15.0** |
  | greedy, in-sample | 12.5% (7.45) | 10.8% (6.40) | **−1.7** |

  Paired per-seed (same seeds, on-vs-off): fixed-in 22 win→loss / 18
  loss→win · fixed-held 30/12 · greedy 15/13; hop-down ≫ hop-up in all
  three. Terminal-reach drops ~11pt per pairing.

  Per-layout localization (fixed-in pair, per-wave player win rate,
  off → on): **fetidPond 78.5→61.8 (−16.7)** · **spiralFireLife
  67.2→54.7 (−12.5)** · **desertFortress 76.5→66.1 (−10.4)** · labyrinth
  −6.5 · junctionAmbush −5.1 · procedural −2.0 · river −1.0 ·
  strafingFunnel +2.4 · isthmus +2.9 · endlessCorridors +3.8 · icebergs
  +6.8 · rubbleQuarry +8.7.

  - **⭐ The headline: the gauntlet's positive signs GENERALIZE where it
    sampled (corridors/isthmus/funnel all positive in the wild) — but the
    distribution contains failure modes the gauntlet structurally could
    not see,** and they outweigh the wins:
    1. **fetidPond (−16.7): mud read as fire-grade hazard.** 74 mud cells
       on 15×15, zero fire; mud's on-enter poison makes `isHazardKind`
       true, so terrain-edge hold rallies at puddle edges instead of
       crossing. The scripts were calibrated ENTIRELY on fire; the
       gauntlet never sampled this layout (excluded as strays at §54c).
       → 55a: hazard severity.
    2. **desertFortress (−10.4): the §54 table's one scripts-worse-than-
       passive row (+1.4) was DISCOUNTED because the human loses that
       cell too — but in full runs the boss is the last gate of every
       win: 8 of the fixed-in pair's 22 win→loss flips died at hop 10.**
       → 55b attribution.
    3. **spiralFireLife (−12.5) FLIPS SIGN vs the gauntlet** (all three
       gauntlet spiral cells improved) — the gauntlet ran 2-hop
       fresh-STANDARD-roster daemon-none contexts; full runs hit spirals
       with recruited comps, active daemons, attrition-worn rosters.
       → 55b attribution.
  - **The verdict that re-scoped §55 (user, 2026-07-14):** rollouts on
    mis-calibrated primitives optimize the wrong thing — portfolio search
    PARKED; §55 = the distribution-generalization arc (gate/threshold
    fixes only, cutoff + decision rules in ROADMAP §55). The re-probe
    (55d) re-runs THIS protocol on the same seeds; scripts-on must beat
    scripts-off on both seed sets to become the balance-tester default.
  - ⚠ On record: the OFF arms' in-vs-held spread (27.5 vs 38.3) is wide —
    seed-set variance at 120 runs is real; the paired same-seed deltas +
    the layout attribution carry the finding, not the absolute levels.

- **2026-07-14 — §55 THE VERDICT: NO (the §46a shape) — the scripts do not
  robustly improve full-run realism; the PASSIVE bot remains the balance
  anchor and `--scripts` stays opt-in.** The distribution-generalization
  arc ran its full course (55a barrier split · 55b attributions · 55c1
  prey-in-force · 55c2 threshold sweep = documented no-change) and 55d
  re-ran the §55-pre protocol on the same seeds (off arms reused —
  scripts-off is code-untouched; the on-in batch reproduced the working
  state BYTE-IDENTICALLY):

  | arm | OFF | ON (final) | Δ |
  |---|---|---|---|
  | fixed vector, in-sample | 27.5% | 29.2% | +1.7 |
  | fixed vector, held-out | 38.3% | 24.2% | **−14.2** |
  | greedy, in-sample | 12.5% | 13.3% | +0.8 |

  **The decision rule (ROADMAP §55, binding): beat scripts-off on BOTH
  seed sets → the held-out arm fails decisively.** Caveats on record, not
  verdict-changing: the off-held 38.3% is an anomalously hot seed set
  (in-sample sibling 27.5); the 55c variant selection iterated on the
  in-sample seeds, so part of the +5.0 in-sample recovery (24.2→29.2) is
  selection overfit by construction — the held-out transfer was +0.9.
  - **What the arc bought anyway:** scripts-on at its final state is
    strictly better than at §54 close everywhere measured (gauntlet
    fire-edge 7.0→5.7 with all other cells held-or-better; fetidPond
    61.8→72.9 per-wave; natural in-sample 24.2→29.2) — the OPT-IN scripts
    arm is now the most human-real CELL-LEVEL instrument we have, and
    stays available for §57 cell-scale work. The full-run anchor stays
    passive.
  - **The named residuals (all measured, none buildable within the §55
    scope rules):** deserters/fleers vs edge-hold (~50% loss vs passive
    21% in the forced-spiral isolate under every prey variant — separating
    committed attackers from fleers is INTENT detection, a new sensor
    family = the cutoff bell); unjam's mid-fight rallies at the boss/
    junction (a trigger cannot separate them from unjam's
    distribution-wide value — 0.25/0.30 collapsed the natural probe
    29.2→15.8; contact gate falsified); seed-set sensitivity of the
    scripts arm itself (29.2 in vs 24.2 held).
  - **Doctrine unchanged:** the §52 calibration finding stands — the
    human–bot gap remains ~50pt on full runs, bot-anchored ABSOLUTE
    targets remain fiction, RELATIVE reads (gradients, bands, deltas)
    govern §57's balance pass, exactly as §52 prescribed.

- **2026-07-13 — §54c TRACE MINING: sensor values at the human's command
  moments (the trigger-threshold table for 54d–54h).** Method: `npm run
  trace-mine` — replay the 53g fixture (era `e5c8a0fd`) through the 54b
  sensors via `replayTrace`'s observation hook, sampling every tick;
  cell join reproduces the 53g ingest (worldSeed anchors from 33
  deterministic bot re-runs; layout+enemy-multiset fallback). Joined
  76/104 traces (59 seed + 17 fingerprint); 17 off-target correctly
  excluded; 11 unjoined-excluded (mostly non-cell strays — fetidPond /
  procedural warm-ups — plus the known junction-407/boss-1003 divergence
  tail). Full 197-command dump:
  `tests/gauntlet/output/trace-mine-commands.csv` (regenerate:
  `npm run trace-mine`).

  Condensed contrast (bg mean → mean at the human's commands), the
  load-bearing rows:

  | cell | cmds (mix) | jamCount | jamFrac | hazApproach | powerΔ | enemyDot |
  |---|---|---|---|---|---|---|
  | alpha-funnel | 20 (engage:enemy 12 / :tile 8) | 0.01→0.50 | 0.00→0.08 | 0 | −1.6→−1.4 | 0 |
  | alpha-spiral | 9 (:tile 6) | 0.77→1.67 | 0.13→0.28 | 3.9→4.8 | 1.5→3.2 | 1.5 |
  | unjam-corridors | 23 (:tile 13 / :enemy 10) | 0.13→0.13 | 0.03→0.03 | 0 | 0.9→1.6 | 0 |
  | unjam-labyrinth | 30 (:tile 14 / :neutral 9) | 0.16→0.50 | 0.03→0.09 | 0 | 0.0→−0.6 | 0 |
  | fire-edge | 18 (:tile 15!) | 0.93→1.44 | 0.17→0.25 | 3.9→3.9 | 1.4→1.1 | 3.2→2.0 |
  | choke-isthmus | 12 (:tile 7 / clear 3 / hold 2) | 0.25→0.17 | — | 0 | 2.7→0.8 | 0 |
  | stall-spiral | 16 (:tile 10 / clear 3) | 0.91→1.69 | 0.16→0.29 | 3.6→4.3 | 2.1→1.9 | 2.0→1.6 |
  | focus-river | 10 (:enemy 7) | 0.05→0 | — | 0 | 2.5→2.3 | 0 |
  | boss-fortress | 17 (mixed + clear 4) | 0 | — | 0 | −5.0→−8.3 | 0 |

  - **⭐ `engage:tile` is the human's workhorse** (~55% of all 197
    commands; 15/18 on fire-edge, 13/23 on corridors) — the scripts
    should steer by RALLY TILES, exactly what the four-mode vocabulary
    already expresses. `hold` is RARE (3 uses total) — the human "holds"
    by rallying short, not by the hold mode.
  - **Jam lift is real where jams form** (alpha-spiral 0.77→1.67,
    stall 0.91→1.69, fire-edge 0.93→1.44, labyrinth 3× lift) — but
    **unjam-corridors shows NO lift (0.13→0.13): the corridors human
    plays PREVENTIVELY**, re-sorting with rally tiles before jams
    register. 54e design input: a reactive jamCount≥1 trigger
    under-fires on corridors; trigger shape ≈ jamFraction ≥ ~0.2
    (fires on the spiral/fire/stall cells' command levels, stays silent
    on labyrinth background 0.03 — the null-discipline read).
  - **fire cells: hazardApproach is a STANDING condition (~3.9 bg),
    not a spike** — the human manages the edge continuously (15
    engage:tile). 54d's trigger = hazardApproach ≥ 1-2; the script's
    value is the PROPOSAL (hold units at a computed pre-hazard edge
    tile), not trigger timing.
  - **⚠ SENSOR GAP: `chokeCells` reads ZERO on choke-isthmus** (bg max
    0 for both choke columns) — the isthmus "land bridge" is ≥2 cells
    wide, so it has NO articulation points; labyrinth's 1-wide
    corridors read fine (playerOnChoke bg 3.5). 54f needs a width-
    tolerant choke definition (bottleneck/min-cut generalization) or a
    different trigger entirely — decided at 54f, on record here.
  - **stall-spiral: the burn cheese is measurable** — enemyDot bg 2.0
    with powerΔ ≈ +2: enemies burn while the human refuses engagement
    (10 rally tiles + 3 clears). 54h trigger shape ≈ enemyDot ≥ 1 ∧
    powerΔ ≥ 0 → disengage/rally-away.
  - **boss confirms content** (powerΔ bg −5.0, commands at −8.3 — the
    human commands hardest while already losing); alpha-funnel commands
    are the opening scramble (jam 0.01→0.50 in the first ticks).

- **2026-07-15 — §56d THE FULL RE-BASELINE: the swap engine (56a–56c2)
  measured at distribution level — the ceiling MOVED UP on every arm.**
  §56 changed the movement engine (role-order swap-through · flee-swap ·
  the 56c2 two-sided protocol: deferred flip / pre-flip partner reserve /
  ranged YIELD at score 12 / swap-before-sidestep); every gate stayed
  quiet through the build because the pathing fixtures are same-role.
  This entry is the deliberate read. Movement-quality tables:
  [PATHING.md](PATHING.md) §56d (fixtures byte-identical → NO re-pins;
  `yield_swap` live at last-resort mass; labyrinth doctrine intact).

  **The fixed-vector probe (§46b/§55-pre protocol, `55pre-vector.json`,
  120 runs/arm, scripts OFF — the passive anchor; comparators = the §55
  OFF arms on the same seeds/vector):**

  | arm | §55 OFF (pre-swap) | §56d (post-swap) | Δ win rate |
  |---|---|---|---|
  | fixed vector, in-sample | 27.5% (avgHop 8.03) | 40.0% (8.32) | **+12.5** |
  | fixed vector, held-out | 38.3% (8.04) | 40.8% (7.84) | **+2.5** |
  | greedy, in-sample | 12.5% (7.45) | 19.2% (7.38) | **+6.7** |

  All three arms UP, hangs 0 everywhere (also 0 across the 20-seed
  default sweep — no new deadlock mode). ⭐ **The §55 in-vs-held spread
  COLLAPSED** (27.5/38.3 → 40.0/40.8): what read as "an anomalously hot
  held-out seed set" at §55 was substantially traffic-jam variance the
  sorting effect smoothed out. ⚠ The §55-pre vector-staleness caveat
  carries: absolute levels aren't §48g-comparable; the pre/post delta on
  the SAME vector+seeds is the read. Outputs: `tests/fuzz/output/56d-*`.

  **The gauntlet board (all 11 cells × 3 seeds × none/random/scripts;
  STANDARD roster, pool damage taken; comparators = §53e.2 none/random +
  §54i/§55-final scripts; CSV refreshed):** ⚠ the none rows NO LONGER
  reproduce §53e.2 — that is the measurement, not a validity break: the
  engine changed, and **this board supersedes §53e.2/§54i as the cell
  anchor for §57+.**

  | cell | none 53e.2→56d | random 53e.2→56d | scripts 54i/55→56d |
  |---|---|---|---|
  | alpha-funnel | 12.7→10.0 | 12.0→10.0 (2/3→3/3) | 10.7→8.0 |
  | alpha-spiral | 8.7→10.7 ⚠ (3/3→2/3) | 9.3→12.0 ⚠ (3/3→2/3) | 7.3→13.3 ⚠ |
  | artillery-funnel | 0.3→4.3 ⚠ | 0.0→2.0 | 1.3→4.0 |
  | junction-elite | 16.3→14.0 | 10.7→10.0 (1/3→2/3) | 18.0→14.0 |
  | unjam-corridors | 4.0→2.7 | 2.3→0.7 | 3.0→4.3 |
  | fire-edge | 10.7→9.3 (2/3→3/3) | 9.0→13.3 ⚠ (3/3→2/3) | 5.7→8.0 ⚠ |
  | choke-isthmus | 0.0→0.0 | 0.0→0.0 | 0.0→0.0 |
  | stall-spiral | 4.0→3.3 | 2.0→2.0 | 0.0→0.0 |
  | focus-river | 0.0→0.0 | 6.3→6.3 | 0.0→0.0 |
  | unjam-labyrinth | 0.0→0.0 (ticks −29%, deaths 10→5) | 4.3→0.0 ⭐ (deaths 33→12) | 0.0→0.0 |
  | boss-fortress | 19.3→20.0 (0/3) | 24.7→20.7 (0/3) | 20.7→20.0 (0/3) |

  - **⭐ The traffic cells improve SCRIPT-FREE — the swap engine does part
    of unjam's job passively.** unjam-labyrinth random 4.3→0.0 with
    deaths 33→12 (the §53g-pre "labyrinth punishes bad traffic orders"
    read has softened — the maze self-sorts); the none arm crosses it
    29% faster (1660→1177 ticks, deaths 10→5); unjam-corridors down on
    both non-script arms; junction-elite better on ALL arms (scripts
    18.0→14.0 — §54's one made-it-worse cell is off that list; random
    now clears 2/3).
  - **⚠ The spiral cells regress on the board** (alpha-spiral up on all
    three arms, two clears slip 3/3→2/3; scripts 7.3→13.3 is the worst)
    — while spiralFireLife IMPROVES in full runs (per-wave 67.2→70.4 on
    the fixed-in pair; §55-pre's other named layouts: desertFortress
    76.5→80.8, fetidPond 78.5→70.6 with the survivor-composition
    confound — runs live longer, deeper waves enter the sample). This is
    the §55 cell-Goodhart shape with the sign REVERSED, and the doctrine
    holds unchanged: **the cell board never arbitrates global tuning —
    the full-run anchor governs, and it is up.** The spiral cell rows +
    the fire-edge scripts drift (5.7→8.0: edge-hold was calibrated on
    pre-swap movement) go on record as §57/§58 inputs, not §56 actions.
  - **artillery-funnel none 0.3→4.3:** the §53e.2 "fresh-team-only
    threat?" note re-opens — faster front arrival re-exposes the
    catapult wave (ticks 1587→2006). At-band for a normal (≈3), filed
    for §57.
  - **Boss wall unchanged** (~20, 0/3 on every arm) — the content wall
    stands exactly as §52 diagnosed; §60 owns the verdict. Gradient
    intact: 0.0–20.7 span, killers still killers.

- **2026-07-15 — §56e-pre RE-MEASURE: the full-window partner reserve — the
  fixed arms give back part of the 56d ceiling gain; the read is SOFT and
  the verdict rides the user's 56e close.** The 56e feel test caught a
  mid-window partner re-grab (the 56c2 reserve released at the FLIP);
  56e-pre (`880901e`) extends it to the whole window — the designed
  semantics (the swap is the partner's action too). Same battery, same
  protocol; movement tables: [PATHING.md](PATHING.md) §56e-pre (fixtures
  byte-identical AGAIN → no re-pins; all gates held).

  | arm | §55 OFF | 56d half-window | 56e-pre full-window |
  |---|---|---|---|
  | fixed vector, in-sample | 27.5% | 40.0% | 33.3% (8.50) |
  | fixed vector, held-out | 38.3% | 40.8% | 30.8% (8.03) |
  | greedy, in-sample | 12.5% | 19.2% | 18.3% (7.78) |

  - **Paired same-seed vs 56d:** fixed-in 29 win→loss / 21 loss→win ·
    fixed-held 32/20 · **~42% of seeds flip outcome entirely** — the nets
    (−8/−12 runs) ride on churn; sign tests are individually borderline
    (p≈0.32 / 0.12, jointly ≈0.06). Directionally consistent, statistically
    soft. Greedy −0.8 = noise. Hangs 0 on all arms + the 20-seed sweep.
  - **vs PRE-SWAP:** +5.8 in-sample / +5.8 greedy / −7.5 held-out — the
    engine's gain survives on two of three arms; held-out was §55's
    flagged-hot seed set (38.3). The 56d spread-collapse SURVIVES
    (33.3/30.8 stay tight) — the LEVEL dropped, not the stability.
  - **Probable mechanism (symmetric rule, asymmetric benefit — the §46b
    shape):** attackers push through terrain and therefore swap more; the
    reserve taxes each swap up to a half-window of partner tempo, so the
    pushing side pays more. Consistent with capped draws 12→15 (in) and
    avg ticks +2–5%.
  - **The 56e-pre gauntlet board (CSV refreshed):** volatile in both
    directions at 3-seed granularity — better: artillery-funnel none
    4.3→0.0 · unjam-corridors none 2.7→0.0 · alpha-funnel random 10.0→7.3;
    worse: alpha-spiral all arms → 14.0–14.7 (clears 1/3 across) ·
    junction-elite +3 · unjam-labyrinth none/random 0.0→2.0/3.3. Boss flat
    (~21, 0/3). Doctrine: cells never arbitrate — the probe carries the
    read; the spiral row stays a §57/§58 input either way.
  - **On record, not re-litigated here:** the full-window semantics is the
    USER'S design ruling (correctness + the visible mid-lerp grab); the
    probe is an INSTRUMENT (§52 — bot-anchored absolutes are fiction).
    Whether the ceiling cost changes anything is the user's 56e call; §57's
    re-ask gate re-runs this protocol and accumulates the evidence.

- **2026-07-16 — §57-GATE (the re-ask): static scripts lose-or-tie on ALL
  FOUR pairings post-swap; the −14.2 pathology is GONE but nothing beats
  OFF; unjam = post-swap dead weight; spiral = the lone repeated villain.**
  Method: the §55-pre protocol on the post-swap engine (`55pre-vector.json`,
  120 runs/arm, `--per-layout`), widened per the reopen with a THIRD seed
  set (`--seed-offset=10000`) so no verdict carries the hot-seed asterisk.
  **Determinism spot-check first (the 55d precedent):** the OFF fixed-in
  arm re-run at HEAD reproduced `56e-pre-fixed-in` BYTE-IDENTICALLY (all
  three CSVs) — the 56e-pre anchors are valid, and 56e-pre2's
  "event-emission-only, no outcome change" claim is proven at distribution
  scale, not just asserted. Scripts ran AS-IS (§55-final state; the kickoff
  staleness caveat applies — a regression reads "stale static scripts
  regress," NOT "scripts are worthless").

  | arm | scripts OFF | scripts ON | Δ win rate |
  |---|---|---|---|
  | fixed vector, in-sample (1–120) | 33.3% | 30.8% | −2.5 |
  | fixed vector, held-out (5001–5120) | 30.8% | 30.0% | −0.8 |
  | fixed vector, third (10001–10120) | 37.5% | 33.3% | −4.2 |
  | greedy, in-sample | 18.3% | 18.3% | 0.0 |

  Paired same-seed flips (win→loss / loss→win): 29/26 · 22/21 · 27/22 ·
  16/16 — near-symmetric churn everywhere (§55's held-out was 30/12,
  systematically negative; that pathology did not survive the swap engine).
  Hangs 0 on every arm.
  - **The unjam leave-one-out (fixed-in, the new `--scripts=<spec>` CLI
    seam):** minus-unjam **32.5%** (≈ the OFF 33.3) · only-unjam **31.7%**
    (worse than nothing). The 55b shape, inverted by the engine: unjam
    carried most layouts pre-swap (55c2); post-swap it is dead weight —
    the engine self-sorts (56d's "does part of unjam's job passively"
    prediction, now measured). The other four scripts together ≈ −0.8.
  - **Per-layout: spiralFireLife is negative in ALL FOUR pairings**
    (−9.2 / −2.9 / −9.8 / −14.4) — the deserters/edge-hold residual (55b,
    55c1's cutoff bell) is THE surviving named failure. The old villains
    resolved: desertFortress +4.6 in-sample (unjam's boss harm gone with
    unjam's value); fetidPond flat everywhere (the 55a barrier split
    holding). Other negatives (labyrinth/icebergs on fixed-in) do NOT
    replicate across seed sets — churn, not signal.
  - **The gate read for the STOP (user verdict pending):** static
    triggers don't flip the default on the new engine either — the §55 NO
    generalizes, now on three seed sets. The residual persists (bot 33–37%
    vs the human ~80% class); the question this phase exists to measure —
    rollout ARBITRATION (triggers demoted to nomination, the null-arm
    floor) — remains unmeasured. NO-BUILD-outcome (a)/(b) conditions did
    not materialize; outcome (c) BUILD is the assistant read. ⚠ OFF
    absolute levels span 30.8–37.5 across seed sets — the §55-pre
    seed-variance note stands; deltas carry the finding.

- **2026-07-17 — §57g.1 THE SEARCHER'S FIRST MEASUREMENT: fixed-in 36.7%
  vs OFF 33.3 (+3.4) and static scripts ON 30.8 (+5.9) — the first arm
  EVER to beat passive in-sample on this engine; the static-scripts
  spiral harm is GONE under arbitration.** Protocol: the §57-gate shape —
  55pre vector (as of this arm the COMMITTED fixture
  [tests/fuzz/fixtures/55pre-vector.json](tests/fuzz/fixtures/55pre-vector.json);
  byte-identical to the output/ scratch copy), seeds 1–120, `--searcher`
  at the v2 default dials (H=8s · K=2 · cadence 4s · ε=0.25),
  `--per-layout`. Hangs 0. Output: `tests/fuzz/output/57g-searcher-fixed-in`.
  - **Paired same-seed flips vs OFF: 21 win→loss / 25 loss→win, net +4**
    — direction positive, individually soft (the familiar churn-heavy
    shape); the BINDING read is 57h's three-set rule, not this arm.
  - **Per-layout (per-wave win-rate deltas vs OFF): spiralFireLife −0.2**
    — static scripts scored −9.2 here; the searcher ELIMINATES the harm
    (the deserters pathology doesn't survive nomination→rollout→null-floor)
    but does not yet improve the layout — the 57g threat-exposure scoring
    arm keeps its target. Gains concentrate in the contested-crossing
    traffic layouts: **river +6.2 · isthmus +5.8**. New watch rows:
    rubbleQuarry −6.4 · desertFortress −4.3.
  - **⚠ Capped draws 15→24 vs OFF** — the ties→NULL hysteresis floor may
    be leaving wins on the table as draws; filed as a 57g ε/dial input.
  - **The greedy companion: 30.8% vs OFF 18.3 — +12.5, the largest delta
    any arm has ever posted** (static scripts moved this row 0.0). Paired
    13 win→loss / 28 loss→win, net +15, **p≈0.02 — the round's first
    individually-significant paired read.** The shape: searcher value
    GROWS as the surrounding run-policy weakens (+3.4 tuned vector /
    +12.5 greedy) — in-battle arbitration compensates for bad recruiting,
    consistent with the §52 human-gap read (humans have both). Output:
    `tests/fuzz/output/57g-searcher-greedy-in`.

- **2026-07-18 — §57g.4 THE AUDITION-EVERYONE A/B: 57.5% — audition
  nomination beats trigger-gated nomination by +20.8 and passive by +24.2;
  both paired reads individually significant. The §57c v1 nomination lock
  (nominate = evaluate) was the binding constraint on the whole searcher.**
  Protocol: same §57g.1 shape (fixture vector, seeds 1–120, v2 dials),
  `--searcher --audition`, `--jobs=8` ON THE BOX via box-batch.sh (batch
  `20260718-010409-9927b41`, 18 min wall — the audition cost fear did not
  materialize; summary sha256 4d273a18). Hangs 0. Fetched:
  `output/box-batches/20260718-010409-9927b41`.
  - **Paired same-seed flips: vs trigger-gated searcher 14 win→loss /
    39 loss→win (net +25, p≈0.0006); vs OFF 15/44 (net +29, p≈0.0002)**
    — not churn; the first LARGE paired effects of the round.
  - The read: rollout arbitration was never the bottleneck — CANDIDATE
    SUPPLY was. Trigger-gated nomination starved the search (the §57-gate
    scripts lose-or-tie shape reached the nomination channel too); with
    thresholds stripped, the null-floor does the deciding job the
    thresholds were badly approximating.
  - ⚠ IN-SAMPLE ONLY (57g contamination discipline). Consequence for 57h,
    ON RECORD BEFORE any held-out contact: the audition searcher is now
    the NAMED CANDIDATE DEFAULT for the pre-registered three-set close.
  - ⚠ Per-layout not captured (`--jobs` bails on `--per-*`); the spiral/
    artillery diagnostics re-run serial if the 57g.6 scoring arm needs them.

- **2026-07-18 — §57h THE PRE-REGISTERED CLOSE: VERDICT YES ON ALL
  THREE SETS — the audition searcher beats passive everywhere, and the
  held-out sets beat IN-SAMPLE (the anti-overfit signature; the §55
  pathology's mirror image).** Protocol exactly as pre-registered
  (worklog §57h, written before the K read): candidate = audition
  searcher at v2 dials + K=2 (user-locked); OFF anchors re-validated
  byte-identical at HEAD (seed-1 check); both arms box `--jobs=8`.
  | set | OFF | audition | Δ | paired (w→l / l→w) |
  |---|---|---|---|---|
  | in-sample 1–120 | 33.3 | 57.5 | +24.2 | 15/44 (p≈2e-4) |
  | held-out 5001+ | 30.8 | **60.8** | **+30.0** | **11/47 (p≈2e-6)** |
  | third 10001+ | 37.5 | **60.0** | **+22.5** | 12/39 (p≈2e-4) |
  Hashes: held 7afc9ffb · third bf32973b (fetched
  `output/box-batches/20260718-23*-e6f4e34`). **Consequence, per the
  pre-registered rule: the audition searcher IS the default realistic-
  bot arm** — the §55 "passive = anchor" NO stands for the FROZEN
  anchors (they remain the comparison floor), but skill-anchored
  balance reads from §58 on use the searcher. ⭐ Calibration: bot ~60%
  vs human ~80% — the §52 ~50pt gap is now ~20pts; absolute bot-
  anchored targets remain fiction, but the fiction is half as tall. (K=8 prefix instrument,
  box serial ~9.7h, batch `20260718-131436-402b3ea`, summary 3aecf834):
  K=2 disagrees with K=8 on 9.5% of SEARCH decisions (1,325/13,928;
  K=4: 5.8%) — and on ZERO of the outcomes: 57.5% both arms, paired
  22/22, perfectly symmetric.** The §57c low-regret prediction measured:
  prefix disagreements concentrate on near-tie decisions; shared-luck
  K=2 already ranks meaningfully-different candidates correctly. The
  knife-edge coverage fear is dismissed at distribution scale.
  **Recommendation: LOCK K=2** (4× cheaper searches, no measurable
  cost); candidate config unchanged ⟹ per the pre-registered §57h
  protocol the existing in-sample audition arm STANDS. Hangs 0, capped
  draws 14. Output: `output/box-batches/20260718-131436-402b3ea`
  (k-flips.csv = per-run counters).

- **2026-07-18 — §57g.4b THE AUDITION CELL BOARD (11 cells × 3 seeds,
  `--arms=audition`): a clean sweep — equal-or-better than the
  trigger-gated searcher on EVERY cell; SIX cells at 0.0 pool; fire-edge
  0.0 = THE HUMAN'S NUMBER (the §53g original gap, human 0.0 vs bot 10.7,
  closed outright); the artillery-funnel blemish GONE (3.3→0.0).**
  | cell | none | searcher | audition |
  |---|---|---|---|
  | alpha-spiral | 14.7 (1/3) | 7.3 (2/3) | **6.7 (3/3)** |
  | fire-edge | 9.7 | 3.0 | **0.0 (3/3)** |
  | artillery-funnel | 0.0 | 3.3 ⚠ | **0.0 (3/3)** |
  | stall-spiral | 4.7 | 0.7 | **0.0** |
  | unjam-labyrinth | 2.0 | 1.3 | **0.0** |
  | alpha-funnel | 12.7 | 10.7 | **8.7** |
  | junction-elite | 17.3 (1/3) | 15.7 (1/3) | 15.0 (1/3) |
  | boss-fortress | 21.3 (0/3) | 17.3 (1/3) | **16.0 (1/3)** |
  (corridors/isthmus/river all 0.0 across.) Caveats standing: 3 seeds,
  cells never arbitrate. 57g.6 consequence: the threat-exposure term's
  designated spiral target has largely dissolved under candidate supply —
  the term must earn its slot against THIS board; the full-run
  `--per-layout` audition read is the gate evidence (running).

- **2026-07-18 — §57g.4c THE AUDITION PER-LAYOUT READ (serial local,
  `--per-layout`; summary.csv **4d273a18** = BYTE-IDENTICAL to the box
  jobs=8 batch — machine × parallelism × telemetry parity in one hash):
  spiralFireLife INVERTS to +12.2 — the deserters residual is not merely
  neutralized but a STRENGTH; both trigger-gated watch rows resolve.**
  Per-wave win-rate deltas vs OFF: rubbleQuarry **+16.1** (was −6.4 ⚠) ·
  isthmus +15.7 · fetidPond +12.7 · icebergs/spiralFireLife +12.2 ·
  desertFortress +0.4 (was −4.3) · negatives small: junctionAmbush −4.4
  (filed as a §58 threat-read input) · strafingFunnel −2.4. Aggregates:
  win 57.5%, avg hop 9.07 (audition runs go DEEP — the serial batch runs
  ~3× the trigger-gated wall clock, ~85 min), capped draws 18 (OFF 15 /
  trigger-gated 24 — the ε floor is NOT eating wins; the ε arm is
  deprioritized to optional). Output:
  `tests/fuzz/output/57g-audition-fixed-in-perlayout`.
  - **§57g.6 GATE RECOMMENDATION (assistant; decision = user's):** close
    the threat-exposure scoring investigation as MEASURED-UNNECESSARY.
    The term's designated target (spiral: "material says hold, right
    answer is advance") is +12.2 with 3/3 cell clears under candidate
    supply alone; a λ-term must earn its slot against THIS board, and
    the λ-at-scale risk (§57c: systematic bias, amplified confidently)
    now buys nothing measurable. Quiescence stays parked as designed.

- **2026-07-17 — §57g.3 THE SEARCHER CELL BOARD (all 11 cells × 3 seeds,
  `--arms=searcher`, vs the stored §56e-pre board): the boss wall CRACKS
  — the first boss clear by ANY bot arm since §52 (1/3 at pool 17.3;
  every prior arm 0/3 at ~21) — and the spiral watch row breaks open.**
  CSV refreshed (56e-pre board preserved at `gauntlet-56e-pre.csv`).
  - **alpha-spiral 14.7→7.3, clears 1/3→2/3** — HALVED on the cell that
    regressed on every §56 arm. **fire-edge 9.7→3.0 (3/3)** — 3× better
    than the best prior arm; the "edge-hold calibrated on pre-swap
    movement" drift row, answered by arbitration instead of re-tuning.
    **stall-spiral 0.7** (best); corridors/isthmus/river/labyrinth tie
    or near-tie the best.
  - **⚠ artillery-funnel 0.0→3.3 vs none** — the lone cell where the
    searcher is worse than passive; the §53e.2 catapult wake-up row
    stays open as a §57/§58 input.
  - Caveat stands: 3-seed cells never arbitrate — these are spot-checks;
    the full-run probe (§57g.1) and the 57h three-set rule govern.

- **2026-07-19 — §58 THE NO-OP CHECK (58a): the forced-spiral isolate
  under the audition searcher — audition beats OFF on BOTH seed sets,
  decisively; per the pre-registered rule (worklog §58, locked before
  the read) the NO-OP EXIT IS EARNED — the deserters residual is
  SEARCHER-ATE-IT.** Protocol: the 55b isolate shape at HEAD `4917b31`
  (fixture vector [tests/fuzz/fixtures/55pre-vector.json](tests/fuzz/fixtures/55pre-vector.json),
  `--layout=spiralFireLife`, 40 full runs/arm), in-sample seeds 1–40 +
  held-out `--seed-offset=5000`, arms OFF vs `--searcher --audition`
  (v2 dials, K=2), box `--jobs=8`. Hangs 0, draws 0 on every arm.
  | set | OFF | audition | Δ | paired (w→l / l→w) | sign p |
  |---|---|---|---|---|---|
  | in-sample 1–40 | 52.5 (avgHop 7.80) | 77.5 (9.45) | +25.0 | 5/15 | ≈0.04 |
  | held-out 5001–5040 | 40.0 (6.78) | **87.5** (9.35) | **+47.5** | **2/21** | **≈7e-5** |
  - Held-out ABOVE in-sample again — the §57h anti-overfit signature,
    reproduced on the isolate. The 55b cap-draw stall signature (4×
    cap-draws under static edge-hold) is ABSENT outright: zero draws
    in 160 runs.
  - Baseline staleness confirmed as predicted: 55b's pre-swap passive
    read 52.5% on the old engine; OFF at HEAD reads 52.5/40.0 (the
    in-sample match is coincidence — different engine, different arms).
  - Ledger consequence: the §55 named residual "deserters/fleers vs
    edge-hold (~50% loss in the isolate)" closes SEARCHER-ATE-IT — the
    audition searcher holds-or-advances correctly where the static
    trigger held for fleers; no threat sensor built (§58's no-op exit,
    exercised as designed). Batches `output/box-batches/20260719-{005301,
    005430,005600,011157}-4917b31` (OFF-in / OFF-held / aud-in /
    aud-held); summary sha256 5bc07142 / 1acbd4ff / 66600e28 / ba13c958.

- **2026-07-20 — §59 THE ECONOMY REGEN + THE FIXED-VECTOR PROBE: the
  first overnight box search (economy dims live) converges and the
  economy layer is measurably ALIVE (packets fire in 37/40 runs) — but
  the expressiveness LIFT over the pinned old vector is a WASH at
  current economy config: two opposite economic postures tie.** All
  §59 exit criteria met; the wash is itself the §60 input.
  - **The regen (batch `20260720-020433-4acca2c`, 8.85h box wall):**
    `--search --refine --searcher --audition --preset=heavy
    --vectors=96 --seeds=32 --sampler-seed=59 --jobs=8` at HEAD
    `4acca2c` — 96 full-length candidates × 26 train / 6 test seeds,
    K3×8@0.15 refinement (SHARDED — 59f-pre; the cost probe caught the
    serial-refine trap: ~67s/full-length audition eval ⇒ ~7h serial).
    Winner: train 73.1% / 6-seed test 50.0%; refinement improved 1/3
    finalists, crown unchanged. Pinned as
    [tests/fuzz/fixtures/59-regen-vector.json](tests/fuzz/fixtures/59-regen-vector.json).
  - **The winner's economy posture (coherent, learned):** avoid ports
    (`path.port` −0.28 vs battle/rest/elite ≈0.7) · if docked buy
    daemons (0.92) never packets (−0.97) · reserve ≈26 bits · FIRE at
    normals (+0.37), lukewarm elites (+0.08), HOARD at boss (−0.84 —
    a full cache can't flip it: −0.84+0.46<0). The inverse of the
    save-for-boss human instinct.
  - **The fixed-vector probe (§46b instrument): new vs old
    ([55pre-vector](tests/fuzz/fixtures/55pre-vector.json)), both
    `--searcher --audition`, 40 seeds in-sample + 40 held-out
    (`--seed-offset=5000`), box `--jobs=8`, HEAD `2b42019`:**
  | vector | in-sample | held-out | packetsFired | portPurchases |
  |---|---|---|---|---|
  | NEW 59-regen | **65.0** (26/40) | 57.5 (23/40) | 96 / 76 | **0 / 0** |
  | OLD 55pre | 62.5 (25/40) | 57.5 (23/40) | 0 / 0 | 25 / 21 |
  - Paired same-seed flips: in-sample +10/−9, held-out +7/−7 — **net
    ≈0 both sets**. +2.5pt in-sample is inside the §52 seed-variance
    band; held-out is an exact tie. **VERDICT: the expressive economy
    vector matches, not beats, the fixed-policy vector** — the whole
    strategy-side economy (fires, no shopping) and the hardwired one
    (buy-all, no fires) reach the same ceiling.
  - **⭐ The §60 handoff finding — PORT STARVATION IS OPTIMAL:** the
    searcher-optimal vector never docks (0 purchases in 80 runs; mean
    terminal bank 81.5 bits = massive idle liquidity). "Ports aren't
    worth the hop at current prices" is now a MEASURED optimum, not a
    bot quirk — §60's `path.port`-first sweep order (the §50g
    transaction-starvation guard) has its motivating number, and
    "make economy decisions matter" (prices · bitsMultiplier · drop
    weights) is the tuning target, with BOTH instrument vectors
    (economy-live + fixed-policy) as the A/B pair.
  - Stability cross-check: the old vector at 40 seeds (62.5/57.5)
    is consistent with §57h's 120-seed reads (57.5/60.8) within seed
    variance. Batches `20260720-{124227,125030,130045,131033}-2b42019`
    (new-in/new-held/old-in/old-held), summary sha256 f90f1cfe /
    a1ca0174 / 8e8c1607 / 87f3858f.
- **2026-07-20 — §60 THE OPENING READS: 60a fire-ablation (fires are
  REAL — the §59 wash decomposed into two equal channels) + 60b the
  `path.port` ladder (the toll curve exists and the FIXED BUY POLICY is
  who pays it).** 8 batches at HEAD `f5f504d`, 40 seeds each,
  `--searcher --audition --jobs=8`; the live comparison arms are the
  §59 probe batches (code-identical — `2b42019..f5f504d` is docs-only).
  - **60a — the fire ablation (59-regen with the fire group zeroed;
    port group untouched):**
  | arm | in-sample | held-out |
  |---|---|---|
  | live 59-regen (~2.4 fires/run) | **65.0** | **57.5** |
  | ablated (0 fires) | 57.5 | 52.5 |
  - **Paired same-seed flips: +3/−0 in-sample, +2/−0 held-out — five
    wins lost to ablation, ZERO reverse flips in 80 paired runs**
    (one-sided sign p≈0.03). **Firing packets IS strictly beneficial**
    — the user's §59 close hypothesis confirmed in the strict sense
    (no seed anywhere got worse by firing).
  - **⭐ The §59 wash DECOMPOSED — two equal channels, not a dead
    layer:** no-economy (ablated: no fires, no buys) 57.5/52.5 ·
    fire-only (59-regen) 65.0/57.5 · shop-only (55pre) 62.5/57.5. The
    economy layer carries ~+5pt through EITHER channel; the §59 tie
    was two vectors harvesting the same-size dividend, not
    outcome-neutrality. "Make it matter" sharpens to "make the
    channels STACK and DIFFERENTIATE."
  - **60b — the `path.port` ladder (40 in-sample seeds/rung; tx-rate =
    runs with ≥1 purchase; bank = mean finalBits):**
  | rung | regen win% | tx | buys/run | bank | 55pre win% | tx | buys/run | bank |
  |---|---|---|---|---|---|---|---|---|
  | −0.28 | 65.0 (native) | 0/40 | 0 | 81.5 | 57.5 | 12/40 | 0.42 | 66.3 |
  | 0 | 65.0 (row-identical to native) | 0/40 | 0 | 81.5 | 62.5 (native) | 17/40 | 0.63 | 60.6 |
  | +0.75 | 67.5 | 9/40 | 0.25 | 64.0 | 55.0 | 21/40 | 0.82 | 55.9 |
  | +1.5 | 67.5 | 11/40 | 0.33 | 59.8 | **50.0** | 32/40 | 1.43 | 39.4 |
  - **The toll is POLICY-SHAPED, not universal:** the learned tight
    posture (reserve ≈26, daemons-only) pays NOTHING for dock-forcing
    (paired +8/−7 ≈ net 0 at both +0.75 and +1.5) but also barely
    transacts — 0.33 buys/run at DOMINANT port weight: the port
    SCORER throttles, not the route. The fixed buy-all policy pays
    monotonically: 62.5 → 55.0 → 50.0 (always-dock vs native paired
    +6/−1 AGAINST docking). The §59 "ports aren't worth the hop"
    refines to: **the GOODS aren't worth the hop under buy-all
    discipline; a disciplined buyer breaks even; nobody profits** —
    port stock has no upside at ANY tested posture. That no-upside
    curve is 60c's tuning target.
  - Kickoff predictions: regen@0 starved ✅ (stronger — all 40 rows
    identical to native ex strategy-name) · 55pre@−0.28 still docks ✅
    (12/40) · both @+1.5 dock-heavy — HALF-MISS for regen (the route
    docks but the scorer keeps tx at 11/40; NB `portPurchases` can't
    distinguish dock-without-buy from no-dock — a dock counter is a
    small RunResult add if 60c needs the split).
  - **The 60c operating point (PROPOSED, user confirms): 55pre@+1.5**
    (80% tx-rate, 1.43 buys/run — the §50g guard finally satisfied)
    as the primary price-read arm + **regen@+1.5** as the
    learned-posture control; held-out seeds spent only there.
  - Batches `20260720-{142120,142852,143854,144624,145640,150655,
    151439,152341}-f5f504d`, summary sha256 a06c6bfa / 71422f88 /
    d1c8e6d2 / 17ef9357 / dd2e1d8f / c9cd86c4 / 4bc0b8b5 / 34c5f386.
- **2026-07-20 — §60c WAVE 1: the stack DOESN'T stack, the boss dial is
  SLACK, income recovers only HALF the buy-all toll — and ONE mechanism
  explains all three: ⭐ THE FIRE ARM MOSTLY FIRES NO-OPS** (patch at a
  full pool; acquisition-order "first usable" = a patch monopoly). 6
  batches at HEAD `d476fa9`, 40 in-sample seeds each, paired.
  | arm | win% | paired | vs |
  |---|---|---|---|
  | stack-55pre (shopper + fire dials) | 62.5 | **+0/−0, 40 same** | native 55pre 62.5 |
  | stack-regen (fire + buy-all @+1.5) | 60.0 | +0/−3 | fire-only @+1.5 67.5 |
  | bossflip (boss bias −0.84→+0.84) | 65.0 | **+0/−0, 40 same** | live regen 65.0 |
  | bits ×1.5 @ 55pre@+1.5 | 57.5 | +4/−1 | ×1.0 50.0 |
  | bits ×2.0 @ 55pre@+1.5 | 52.5 | +3/−2 | ×1.0 50.0 |
  | bits ×1.5 @ regen@+1.5 (control) | 65.0 | +0/−1 | ×1.0 67.5 |
  - **The mechanism (row-diffs + a headless fire-log probe):** the two
    +0/−0 arms are TICK-IDENTICAL to their controls per row (only the
    `packetsFired` column differs) — and re-examining 60a, **33/40 of
    live-vs-ablated regen rows are tick-identical too**: the fire
    channel's +5pt rides a consequential MINORITY of fires. The probe
    (fires logged, no searcher) shows why: fires are almost all
    `outOfBattle:patch` (+ the odd `preTurn:reroute`). `patch` =
    healPool +3 — clamps to a NO-OP at a full pool; `reroute` grants
    redraws NO harness redraw policy consumes (a harness artifact, not
    a content verdict); hype/shield/venom/miner essentially never fire
    — patch is the most-common drop AND dual-context, so "fire the
    first context-usable cache slot" is a patch monopoly.
  - **Re-readings forced by the mechanism:** 60a's fire value =
    pool-repair-when-damaged (real, just badly timed — fired on
    cooldown regardless of pool state); the boss-flip slack is NOT
    evidence that boss-relevant fire content is missing (miner/hype
    were never TRIED at the boss — blocked behind patch); §59's
    "packets fire in 92% of runs" was DISPATCH liveness, not EFFECT
    liveness.
  - **The income duality read:** ×1.5 recovers about half the buy-all
    toll (50.0 → 57.5, +4/−1) but ×2.0 does no better (buys rise to
    2.23/run while the bank climbs to 76 — income outruns useful
    stock; a junk-buying ceiling). The tight-posture control is flat
    (+0/−1), as predicted (the reserve binds before income). ⇒ price
    cuts (income's dual) likely NARROW but cannot FLIP the port toll
    under buy-all; the disciplined buyer already breaks even.
  - Batches `20260720-{162110,163037,163930,164701,165555,170509}-
    d476fa9`, summary sha256 406d2233 / 25cb3145 / b3ed8a76 /
    06371a29 / 02b1e8c2 / 1d418d81.
- **2026-07-20 — §60c THE GRANT-LIVE FLOOR: the instrument arm extends
  to `--searcher --audition --redraw=level:2 --empower=level:hi`
  (⚠ DOCTRINE — the §57h default realistic-bot arm definition AMENDS
  to this; the grant-consumer catch is the worklog §60c story), and
  the re-run says the grant layer is worth LESS than its price sheet:
  ≈0 for the firer, a lean +5 for the shopper.** 4 batches at HEAD
  `035b3be`, the A/B pair × in/held, 40 seeds each.
  | vector | in (old→new) | held (old→new) | paired vs old floor |
  |---|---|---|---|
  | 59-regen | 65.0 → 57.5 | 57.5 → 65.0 | in +3/−6 · held +5/−2 — **net 0/80** |
  | 55pre | 62.5 → 67.5 | 57.5 → 65.0 | in +7/−5 · held +4/−1 — net +5/80 |
  - **The grant layer's realized value at fixed dials ≈ NOTHING for
    the never-shopping firer** (+8/−8 over 80 — pure churn from
    perturbed hands) **and a modest consistent-direction lean for the
    shopper** (+11/−6). The per-daemon lens agrees: grant-daemon runs
    didn't jump (regen-in 15/24 → 13/24 wins; 55pre-in 14/24 →
    15/24). 60% of runs roll a grant daemon, and consuming its grants
    every turn barely moves outcomes.
  - **⭐ The pricing implication:** Mars (55 bits — the priciest
    daemon) delivers ≈0 realized bot value; the only daemons whose
    value the harness realizes are the auto three, and Fortuna (25)
    is the CHEAPEST. The 50f daemon-price spread is upside-down
    against measured value — a direct 60c/60e input. Caveat on
    record: level:2 / level:hi are DUMB consumers; a smarter redraw
    could realize more (the §55 lesson pattern) — but the shipped
    game's floor player is not smarter, so the price sheet still has
    to answer to these numbers.
  - **The §59 WASH verdict stands, now leaning shopper:** regen vs
    55pre on the new floor = in +5/−9, held +5/−5 (net −4/80) —
    inside variance; two postures, one ceiling, unchanged.
  - Prior §53–60 verdicts STAND (the deadness was uniform → cancels
    in every paired read); absolute levels from grant-dead arms are
    superseded by this floor. Held-out spend on the ladder point
    deferred until the fire-selection fix (next entry) settles the
    regen arm.
  - Batches `20260720-{174431,175219,180218,180842}-035b3be`, summary
    sha256 d3bb5644 / 8879ae43 / 3393e002 / 6a75ffaa.
- **2026-07-20 — §60c THE B WAVE: the heal guard pays small but
  STRICTLY (+1/−0 on each set — zero regressions in 80 paired runs),
  and the fire channel on the grant-live floor confirms real-but-
  modest.** 4 batches at HEAD `7e3895f` (the guard live), extended
  arm, 40 seeds each.
  | arm | in | held | fires/run |
  |---|---|---|---|
  | regen + heal guard | **60.0** | **67.5** | 1.30 / 1.70 |
  | fire-ablated (no fires) | 57.5 | 57.5 | 0 |
  | (regen, dumb selection — prior entry) | 57.5 | 65.0 | 2.40 / 2.13 |
  - **B vs dumb selection: +1/−0 in, +1/−0 held** — fires/run DROPS
    2.40→1.30 while win rate rises: fewer fires, better fires, no
    seed anywhere got worse. The guard ships as the fire rule.
  - **The fire channel (B vs ablated): +3/−2 in, +5/−1 held** — net
    +8/−3 over 80 (60.0/67.5 vs 57.5/57.5): the channel is real and
    worth ~+2.5–10pt, strongest held-out — consistent with 60a's
    +5/−0 direction on the old floor.
  - Ablated grant-live vs grant-dead: +4/−7 — the third net-zero
    grant read (the floor entry's finding, re-confirmed with fires
    removed from the comparison).
  - **The regen instrument arm's pinned numbers are now B's:
    60.0 / 67.5.** Batches `20260720-{182938,183725,184741,185602}-
    7e3895f`, summary sha256 936b3669 / 6ccba1d6 / d181a6d1 /
    6876e956.
- **2026-07-20 — §60c CLOSES: the config bake validates clean (+3/−1
  firer, +1/−1 shopper) and every lever is dispositioned.** The two
  user-called changes (daemon reprice mars 40/janus 32/mercury 30 ·
  bits-small patch 0.25 + shield 0.25) ran combined, 40 in-sample
  seeds per vector, extended arm, HEAD `eb07276`:
  | arm | win% | paired vs pinned | fires/run |
  |---|---|---|---|
  | regen @ final config | **65.0** | +3/−1 (vs B's 60.0) | 1.30 → **1.95** |
  | 55pre @ final config | 67.5 | +1/−1 (flat) | 0 |
  - The firer's gain is the drop probe working as designed: shield in
    the common table → the heal-guarded rule finally fires buffs
    (fires/run up 50% with the guard still banking patches). The
    shopper is unmoved (native docking is modest; the reprice shifts
    little volume at 0.63 buys/run). **Both changes STAY.**
  - **Ledger of the 60c dispositions:** daemon prices TUNED (toward
    realized value, deliberately partial) · drop weights TUNED (the
    probe stays) · fire arm TUNED (the heal guard) · `bitsMultiplier`
    ACCEPT at 1.0 (income is not the port problem — documented no-op)
    · `path.port`/port economics ACCEPT-AS-MEASURED (the toll is the
    policy; goods-vs-hop value is next-round content work, filed for
    the Cluster-4 proposal) · the ladder's held-out spend CLOSED
    UNSPENT (no price sweep materialized at the operating point —
    the in-sample ladder + the documented-no-op precedent carry it).
  - **Boss wall at the FINAL config: 26.4% (19/72 arrivals)** —
    consistent pre/post config; §60e tunes it up into the re-anchored
    **30–35%** band (user call). Batches `20260720-{222911,223730}-
    eb07276`, summary sha256 e41693a8 / c1859eb7.
- **2026-07-20 — §60e THE PER-BOSS SPLIT (user catch: the catalog has
  TWO bosses — every §60 wall number to here pooled the roll): the
  measured order INVERTS the paper read — the King (pool 13) is the
  harder wall.** Forced-boss in-situ (`--encounter=`), both vectors,
  40 in-sample seeds each, extended arm, HEAD `fb3bf75`:
  | forced boss | win regen/55pre | wall (pooled n=72) |
  |---|---|---|
  | bandit-king (pool 13, factors 1.15/1.2) | 65.0 / 55.0 | **33.3%** — IN the 30–35 band |
  | banditQueen (pool 20, factors 1.25/1.3, banshee-led) | 70.0 / 60.0 | **27.8%** — just under |
  - Paired same-seed King-vs-Queen: +5/−7 (regen) · +2/−4 (55pre) —
    net −4/80, every read the same direction: Queen-runs win MORE.
    The bigger pool + hotter factors do NOT make the harder fight —
    the Queen's banshee-led waves are softer in practice than the
    King's mercenary/ranged discipline (mechanism unprobed; the
    numbers govern, per the round's doctrine).
  - Batches `20260720-{232038,232914,233522,234307}-fb3bf75`, summary
    sha256 88f439f7 / e0cb55d7 / dc10150e / 8f08270a.
- **2026-07-21 — §60e CLOSES: the held-out verify at the FINAL config
  + THE RE-ANCHOR SHEET (user-signed).** Verify: natural boss roll,
  seeds 5001+, both vectors, extended arm, HEAD `c677545`:
  | vector | held-out win | wall | tx | bank | fires/run |
  |---|---|---|---|---|---|
  | 59-regen | **62.5** | 7/32 (21.9%) | 0/40 | 76.5 | 1.93 |
  | 55pre | **62.5** | 12/37 (32.4%) | 16/40 | 62.1 | 0 |
  - A dead tie held-out — the two-postures-one-ceiling finding holds
    to the round's last read. Pooled wall 19/69 = **27.5%**,
    consistent with in-sample (26.4%); no overfit signature anywhere.
  - **Boss verdict (user): ACCEPT BOTH AS-IS** — King 33.3% in-band,
    Queen 27.8% within noise of the band floor; the banshee-comp
    underperformance files as a Cluster-4 content observation.
  - **⭐ THE RE-ANCHOR SHEET (supersedes §52's provisional targets +
    the §33c-era 43–55% boss band):**
    · realistic-bot win rate **~60–67%** (in-sample) / **~62%**
      (held-out), human ~80% (§53g historical) = the ceiling ref
    · boss wall band **30–35%** (per-boss measured 27.8–33.3, both
      ACCEPTED)
    · transaction rate **~40%** at the shopper posture, ~0 at the
      firer — the posture split is a FEATURE, accepted
    · terminal bank **60–85 idle — accepted HIGH**; port goods-vs-hop
      value = Cluster-4 content work
    · economy channels: fire ≈ +5pt (guard-timed) · shop ≈ +5pt ·
      NON-STACKING — accepted
  - All sheet reads are STRATEGY-TIER (the extended realistic arm) per
    the §52 metric doctrine. Batches `20260721-{001819,002746}-
    c677545`, summary sha256 3dcee678 / 1f8810fc.
- **2026-07-27 — §68d THE RE-BASELINE CAMPAIGN (13 batches, one box
  session): the post-67 world re-measured per character + the first
  executable-board report.** HEAD `5c55fa0`, box cpx42 (8 AMD cores —
  the cx43 was Hetzner-dry across all locations; hardware noted per
  the parity doctrine: byte-identity is per (commit, toolchain), CPU
  vendor exercised no effect). Extended arm throughout, in-sample
  seeds 1–40, `--jobs=8`. Batches `20260727-{151846,152414,152924,
  153442,153957,154520,155031,155549,160102,160617,161301,161944,
  163151}-5c55fa0`; shas in the fetch log + `output/box-batches/`.
  | batch (shape) | win% | wall% | tx% | bank | fires |
  |---|---|---|---|---|---|
  | soldier-regen (hops=11) | **85.0** | 8.1 | 0 | 68.3 | 2.98 |
  | soldier-55pre (hops=11) | **75.0** | 18.9 | 40 | 49.9 | 0 |
  | fire-ablated (hops=11) | 72.5 | 21.6 | 0 | 66.6 | 0 |
  | wall-king forced (hops=11) | 72.5 | 21.6 | 0 | 68.0 | 2.98 |
  | wall-queen forced (hops=11) | 65.0 | 29.7 | 0 | 67.3 | 2.98 |
  | priest-regen (hops=11) | 80.0 | 13.5 | 0 | 66.5 | 2.90 |
  | priest-55pre (hops=11) | 77.5 | 13.9 | 38 | 51.1 | 0 |
  | gambler-regen (hops=11) | 70.0 | 12.5 | 0 | 60.0 | 2.98 |
  | gambler-55pre (hops=11) | 62.5 | 24.2 | 38 | 45.2 | 0 |
  | draw+2 ≡ cap (hops=11) | 80.0 | 5.9 | 0 | 63.4 | 2.65 |
  | **walk-regen (11+11)** | **7.5** | 66.7 | 0 | 109.2 | 5.65 |
  | **walk-55pre (11+11)** | **25.0** | 54.5 | 50 | 61.3 | 0 |
  - **The continuity shape reads 10–18pt HIGH of the §60e band**
    (85/75 vs 60–67) and the act-1 wall COLLAPSED (8–19% vs 30–35):
    the predicted post-stream-shift drift, compounded by the 68a fire
    fixes (fires 1.93→2.98/run; the fire channel Δ reads +12.5 vs the
    +5 reference off the ablated control).
  - **⭐ THE TWO-ACT CLIFF: the real (11+11) game reads 7.5% (firer) /
    25.0% (shopper).** 37/37 and 29/30 defeats are IN ACT 2, spread
    across the WHOLE Deep End (no minHop gates, uniform pools — the
    67d native death was representative, not anecdotal). The posture
    split FLIPS in act two: the shopper's 50% tx + spent-down bank
    (61 vs the firer's 109 hoard) buys act-2 survival at 3× the
    firer's rate. Per-encounter attribution (Infernal Column's share
    included) = §68e telemetry work, force-isolate first.
  - **Per-character paired deltas (vs Soldier, same seeds):** Priest
    ≈ parity (net −2 regen / +1 55pre — inside noise; the healer +
    shaman-blacklist trades wash); **Gambler reads −6/−5 net flips,
    direction-consistent in both postures** — the ronin start + 3×
    rogue weighting is a real handicap at the current tuning
    (coherent with §61d's flavor-over-power call).
  - **The +2-vs-+4 draw question CLOSED BY CONSTRUCTION:** the +2 and
    +4 batches are BYTE-IDENTICAL (sha `1cd3a856` both) — the 65d
    user-signed cap 8 clamps inside `effectiveDrawAmount`, so
    +4 ≡ +2 ≡ the cap. The remaining live question (base 85 vs
    cap-hand 80, net −2 paired flips, inside noise) is a design
    preference, not a balance defect.
  - **The per-boss order FLIPPED:** King 72.5 / Queen 65.0 forced
    (both inside the §60e reference tolerances) — the Queen now reads
    HARDER, reversing §60e's inversion; the banshee-comp observation
    stays open with the sign reversed.
  - **Instrument gap filed:** summary.csv `finalHop` resets per
    sector — a two-act read can't split acts without leaning on
    `battlesPlayed` (act attribution above used battles ≥13). A
    per-sector hop label is 68e prep work.
  - Board report (the first real one): 2 FAIL (the signed 60–67 band,
    breached HIGH by both postures) · 5 WARN — exactly the drift
    picture the re-baseline exists to re-sign.
  - **⭐ SIGNED (user, 2026-07-27, `2004c94`) — THE §68d SHEET
    (supersedes §60e):** act-1 rows = drift references at observed
    ±8 · the DESIGN band = the two-act shape, declared **55–70**,
    signs at the §68e/f post-tuning verify · the **30–35 wall
    target migrates to the deep-end terminal** · **CHARACTER PARITY
    = a signed design principle** (similar difficulty, differing
    playstyle — DESIGN.md §Run structure; the Gambler −6/−5 is a
    DEFECT, provisional pending the §68f ronin/reaver buff) · the
    act-2 posture flip + boss-order flip accepted as observations.
    The machine copy: tests/fuzz/board/signed-sheet.json; the signed
    report reads 0 FAIL · 4 WARN (all four = the two-act rows, the
    68e/f queue).
- **2026-07-28 — §68e THE DEEP END READ (10 batches, one box session):
  per-encounter attribution over the new pools + the force-isolation
  ladder.** HEAD `afb86a4`, box cpx42 fsn1 (cx43 Hetzner-dry across all
  locations AGAIN — the standing 68d type call applied). Extended arm,
  Soldier, in-sample seeds 1–40, `--jobs=8`; first production use of
  the 68e-prep sector-split funnel + the prep2 `--per-*`×`--jobs`
  round-trip. Batches `20260728-{011840,012944,013603,013813,014313,
  014902,015224,015610,020129,020433}-afb86a4`; shas in the driver log
  + `output/box-batches/`.
  - **In-situ walk postures reproduce 68d exactly** (firer 3/40 =
    7.5% · shopper 10/40 = 25.0%) — and the sector-split funnel
    decomposes the cliff: act 1 loses 6/40 (firer), then act 2 kills
    across ALL 11 hops (conditional death 15–50% firer, 7–33%
    shopper; the shopper's act-2 rates run ~half the firer's — the
    posture flip localized to act 2).
  - **The isolation ladder (`--hops=11 --encounter=<id>`, regen arm;
    control = brigands 72.5% win · 0.85 pool-HP/instance; historical
    normal band ≈3):**
    | encounter | run win | taken/inst |
    |---|---|---|
    | infernalColumn | **0.0%** | **11.56** |
    | miscreants | **5.0%** | **9.31** |
    | plagueDoctors | 37.5% | 2.42 |
    | brigands (control) | 72.5% | 0.85 |
    | elementalTrio | 75.0% | 0.64 |
    | artillery | 80.0% | 1.08 |
    | adventurer-with-guards | 82.5% | 0.53 |
    | plagueVictims | 85.0% | 0.00 |
  - **⭐ THE CLIFF DECOMPOSES INTO TWO DEFECTIVE ENTRIES, NOT A
    UNIFORM SECTOR:** infernalColumn (~4× band isolated, and STILL
    11.1/8.3 per instance in situ against developed act-2 rosters —
    over-band at every roster strength) and miscreants (~3× band,
    9.3 isolated / 8.3 in-situ-firer). Both sit ungated at hop 0.
    plagueDoctors is BAND-LEGAL per instance (2.42) — its 37.5%
    isolated run-win is length-compounding (734 waves, healer
    sustain), not per-fight overreach; no change indicated. The
    migrated occult + shared entries all read at-or-below control.
  - **The elites are hot in situ but unisolated**: plagueSpreaders
    16.4 taken/inst (n=11) · darkMagicPosse 16.7 (n=3) vs the
    historical elite band ≈6 — flagged as a watch; isolation batches
    are a user call (elites are optional detours by the W2 map
    construction).
  - **Queen > King persists in situ** (7.9/8.0 vs 3.0/4.3 across the
    two postures) — consistent with the 68d forced-boss flip; the
    deep-end wall target measures at the board re-run.
  - Instrument notes: the failure-trace battle table carries neither
    encounterId nor sector (pre-X2 format) — death-cause forensics
    leaned on per-encounter + the funnel instead; trace columns are
    68e-tune-commit chores. Tune proposal + the user's call: the
    next entry.
- **2026-07-28 — §68e THE TUNE + VERIFY (user-signed ×2) + ⚠ THE
  ELITE-CENSORING CAVEAT + the board re-run (0 FAIL · 4 WARN).**
  HEADs `36bb95f` (gates+trims+spreaders) → `dae5ad7` (the first-node
  dial); box cpx42 throughout; extended arm, Soldier, seeds 1–40.
  - **Signed tune 1 (`36bb95f`):** infernalColumn minHop 6 + count
    ×1.5→×1.0 · miscreants minHop 3 + count ×2→×1.5. Isolation
    (gate-blind A/B): 11.56→6.59 and 9.31→6.59 pool-HP/inst. The
    act-2 ENTRY SHOCK died (walk-regen act-2 hops 0–1: 6 deaths →
    0); walk-regen 7.5→25.0%.
  - **Signed tune 2 (`29d2c99`):** plagueSpreaders STAGE-1 count
    ×1.25→×1.0 + budget 1.25→1.0 (stage 2 untouched). The five-point
    dose-response that picked the lever falsified both stage-2
    hypotheses and surfaced the caveat below; decision metrics were
    taken/WAVE (5.58→4.20), waveWin (32→37%), and walk death-share.
  - **⚠ PROTOCOL CAVEAT (permanent): per-instance pool damage is
    RIGHT-CENSORED for elites.** An instance records at most the
    ARRIVAL pool (`playerHealthMax` 20); forced elites sample
    sparsely (~0.6 inst/run) and mostly terminally, so the mean pins
    to arrival pool, not encounter strength (five configs read flat
    15.7–18.2 while enemy-deaths/wave swung 6.7↔30.7). The metric
    stays honest for NORMALS (many instances, mostly non-terminal).
    Elite reads use: taken/WAVE · waveWin · walk death-share · and
    the de-censored shape below. SHAPE + ROSTER ARE PART OF THE
    LABEL.
  - **The de-censored elite shape (user-proposed, `dae5ad7`):**
    `--hops=2 --first-node=elite --encounter=<id>` (+ `--roster` for
    a stated operating point) — the root node is stamped elite
    (zero-draw post-generation stamp), giving 40 full-pool
    instances/batch. The paired reads at dae5ad7:
    | operating point | spreaders (tuned) | darkMagicPosse |
    |---|---|---|
    | fresh L1 (full pool 20) | 18.1/inst · 30/40 die (CENSORED) | 5.9/inst · 8/40 die |
    | act-2-entry L8 ×6 | 10.6/inst · runWin 25/40 | 9.7/inst · runWin 26/40 |
    **At the roster point where players meet them, the two elites
    read AT PARITY** — the trim landed; the fresh-roster asymmetry
    (the summon marathon punishes underleveled teams hardest) stands
    as a documented property, acceptable because spreaders is
    Deep-End-only. Walk death-share: spreaders 26%→13% of all
    deaths.
  - **Walk v3 (post-all-tunes):** regen 12/40 = 30.0% · 55pre 8/40 =
    20.0%. Death-share now: Queen 14/60 (the DESIGNED terminal wall)
    · miscreants 12/60 (held for the post-68f re-read, per signing)
    · spreaders 8/60 · Column 5/60 (gated). The residual 55–70 gap
    is the §68f agenda (roster-side buffs) + the noted bot gap: the
    node picker doesn't weigh elite risk (suicides into detours a
    human would skip) — filed for the rollout-arbitration
    interstitial.
  - **The board (11 instruments, batches `20260728-*-dae5ad7`): 0
    FAIL · 4 WARN** — every act-1 drift ref, parity row, posture
    split, forced-boss probe, and the fire channel PASS at signed
    values (the Deep End tunes left act 1 untouched); the 4 WARNs
    are the two-act rows awaiting the §68f post-tuning signing.
    New: the deep-end terminal wall reads 36.8 (firer) / 57.9
    (shopper) vs the migrated 30–35 target — the shopper's Queen
    problem is a named §68f/g input. Report:
    tests/fuzz/output/board/board-report.txt.
- **2026-07-28 — §68f THE TWIN-SWAP FORCE-COMP PROBES (6 batches, one
  box session): the ronin/reaver/corrupter realized-value read.** HEAD
  `6dae3ed`, box cpx42 fsn1 (`abox-20260728-172557`). Label: **hops=11
  · L1 triple-twin · regen posture · Soldier-minus-roster** (the
  `--roster` precedence trap makes these character-blind; Soldier is
  the vanilla anchor). Arm = `--strategy=…/59-regen-vector.json` + the
  extended searcher flags; seeds 1–40, `--jobs=8`. Design: each probe
  forces THREE copies of the twin in an otherwise-identical 5-slot
  comp (`X,X,X,archer,healer`) — ×3-amplifies a one-slot delta above
  the ±5–8pt paired noise; within-pair deltas are clean, CROSS-pair
  comparisons are confounded (melee vs backline triples) and unused.
  Batches `20260728-{182138,182512,182922,183347,183738,184107}-6dae3ed`.
  ⚠ A first six-batch pass ran the searcher flags WITHOUT the
  run-layer vector — run mode swept the pure-random/greedy baselines
  (the summary.csv `strategy` column is the tell); discarded, ~53 min.
  The run-mode extended arm is `--strategy=<posture vector>` + the
  searcher flags (board.ts ARM composition), not the searcher flags
  alone.
  | arm | win | ΔfinalHop | deaths/run | paired Δwin vs twin |
  |---|---|---|---|---|
  | mercenary ×3 (control) | 85.0% | 9.55 | 35.0 | — |
  | ronin ×3 | 67.5% | 9.38 | 43.0 | **−17.5pt** (flips 2↑/9↓) |
  | adventurer ×3 (control) | 77.5% | 9.53 | 45.5 | — |
  | reaver ×3 | 80.0% | 9.40 | 38.6 | **+2.5pt** (5↑/4↓, −6.9 deaths) |
  | mage ×3 (control) | 17.5% | 6.30 | 38.3 | — |
  | corrupter ×3 | 32.5% | 7.63 | 35.4 | **+15.0pt** (10↑/4↓) |
  - **⭐ RONIN IS REALIZED-NEGATIVE at 1.5× the price:** −17.5pt and
    +8.0 deaths/run vs the mercenary it replaces. The mechanics agree:
    the LCK-14 premium buys crit 0.34-vs-0.08 at L1 (katana critBase
    0.2 + `luck·0.01`, ×2.0), but katana might 4-vs-5 nearly cancels
    the STR edge (11-vs-11 base damage) while CON 20-vs-22 · DEF
    3-vs-4 · growth CON 0.7-vs-0.8 compound a durability deficit the
    death count shows is the axis that matters. Offense premium,
    durability discount, uncommon price.
  - **Reaver ≈ adventurer** (+2.5pt, within paired noise; the −6.9
    deaths/run is a real texture edge — bleed ends fights sooner):
    cleaver (might 4 · 0.65 · +bleed) roughly carries whip's slot but
    NOT the rare 2×-vs-1.5× premium. The stat-clone debt is the
    whole gap.
  - **Corrupter > mage (+15.0pt, beyond paired noise):** vial's
    zero-windup release beats bolt's 1.5s scaled windup, and poison
    compounds — note vial is `scaling:"none"` (might 2 flat), so
    corrupter's magic-10 statline is nearly DEAD WEIGHT; its realized
    value is all weapon. The rare premium is real for corrupter
    already; the defect is identity (a wasted primary stat), not
    power.
  - ⚠ Absolute levels on the mage/corrupter pair (17.5/32.5% vs 85%
    control) show the backline-triple operating point is STRESSED
    (one-frontline comps collapse); the within-pair delta stays
    clean but magnitude extrapolation to realistic comps needs the
    single-slot follow-up if it matters to a signing. Buff proposal +
    the user's call: the next entry.
- **2026-07-28 — §68f THE POST-BUFF CAMPAIGN (14 batches): ronin/reaver
  LAND · vial (b) OVERSHOOTS · the enemy-side echoes.** HEAD `a5a8391`
  (the USER-SIGNED buffs: ronin CON 22/DEF 4/growth 0.8 · reaver
  bruiser statline CON 24/STR 8/DEF 4, EVA 11→5 · vial scaling
  none→magic, might 2→0 = corrupter option b), box cpx42, batches
  `20260728-{2050…2144}-a5a8391`. Same twin-swap label as the probe
  entry; isolations = the 68e ladder shape + `--per-encounter`.
  - **Twins post-buff (paired vs twin · vs own pre-buff arm):** ronin
    67.5→**85.0%** = **+5.0pt vs merc** (was −17.5; deaths 43.0→35.1)
    — LANDED, uncommon-worthy. Reaver 80.0→**87.5%** = **+15.0pt vs
    adventurer**, −16.8 deaths (was +2.5 noise) — LANDED, rare-grade.
    Corrupter 32.5→**92.5%** = **+80.0pt vs mage (flips 32↑/0↓)**,
    deaths 35.4→15.5 — the top arm on the whole board: vial (b)
    as-tuned OVERSHOOTS badly (magic-scaled, no windup, 2.5s cd, full
    ring, + poison).
  - **Isolation re-reads (taken/inst vs the 68e post-tune points):**
    brigands control 0.85→0.85 (77.5% run win — act-1 baseline
    stable) · miscreants 6.59→6.25 (stable, the held read) ·
    **infernalColumn 6.59→8.13** (+23% — the reaver echo through its
    comp weight; runWin 0% gate-blind) · **plagueDoctors 2.42→8.90,
    runWin 37.5→7.5%** (the corrupter-×3 echo: band-legal → ~3.7×
    band — vial's blast radius, not plagueDoctors' own numbers).
  - **Act-1 board rows @a5a8391:** soldier-regen **70.0** (ref 85,
    −15 = beyond ±8 — ⚠ anomalous; the twin controls all drifted
    ~−5pt [merc 85→80 · adventurer 77.5→72.5 · mage 17.5→12.5],
    consistent with a small global uptick from tankier enemy ronin in
    The Start's pools, but −15 needs a settled-config re-read before
    any disposition) · soldier-55pre 72.5 (ref 75, in-tol) ·
    gambler-regen 65.0 / gambler-55pre **80.0** (ref 62.5, +17.5 —
    the buffed ronin start-unit + rogue drafts working). **Parity
    gaps: regen −5.0 · 55pre +7.5** — read POLLUTED by the unsettled
    vial config; the Gambler re-sign waits for the settled re-run.
  - Disposition (pending user): ronin+reaver KEEP · vial iteration
    within (b) vs revert-to-(a) · a Column comp trim — next entry.
- **2026-07-28 — §68f VIAL ITERATION 1 + THE COLUMN TRIM RE-READ (4
  batches).** HEAD `335a2d0` (USER-SIGNED: vial windup 1s scaled +
  cooldown 2.5→4 · infernalColumn reaver weight 1→0.5), box cpx42,
  batches `20260728-23*-335a2d0`. Same labels as the campaign entry.
  - **Corrupter twin: +80.0 → +42.5pt vs mage** (52.5% vs 10.0%,
    flips 18↑/1↓; deaths 30.0). HALVED but still ~3× the rare-grade
    exemplar (reaver's +15) — vial retains full-ring AoE + poison +
    a shorter-value cycle than bolt even at cd 4. Player-side still
    too hot.
  - **plagueDoctors: 8.90 → 3.27 taken/inst, runWin 7.5→22.5%** —
    back to band-adjacent (pre-change 2.42/37.5%): a hard-normal
    read, no longer a killer. The enemy-side wreck is largely
    repaired by the same dials.
  - **⚠ infernalColumn: 8.13 → 8.10 — the weight trim DID NOTHING.**
    Sampling share 20%→11% did not move taken/inst, which
    undercuts the "reaver echo" attribution (or the budget-conserving
    wave mean-factor redistributes the trimmed share into
    higher-level mercs). Column sits at ~8.1 vs the 6.59 tune point;
    it stays minHop-6 gated (68e walk death-share 5/60), so the
    SETTLED walk/board read arbitrates whether 8.1-as-hard-normal is
    acceptable — no further blind comp surgery.
  - Proposal (pending user): vial ITERATION 2 = bolt-parity shape —
    windup 1→1.5 + `ringMultiplier: 0.5` (cd stays 4), poison + the
    cadence as the whole differentiator; per the signed rule this is
    the LAST within-(b) attempt before revert-to-(a).
- **2026-07-29 — §68f VIAL ITERATION 2 → THE (b) VERDICT: REVERTED TO
  (a), per the signed rule.** HEAD `b5de059` (USER-SIGNED: windup
  1→1.5 + ring 0.5, cd 4 — full bolt-parity shape), 3 batches
  `20260729-00{0818,1213,1525}-b5de059`.
  - Corrupter twin **+42.5 → +32.5pt** (45.0 vs mage 12.5, 14↑/1↓) —
    still ~2× rare-grade with the damage op at literal bolt parity.
  - plagueDoctors **overshot DOWNWARD**: 57.5% runWin · 1.79
    taken/inst vs the 2.42/37.5% pre-experiment baseline — the slow
    cadence guts ENEMY corrupters faster than it tames player ones.
  - **The mechanism finding: poison application RATE, not the damage
    op, is vial's real currency on both sides** — the (b) dials
    can't isolate it (a rate nerf hits enemy corrupters harder
    because their value is all DoT pressure; player corrupters bank
    the scaled hit too). (b) executed its two signed shots → REVERT.
- **2026-07-29 — §68f THE (a) LANDING + SETTLE CAMPAIGN (8 batches):
  vial byte-restored, the reshape lands HOT in the lab shape; the
  act-1 drift is real; Gambler parity re-read swings.** HEAD
  `ebd95be` (vial verified byte-identical to pre-experiment via
  `git diff 6dae3ed` = empty; corrupter reshape CON 21/DEF 2/SPD 5,
  magic 10→6, growth 0.35→0.15), batches `20260729-00*-ebd95be`.
  - **Corrupter twin (a): +45.0pt** (57.5 vs mage 12.5, 19↑/1↓) —
    HOTTER than pre-experiment (+15) with the vial untouched: in the
    ×3-amplified backline comp, durability+speed is the binding
    constraint (three surviving corrupters = three poison spreaders;
    SPD 4→5 also quickens the attack-cooldown axis). ⚠ AMPLIFIED-
    SHAPE READ — the single-slot realism ladder (next entry) is the
    arbiter for whether (a) is actually hot in real comps.
  - plagueDoctors back to **3.84 taken/inst · 27.5% runWin**
    (baseline 2.42/37.5) — the vial revert restored the shape; the
    +1.4 residual is (a)'s tankier enemy corrupters. Band-adjacent,
    hard-normal; disposition with the (a) verdict.
  - infernalColumn settled: **8.28** (≈ the 8.1 plateau; the trim
    stays a no-op) — the walk/board read remains the arbiter.
  - **soldier-regen 72.5** (second read; was 70.0 at a5a8391 vs ref
    85) — the act-1 regen drift is REAL, not a one-off: two
    independent reads ~−13pt. The 55pre row sits AT ref (75.0).
    Firer-posture-specific; suspect = the tankier enemy ronin in The
    Start (ronin-vs-mages, brigand-champions) hurting the
    fight-heavy posture. NOT dispositioned — needs its own probe or
    a deliberate re-sign at the settled config.
  - **Gambler rows swung again**: regen 62.5 / 55pre 57.5 → gaps
    −10.0 / −17.5 (was −5.0/+7.5 at a5a8391). Cross-commit absolute
    comparisons at 40 seeds are effectively UNPAIRED (config edits
    reshuffle draft/encounter streams), so these single reads are
    NOT a parity verdict — the re-sign needs paired same-commit
    reads at the settled config, larger n if the swing persists.
- **2026-07-29 — §68f THE SINGLE-SLOT REALISM LADDER (6 batches): (a)
  is SANE in real comps · ronin = the uncommon exemplar · reaver
  rare-grade in both shapes · ⭐ MAGE READS −20 (new defect).**
  Control @`ebd95be` + 5 arms @`d9f1d85` (docs-only delta,
  config-identical; the mid-ladder parity refusal is a worklog
  note), batches `20260729-01*`. Shape: `merc,merc,X,archer,healer`,
  hops=11 L1 regen posture — the realistic one-slot read
  pre-registered by the probe entry as the amplified shape's
  arbiter.
  | X | win | Δ vs merc slot |
  |---|---|---|
  | mercenary (control) | 77.5% | — |
  | ronin | 70.0% | −7.5 |
  | adventurer | 70.0% | −7.5 |
  | reaver | 82.5% | **+5.0** |
  | mage | 57.5% | **−20.0** |
  | corrupter | 80.0% | +2.5 |
  - **Corrupter (a): the +45 amplified read was the LAB ARTIFACT**
    (three surviving poison engines compound; one doesn't). In a
    realistic comp (a)-corrupter ≈ a merc slot and ~+22 over the
    mage slot — rare-grade sane. Corrupter-stacked comps stay a
    spike the draft weights price (a specific rare ≈5.6% of offers).
  - **Ronin lands AT adventurer** (−7.5 both): the signed buff put
    it exactly at the uncommon exemplar's realized value. Paired
    with the amplified +5-vs-merc read, ronin ∈ [−7.5, +5] ≈ parity.
  - **Reaver +5 single-slot / +15 amplified** — rare-grade in both
    shapes, the cleanest landing of the three.
  - **⭐ Mage −20.0 (5↑/13↓) is the book's real weak slot** — an
    uncommon at 1.5× price reading far below common merc: squishy
    CON 18 behind a 1.5s scaled windup at L1. OUT OF the signed 68f
    buff scope (the card named ronin/reaver/corrupter) — flagged as
    a NEW FINDING for the user: quick repair rider vs carry. Blast
    radius note: bolt is enemy-shared (ronin-vs-mages, the occult
    pools), a weapon buff moves encounters; a stat buff (CON/SPD)
    is player-and-enemy-mage only.
- **2026-07-29 — §68f THE GRANT REALIZED-VALUE TABLE, FIRER HALF (13
  batches): the daemon book reads flat-to-modest · venom/shield the
  real win movers · ⚠ the POSTURE GAP governs the economy items.**
  HEAD `93e37f3`, batches `20260729-01/02*-93e37f3`. Label: **hops=11
  · REGEN/firer posture · Soldier · paired vs the no-grant baseline
  (72.5% win · 66.8 bits · 2.92 fires)**. `identical` = seeds with
  byte-equal (win,bits,hop,fired) — the grant-dead tell.
  | item | price | Δwin | flips | Δbits | identical |
  |---|---|---|---|---|---|
  | mars | 40 | +7.5 | 8↑/5↓ | +0.9 | 20/40 |
  | janus | 32 | +5.0 | 8↑/6↓ | −1.6 | 16/40 |
  | mercury | 30 | 0.0 | 5↑/5↓ | −3.6 | 19/40 |
  | fortuna | 25 | +5.0 | 8↑/6↓ | −1.0 | 18/40 |
  | cornucopia | 30 | 0.0 | 6↑/6↓ | −3.7 | 12/40 |
  | patricians-seal | 35 | +7.5 | 10↑/7↓ | −1.1 | 14/40 |
  | portunus | 25 | 0.0 | 0↑/0↓ | +0.1 | **39/40** |
  | miner | 40 | 0.0 | 0↑/0↓ | **+266.2** | 0/40 |
  | shield | 10 | +7.5 | **3↑/0↓** | +1.7 | 1/40 |
  | venom | 25 | **+12.5** | 7↑/2↓ | +4.5 | 2/40 |
  | draw-two | 20 | **−5.0** | 6↑/8↓ | +0.1 | 2/40 |
  | discard-one | 8 | 0.0 | 6↑/6↓ | −2.3 | 5/40 |
  - **⚠ THIS IS HALF A TABLE — the firer buys ~never** (§60e posture
    split), so every economy-channel item is structurally censored
    here: portunus is grant-DEAD in-posture (39/40 identical — a
    port daemon never fires for a bot that never ports) and miner's
    +266 bits never convert (the firer doesn't spend). NO price
    disposition off this half alone; the 55pre/shopper complement
    runs next (same config, same seeds).
  - Daemon win-deltas all sit at-or-inside the ±5–8 paired noise
    (+0 to +7.5) — consistent with §60's flat-value finding even
    when demonstrably consumed; the flips columns are weak. The
    combat packets are the genuine movers: venom +12.5 (7↑/2↓) and
    shield +7.5 with a CLEAN sign (3↑/0↓) at price 10.
  - **draw-two reads sign-NEGATIVE (−5.0, 6↑/8↓)** in the firer
    posture — the §65d +2-vs-+4 non-monotonicity thread gains a
    protocol-v2-grade data point: a free draw-two is not obviously
    good. Not noise-separable at n=40; noted for the §65d re-read.
- **2026-07-29 — §68f THE GRANT TABLE, SHOPPER HALF (13 batches) +
  the combined disposition draft.** HEAD `0859a97` (docs-only =
  config-identical to the firer half), batches
  `20260729-02/03*-0859a97`. Label: **hops=11 · 55pre/shopper ·
  Soldier · paired vs the no-grant baseline (75.0% win · 49.0 bits ·
  0.57 buys)**.
  | item | price | Δwin | flips | identical |
  |---|---|---|---|---|
  | mars | 40 | +7.5 | 7↑/4↓ | 26/40 |
  | janus | 32 | 0.0 | 5↑/5↓ | 24/40 |
  | mercury | 30 | +5.0 | 5↑/3↓ | 24/40 |
  | fortuna | 25 | 0.0 | 2↑/2↓ | 32/40 |
  | cornucopia | 30 | **−12.5** | 5↑/10↓ | 23/40 |
  | patricians-seal | 35 | +5.0 | 7↑/5↓ | 25/40 |
  | portunus | 25 | 0.0 | 0↑/0↓ | **39/40** |
  | every packet | — | 0.0 | 0↑/0↓ | **39/40** |
  - **The posture split closes the loop on §60e**: the shopper fires
    ~never, so ALL SIX packets are grant-dead in this posture
    (39/40 identical each) — miner's +266-bit engine included. A
    packet's realized value exists ONLY through the fire channel;
    miner's bits→wins conversion is structurally impossible for
    both current arms (non-stacking channels, accepted at §60e) —
    its realized value is a LOWER BOUND with that label.
  - **portunus: realized ≈ 0 in BOTH postures** (39/40 identical
    twice — even the shopper's 0.57 buys/run barely engage it).
  - **mars is the book's one consistent daemon** (+7.5 in both
    postures); cornucopia the one sign-negative (−12.5 shopper,
    flat firer) — watch or trim.
  - **THE COMBINED DISPOSITION DRAFT (user signs in the morning):**
    portunus 25→20 (bot-realized 0 is a lower bound; port-heavy
    human lines keep some value) · cornucopia 30→25 ·
    venom 25→30 (+12.5, the book's strongest fire) · shield 10→12
    (clean-sign +7.5, the best value/bit) · ALL OTHERS HOLD (mars
    40 earns its top slot; janus/mercury/fortuna/seal flat-modest at
    a defensible ladder; miner 40 + draw-two 20 HOLD with labels —
    hybrid-channel dependency and the §65d flag respectively) ·
    units.rarityMultiplier 1/1.5/2/3 HOLD (post-buff, ronin sits at
    the uncommon exemplar and reaver/corrupter read genuinely
    rare-grade; mage is a unit defect, not a multiplier defect).
- **2026-07-29 — §68f MAGE SHOT 1 (CON 20 + SPD 5, `3e6e96b`): DOUBLE
  OVERSHOOT — SPD is the too-hot dial.** 3 batches
  `20260729-03*-3e6e96b` (control · mage slot · ronin-vs-mages iso).
  - **The enemy echo dominates**: the mage-FREE merc-slot control
    collapsed 77.5→52.5% across the commit — enemy mages (the
    ronin-vs-mages troops, a Start staple) got ~−25pt deadlier from
    SPD 4→5 alone (`scalesWithSpeed` windup + attack cadence both
    quicken). Forced iso: runWin 25.0% · 3.17 taken/inst · instWin
    0.746 (no pre-buff iso pair — first read).
  - **Player-side overcorrected**: mage slot +12.5 vs same-commit
    control (9↑/4↓; was −20.0) — ABOVE the merc slot and the
    uncommon exemplar band (≈−7.5). One point of SPD ≈ a ~30pt
    player-side swing at L1: bolt's scaled windup makes speed the
    strongest single dial in the statline.
  - **Shot 2 (the vial-precedent last shot): CON 18→20 only, SPD
    reverted to 4** — durability without the cadence shift; re-read
    next entry. If it misses the band, full revert + carry the mage
    finding to the user.
- **2026-07-29 — §68f MAGE SHOT 2 (`fc7ee63`): LANDS — KEEP CON
  20/SPD 4.** 3 batches `20260729-04*-fc7ee63`.
  - **Control snapped back to exactly 77.5%** (the d9f1d85 point) —
    the SPD revert erased the whole −25 enemy echo; SPD was the
    entire crater, CON+2's enemy echo ≈ 0.
  - **Mage slot −12.5 vs control** (5↑/10↓; was −20.0 pre-buff) —
    at the noise edge of the uncommon exemplar (adventurer −7.5).
    The residual gap stays: magic growth 0.35 pays past L1, and any
    deeper buff re-opens the enemy echo (ronin-vs-mages is a Start
    staple). ronin-vs-mages iso post-shot-2: 37.5% runWin · 2.69
    taken/inst — band-legal (softer than shot 1's 25.0/3.17).
  - Mage disposition: CON 18→20 SHIPPED (experiment-blessed);
    presented for the morning ratification with the price sheet.
- **2026-07-29 — §68f THE SETTLED-CONFIG FULL BOARD (11 instruments,
  `faf9a0e`): 0 FAIL · 7 WARN — ⭐ CHARACTER PARITY ACHIEVED · the
  act-1 refs re-baseline ~15pt down · the two-act band stays open ·
  ⚠ THE FIRE CHANNEL COLLAPSED (n=80 confirm).** Batches
  `20260729-04/05*-faf9a0e`; report:
  tests/fuzz/output/board/board-report.txt.
  - **⭐ PARITY (same-commit, all six act-1 rows):** soldier 65.0/65.0
    · priest 72.5/70.0 · gambler 62.5/70.0 — cross-character spread
    ±5pt on both postures. **The Gambler defect (68d −6/−5,
    PROVISIONAL) is REPAIRED** — the ronin-start repair sequence
    worked as designed. The DESIGN principle (similar difficulty,
    differing playstyle) measures TRUE at the settled config.
  - **The act-1 drift refs moved as a body** (soldier rows 65/65 vs
    refs 85/75): four enemy-side buff echoes accumulated. These are
    drift REFERENCES, so the proposal is a RE-SIGN at settled
    values (65/65 · 72.5/70 · 62.5/70 ±8), not a chase back to 85.
    The posture split itself held (bank/fires/tx all PASS).
  - **Two-act walk rows: 17.5 (regen) / 30.0 (55pre)** vs the
    55–70 DESIGN band; deep-end terminal wall 58.8/45.5 vs 30–35.
    The roster buffs did NOT close the two-act gap (68e walk v3 was
    30.0/20.0 — statistically indistinguishable) — the deep end
    itself is the wall; carried to §68g as the named input.
  - Forced-wall probes PASS (King 65.0 · Queen 57.5, single-sector).
  - **⚠ THE FIRE CHANNEL: Δ +1.3pt paired at n=80** (regen 62.5 vs
    ablated 61.3, flips 8↑/7↓; the 68d ref was +12.5, §60e +5).
    CONFIRMED collapse, not noise: fires still happen (3.01/run)
    but no longer convert — the buffed roster wins the fights fires
    used to swing. The §60e "fire +5" channel doctrine is
    INVALIDATED at the settled config and needs a re-sign or a
    fire-policy investigation. Note the apparent tension with
    venom-grant +12.5 (n=40): a marginal EXTRA strong packet vs the
    average fire portfolio — both can be true; flagged for the
    §65d-adjacent re-read rather than force-reconciled tonight.
- **2026-07-29 — §68f THE SUPPLY DOSE-RESPONSE + THE PER-PACKET
  ATTRIBUTION (14 batches, `a7ac843`): supply does NOT convert · no
  packet carries the channel · the n=40 packet signals were noise.**
  Batches `20260729-12/13/14*-a7ac843`. ⭐ Determinism receipt: the
  fresh n=80 regen baseline sha `feb477ac` is BYTE-IDENTICAL to the
  faf9a0e run's (config-identical commits, docs/test-only deltas) —
  the cross-commit pairing is proven valid, not assumed.
  - **Supply (shopper, ×1.0/1.25/1.5/2.0):** bits 47.2→60.3→73.0→
    98.0 and buys/run 0.55→0.57→0.70→0.93 — the dial WORKS — but
    wins 65.0/65.0/65.0/67.5 (×1.25 = ZERO win flips vs baseline;
    ×2.0 = one). **Supply does not convert: the shop's inventory
    value, not affordability, is the binding constraint** —
    consistent with the flat daemon table. Bit-reward inflation is
    NOT the fix; the deeper fix is inventory value / buy quality
    (→ the rollout-arbitration interstitial).
  - **Per-packet grants at n=80 (paired vs 62.5% baseline):** patch
    +7.5 (6↑/0↓ — the one clean positive; 29/80 identical = often
    unconsumed) · discard-one +5.0 · venom +3.8 · draw-two +3.8 ·
    reroute +3.8 · shield −1.3 · hype −5.0 (9↑/13↓) · overclock
    −6.3 (7↑/12↓) · miner 0.0 with +261.9 bits (the pure engine,
    win-neutral both reads). **No packet carries strong value; the
    portfolio hovers ±6 around zero with hype/overclock weakly
    negative — the channel is dead by a thousand marginal fires,
    not one broken packet.** Scorer timing on the negative pair is
    interstitial material.
  - **⚠ n=40 vs n=80 (the batch-sizing rule, quantified):** venom
    +12.5→+3.8 · shield +7.5 (3↑/0↓)→−1.3 · draw-two −5.0→+3.8
    (SIGN FLIP). Single-item grant deltas at n=40 are coin-flip
    territory; **n=80 is the floor for per-item value reads**
    (protocol note). Consequence: the venom 25→30 and shield 10→12
    raises from the draft sheet are WITHDRAWN — n=80 doesn't
    support premiums. The surviving price proposal: portunus 25→20
    · cornucopia 30→25 · ALL ELSE HOLD.
- **2026-07-29 — §68g THE PER-CHARACTER BOSS LADDER (6 batches,
  `3d06aee`): parity holds at the walls too — no per-character boss
  defect.** Regen arm, hops=11 forced-boss shape (the terminal is
  the forced boss), seeds 1–40. Batches `20260729-*-3d06aee`.
  | character | King | Queen |
  |---|---|---|
  | soldier | 65.0% | 57.5% |
  | priest | 72.5% | 62.5% |
  | gambler | 67.5% | 57.5% |
  - **Cross-character spread: King ≤7.5pt · Queen ≤5.0pt** — inside
    paired noise; the parity principle measures TRUE at the
    forced-boss shape. Queen > King in difficulty for every
    character (the 68d order-flip, now per-character-confirmed).
  - Soldier's rows reproduce the settled board EXACTLY (65.0/57.5)
    across the price commit — the firer never buys, so the price
    changes leave its stream untouched (consistency receipt).
  - **What remains open is SHARED, not per-character:** the
    walk-shape deep-end wall (58.8/45.5% terminal death-share vs
    the 30–35 target) — the 68g decision point, informed by the
    user's native completion run (in progress).
- **2026-07-31→08-01 — §71d THE FIRST DECISION-GRADE READS (3 box
  batches, `6152594`/`e1d7f87`): the arbitrated arm sits AT doctrine
  parity on the canonical walk · grant margins ≈0 CONFIRMED by
  ablation · the cheap inner tier VALIDATED (user-signed).** Arm:
  walk shape (--count=40, seeds 1–40), Soldier, regen vector,
  extended arm + `--arbitrate` (traffic tier, pinned ε floors);
  box cpx42 (cx43 is GONE from the Hetzner catalog — cpx42 is the
  drop-in 8-core successor, same --jobs=8). Batches
  `20260731-221107-6152594` (value) · `20260731-224218-6152594`
  (flips, 12 seeds) · `20260801-131218-e1d7f87` (grant-ε=0
  ablation).
  - **The value read (2,563 decisions):** preTurn patch fires at
    21% pick / Δ|picked +2.83 (the fire repair working by
    construction) · outOfBattle fires 0/196 (banking holds vs the
    map-class floor) · discard-one meanΔ −1.12 but +3.13 over its
    picked 7% (situational value run-level reads can't see) ·
    daemon accept-all holds at every reward gate (no decline beat
    ε; Minerva's −5 decline margin = accepting was right) · elite
    detours −1.40 mean / +5.0 picked (n=10·, directional — the 68e
    elite-risk watch now has an instrument). ⚠ Port items all
    n≤2 on the firer posture — a signed per-item PORT read needs
    the shopper vector or forced-dock shapes (protocol note).
  - **The flip read (912 decisions, traffic vs searcher shadow,
    SAME CRN pairs):** portBuy/rewardDaemon/outOfBattle 0% ·
    nodeChoice 2.0% · preTurn 4.3% · grants ~13% · overall 7.3%.
    Grant flips sit on ≈0 margins (coin-flip wobble, not superior
    judgment — Δ|picked FELL 3.01→2.22 at ε=0, the winner's-curse
    signature). Shadow non-perturbation verified ON THE BOX:
    batch-2 summary rows byte-identical to batch 1's first 12
    seeds. **VERDICT (user-signed 2026-08-01): the cheap tier is
    VALIDATED for v1** — recursion would get paid at grant sites
    if anywhere. ⭐ Pre-registered re-open trigger (user): re-run
    the flip read AFTER the grant-channel buffs land — flips only
    become meaningful once grants carry real margins.
  - **The grant-ε=0 ablation (paired same-seed vs the value
    batch): 15.0% → 20.0%** (+5.0, INSIDE the ±5–8 paired band;
    4↑/2↓). Refusals persist ungated (empower picks 4%→5% of
    instances; ~70% of empower decisions read best-margin ≤0) —
    **the ε gate was NOT suppressing hidden grant value; the
    rollouts honestly measure ≈0.**
  - ⭐⭐ **THE PARITY TABLE (the corrected read):** doctrine
    walk-regen 17.5 (§68f board) · arbitrated-pinned 15.0 ·
    arbitrated-grant-ε0 20.0 — all within paired noise. The
    arbitrated arm does NOT lose to doctrine; the low absolute
    number is the SHARED deep-end wall (§68g). The earlier "grant
    starvation explains 15%" alarm was a baseline-anchoring error
    (compared vs the 55–70 DESIGN band, not the measured doctrine
    arm).
  - ⭐ **The channel picture converges:** grant margins ≈0 at
    decision grade + no win cost from passing + the §68f
    fire-channel collapse (+1.3) = three instruments agreeing that
    at the settled config the marginal channels barely convert —
    the roster carries the game. **The grant channel joins the
    fire channel on §72's re-sign/buff agenda** (user: "redraw and
    empower need major buffs to make a difference").
  - ⚠ **Band provenance (user-flagged 2026-08-01): the two-act
    55–70 DESIGN band was carried from the ONE-ACT era and never
    re-derived for the walk shape** — input to §72's band re-sign
    (do not treat 55–70 as the anchor there).
- **2026-08-01 — §72a THE RUN-ALONGSIDE CYCLE (the full 22-instrument
  board, one box session at `57c380b`): ONE real ceiling move — the
  act-1 shopper +15.0, and it is a POSTURE DISSOLUTION, not better
  shopping · everything else at parity · the fire channel does NOT
  convert on the arbitrated arm either (Δ 0.000).** Doctrine + arb
  twins, 40 in-sample seeds each, cpx42 `--jobs=8`, ~4h wall; all 22
  batches `fetched →` clean (driver log in the session scratchpad;
  per-batch shas therein); box destroyed same-session. Report:
  **0 FAIL · 5 WARN** = the four inherited two-act markers + the one
  NEW ceiling WARN below.
  - **The consistency receipt:** all 11 doctrine rows reproduce the
    §68f board EXACTLY (regen 65.0 · 55pre 65.0 · priest 72.5/70.0 ·
    gambler 62.5/70.0 · King 65.0 · Queen 57.5 · walk 17.5/27.5 ·
    fire-channel Δ 0.000) — §69–71 landed nothing the doctrine arm
    executes, and the whole cycle ran at ONE commit both arms.
  - ⭐⭐ **ceiling-55pre +0.150 — the ONLY pair outside the ±8 paired
    band (every other delta sits −2.5..+2.5):** arb-55pre 80.0 vs
    55pre 65.0. Decomposition (summary metrics): tx 35%→2% ·
    fires/run 0→2.17 · bank 47.1→60.4. **The arbitrated arm
    DISSOLVES the §60e posture split**: the rollouts refuse ~every
    port buy (portBuy Pick% ≈0 across all 24 item rows, each n≤15·)
    and fire the patches the shopper vector never fires (preTurn
    patch 20% pick, Δ|picked +2.71). The +15 is the patch-fire
    channel converting on a posture that BANNED it — not superior
    shopping. (Protocol note: the posture vectors were doctrine
    workarounds for the §60c treadmill; arbitration replacing them
    at the sites it owns is the design working, but it means the
    firer/shopper POSTURE-SPLIT reference rows lose their meaning on
    the arbitrated arm — a 72f re-sign question.)
  - **The fire channel on the arbitrated arm reads Δ 0.000**
    (arb-regen 67.5 − arb-fire-ablated 67.5, paired seeds): the
    by-construction repair FIRES (patch 18% pick, Δ|picked +2.86)
    yet the channel still converts no wins at 40 paired seeds →
    **fire joins the 72c value-buff agenda** (the pre-registered
    contingency: repair-by-construction was necessary, not
    sufficient — the ITEM values are too small to move outcomes).
  - **The walk twins are at parity** (ceiling −2.5 / 0.0; walls
    0.647/0.450 vs doctrine 0.588/0.476, inside noise at n=17–21
    arrivals): **the two-act ceiling did NOT move** — the deep-end
    wall is SHARED, not arm-specific or posture-specific. The 72b
    band re-derivation anchors on these measured values (17.5–27.5
    win, ~0.45–0.65 wall), NOT on 55–70.
  - **The first real PORT read (the shopper twin finally shops —
    or rather, declines to):** 24 port item rows, every one
    sub-floor· and Pick% ≈0 with meanΔ ≈0 — at current prices the
    rollouts price port stock at ≈no win-conversion, joining
    grants/fire in the marginal-channel convergence. Input to the
    72e price re-disposition; a signed per-item read still needs
    pooled n≥80 per item (forced-dock shapes if 72e wants it).
- **2026-08-02 — §72b THE TRAJECTORY READS (the 4-arm walk batch at
  `8332ada`, box, 4/4 fetched; win rates byte-identical to §72a —
  the 72b-pre telemetry non-perturbation receipt) + ⭐⭐ THE WALL
  CORRECTION (gotcha #120): the deep-end wall was ~2× OVERSTATED by
  bare-hop contamination — the §68g "wall crisis" is RESOLVED as
  instrument error.** Arms: the four walk instruments (doctrine +
  arb twins, both postures), 40 in-sample seeds each.
  - ⭐⭐ **The true walls (sector-aware arithmetic): 0.222 regen /
    0.154 55pre / 0.333 arb-regen / 0.267 arb-55pre** vs the
    contaminated 0.588/0.476/0.647/0.450 — a death at act-1 hop
    10–11 out-hops the act-2 terminal (hop 10) on bare finalHop, so
    ~half the "arrivals" were act-1 deaths. **The terminal wall is
    AT/BELOW the 30–35 band already.** Every pre-72b two-act wall
    number (68d/f sheet rows included) carries the contamination.
  - ⭐⭐ **The corrected pooled funnel (160 runs): 100% → 69.4% seam
    (act-1 reach) → 28.8% terminal arrival → 21.9% win. Deaths:
    act-1 49 · MID-ACT-2 65 · terminal 11 — mid-act-2 is THE
    killer: 59% of seam entrants die before seeing the terminal.**
    (The §72b part-1 "reach 42.5–52.5" framing was the contaminated
    arrival set — superseded by this funnel.)
  - **The seam is HEALTHY: mean pool 13.2–15.0 of 20 (66–75%)
    entering act 2** (per-arm means; range 1–20). Act 1 delivers
    runs at ~two-thirds health — the seam state is not the crisis.
  - **The conditional read (directional — every bin sub-floor·):
    win above seam-pool 10 = 31/87 (36%) vs below = 4/24 (17%);
    flat-to-noisy gradient above half pool** ([15,20] 32% vs
    [10,15) 42%). VERDICT: **act-2 INTRINSIC difficulty dominates;
    the act-1 carry tax bites only below ~half pool** (~22% of
    entrants). The fresh-act-2 counterfactual probe stays parked —
    the conditional read answered the disentangle question at
    directional grade; more n accrues free from every future walk
    batch (the columns are always-on).
  - **Winners' terminal headroom: mean finalPool 12.0–14.3** —
    winners exit with ~two-thirds pool. The budget is not the
    binding resource for winners; deaths are concentration events
    (healthy entrants die: 13/17 of arb-regen's [15,20] bin).
  - **Queued for the band session:** the wall band 30–35 is already
    MET at the true arithmetic → the tuning target is MID-ACT-2
    attrition (the deep-end's non-terminal encounters), the seam
    band can sign at reality (~13–15/20), and the act-1-reach /
    terminal-reach split replaces the single "reach" number.
- **2026-08-02 — §72b THE BAND SIGNING (user-signed) — the unified
  architecture is now THE sheet.** Signed: **seam-pool 13–15**
  (measured reality — enter act 2 at ~2/3 health) · **deep-end wall
  30–35 RE-SIGNED** (the §68g crisis dissolved as gotcha-#120
  contamination) · **terminal reach 40–50** — THE load-bearing
  target (user trimmed my floated 50–60: "once we factor in human
  overperformance, that might get to be too easy" — the ~75%-of-human
  bot skill ratio, §53g/§57) · **WIN IS DERIVED**: reach × (1−wall)
  ⇒ **26–35** on the two-act walk; the one-act-era 55–70 band is
  RETIRED. Sheet fields: `seamPoolBand` / `terminalReachTarget` /
  `deepEndWallTarget` (`twoActTargetWinRate` removed); board metrics
  `seamPool` + `terminalReach` (sector-aware arithmetic; pre-72b-pre
  batches degrade to N/A, never throw); the walk rows' win band
  COMPUTES from the signed pair (balance-proof — a re-sign moves it).
  All reference-grade until the 72f post-buff session (the 68d
  two-grade precedent). Board vs current data: 0 FAIL / 6 WARN, each
  one an agenda item — reach 0.225/0.325 (the 72c gap), walls
  0.222/0.154 (terminal too SOFT; expected to drift in-band as 72c
  raises reach), win 0.175 (regen, below derived) / 0.275 (shopper,
  ALREADY in the derived band).
- **2026-08-02→03 — §72c ROUND 1 (the uniform 2× value buffs at
  `542596f`; 5-batch box cycle — the 4 walk twins + the act-1 regen
  anchor, 40 in-sample seeds each, cpx42 `--jobs=8`, 5/5 `fetched →`
  clean, box destroyed same-session): ⭐⭐ THE CHANNELS CONVERT —
  walk-regen +17.5 (0.175→0.350, paired same-seed, outside ±8) ·
  arb-55pre +20.0 (0.275→0.475) · terminal reach IN BAND on both
  doctrine walks (0.400/0.425 vs the signed 40–50) — but the seam
  OVERSHOOTS (15.3–16.9 vs 13–15) and act-1 drifts out of band
  (regen ref 0.800 vs 65±8): the buffs bled into act 1.**
  - Config landed: Mars/Hype/Overclock +4→+8 tri-stat ·
    Minerva/Shield +2→+4 DEF · Janus/Reroute 2→4 cards · Patch heal
    3→6 · Surge REVERTED to draw-2 (dead under the 65d user-signed
    `maxHandSize` 8 cap; a cap re-sign — user floats 10, feel-motivated
    — is PARKED for the signing session). Mercury/Cull/Venom/Miner
    hold.
  - **The funnel per arm (act1Reach / seamPool / termReach / wall /
    win):** walk-regen 0.800/16.56/0.400/0.125/0.350 · walk-55pre
    0.800/16.41/0.425/0.235/0.325 · arb-walk-regen
    0.800/15.34/0.350/0.357/0.225 · arb-walk-55pre
    0.800/16.88/0.575/0.174/0.475. Mid-act-2 deaths fall 59% →
    47–50% doctrine / 28% arb-55pre — still the largest sink, but
    the killer is blunted. Act-1 reach 69.4% → 80.0% (all four arms
    identically — same seeds).
  - **Decision grade (the fresh arb-walk tables, 2663/2891
    decisions):** ⭐ **outOfBattle patch OPENS** — 0/196 at §71d
    ("banking holds") → 9–11% pick at Δ|picked ~5.3: heal-6 now
    beats the map-class floor · preTurn patch Δ|picked 2.8→4.2–4.4 ·
    shield ~3.2 · draw-two 3.6–5.7 (n crosses 80 on 55pre) · venom
    11–12% pick (n<80·) · **empower Δ|picked 2.8→3.3–3.4 and meanΔ
    0.15–0.21→0.30–0.31 but Pick% FLAT at 4%** — the doubled buff
    raises realized value per pick, not pick frequency · redraw
    stays sub-floor (61–66 instances·, 8–15% pick).
  - ⚠ **The ceiling deltas flip sign by posture: arb−doctrine −12.5
    regen / +15.0 55pre (both outside ±8).** Hypothesis queued for
    the pre-registered §72d flip read: cheap-tier myopia — stronger
    items raise the cost of the horizon-≈-next-battle valuation
    (value banked past the horizon is invisible), and the regen
    doctrine heuristics exploit the buffed items better than the
    traffic tier does.
  - ⚠ **Attribution:** grant + fire landed as ONE commit — this
    cycle cannot split their shares; the fire-ablated twins were NOT
    re-run (their board rows are old-config data). A fire-ablated
    re-run is the split, if 72f wants one.
  - Board vs fresh rows: 0 FAIL / 6 WARN — regen act-1 0.800 (above
    the ±8 drift ref) · seam ×2 above band · wall ×2 below (0.125
    regen — the healthier arrivals crush the terminal) · the 2
    ceiling deltas. All non-fresh rows are old-config; the full
    board re-runs at 72f.
- **2026-08-03 — §72d THE FLIP RE-READ (2 shadow batches at
  `2ed94df`, both postures, 12 seeds each, 2/2 fetched, box
  destroyed; shadow non-perturbation RE-VERIFIED — flip-batch rows
  byte-identical to the §72c arb-walk-regen seeds 1–12): ⭐ THE
  CHEAP-TIER-MYOPIA HYPOTHESIS IS NOT SUPPORTED — traffic-vs-searcher
  disagreement is POSTURE-FLAT (overall 8.8% regen / 9.2% 55pre; the
  −12.5/+15.0 ceiling-delta sign flip does NOT reproduce in tier
  disagreement) and the banking site is UNANIMOUS (outOfBattle 0
  flips of 102/72 on both postures — the exact site horizon-myopia
  would distort).** The §71d baseline for comparison: overall 7.3%,
  grants ~13%, preTurn 4.3%, outOfBattle 0%.
  - **Per-site (regen / 55pre):** grant:empower 14.2% / 13.0%
    (unchanged vs §71d's ~13% — margins rose to Δ|picked ~3.4 but
    the per-instance decision stays low-margin wobble) ·
    **packetFire:preTurn 8.0% / 9.5% — DOUBLED vs §71d's 4.3%**:
    the buffed items created real fire-timing tension; this is
    where a tier upgrade would pay if anywhere · nodeChoice
    2.7%/0.9% · rewardDaemon 0/0 · grant:redraw + portBuy sub-floor
    n.
  - **What explains the −12.5 regen ceiling delta, then:** not tier
    depth. Leading candidates: paired noise just outside ±8 at
    n=40, and/or the §60e-swept regen fire heuristics genuinely
    out-timing myopic rollouts on the buffed values (consistent
    with the fire-site tension doubling). The direct test if 72f
    wants it: one real (non-shadow) searcher-tier arb-walk-regen
    batch — does the deeper tier close the gap?
  - Batch win receipts (12 seeds, small-n·): flip-regen 4/12
    complete (0.333 vs the 40-seed 0.225) · flip-55pre 8/12
    (0.667 vs 0.475) — directionally consistent with the arb
    posture ordering; 12-seed subsets wobble, the 40-seed §72c
    rows stay canonical.
- **2026-08-03 — §72d2 THE ACT-1 ENCOUNTER BUFF LANDS ON TARGET IN
  ONE ROUND (levelBudget ×1.15 on the six act-1-exclusive
  encounters at `0a96f04`; the same 5-batch cycle, 5/5 fetched, box
  destroyed): ⭐⭐ SEAM BACK IN BAND (14.93/14.19 vs 13–15) with
  TERMINAL REACH HELD (0.425/0.425 vs 40–50) and the act-1 anchor
  back inside its drift ref (0.725 vs 65±8, from 0.800) — every
  signed band PASSES on the fresh doctrine rows except the standing
  wall WARN.**
  - **The funnel per arm (act1Reach / seamPool / termReach / wall /
    win):** walk-regen 0.725/14.93/0.425/0.235/0.325 · walk-55pre
    0.800/14.19/0.425/0.235/0.325 · arb-walk-regen
    0.800/17.38/0.375/0.200/0.300 · arb-walk-55pre
    0.850/14.94/0.525/0.143/0.450. Mid-act-2 deaths 41–47%
    doctrine.
  - **The −12.5 regen ceiling anomaly RESOLVED as noise:** the
    delta re-reads at −0.025 (PASS) on the new config — the §72d
    paired-noise explanation confirmed; no tier action was needed
    (the cheap-tier hold vindicated). arb-55pre stays +12.5 WARN —
    arbitration genuinely outperforms on the shopper posture (the
    known §72a posture-dissolution effect, a 72f re-sign question).
  - **arb-regen seam 17.38 (above band, no check):** the arbitrated
    firer's patch fires actively offset the act-1 drain — the
    value channels doing at run grain exactly what they were bought
    for; twins get bands at 72f.
  - **Walls 0.235/0.235 — still BELOW 30–35** (up from 0.125 regen):
    the standing agenda WARN; the terminal is the one remaining
    soft gate (a 72f question: tune the terminal up or re-sign the
    band down).
  - Protocol notes: warband-vanguard's wave gained the roster+2
    levelCap stamp — the buff made a never-binding cap BIND, the
    migration pin's designed "conscious retune point"; the two
    act-2-shared encounters (artillery, adventurer-with-guards)
    stayed untouched (the sector-blind guard), with act-1-exclusive
    clones as the named round-2 lever (NOT needed — the step
    landed).
- **2026-08-03 — §72e THE DRAW READ: ⭐ THE +2-VS-+4 NON-MONOTONICITY
  DISSOLVES — the two arms are BYTE-IDENTICAL at the settled config
  (sha256-equal summaries, 40 seeds each): `effectiveDraw =
  min(maxHandSize 8, 6+add)` resolves BOTH to 8. The §65d question
  is MOOT at cap 8** — any historical +2/+4 difference was noise on
  an A/A pair (the 65d cap signing post-dates the original arms).
  The live content is hand-8 vs the hand-6 baseline: **0.250 vs
  0.300 (−5.0, INSIDE paired noise), seam RICHER (18.29 vs 17.38)
  but reach LOWER (0.300 vs 0.375)** — directionally the §68f
  "free draw-two reads sign-negative" echo, with the Option-B
  enemy-budget basis tax as the named mechanism (a persistent
  draw-add moves the deal AND the budget). Decision grade, vs the
  TRUE 72d2 baseline (empower Pick% 14.3 at Δ|picked +1.03,
  n=8076 — ⭐ itself a finding: the 72d2 act-1 buff ENGAGED the
  empower channel, 4%→14% vs the 72c config; harder fights make
  grants worth taking): the hand-8 arm reads Pick% 11.1 at +0.40 —
  the bigger hand DILUTES empower into more, lower-value
  candidates, not more value. **Feeds the parked
  maxHandSize-10 re-sign (72f): the cap is behavior-inert for the
  base game (base draw 6 never clamps) — raising it for feel
  re-opens Surge-3 and nothing else; the draw-add tax only bites
  arms that stack persistent draws.** (Batches at
  `6ad4d16`/`7fe5296` — game-config-identical commits, the dial
  landing between them is behavior-inert absent flags, pinned.)
- **2026-08-03 — §72e THE FORCED-SHAPE PROBES (the `--elite-chance`
  / `--port-chance` dials at `7fe5296`, the sector-advance fix at
  `0bd0fe9` [the dials silently scoped to act 1 — `advanceSector`
  drops the config by design; `sectorAdvanceConfig` slices the
  scatter pair through], 6 probe batches total, boxes destroyed;
  the fix's surgical scope RECEIPTED: act-1 decision rows
  byte-identical across the fix commit, both postures):**
  - ⭐ **THE ELITE READ (116 pooled decisions across 5 current-config
    batches, sector-split per the F4 rule — act-1 55 / deep-end 61):
    elites read NEGATIVE-EV at typical state — 3 picked of 116
    (2.6%), refusal margins mean −0.79..−1.70 (act-1) / −1.61..−2.75
    (deep-end) — and the three takes REALIZED +4.00/+5.50/+6.00.**
    The shape: overpriced risk — the detour costs more pool than the
    reward tables (bits-large + 0.35 daemon-cache) return, EXCEPT at
    favorable states the rollouts identify. The §68e elite-risk
    watch and §71d directional read are CONFIRMED at decision grade.
    Candidate n stays modest even at chance=1 (adjacency + early
    deaths gate offers) — the pooled 116 clears the floor only
    unsplit; per-sector halves sit at 55·/61·, marked directional.
  - ⭐ **THE PORT READ (fixed, full two-act; 582 portBuy decisions
    on the dock-dense shopper): every class's margins are POSITIVE
    but 100% SUB-ε — packets +0.49/+0.57 (n=165/175 per sector),
    daemons +0.80/+0.57 (n=40·/69·), units +0.80/+0.34 with the
    only 3 clears realizing +6.25/+8.00.** The ε floor (pooled
    port-class ~3.1–3.3) eats every typical margin: post-buff the
    stock is WORTH something (pre-buff read ≈0.00) but ~2.5 pool-HP
    short of clearing the noise gate. Sector-consistent. The price
    question is margins-vs-ε, not margins-vs-zero — inputs to the
    72e re-disposition: price cuts raise margins toward the bar;
    the state-conditioned ε candidate (the open watch) would lower
    the bar at rich states instead.
  - Win receipts: elite-offer arms 0.175/0.500 (the elite-dense map
    punishes the firer posture; small-n) · port-dock 0.550.
- **2026-08-03 — §72e THE RE-DISPOSITION VERIFY (packet cuts ~40% +
  elite cache 0.35→0.5 at `d32e6e7`, user-signed; 4 batches, 4/4
  fetched, box destroyed): BOTH decision-grade needles are FLAT —
  and the flatness is STRUCTURAL, not failure. The run-level needle
  moved instead: the act-1 doctrine shopper 0.650→0.800 (+15, out
  of the 65±8 ref) — the cuts CONVERT at run grade through the
  heuristic shopper while the arbitrated rollouts stay shy.**
  - **Ports are PRICE-INELASTIC at decision grade:** packet margins
    +0.51 post-cut vs +0.49/+0.57 pre (n=368, picks 0). Mechanism:
    bits are abundant on the shopper (bank ~47+), so the price is
    not the binding term — the truncated horizon captures only ~1
    fire's worth of a stocked packet's value (~+0.5). The ε gap
    cannot be closed by prices; the §71-flagged state-conditioned ε
    (or a longer horizon) is the instrument-side lever, 72f docket.
  - **Elite cache value is HORIZON-INVISIBLE:** margins −0.79..−1.75
    post-buff vs −0.79..−1.70 pre (55pre act-1 rows land
    value-identical — untaken elites never roll rewards, and a
    daemon's value is a run-long passive the truncated rollout
    cannot see). The cache buff stands as a HUMAN-value buff (a
    real feel/reward improvement the instrument is blind to); bits
    (immediate, spendable) stay the round-2 lever IF a measurable
    decision-grade shift is wanted (72f call).
  - **The run-level conversion receipt:** act-1 55pre doctrine
    0.800 vs the 68d ref 0.650±8 — cheaper stock → stronger roster
    → the SAME drift direction the 72d2 act-1 buff corrected for
    the value channels. The walk-55pre seam likely rises with it —
    the full-board 72f cycle re-reads the world before the sheet
    re-signs (noise-vs-bias doctrine: the run-level read carries
    the cut's value; the decision-grade read is horizon-blind to
    stock-up value — attribute accordingly, do not average them).
  - Elite-offer win receipts 0.150/0.450 · port-dock 0.475.
- **2026-08-04 — §72f THE FULL BOARD CYCLE + THE SEARCHER-TIER DIRECT
  TEST (the pre-signing measurement half; one box session each, all
  22 + 1 batches `fetched →` clean at `8e790e5`, boxes destroyed).
  Headline: 0 FAIL / 8 WARN, every WARN a known docket item or good
  news — and ⭐⭐ THE SEARCHER-TIER PAIRED DELTA IS EXACTLY 0.000.**
  - ⭐⭐ **The user-committed direct test (§72d): one real (non-shadow)
    `--arbitrate-tier=searcher` arb-walk-regen batch, 40 seeds,
    paired same-seed vs the traffic-tier twin — searcher 12/40 wins,
    traffic 12/40, 7 flips EACH way, paired Δ 0.000; reach/wall
    byte-close (0.375/0.200 both), seam 17.90 vs 17.38, bank
    identical 99.3.** The deeper tier changes individual trajectories
    (14 seeds flip outcome) but not the ceiling: the CHEAP TIER
    HOLDS at the strongest evidence grade — the 72d tier-lock read
    is now closed by direct test, not inference. (~2.5h of box time
    for the one batch — the tier is ~10× the traffic cost at n=40.)
  - ⭐ **The walk rows (doctrine): reach 0.425/0.450 IN the signed
    40–50 · win 0.325/0.350 IN the derived 26–35 · seam 14.93/14.19
    IN the signed 13–15 — the whole unified-band architecture holds
    post-72d2/72e. The ONLY out-of-band trajectory metric is the
    wall: 0.235/0.222 vs 30–35 (the terminal kills ~23% of arrivals,
    band says 30–35). Consistent across all four walk arms (twins
    0.200/0.150) — arm-independent, the tune-or-re-sign docket item.**
  - ⭐ **The arb twins (traffic tier), the bands input: arb-walk-regen
    win 0.300 / reach 0.375 / wall 0.200 / seam 17.38 · arb-walk-55pre
    0.425 / 0.500 / 0.150 / 15.24 · act-1 twins arb-regen 0.800,
    arb-55pre 0.850, both fires ~2, tx 0.000.** The posture
    dissolution is now TOTAL on the arbitrated arm (every twin: tx
    ≈0, fires ~2–4) — the twins converge to fire-heavy/no-shop
    regardless of vector; the vector still moves outcomes (twin
    win rates differ by posture) via in-battle play. Seam on the
    arb firer runs HOT (17.4–17.9 vs signed 13–15): patch fires
    offset drain (the 72e observation, now n=80 across both tiers).
  - **Ceiling deltas: 8 of 11 pairs INSIDE ±8 paired noise** —
    incl. both walk pairs (regen −0.025, 55pre +0.075) and the
    act-1 posture pairs (+0.075/+0.050; the 72a +15.0 shopper
    dissolution WARN is GONE — doctrine 55pre caught up to 0.800 via
    the 72e cuts' run-grade conversion, the arm gap closed from
    above). The 3 WARNs: ceiling-fire-ablated +0.175 (arbitration
    SUBSTITUTES for ablated fire heuristics — see the fire pair
    below), ceiling-wall-queen +0.100, ceiling-priest-55pre +0.125
    (both the mild dissolution direction, small-margin).
  - ⭐ **The fire channel CONVERTS at run grade on doctrine: Δ
    regen−ablated = +0.100 vs the 68f-signed ≈0** — the 72c 2× value
    buffs did repair the channel (the interstitial's founding agenda
    item, closed). On the arbitrated arm the same Δ reads 0.000
    BECAUSE the ablated twin substitutes (+17.5 ceiling on ablated):
    arbitration finds equivalent value through other sites when the
    fire heuristics are removed — both facts are real, different
    arms. Sheet re-sign candidate: fireChannelDelta 0 → +0.10
    (doctrine-arm definition) or redefine on the arb arm (≈0 by
    substitution) — a signing call.
  - **The act-1 drift refs: 55pre 0.800 vs 0.65±8 (the banked 72e
    conversion, re-sign candidate) · regen 0.725 IN ref · priest
    both 0.725 IN ref · gambler-regen 0.675 IN ref — and ⭐ the NEW
    defect: gambler-55pre 0.575 vs [0.62, 0.78], REPLICATED at
    exactly 0.575 on a local seeds-41–80 extension (pooled n=80,
    the floor): a real drift, and a PARITY BREACH (soldier shopper
    0.800, gambler shopper 0.575 → −22.5; the arb twins carry the
    same gap, 0.850 vs 0.625, so it is character-intrinsic, not
    decision quality). Deaths concentrate at the act-1 BOSS (18/34
    pooled defeats at hop 10, 53%) — NOT early-hop (the 72d2 buff
    is not the mechanism); the gambler shopper reaches the boss and
    loses it. Repair = next-round scope; the ref disposition is a
    signing call.**
  - **The pooled elite read at cache 0.5 (natural shape, 87
    nodeChoice elite instances across all 11 twins): pick 1.1%
    (1/87), meanΔ −1.35, the take realized +6.00** — value-identical
    to the 72e pre-buff margins, confirming horizon-invisibility at
    the natural shape too (not just the forced probes). Ports at
    the same site: 127 instances, 7.9% picked, meanΔ −0.26. Bits
    (inside-horizon, spendable) remain the only decision-grade
    elite lever — the round-2 signing call.
  - Boss rows in ref: King 0.775 (ref 0.725±10) · Queen 0.575 (ref
    0.65±10). Walk funnels (n=40): seam entrants 72/80/80/85%
    (doctrine regen/55pre · arb regen/55pre) — the arb arms enter
    act 2 MORE often and healthier.
- **2026-08-04 — §72f THE SIGNING SESSION + ROUND CLOSE (all items
  user-signed; the closing 15-instrument cycle at `52c8824`, one box,
  all `fetched →` clean, box destroyed): ⭐⭐ BOARD GREEN — 0 FAIL /
  3 WARN, all three PRE-REGISTERED** (the 55pre twin's reach 0.575
  overperformance + its derived win 0.375 + the matching
  ceiling-walk-55pre +0.150 — the named next-round watch, rendered
  on purpose).
  - **The signed package:** the ARBITRATED DEFAULT (ARM gains
    `--arbitrate`; the 15-row board = 10 arb primaries + 5 checkless
    doctrine controls; arb-fire-ablated DROPPED — rollout-owned fires
    make ablation a no-op, metric-identical receipts) · the deep-end
    boss pool split (`bandit-king-deep`/`banditQueen-deep`,
    PROVISIONAL stat-clones; proper sector-2 bosses = cluster-5
    scope) at the ×1.25 dose · seam re-signed 15–18 at arb reality ·
    reach 40–50 + wall 30–35 HELD · fireChannelDelta re-signed +0.10
    (doctrine-pair definition) · act-1 refs re-pinned at the 72f arb
    values · maxHandSize 8→10 + Surge draw-3 (feel-motivated,
    user-signed; no balance win expected — empower dilutes slightly).
  - **The dose bracket (2 arms × 3 points, paired seeds):** walls
    ×1.0 → 0.200/0.150 · ×1.25 → 0.313/0.348 (IN band) · ×1.5 →
    0.688/0.739 with wins cratering to 0.125/0.150. Steep, monotone,
    and TERMINAL-SURGICAL (reach/seam byte-identical across doses).
    The closing cycle reproduced the ×1.25 walk numbers
    byte-for-byte (0.400/0.313/17.750 · 0.575/0.348/15.559) — the
    determinism receipt that the board/sheet reshape touched nothing
    sim-side.
  - **The closing-cycle row values (the new baseline table):**
    arb-regen 0.800 (bank 60.3 · fires 2.15 · tx 0) · arb-55pre
    0.850 (63.5 · 1.93 · 0) · King 0.825 / Queen 0.700 (order
    holds) · priest 0.625/0.850 · gambler 0.700/0.625 (the shopper
    parity breach rides the sheet as a named rider) · walk twins as
    above · fire channel +0.125 (in the re-signed +0.10±5) ·
    ceilings +0.050 ×3 + the 55pre-walk +0.150 WARN.
  - **The horizon-blindness solution ladder (user-signed direction):**
    the measured terminal prior (per-passive realized value from the
    `--grant` paired instruments, folded into the rollout terminal
    score, re-measured per balance round) seeded by a
    state-conditioned ε as the data pump — pre-registered for the
    cluster-5 spec pipeline; the learning-balancer question re-opens
    ONLY if the tabular prior stops converging. Elites stay
    high-variance human content this round (bits buff deferred; cache
    0.5 stands as the human-value buff).

- **2026-08-10 — the 75l board re-pin: the FIRST read at §74+§75 content
  (events + camps + the pull), 0 FAIL / 9 WARN, + the overnight ablation
  decomposition.** The full 15-instrument §72f board re-ran on the box at
  `014ee9a` (the §75-close HEAD; first board since the 72f signing —
  §74 events AND §75 camps both land in this one delta). All signed
  bands hold structurally; every WARN is reference drift, and the
  ablation probes (below) attribute most of it. Full row values:
  `output/board-75l/board-report.txt` numbers reproduced here.
  - **The re-pin table (72f closing values → 75l):** arb-regen 0.800→
    0.750 · arb-55pre 0.850→0.875 · King 0.825→0.825 / Queen 0.700→
    0.675 (order holds) · priest 0.625→**0.825 (+20, WARN)** / 0.850→
    0.800 · gambler 0.700→0.700 / 0.625→**0.725 (+10, WARN — the §83
    parity-breach rider NARROWS)** · walk-regen reach 0.400→**0.375
    (WARN, below 40–50)** wall 0.313→**0.267 (WARN, below 30–35)**
    seam 17.75→16.83 · walk-55pre reach 0.575→**0.700 (WARN — the 72f
    overperformance watch widens)** wall 0.348→**0.286 (WARN)** seam
    15.56→16.60 win 0.500 (WARN vs derived) · fire channel +0.125→
    **−0.075 (WARN — INVERTED; open read, see below)** · ceilings:
    regen 0.000 / 55pre +0.050 / walk-regen −0.025 (all PASS) /
    walk-55pre +0.150→**+0.225 (WARN — the standing watch widens)**.
    Act-1 arb banks/fires/tx all in-band (posture dissolution holds:
    tx ≈ 0 everywhere on arb).
  - **The ablation decomposition (the `--set` instrument's first use;
    8 paired arms, n=40 each, ±8 directional — marginal contributions
    AT full content, sub-additive by construction):** `--set=
    sim.enemyPullChance=0` (the pull ablated) and `--event-chance=0`
    (scattered events ablated; the sector-authored starting boon
    persists in every arm and cancels in the pairs).
    | arm (win) | full | no-pull | no-events | pullΔ | eventsΔ |
    |---|---|---|---|---|---|
    | act-1 soldier regen | 0.750 | 0.750 | 0.650 | 0.000 | +0.100 |
    | act-1 priest regen | 0.825 | 0.675 | 0.725 | **+0.150** | +0.100 |
    | walk-regen | 0.275 | 0.175 | 0.225 | +0.100 | +0.050 |
    | walk-55pre | 0.500 | 0.400 | 0.350 | +0.100 | **+0.150** |
  - **⭐ The walls are PULL-SOFTENED:** ablating the pull restores the
    walk walls to band-or-above — walk-regen 0.267→**0.533** ·
    walk-55pre 0.286→0.333. The pull (0.25/turn) fires on BOSS boards
    too: a diverted boss-side wave stops defending the pool and takes
    camp aggro damage while the player burns the pool down. Whether
    the pull should fire on boss boards (or the boss dose re-brackets
    at pull reality) is a NAMED §83 question — do not re-dose the
    deep-end boss from this read alone (the two knobs are confounded).
  - **The pull's lift scales with fight length:** zero at act-1 for the
    soldier, +15 for the priest (the healer kit's long fights give the
    diversion more turns to pay), +10 on both two-act shapes. The
    events lift (~+10 act-1 both characters) is node dilution + boon
    value. The priest +20 WARN ≈ pull +15 ⊕ events +10 sub-additive;
    the act-1 refs should re-pin at these observed values as the
    §74/§75-era baselines (a signing-session line item, not applied
    here).
  - **The fire-channel INVERSION (+0.125 → −0.075) is the one WARN the
    ablations don't explain** — a doctrine-pair phenomenon (the arb arm
    reads ≈0 by substitution, structurally), and the doctrine 55pre
    walk twin also flipped shape (fires 0.00/run, tx 0.525 — it shops
    and dies at a 0.450 wall where the arb twin banks/fires). OPEN READ
    for the signing session; candidate mechanisms (fire strips on the
    75j-revised layouts; event-node dilution displacing fire-strip
    battles) are unprobed.
  - **Ops:** two boxes serially (the 15-instrument walk ~3.4h at
    `014ee9a`; the 8 probe arms ~2.5h at `577954e` — a fuzz-harness-
    only delta, so same-seed pairing across HEADs holds), every batch
    `fetched →` clean, both boxes destroyed same-night. The `--set`
    override (sim joined the sweep knob registry) is the reusable
    instrument; `--event-chance=0` was already the event-free control.
    All reads n=40 paired — DIRECTIONAL under the n=80 floor; the
    wall/pull effect (a 2× wall swing) is the one comfortably past
    noise.
  - **The morning signings (user, 2026-08-10):** ⭑ the SHEET AMENDED —
    act-1 win refs + the forced-boss refs re-pin at the 75l observed
    values (this board run IS the amendment's run; §76's in-phase
    board now diffs against §74/§75-era reality) · the walk-shape
    signed bands deliberately HOLD (the pull decision owns them) ·
    the boss-board pull question → §83, tentative lean NO-pull-on-boss
    · the fire-channel read → §83 (the paired flip analysis: 5–2
    discordant, p≈0.23 — "collapsed to ≈0," not "reliably negative";
    arb-arm per-item Δ|picked stays positive, so packets are healthy
    where it counts). Post-amendment board: 0 FAIL / 7 WARN, all
    seven pre-registered (5 walk-shape + fire-channel + the 55pre
    ceiling watch).

- **2026-08-11 — §76h: the amendment board (the §76 stat-identity
  changes vs the 75l-amended sheet).**
  - **Protocol:** the full 15-instrument board on one box (`--plan` →
    box-batch sequential, `--jobs=8`), HEAD `3a0b48e` (76a–76g4 + the
    fixture join), ~3.9h wall, all 15 `fetched →` clean, box destroyed
    same-night. Report: `output/board-76h/board-report.txt` (numbers
    reproduced here). All reads n=40/arm — DIRECTIONAL under the n=80
    floor unless noted. Launch note: attempt 1 crashed 4-for-4 (the
    §76f archetype join had missed the fixture vectors — 12 patched at
    weight 0, re-validated through `loadWeightsFile`; worklog §76h);
    ~4 box-minutes lost.
  - **Headline: 0 FAIL / 7 WARN — but the WARN composition ROTATED
    from 75l:** the fire channel and the priest healed; the walk walls
    flipped DIRECTION (pull-softened below band → hardened above); the
    walk ceilings went negative. The seven: gambler-regen win ·
    walk-regen wall + derived win · walk-55pre reach + wall · both
    walk ceilings.
  - **The re-pin table (75l → 76h):** arb-regen 0.750→0.825 (band-top,
    PASS) · arb-55pre 0.875→0.800 (band-floor, PASS) · King
    0.825→0.800 / Queen 0.675→0.675 (order holds, both PASS) · priest
    0.825→0.750 / 0.800→0.800 (both PASS — the 75l +20 WARN healed
    under its re-pinned ref) · gambler 0.700→**0.600 (WARN, one seed
    below floor)** / 0.725→0.675 (PASS) · walk-regen reach 0.375→0.425
    (back in 40–50, PASS) wall 0.267→**0.412 (WARN — ABOVE 30–35)**
    seam 16.83→17.09 win 0.250 (WARN vs derived) · walk-55pre reach
    0.700→**0.675 (WARN — the overperformance watch persists)** wall
    0.286→**0.481 (WARN — ABOVE band)** seam 16.60→16.91 win
    0.350 (PASS) · fire channel **−0.075→+0.050 (PASS — the 75l
    inversion resolved, at the signed band's floor)** · ceilings: regen
    +0.025 / 55pre +0.025 (PASS) · walk-regen −0.025→**−0.125 (WARN)**
    · walk-55pre +0.225→**−0.100 (WARN — a 0.325 sign-flip swing)**.
    Act-1 banks/fires/tx all in-band; posture dissolution (tx ≈ 0 on
    arb) holds everywhere.
  - **⭐ The walls flipped from pull-softened to HARDENED** (0.267→0.412
    · 0.286→0.481, a +0.15–0.20 move that clears n=40 noise): the §76
    movers are CONFOUNDED here — critable-universal is symmetric (enemy
    ops crit too, and deep-end fights are the long ones where crit
    variance compounds), the prc/eva pass re-aimed 11 catalog entries,
    and the camps leak moves camp fights on all 4 placements (no board
    row watches camps). No single-knob attribution without a `--set`
    ablation bracket — a signing-session call whether to probe now or
    ride to §83 with the pull question (the two wall knobs are already
    named there; this adds a third).
  - **Both walk ceilings went NEGATIVE (paired same-seed):** the arb
    arm now UNDERPERFORMS doctrine by 10–12.5 pts on the two-act
    shapes (at 75l: −2.5 and +22.5). Candidate story unprobed: the
    hardened walls change what the K=2 rollout horizon can see (the
    horizon-blindness doctrine cuts both ways — a wall past the horizon
    devalues the arb arm's positional spending). Flagged, not read.
  - **The gambler (the §83 parity rider):** §76 lit the luck seam
    (critable-universal + luck durations on hex/wail/molotov — the
    luck character's organic movers) and no gain materialized: the
    regen-shape gap vs the soldier WIDENS (−5 → −22.5) while 55pre
    narrows (−15 → −12.5), n=40 directional both. The §83 repair stays
    the first item with its premise updated: the organic move did not
    arrive.
  - **Act-1 amendment HELD:** every soldier/priest act-1 arb row PASSes
    at the 75l re-pinned refs — the §76 changes moved the DEEP END, not
    act 1. decisions.csv rode all 10 arb arms; packet Δ|picked stays
    positive where n clears the floor (the packet-health read holds).

- **2026-08-13 — §77f THE BRAID-WORLD STRESS BOARD (15 instruments,
  `f24a7f9`): 0 FAIL · 7 WARN — the two-act signed architecture
  SURVIVED a map-generator replacement.** Batches
  `20260813-1558*→1828*-f24a7f9` (the full 15-row board on the box;
  the §77 exit's stress test). **The world under measurement changed
  more than any prior board's:** the braid generator (77e) moved
  routes from ~7.3 battles to **4.68 battles + 3.12 events** (combat
  share 80.6%→58.1%), with rest/elite/port route-fractions roughly
  doubled (nodemap corpus, worklog §77e2). Every WARN below reads
  against that backdrop.
  - **The signed walk-shape rows HELD:** terminalReach regen **0.450**
    (dead mid-band 40–50) · 55pre 0.550 (the carried overperformance
    watch — and it moved TOWARD band, 0.575→0.550) · seamPool
    **16.0 / 17.8** (in 15–18) · derived win 0.325 ✓ / 0.375 (paired
    with the reach watch). A full map-gen rework did not break the
    run's pool-HP budget flow.
  - **The walls RE-SOFTENED (the third composition move in three
    boards):** 0.278 regen (just below the signed 30–35) / 0.318 55pre
    (in-band) — vs the 76h HARDENED read (0.412/0.481). The braid
    world pulled the walls back ~15pts. The §83 wall agenda now holds
    three stacked movers (76h's confounded trio + the map rework);
    the pull-vs-no-pull decision should re-read on THIS world, not
    76h's.
  - **⭐ The walk ceilings RECOVERED to parity:** paired same-seed
    arb−doctrine = **−0.025 / 0.000** on the two-act shapes (76h:
    −10/−12.5). The 76h negative-ceiling flag dissolves in the braid
    world — consistent with its horizon-blindness story (the 76h-era
    hardened walls sat past the K=2 horizon; the re-softened walls
    don't). The cheap tier stands re-validated end to end (all four
    ceiling controls PASS).
  - **Act-1 arb drift (the re-pin candidates):** soldier
    0.700 regen (mid-band) / 0.775 55pre (−2.5 below edge, WARN) ·
    priest **0.600 regen (WARN, a real −14 move; a NEW parity breach
    −10 vs soldier past the ±5 principle)** / 0.725 55pre (in-band) ·
    gambler 0.700 regen / 0.550 55pre (WARN). **The gambler breach
    FLIPPED SHAPES:** the 76h regen gap (−22.5) closed to 0.0 while
    the 55pre gap re-widened to −22.5 — the §83 repair premise updates
    again: the braid world moves the gap between shapes, arguing the
    defect is shape-coupled (event/economy mix), not kit-intrinsic.
  - **Forced-boss refs:** King 0.775 / Queen 0.675 — both in-band,
    King>Queen order holds. Banks/fires/tx: all in-band; posture
    dissolution (tx ≈ 0 on arb) holds everywhere.
  - **The fire channel:** Δ +0.025 (WARN vs the signed +0.10
    doctrine-pair) — the sign RECOVERED from the 75l inversion
    (−0.075) but stays statistically weak at n=40; the §83 re-read
    stands, now with a third era's data point.
  - **decisions.csv (the standing instrument, all 10 arb rows):** the
    nodeChoice site now shows event picks with the highest realized
    margin on the board (Δ|picked 6.5, n=34 directional) — the event
    era registers in decision value; eventChoice per-choice rows are
    LIVE for the §83 ε-floor re-read (30 choice-instances on the top
    event alone). Fires 2.1/run, empower Δ|picked +3.25 (n=3348) —
    the packet-health read holds.
  - **Disposition (the 75l amendment ritual):** reference re-pins at
    the observed braid-world values PROPOSED for user signing (act-1
    six + the two forced-boss refs; banks/fires/tx hold mid-band); the
    signed bands (reach 40–50 · wall 30–35 · seam 15–18) deliberately
    DO NOT move — reality-vs-band is the §83 call, per the 75l note.
    The priest regen breach joins the gambler as a NAMED §83 parity
    item. *(Signed 2026-08-13, the sheet's third amendment — worklog
    §77g.)*
- **2026-08-18 — §83a THE BASELINE BOARD ON FINAL CONTENT + the first
  n=120 extension (25 batches, `43b44e5`): 0 FAIL / 9 WARN — the §82
  economy generosity is THE mover; the user-authored sector-2 bosses
  land near-band on first contact.** Batches
  `20260818-132118*→…-43b44e5` on one box (cpx42, ~9.6h wall), 25/25
  `filed →` clean: the 15 board rows (n=40, report-comparable) + the
  10 arb primaries extended `--seed-offset=40 --count=80` (seeds
  41–120); box destroyed on completion. ⭐ Protocol correction
  (flagged at launch): the 76h "pooled with the 76h batches" clause
  is CROSS-HEAD and void per the name-your-baseline caveat — the
  extension pools with THIS board's own n=40 rows (same HEAD,
  config-identical by construction). First fruit of the n=120
  protocol: per-arm SE ±7.7→±4.5.
  - **The board (n=40): 0 FAIL / 9 WARN.** Signed trio at n=40: seam
    14.63 regen (WARN, hair under) / 16.69 55pre · reach 0.400 /
    0.525 (the 55pre overperformance watch persists) · wall 0.375 /
    0.333. Fire channel Δ **+0.100 — DEAD ON the signed +0.10**
    (doctrine pair, third era: 75l −0.075 → 76h +0.050 → 77f +0.025
    → 83a +0.100; queue: retire the inversion alarm to a routine
    confirm). All four ceiling deltas PASS (−0.025…+0.050 — the
    cheap tier stands a fourth time). Forced act-1 bosses in-band:
    King 0.750 / Queen 0.675, order holds.
  - **⭐ The n=120 pooled table (the §83 decision-grade baseline;
    per-arm, win / wall / reach / seam / bank / fires / tx):**
    arb-regen 0.742 / — / — / — / 113.3 / 1.67 / 0.017 · arb-55pre
    0.742 / — / — / — / 87.8 / 1.32 / 0.058 · king 0.767 · queen
    0.683 · priest-regen 0.625 / bank 107.5 · priest-55pre 0.708 /
    92.8 · gambler-regen 0.683 / 112.8 · gambler-55pre 0.675 / 94.4
    · **walk-regen 0.275 win / 0.400 wall / 0.458 reach / 15.93
    seam / 183.0 bank / 3.17 fires** · **walk-55pre 0.300 / 0.400 /
    0.500 / 16.16 / 154.1 / 2.92**. The n=40 seam WARN dissolves at
    n=120 (both in-band) — noise, as suspected.
  - **⭐ THE ECONOMY FLOOD (the §82 movers' receipt, predicted at the
    §82 close):** act-1 arb banks ~88–115 vs the ~60-era refs; the
    walk banks **154–183** (~2.5× the old shopper ref) — while tx
    stays ≈0–0.10 and fires did NOT rise (act-1 1.3–1.7 vs ref ~2).
    daemons@1 + guaranteed bits + the packet tables flooded EARN with
    no sink move. The 83e event-ratio economy read upgrades to a
    headline agenda item; the repair menu is earn-side trims vs
    sink-side prices — priced against realized value per doctrine.
    Bank/fires ref re-pins WAIT for that decision (an amendment now
    would sign the flood in).
  - **The walls on final content (the REAL bosses at the terminal):
    0.400 / 0.400 at n=120** — above the signed 30–35 on BOTH shapes
    (arrivals 55/60, SE ≈0.065 — directional-consistent, the fourth
    composition move in four boards: softened→hardened→re-softened→
    firm-above). The Generalissimo + Witch Hunt land NEAR-BAND on
    first contact at inherited budgets; the 83c pull bracket + 83d
    dose re-bracket now read against a wall ABOVE band (the 75l
    "pull-softened" framing is dead on this world).
  - **⭐ Parity at n=120 — the protocol's first verdict, and it
    INVERTS the n=40 read:** regen — soldier 0.742 / priest **0.625
    (−11.7, the widest gap on the board)** / gambler 0.683 (−5.8,
    edge). 55pre — soldier 0.742 / priest 0.708 (−3.3, in) / gambler
    0.675 (−6.7, just past). The n=40 rows alone read priest regen
    at +2.5 (sign-wrong — seeds 41..120 read priest 0.59 vs soldier
    0.78). Premise updates for 83b: **priest-regen takes FIRST
    position** (the 77f breach confirms and widens at triple
    resolution); the gambler defect reads as a uniform −6/−7 across
    BOTH shapes (77f's shape-coupled premise WEAKENS — the braid-era
    shape split did not reproduce at n=120).
  - Ref drift for the amendment ritual (win refs only; economy refs
    wait): soldier regen 0.700→0.742 pooled · soldier 55pre
    0.775→0.742 · King 0.775→0.767 · Queen 0.675→0.683.
- **2026-08-18 — §83b Probe B: the wail-panic × sustain-hand interaction
  CONFIRMED at fight level (headless 2×2, n=120/cell, local).** Player
  hand (soldier-like 4merc+2archer vs priest-like 4merc+1archer+1healer,
  L4) × enemy (Queen-stage-like escorts w/ banshee L7 vs banshee→bandit
  swap), river layout (static — no procedural-camp confound), panic
  uptime per-tick-sampled. **Controls IDENTICAL (0.933 = 0.933 — the
  healer fully compensates the lost archer vs normal comps); the banshee
  costs the soldier hand −12.5 and the priest hand −22.5 — a −10pt
  interaction** (≈±5, directional-consistent with the live −19.7 Queen
  gap). The exposure chain in telemetry: priest×banshee fights +34%
  longer (653 vs 489 ticks) · total panic +48% (1083 vs 730 unit-ticks)
  · the healer personally panicked ~94 ticks/run (~14% of the fight).
  Caveats: probe hands are approximations (no promotions/empowers/
  commands/multi-stage pool); the ablation is banshee-vs-bandit, not
  wail-only (wail is her signature op, but the swap removes the whole
  unit). Dose trail: L4-even read all-cells-ceiling; the published dose
  is leader +3 / escorts +2. Two earlier all-0.000 tables were a probe
  hp-accessor bug (`u.hp` → `currentHp`), not game reads — recorded so
  the numbers aren't re-cited. Probe source: the gitignored
  `board-83a/83b-probe-b.ts`. The repair menu is the §83b design
  decision (user): priest-side (healer panic resistance) · wail-side
  (duration/luck-scaling/radius) · Queen-side (comp/stages) · or
  accept-as-identity (sustain-punisher boss = the forces-diversity
  principle) — with the parity principle vs the ±5 sheet band the
  arbiter.
- **2026-08-19 — §83b the post-repair measurement: the healer panic
  immunity is SURGICAL BUT INSUFFICIENT (the act-1 2×2 at n=120,
  `fe0f17f` vs the 83a baseline, paired same-seed).** 4/4 batches
  filed, box destroyed. **soldier-regen: byte-identical across the
  repair (0.742/0.797/0.679, ZERO seed flips — the perfect null
  control; the mechanic touches nothing it shouldn't).**
  priest-regen: 0.625→0.642 overall, Queen cell 0.482→0.518, all 4
  cross-HEAD flips Queen fights (3 gained / 1 lost —
  mechanism-consistent direction, statistically ~nothing at 4
  discordant). **The parity gap: −11.7 → −10.0 — NOT restored** (the
  ±5 principle stays breached). 55pre pair wobbled ±1.7 (noise).
  The Probe-B fight-level recovery (−10→−5 interaction) did NOT
  transfer at magnitude: live, the healer is 1 of 10 roster units
  (not fielded every fight), and the Queen's staged fight panics
  whole clumps — the keystone-disable channel is a smaller share of
  the live deficit than the fixed-hand probe weighted it. The
  EXPOSURE channel (sustain fights → more wail cycles on everyone)
  owns the residual. Options on the table for the design decision:
  the pocketed wail luck-duration trim (durationSeconds base 3 +
  0.3/luck cap 6; banshee luck ≈ 4.8 at boss levels → duration
  ≈4.4s, UNDER the cap — the live dial is perPoint/base, not the
  cap [corrected same-day: the entry first guessed at-cap without
  checking]; partially differential: longer sustain fights eat more
  cycles, so a per-cycle cut compounds more for the priest — but it
  also softens the Queen for EVERYONE, incl. the gambler's lean) · Queen-side comp/stage tuning · accept the
  residual as a signed per-boss exception. The immunity itself
  KEEPS regardless (user-signed identity; zero collateral).
- **2026-08-19 — §83b the post-wail-trim six-arm table (n=120,
  `514ef2b` vs the 83a baseline): the parity gaps now WOBBLE AROUND
  the ±5 line at the resolution we can buy — single-lever iteration
  past this point is noise-tuning.** 6/6 filed, box destroyed. The
  table (overall / King / Queen · gap-vs-soldier): soldier-regen
  0.708 / 0.797 / 0.607 · priest-regen 0.633 / 0.750 / 0.500
  **(−7.5, was −11.7)** · gambler-regen 0.658 / 0.766 / 0.536
  (−5.0, was −5.8) · soldier-55pre 0.783 / 0.859 / 0.696 ·
  priest-55pre 0.742 / 0.828 / 0.643 (−4.2, in) · gambler-55pre
  0.667 / 0.734 / 0.589 **(−11.7, was −6.7 — soldier-lift-driven)**.
  Structure notes: every King cell is ~byte-stable (no banshee → the
  trim can't touch King-seed runs — a built-in null control that
  held); ALL movement is Queen-cell, and at n=56/boss-cell the
  per-cell moves are ≤1.5 SE — the trim re-rolls Queen-fight
  microstates (earlier un-panics → different trajectories), so
  per-cell attribution at this n is mush. The regen gap closed
  −11.7→−7.5 but NOT via a clean priest lift (priest Queen +1.8,
  soldier Queen −7.2); the gambler-55pre "worsening" is the
  soldier's 55pre Queen cell lifting +8.9 (~1.4 SE). **Disposition
  (proposed):** both levers KEEP (each signed on design merit
  independent of parity — identity + the not-fun trim); 83b's
  residual is NAMED per the exit criterion's second arm (priest
  regen ~−7.5 · gambler 55pre wobbling, both within ~1 SE of ±5);
  the VERDICT-grade parity read moves to the 83f closing board on
  final content, with these residuals pre-registered as WARN
  candidates. Queen-side tuning stays the remaining door if 83f
  confirms a real residual.
- **2026-08-20 — §83c THE PULL BRACKET + §83d first contact & the ×1.0
  dose point (two overnight cohorts, `f2bff58` → `fe255e7`, all
  n=120): the pull is OUTCOME-IRRELEVANT on this world; the two real
  bosses are a first-contact dead heat; the dose bracket lands
  clean around the band.** Cohort 1 (f2bff58, 6 arms ~6.2h):
  walk-regen/55pre × pull{0.25, `--set=sim.enemyPullChance=0`} +
  gen/wh first-contact (act-1 forced, `--hops=11 --encounter=<id>`).
  Cohort 2 (fe255e7, the pre-signed ×1.0 measurement commit —
  generalissimo levelBudget 1.44→1.15/final 1.56→1.25, witch-hunt
  1.56→1.25, counts/healthPool held): walk-regen/55pre at ×1.0,
  default pull. All 8 `fetched →` clean; both boxes destroyed.
  - **The pull table (walls, full → pull0):** regen 0.500→0.464 ·
    55pre 0.500→0.435 — Δ −0.036/−0.065, both <1 SE (52–66
    arrivals) and in the SOFTENING direction; the 75l polarity
    (pull-ablation hardened walls 0.267→0.533) is GONE two world
    reworks later. Paired same-seed wins: 13:17 / 18:20 discordant
    — dead heats; win Δ +0.033/+0.017, noise. **The no-pull-on-boss
    decision carries ZERO measured balance cost either way — it goes
    to the user on design grounds alone.** The delegated trim
    exercised as pre-signed (outcome B): the dose crossing ran
    default-pull only.
  - **The 83b-levers walk receipt (cross-HEAD, same seeds vs 83a):
    the walls HARDENED +0.10 on both shapes** (0.400→0.500; win
    0.275→0.217 / 0.300→0.275, reach 0.458→0.433 / 0.500→0.550,
    seam flat). Candidate story (unprobed): the softened act-1
    Queen admits weaker rosters to act 2 — selection hardens the
    door. The wall-to-band gap the dose must close is ~+0.16, not
    83a's +0.06.
  - **First contact (act-1 forced, deep-end factors): generalissimo
    and witch-hunt are a DEAD HEAT** — win 0.492 BOTH (59/120 each),
    wall 0.443 both, arrivals 106 both, with real churn underneath
    (32 discordant seeds, exactly 16:16; forcing verified by
    trajectory divergence 106/120 + distinct args). The compound
    boss (officer aura + release-gated catapult) reads NO harder
    than the witch-hunt at this shape — no support for the standing
    aura-nerf prediction at first-contact resolution. Caveat:
    player-relative budgets make the act-1 shape fair but absolute
    rates don't transfer to the real door — differential instrument
    only.
  - **⭐ The dose bracket (×1.0 `fe255e7` vs ×1.25 `f2bff58`, walk
    arms, paired seeds):** walls ×1.0 → **0.250/0.258** (below the
    signed 30–35) vs ×1.25 → 0.500/0.500 (above); wins 0.325/0.408
    vs 0.217/0.275. TERMINAL-SURGICAL again (reach/seam/arrivals
    byte-identical across doses per shape — the 72f signature).
    Linear interpolation puts the band at **~×1.05–×1.10** (regen
    centers ~×1.075, 55pre ~×1.07); steepness caveat: two points
    assume local linearity — the signed dose gets a confirm run
    (83f-foldable). The ×1.25-inherited provisional dose question
    RETIRES: on this world ×1.25 is measurably above band. ⚠ Main
    currently carries the ×1.0 MEASUREMENT state (the 72f e230f71
    precedent) — the signing decision sets the live factors.
- **2026-08-20 — §83d THE SIGNED PACKAGE + the confirm run (`49b1b00`
  boss exemption Run v43→v44 · `ca4b042` dose ×1.075, both
  user-signed same-day): walls land AT-OR-JUST-UNDER the band floor —
  band-consistent within noise; disposition pending.** The morning
  signings: (1) the camp pull's BOSS EXEMPTION (design-coherence call
  made free by the §83c outcome-irrelevance read; `BattleEncounter.
  kind` + `spawnCamps(pullEligible)`; non-boss battles byte-identical
  — fuzz pins held) · (2) the dose ×1.075 (generalissimo
  1.24/1.24/1.34 · witch-hunt 1.34×3; per-encounter-id verified).
  Confirm arms (walk regen/55pre, n=120, `ca4b042`, 2/2 fetched, box
  destroyed): **wall 0.265 / 0.292** vs the signed 30–35 (regen −3.5
  pts under the floor ≈0.5 SE at 49 arrivals; 55pre −0.8 pts) · reach
  0.408 / **0.542 (the 55pre overperformance watch persists, above
  40–50)** · seam 16.24/16.02 (in) · win 0.300/0.383. The soft lean
  is mechanism-consistent: the confirm compounds the dose with the
  boss exemption, whose 83c-measured direction was −0.04/−0.07 wall —
  interpolation + exemption-Δ predicts ~0.27–0.29, observed
  0.265/0.292. Banks 177/158 — the §82 flood unchanged (the 83e
  headline). **Disposition options (user decision): ACCEPT
  (recommended — pooled two-shape wall 0.278 sits −0.5 SE off the
  floor, noise-consistent; the verdict-grade read is the 83f closing
  board; another dose nudge now = the 83b noise-tuning regime) vs a
  ×1.1 touch-up (+1 measurement commit + confirm).** *(ACCEPTED —
  user-signed 2026-08-20: the ×1.075 dose + boss exemption stand;
  "walls floor-hugging (0.265/0.292)" pre-registers as an 83f watch
  beside the 83b parity residuals. §83d CLOSED.)*
- **2026-08-20 — §83e THE ZERO-BATCH READS: the economy-flood
  decomposition + the ladder convergence, all off on-disk data (the
  83a/83c/83d batches; probe `output/box-batches/83e-econ.ts` via the
  §71 `parseDecisionsCsv`/`perItemDecisionStats` tooling).**
  - **⭐ The flood is ~100% earn-side, table-sourced.** Decision-
    mediated bits on the 83a walk arms NET ≈0/run (events +4.2/+3.1 ·
    port spend −2.4/−5.6 · packet-fire costs ~−1): the residual
    ≈182/158 of the 183/154 bank IS battle+camp reward tables. The
    bot spends ~3% of what it banks (posture dissolution — sinks
    structurally unused at decision grade).
  - **The config EV model closes the observed delta.** Per-completion
    expected bits, pre-§82 → current: normal 6.6→11.5 (+74%) · elite
    11.6→27.5 (+137%) · boss 15.6→32.5 (+108%) · camps 6.6–17.6 →
    11.5–39.0 (+75–150%). Era trail on the walk-arb shape: bank 94.1/
    92.1 (77f) → 183.0/154.1 (83a) — the model's predicted +~100/run
    matches the observed +89 to first order. The §82 generosity
    roughly DOUBLED per-completion bits everywhere; no other channel
    is needed to explain the flood.
  - **⭐ The ladder input CONVERGES.** Per-item realized value
    (meanΔ|picked, pool-HP) is strikingly stable across THREE config
    changes (83a walks vs the ca4b042 confirms, cross-HEAD): empower
    3.45→3.49 (n≈1530/side) · patch 4.33→4.27 (n≈250) · every
    big-n item ≤0.1 apart, worst small-n 0.56 (hype, n=24). Per the
    72f pre-registration ("ML re-opens ONLY if the tabular prior
    stops converging"): **the tabular prior converges — the
    measured-terminal-prior ladder proceeds tabular, the ML question
    stays closed** (judgment to the user's sign-off).
  - **The event-boon INDISCRIMINATION (CORRECTED same-day — the
    entry first said "the boons are DECLINED"; wrong: the eventChoice
    null arm is the NOMINEE, a uniform-random pick among enabled
    choices [arbitrateEventChoice §74g], so null-wins = a random boon
    IS taken, and a challenger row's pickRate counts only OVERRIDES).**
    The corrected read: arbitration adds ZERO information at the boon
    event — override rate ≈0.00 at n≈800 because the margins between
    "25 bits" / "packets" / "a run-long daemon" all read ≈0 at the
    K=2 horizon, so the coin flip stands. The horizon-blindness
    exhibit survives in this sharper form: the rollout can't
    DISCRIMINATE run-long assets whose run-grade values differ
    hugely — still direct motivation for the terminal-prior fold.
    Correction ripple into the Part-B decomposition: nominee-taken
    event bits are logged under the null label, so the "+4.2 events"
    figure is override-only and the residual bucket reads "battle
    tables + camps + event-nominee boons" (the cross-era EV story is
    unaffected — the start-event boons predate §82 and cancel in the
    era delta).
  - 70 of 211 per-item rows clear the n=80 floor at the 83a pool —
    the per-item instrument is citable era-wide for the first time.
  - **Dispositions (user-signed 2026-08-20):** ⭑ the ECONOMY —
    ACCEPT + re-pin, no trims (the §82 generosity stands as the
    signed feel decision; sinks unchanged; the dead-currency wart =
    a C6 sink-content question, not a §83 number); the bank/fires
    ref re-pins EXECUTE at the 83f closing board (that run = the
    amendment's run, the 75l pattern — pinning at 83a values would
    skip the 83b/83d movers). ⭑ the LADDER — judged TABULAR (rung
    1); the terminal-prior FOLD + the ε-floor re-read route to the
    post-C5 interstitial (META-ROADMAP §Interstitials), sequenced
    AFTER the §83 close so the phase stays one-arm coherent; ⭑
    pre-registered for 83f: the sheet signs AT THE CURRENT ARM, and
    the fold's future landing triggers the standard amendment
    ritual, not a re-litigation. The ML rung stays CLOSED.
- **2026-08-21 — §83e THE CAMPS FORCED-ENGAGEMENT PROBE (the new
  `sim.campsStartHostile` dial, `aa763f0`; 4 arms n=120 paired
  same-seed on the box, 4/4 exit 0, 0 hangs; probe read: worklog
  §83e — the design-check story: `procedural.camps` is NOT
  `--set`-reachable and the bot has no camp-seeking, so engagement
  is FORCED sim-side, hostile-to-player at install).**
  - **Forced engagement is decisively net-negative at current
    tuning.** Win regen 0.300→0.150 (paired movers +7/−25) · 55pre
    0.383→0.283 (+12/−24) · finalPool −2.25/−2.18 · sectorsCleared
    −0.12/−0.16. Presence ~96% of runs (camp-bearing 115/114 of
    120) — no layout pinning needed.
  - **The payout lands but is banked, not spent:** finalBits
    +123.5/+100.4 per run at 9+ camps cleared/run (player camp
    kills 63→1119 regen · 85→952 55pre) ≈ +13 bits/camp realized —
    at decision grade bits are a counter (the 83e economy read), so
    the HP/tempo cost dominates un-hedged.
  - Mechanism: battlesPlayed DOWN (−1.9/−1.1, runs die earlier),
    totalTicks UP (+779/+1120 — camp fights + blockCampTurnEnd
    stretch battles); enemy camp kills DROP (164→121 / 136→110, the
    player gets there first). Baseline camp combat is real but
    incidental (63–85 player kills/120 runs — enemy-pull spillover).
  - **⚠ Pre-registered caveat: an UPPER BOUND on cost, not an
    estimate of selective farming value** — forced hostility is
    indiscriminate (nearest-target, mid-boss-fight included). The
    searcher's implicit never-engage policy reads near-optimal at
    current prices; whether camps SHOULD tempt harder is the design
    question. Disposition = the user's 83e-close call: document
    (recommended; camp tuning waits for the campRaid-nominator era,
    META-ROADMAP fold rider) vs tune now (re-runs the board).
- **2026-08-21 — §83f THE CLOSING BOARD (data landed; the signing
  session PENDS the user): 15 core instruments n=40 + the 8 n=120
  protocol extensions, all at `aa763f0` overnight (23/23 fetched,
  box destroyed; report: `tests/fuzz/output/board/board-report.txt`).**
  - **n=40 board: 0 FAIL / 11 WARN — every WARN in a pre-registered
    family:** the §82 economy flood (arb bank 108.3/84.4 vs the 72f
    ~60/~63 refs — the signed re-pin executes at this data) · the
    parity residuals (priest-regen 0.725 ABOVE its 77f band —
    the 83b levers overshot the old ref; gambler-55pre 0.650 above
    its breach-era band) · walls/reach floor-hugging (n=40 walk
    regen reach 0.350/wall 0.214 — but see the n=120 verdict-grade
    read below) · the 55pre reach watch (0.600 at n=40) · one
    marginal ceiling control (ceiling-regen −0.100 vs ±0.08, act-1
    paired; the other three ceilings in-band).
  - **⭐ The n=120 pooled walk twins REPRODUCE the 83d confirm
    EXACTLY** (reach 0.408/0.542 · wall 0.265/0.292 · win
    0.300/0.383) — seeds 1..120 at aa763f0 vs ca4b042: full-scale
    proof the probe-dial commit is sim-inert AND that the n=40 walk
    WARNs above are small-n artifacts. Verdict-grade walls: regen
    26.5 (−3.5 under the 30 floor), 55pre 29.2 (−0.8) — the
    pre-registered floor-hugging watch, unchanged since 83d.
  - **⭐ Parity at n=120 (the verdict-grade read, win-rate gaps vs
    soldier):** priest regen **−4.2** (INSIDE ±5 — was −11.7 at 83a,
    −7.5 after 83b: the levers repaired the regen shape) · gambler
    regen **−4.2** (inside) · priest 55pre **−9.2** (breach) ·
    gambler 55pre **−13.3** (breach — the 77f shape-coupled finding
    stands: both characters now breach ONLY on the shopper vector).
    Both 55pre breaches = the pre-registered 83b residual WARNs;
    disposition at the signing session.
  - The 55pre twin reach 0.542 re-pin + the bank/fires re-pins are
    SIGNED (2026-08-20/21) and execute against this data at the
    signing session; the sheet numbers move there, not here.
- **2026-08-21 — §83f THE SIGNING SESSION (user-signed, "all
  clear-cut"): the standard amendment ritual executed against the
  overnight board; the sheet is AMENDED (signed-sheet.json ⭑
  2026-08-21), the signed BANDS unchanged.**
  - **Re-pins (the sheet moves):** act-1 win refs at the n=120 POOLED
    values (soldier 0.708/0.808 · priest 0.667/0.717 · gambler
    0.667/0.675) · forced-boss refs at n=40 (King 0.75 · Queen 0.70,
    order holds) · bank/fires at the §82-economy reality (firer 111.2
    · shopper 90.0 · fires 1.70; tx HELD ≈0 — the n=40 0.125 read
    0.058 at n=120) · ⭐ **the 55pre twin gets its OWN reach reference
    (`pre55ReachRef` 0.542 ±0.08, the 55pre twin's derived win band
    follows it)** — the 72f/83d/83f overperformance watch CLOSED as
    measured ceiling drift on the frozen anchor; the regen twin stays
    on the signed 40–50 target. Board.ts gained the field; the 72f
    at-reference fixture was found hardcoding bank/fires inside the
    old bands and now derives them from the sheet (the balance-proof
    rule, applied to every ref a row checks).
  - **Re-evaluated board: 0 FAIL / 6 WARN** (from 11): the six
    survivors are the n=40 small-n walk reads (regen reach 0.350 /
    wall 0.214 and the 55pre derived win 0.450 — all in-band or
    ACCEPTED at n=120), the walls floor-hugging (ACCEPTED, the 83d
    call carried as the watch), the arb-55pre tx 0.125 (n=40 blip),
    and ceiling-regen −0.100 vs ±0.08 (act-1 paired; the other three
    ceilings in-band — a watch, not a finding).
  - **Dispositions (user-signed):** ⭑ CAMPS — DOCUMENT as the interim
    read, no config change (forced engagement decisively net-negative
    at current prices = the bot's never-engage instinct validated;
    whether camps should TEMPT harder is a design question for the
    campRaid-nominator era, when engagement is selective — the
    META-ROADMAP fold rider) · ⭑ PARITY — both regen gaps INSIDE ±5
    (the 83b levers repaired the regen shape: priest −11.7 → −7.5 →
    −4.2); the 55pre-shape breaches (priest −9.2 · gambler −13.3) are
    ACCEPTED as the pre-registered 83b residual, SHAPE-COUPLED, and
    ride with the 55pre vector re-derive (the characterParity sheet
    note rewritten) · ⭑ WALLS — floor-hugging 0.265/0.292 ACCEPTED at
    the held 30–35 band (the 83d call; another dose nudge = the 83b
    noise-tuning regime) · ⭑ the 55pre REACH — re-pinned (above).
  - **The Cluster-5 closing sheet stands: seam 15–18 · wall 30–35 ·
    reach 40–50 (regen) / 0.542 ref (55pre) · win DERIVED · act-1 refs
    at n=120 · bank ~111/~90 · fires ~1.7 · fire channel +0.10.**
    Pre-registered for the post-C5 interstitial: the terminal-prior
    fold's landing triggers the standard amendment (the sheet signs
    at the current arm — pre-registered at 83e), with the campRaid
    nominator + the 55pre vector re-derive as its named riders.
- **2026-08-23 — §84d THE FIRST INSTRUMENT COHORT (the long-horizon
  shadow n=160 + the `--grant` bridge ×3 at n=80; box
  `abox-20260822-233223`, HEAD `98ba7d2`, 23:32→06:33Z ≈ 7 h; batches
  `20260822-233841` / `20260823-035220` / `-044425` / `-054141`,
  summary sha256 5a92be6d / 6d14ec11 / 6262a128 / 46ecfc5d).**
  - **Protocol:** arm 1 the WALK arm + `--shadow-horizon=run` (m=1;
    sites rewardDaemon · portBuy · eventChoice · recruit), seeds
    1..160 — 56,141 decision rows, 9,748 long-horizon, 2,621
    long-horizon DECISIONS (recruit 1580 · eventChoice 620 ·
    rewardDaemon 317 · portBuy 104); live complete 0.331. Arms 2–4
    `--grant=mercury / patch / archer` at n=80, paired on arm 1's
    seeds 1–80 (the control — live decisions byte-identical shadow
    on/off, pinned at 84a). Fetched to `output/box-batches/<id>/`.
  - **The v0 table** (`npm run prior:table`, committed
    `tests/fuzz/board/prior-table.json` with a provenance note):
    **17 units SIGNABLE** (n=253–382, carried by the shadow-only
    recruit site; value/hop: stormcaller +5.21 · halberdier +5.89 ·
    corrupter +4.87 · rioter +4.80 · adventurer +2.74 · mercenary
    +2.46 · mage +2.44 · shaman +2.29 · gunslinger +0.38 · reaver
    +0.13 · rogue −0.09 · healer −0.13 · catapult −0.53 · ronin −0.82
    · officer −0.86 · archer −1.35 · bandit −3.51) · **9 daemons
    DIRECTIONAL** (n=36–67 = the §88 targeted-grant list: minerva
    +5.53 · janus +4.40 · fortuna +0.81 · patricians-seal +0.62 ·
    moneta +0.59 · portunus / laverna / mercury ≈ 0 · cornucopia
    −3.68) · **9 packets 0.000 — STRUCTURAL** (finding 1).
  - ⭐ **FINDING 1 (instrument; pre-dates §84): packets are INERT in
    every rollout.** `config/fuzz-strategies.json` — the walker's
    `rollout-cheap` default — carries no `fire` group (scoredWeights:
    absent = packets never fire), so a walked branch BUYS a packet
    (the `bitsDelta` column shows the spend) and never fires it: 0/104
    run-horizon portBuy decisions with a packet score ≠ null (units
    40/104 · daemons 28/104); 1/104 at the one-battle horizon. Since
    §59c/§69e the arbitrated arm's portBuy packet candidates could win
    only by ε, and `--grant=patch` was an empty bridge test.
  - ⭐ **FINDING 2 (the hops-linearity decision point: NO).** The cheap
    walker dies on long walks — null-branch completeFrac by
    hopsRemaining 0.409 (1–5) · 0.186 (6–10) · 0.078 (11–15) · 0.048
    (16–20) vs the live arm's 0.331; far rows tie dead at −220, so the
    recruit site's Δ/hop reads +3.80 at 1–5 hops vs +0.10 / +0.13 /
    +0.17 beyond. `valuePerHop` is a LAST-FIVE-HOPS value; §85's
    planned `valuePerHop × hopsRemaining` is NOT supported by this
    table (it would overstate early holdings ~10×).
  - **FINDING 3 (the bridge: UNDERPOWERED at n=80).** Paired Δ in the
    evaluator's score units (pool − 200·death + 200·complete): mercury
    +4.9 · patch −4.5 · archer −15.0, **se ≈ 28 each** (sd ≈ 250;
    42–43/80 seeds outcome-unchanged). Archer's table prediction
    −1.345 × ~20 hops ≈ −27 is compatible, mercury ≈ 0 compatible,
    patch untestable (finding 1); resolving 27 at 2 se needs ≈ 350
    seeds/arm. The finalPool-only read (the HANDOFF ritual's wording):
    −0.06 / +0.51 / −0.04, se ≈ 1.05 — finalPool is 0 on every defeat,
    so it carries almost no signal. **Verdict: CONSISTENT, NOT
    VALIDATING.**
  - **Disposition (user-signed 2026-08-23):** 84f — the shadow
    long-walk takes the live vector's scored strategy (its `fire` +
    `port` groups) as the long-walk spec's `strategy` override,
    SHADOW-ONLY (live byte-identical, the 84a pin), and arm 1 re-runs
    on the box; the bridge arms stand as live-arm measurements. The
    inert-class TRIPWIRE (per site × candidate class, the "score ≠
    null" rate; WARN at 0) rides the rerun. Fixing the walker's default
    weights for ALL rollouts is deferred to the §85 fold's standard
    amendment (it moves every arbitrated decision); a ≈350-seed bridge
    is deferred until the walker is fixed. §85-pre = the rollout-stack
    adversarial review, run while the box churns.

- **2026-08-24 — §84f3 THE ARM-1 RERUN at the 84f1-ARMED WALK (n=160;
  box `abox-20260823-230252`, batch `20260823-230653-53283d8`, rows
  at HEAD `53283d8`, 23:06→03:26Z ≈ 4 h 20 m; the watcher stood the
  box down at 03:26:56Z — zero idle billing; summary sha256
  5a92be6d).**
  - ⭐ **The shadow-only contract held on real data:** summary.csv is
    BYTE-IDENTICAL to the 84d arm-1 (same sha256) and every
    live-horizon tripwire bucket is identical row-for-row — 160 live
    runs replayed exactly while only the run-horizon shadow records
    moved. The 84a/84f1 pins, confirmed end-to-end at batch scale.
  - ⭐ **The 84f2 tripwire reads ALL CLASSES LIVE** —
    `portBuy/run/packet` 0/499 (⚠ INERT, the 84d signature) → 79/499
    (16%). Armed fires lift branch distinguishability everywhere:
    recruit/run 31→38% live, rewardDaemon/run 14→23%,
    eventChoice/run 13→21%; run-horizon exact-zero Δ mass 73.6→66.5%,
    full-quantum 18.1→23.0%.
  - **The v1 table** (rebuilt, committed with a provenance note; table
    HEAD `aca67da` — the intervening 85-pre F1–F5 commit is
    harness-side only, measurement semantics unchanged): **17 units
    SIGNABLE** (n=253–382; the armed walk re-measures EVERY row, not
    just packets — corrupter +5.76 · rioter +4.98 · stormcaller +3.72
    · shaman +3.15 · halberdier +2.69 (was +5.89) · adventurer +2.51 ·
    mage +1.89 · catapult +1.82 (sign flip) · mercenary +1.50 · healer
    +0.06 · officer +0.05 · archer −0.75 · gunslinger −0.81 · ronin
    −1.23 · reaver −1.80 · rogue −1.90 · bandit −4.82) · **9 daemons
    DIRECTIONAL** (minerva +5.82 · janus +4.67 · patricians-seal
    +2.21 · portunus +0.44 · mercury +0.11 · moneta 0 · laverna −0.56
    · cornucopia −2.44 · fortuna −2.52, a v0 sign flip — directional
    volatility, n=36–67) · **9 packets MEASURABLE, all DIRECTIONAL**
    (n=47–67, the §88 targeted-grant list): patch +3.92/hop · surge
    +1.83 · venom +1.09 · hype +0.84 · overclock +0.53 · shield +0.48
    · discard-one +0.20 · reroute −1.86 · **miner exactly 0 —
    STRUCTURAL at λ=0** (a bits-only packet is score-invisible; needs
    a λ>0 or pricing read at §88).
  - **The hops re-read: FINDING 2 STANDS.** |Δ|>0 by hopsRemaining
    bin rose across the board (1–5: 52→57% · 6–10: 37→43% · 11–15:
    20→27% · 16–25: 12.6→21.6%) but the profile stays sharply
    near-terminal-concentrated and the far bins stay
    outcome-quantized (the 85-pre dead-terminal mechanism). §85's
    `valuePerHop × hopsRemaining` remains NOT supported as linear;
    the fold design carries the pre-registered 85-pre constraints
    (#12a–d).
- **2026-08-25 — §85h: the amendment session (protocol; the 85f
  numbers live in WORKLOG §85f, this entry changes how they may be
  used).** The λ-signing protocol is now MANDATORY (user-signed):
  candidate-delta de-fold for attribution (never all-holdings), the
  prior table re-estimated under FINAL walker semantics (85f's rows
  are pre-85b at `53283d8` on overlapping seeds — the train/select
  leak; 85f stays EXPLORATORY for λ), and disjoint seed banks
  (train / choose / one-use signing). **λ=0.5 is the PRE-REGISTERED
  default candidate** (the overspend signature: λ=1 spends more bank
  for less win on both vectors); the doctrine arm stays λ_prior=0
  until the post-rerun signing. Prior v2 = site-conditioned via
  hierarchical shrinkage toward the pooled mean (systemic sign-flips,
  but portBuy cells n=8–32 — never a naive per-site split), with
  `measurementHead`/`buildHead` as machine fields. **Standing
  interpretation adopted — the FOLD-MAKES-ARB-PAY thesis:** the 85e
  ε floors made λ=0 arbitration MORE conservative (arb at/below
  doctrine: act-1 regen ceiling −0.092, arb-55pre fires 0.82 under
  band) while every λ>0 arm improves on λ=0; the five 85f board
  WARNs are ONE story. The regen-walk wall 0.438 (signed band 30–35)
  is DISPOSITIONED re-read-after-the-λ-rerun — the fold moves the
  wall directly (0.438→0.327→0.300 across λ), so a λ=0 disposition
  would sign a number the pending default moves. **55pre
  REGENERATES**: the re-derive runs on the deployed arm once
  `--arbitrate`+`--search` compat lands (85g); `pre55ReachRef`
  retires with it. Detail + the compat/cost audit: WORKLOG §85h.
- **2026-08-26 — §85g2b: PRIOR TABLE v2** (batch
  `20260825-211240-fbcb363`: the 84f3 instrument shape on the TRAIN
  bank 1001–1120, n=120, run-horizon shadow; 1,952 long-horizon
  decisions; provenance `measured @fbcb363 · built @fed4803`). 17
  units SIGNABLE (n=168–309): halberdier +24.63 · stormcaller +19.08
  · shaman +15.02 · corrupter +8.31 · mage +7.34 · healer +5.99 ·
  ronin +0.99 · gunslinger −0.07 · adventurer −1.74 · mercenary −5.52
  · archer −5.98 · reaver −7.89 · officer −8.23 · catapult −13.83 ·
  rioter −14.49 (v1 SIGN FLIP) · rogue −18.19 · bandit −19.58. All 9
  daemons + 9 packets DIRECTIONAL (n=20–44; the §88 list): janus
  +72.7 · minerva +62.4 · patricians-seal +36.3 · portunus −24.9 ·
  reroute +39.4 · patch +24.5 · discard-one −26.7 · **miner −40.65 —
  ALIVE (v1's structural zero broken; candidate mechanism = the 85b
  armed walk giving bits a downstream channel; n=20, §88 confirms)**.
  ⚠ v1→v2 deltas are NOT drift evidence — final-walker semantics +
  a clean disjoint bank, both changes by protocol design (WORKLOG
  §85g2b). The fold consumes this table site-conditioned via
  load-time shrinkage (SHRINK_K=80) since 85g2a.
- **2026-08-26 — §85g5: the hybrid-light search + arbitrated selection**
  (autonomous overnight session; protocol calls pending user review).
  The train+refine overnight (batch `20260826-012642-b92fa75`, the
  §59f recipe: 96 vectors × 32 seeds @ offset 1000, sampler 85,
  ~6.75 h box vs the 8.85 h anchor): winner train 46.2% / held-out
  33.3%; base top-3 = indices 56/72/73 (three-way tie at 42.31%,
  keep-best lowest-index). The selection cohort (`box-drive.sh`
  maiden voyage, 4/4 clean; 4 arms × n=30 TRAIN, full ARM +
  `--arbitrate`, λ_prior=0): **finalist-56 18/30 (60.0%) ← argmax**
  · finalist-73 16/30 · refined-winner 15/30 · finalist-72 14/30.
  ⭐ The 85g4 mismatch thesis OBSERVED: refinement's non-arb gain
  (42.3%→46.2%) INVERTS under the deployed arm — the refined perturb
  scores 15/30 vs its parent finalist-56's 18/30 (paired: parent
  wins 4 seeds the perturb loses, loses 1). Deploy margin note:
  argmax was the pre-registered rule; the 56-vs-73 paired read is
  +2 net of 10 discordant (thin — noted for honesty, not
  re-litigation). Arb selection rates (47–60%) sit well above the
  non-arb search's train band, consistent with the §71/85f story.
- **2026-08-26 — §85g5 THE RE-ANCHOR BOARD RUN (the amendment's board
  run, user-signed same evening): 0 FAIL / 9 WARN, all expected
  families.** 25 batches (`20260826-132118…201720-8647132`, the 83a
  shape: 15 rows n=40 + the 10 checked rows extended to n=120; one box
  ~7.6 h, box-drive artifact-verified 25/25). ⭐ **The deploy twin's
  reach = 0.425, INSIDE the signed 40–50 on first measurement** — the
  pre55ReachRef retirement vindicated (the frozen anchor's 0.542
  ceiling drift died with the anchor). ⭐ **The shape-coupled parity
  breach REPAIRED**: deploy-shape gaps priest −1.7 · gambler +1.7
  (was −9.2/−13.3 on the 55pre shape); priest-regen −5.0 = the named
  watch. The n=120 pooled table (win / bank / fires / tx): arb-regen
  0.658 / 114.7 / 1.23 / 0.033 · arb-deploy 0.625 / 86.95 / 1.03 /
  0.008 · priest 0.608/0.608 · gambler 0.683/0.642 · king 0.775 /
  queen 0.675 (EXACTLY the 85f pins) · walk twins: seam 16.35/16.16 ·
  reach 0.400/0.425 · wall 0.438/0.471 (the §85h re-read rides the λ
  rerun) · fire channel +0.075. **The λ=0 ceiling deltas went MORE
  negative** (regen −0.092 · deploy −0.125 · **walk-deploy −0.325** —
  arb 0.225 vs doctrine 0.550): the sharpest fold-makes-arb-pay
  exhibit yet, the §85g6 λ cohort's exact question. ⚠ OPEN
  (85g6c adjudicates): the same arm+vector (deploy, arb λ=0, full
  walk) read 60% on the TRAIN bank at selection vs 22.5% in-sample
  here — beyond bank noise; the doctrine control's 0.550 on the same
  seeds says the vector is strong and λ=0 arbitration is what costs
  it. Refs re-pinned per the amendment (sheet `signedAt` tail).
- **2026-08-27 — §85g6c THE λ COHORT ON THE CLEAN BANK (CHOOSE
  2001–2120, n=120/arm, 7 arms + the 2-arm TRAIN bank probe; both
  cohorts box-drive 9/9 artifact-verified, boxes destroyed).**
  The λ table (win · reach · wall · seam · bank · fires):
  deploy λ0 0.292/0.475/0.386/15.8/143.8/2.03 · λ0.5
  **0.375/0.550/0.318**/16.5/105.1/3.14 · λ1
  0.367/0.533/0.313/16.6/93.8/3.58 · regen λ0
  0.192/0.333/0.425/16.3/173.6/2.37 · λ0.5 0.225/0.367/0.386/16.0/
  152.9/2.95 · λ1 0.250/0.400/0.375/16.2/146.6/2.98. **Paired
  same-seed Δwin: λ0.5−λ0 deploy +0.083 (20/10, p≈0.068) · regen
  +0.033 (15/11) — pooled 35/21, p≈0.061; λ1−λ0.5 deploy −0.008
  (flat) with the OVERSPEND signature (bank 105→94 for no win) —
  the pre-registered λ=0.5 CONFIRMS DIRECTIONALLY at ~half the
  leaked 85f estimate** (+0.142 → +0.083; the expected clean-bank
  shrinkage). Mechanism coherent: the wall falls monotonically with
  λ on BOTH vectors (deploy 0.386→0.318→0.313 — **λ=0.5 puts the
  deploy walk wall INSIDE the signed 30–35**; regen
  0.425→0.386→0.375), reach rises, bank falls — the fold buys
  late-game strength, the fold-makes-arb-pay thesis now CAUSAL at
  cohort grade. **The campRaid causal read: INDISTINGUISHABLE FROM
  ZERO** — Δ −0.067 p≈0.17 vs the site-off twin, but the raid rate
  is 1.1% (12/1112 decisions; unchanged by the fold): 12 raids
  cannot produce 34 discordant seeds, so the pair is dominated by
  the site's decision-stream perturbation (the consultation advances
  the shared driver RNG), not raids. The site stays alive-selective;
  the 83e net-negative doctrine stands; no action. **The bank
  triangle (deploy λ0): in-sample 0.225 · CHOOSE 0.292 · TRAIN
  0.383** — the 60-vs-22.5 anomaly CLOSED as subset luck (the
  selection's 30 seeds reproduce 18/30 EXACTLY inside the TRAIN
  n=120 read — a free sim-inertness oracle for b92fa75→7708b89) on
  top of ordinary ±8 bank variation; the argmax selection stands
  (all 4 arms shared the subset, paired). NEXT: the one-use SIGN
  pass (deploy λ{0, 0.5} on 3001+), criterion PRE-SPECIFIED before
  the read.
- **2026-08-28 — §85g6d THE NEW-ARM BASELINE BOARD (the λ-signed
  doctrine's first board: 25 batches at `6d8b771`, the 83a shape,
  box-drive 25/25 verified, ~9h — fold arms run LONGER, a §86 cost
  note): 0 FAIL / 9 WARN.** ⭐⭐ **THE WALL STORY CLOSES: both walk
  walls INSIDE the signed 30–35** — regen 0.438→**0.304**, deploy
  0.471→**0.324** — the §85h disposition (don't sign the wall at
  λ=0; the fold moves it) exactly vindicated; the floor-hugging
  watch also clears (mid-band, not floor). Walk twins: regen seam
  17.9 / reach 0.467 / win 0.325 — ALL PASS; deploy seam 15.9 /
  wall in-band / **reach 0.567 ABOVE the signed 40–50** (the new
  named overperformance watch — fresh-anchor edition: the deploy
  vector under the fold reaches past the design target; a design
  question, not instrument drift). ⭐ **THE FOLD RE-ACTIVATES THE
  PORT ECONOMY**: the arb arm's transactionRate goes ≈0 → **0.250
  (regen) / 0.775 (deploy)** — the 72f "posture dissolution / shops
  ≈never" era ends; banks drop accordingly (firer 102.1 · shopper
  69.7 — the fold SPENDS); fires 1.48/1.77 in-band. Act-1 n=120:
  regen 0.667/0.658/0.725 (soldier/priest/gambler) · deploy
  0.758/0.725/0.658 — the fold lift ≈ +8..13 everywhere. **Parity
  at the fold arm**: priest INSIDE ±5 both shapes (the −5.0 watch
  clears); ⚠ the GAMBLER flips shapes again — deploy −10.0 BREACH /
  regen +5.8 hair-over (the 77f shape-flip pattern at the new arm;
  the named §86+ parity item). Ceilings mixed (deploy +0.008 ·
  walk-regen +0.025 · regen −0.083 hair-over · walk-deploy −0.167 —
  the bare deploy vector's 0.55 walk control remains the standing
  strong-vector question). Forced bosses EXACTLY at pins
  (0.775/0.675) · fire channel +0.075 in-band. Re-pin amendment
  DRAFTED, pending the user's morning signature.

- **2026-08-29 (86e3) — the anchor maiden read** (act-1 shape, n=40,
  `--jobs=8`, HEAD `962a363`, manifested + verdict-PASS): pure-random
  **0.200** · greedy **0.225** · vs the standing fold-baseline ARM legs
  0.667/0.758 — the first executable skill-gradient read, monotone on
  all three legs (random < greedy < arb-deploy). Determinism check: the
  values reproduced exactly across the dirty-tree first run and the
  clean-HEAD re-run. NOTE the bare-baseline gap (0.025) is inside n=40
  noise — the gradient's load-bearing legs are ARM-vs-anchor (gap ≈
  +0.53); a random↔greedy inversion WARN on a future board is noise
  until it repeats. (The dirty-tree first run itself: the verdict
  FAILed it — the fail-closed board's first real catch.)

- **2026-08-30 (87b) — the capture cohort / the first MANIFESTED board**
  (box cohort at `8c47b73`, 17 batches n=40 ≈ 82 min wall, all
  verdict-gated: **integrity PASS 0 WARN — the first board read that
  PROVES what it measured**; the 86e archives-⚠ closed). DRIFT
  **0 FAIL / 6 WARN**, all pre-registered families at n=40 vs the
  n=120 refs: gambler-deploy 0.750 hair-over (the named shape-flip
  item, now reading HIGH side) · walk-regen wall 0.235 UNDER band /
  walk-deploy wall 0.364 hair-over (the fold-baseline pair read
  0.304/0.324 at n=120 — n=40 wall noise straddles the band) ·
  walk-deploy reach 0.550 OVER (the named overperformance watch,
  consistent with 0.567) · ceiling-regen −0.100 / ceiling-walk-deploy
  −0.200 (the standing strong-bare-vector question, was −0.167).
  HEALTH: the skill gradient's first boxed read **0.200 < 0.225 <
  0.775 monotone**; the anchor values byte-match the local 86e3
  maiden run — cross-machine determinism observed. The 84d
  bought-cached-never-fired packet tripwire WARNs ride as known.
  Roster capture: 10,250 per-wave composition rows banked for the
  §87c table (both acts, three characters, both postures).
- **2026-08-30 (87d2) — the X3 re-read under sampled rosters** (box
  cohort at `25b487b`, 41 batches n=80 ≈ 80 min wall, all manifested;
  arm = the EXTENDED searcher arm — `--arbitrate` ⊥ `--encounter`,
  the 84b refusal; metric independently recomputed from results.json
  via perEncounterStats and cross-checked vs each batch.log render).
  Pool-damage-taken/instance vs the X3 bands (normal ≈3 / elite ≈6 /
  boss ≈10), sampled at the hop bracket:
  **Bosses (band ≈10):** bandit-king **5.97**@10 · banditQueen
  **8.28**@10 · generalissimo **9.50**@1:10 · witch-hunt **7.53**@1:10
  — kind mean **7.8**, everything UNDER band, the King softest.
  **Elites (band ≈6):** brigand-champions **3.84/3.92**@{3,8} ·
  warband-vanguard **1.18/0.95** · plagueSpreaders **10.57/9.32**@1:{3,8}
  · darkMagicPosse **6.03/6.70** — act-1 mean ~2.5 UNDER, act-2 mean
  ~8.2 OVER; per-encounter spread 0.95→10.57 dwarfs the kind signal.
  **Normals (band ≈3):** act-1 0.03–2.40 (five of six ≤1;
  ronin-vs-mages 2.3–2.4 alone near band) · act-2 BIMODAL —
  plagueVictims 0.03 / elementalTrio ~0.5 / artillery 0.4 /
  adventurer 0.3–0.6 / plagueDoctors ~1.8 vs **infernalColumn
  7.7/7.1** and **miscreants 6.9/6.7** (both above even the ELITE
  band). **Hop-bracket sensitivity ≈ nil** across 17 of 19 pairs
  (player-relative budgets cancel the hop, by design; act-1 normals
  drift mildly up at hop 7: 0.2→0.9 class). **Controls (the old
  level-5 shape):** bandit-king natural **1.86** vs sampled **5.97**
  — the old instrument understated the boss fight **3.2×**;
  brigand-champions 4.14 vs 3.84 and brigands 0.20 vs 0.24 (early-hop
  sampled ≈ natural, as expected — the realism gap grows with hop).
  ⛔ Dispositions (87d3, USER-RESOLVED 2026-08-30): bands **HOLD as
  intent** (per-kind, single band); off-band members = ENCOUNTER
  defects → the §89 feel-round list; the per-act question
  DEFERRED-REOPENED at §89 (paired with inter-sector healing, one
  attended A/B); isolation reads henceforth SINGLE-hop (the bracket
  null). Detail: WORKLOG §87d3.
- **2026-08-31 (88a) — THE RARITY DESK READ** (the v2 prior table's
  recruit-site unit rows vs the 5/3/3/2 tiers + `unitPriceFor`;
  source = `tests/fuzz/board/prior-table.json` @ `measured fbcb363 ·
  built fed4803`, TRAIN 1001–1120 n=120; all 17 rows SIGNABLE,
  recruit n=158–296; probe = scratchpad `rarity-read.js`, price math
  recomputed from the JSON independent of prices.ts). Judged on
  recruit **meanDelta** (the plain paired final-pool margin);
  valuePerHop carried as the fold's currency but NOT the disposition
  metric — the per-hop normalization overweights late-run recruits
  (mercenary +1.64 v/hop vs −3.61 Δ; mage −2.46 v/hop vs +9.35 Δ),
  Spearman-vs-price ρ = **+0.400** on meanΔ vs **−0.105** on v/hop.
  **Per-tier meanΔ: legendary +16.9 · uncommon +3.3 · common −6.2 ·
  rare −7.4** — the tiers order correctly EXCEPT rare, which sits at
  the bottom. The two defects: ⭐ **halberdier** (uncommon, w=3, L5
  price 51) is the single best unit at **+24.7**, above both
  legendaries (stormcaller +20.4 · shaman +13.3, which order
  correctly at the top prices); ⭐ **the rare tier** is 3-of-4
  negative at ×2 price (officer −8.4 · reaver −12.4 · catapult
  −14.6; corrupter +5.7 the only positive) — the worst
  trap-pricing cells in the book. Deep-negative cluster (kit-shaped,
  price can't repair): rogue −18.9 · rioter −17.4 (the worst
  trap-priced non-rare: uncommon, 51) · bandit −15.2. Healer +7.0 is
  the best weight-6 common. Near-zero band (HOLD territory): ronin
  +1.0 · gunslinger −0.9 · adventurer −1.0 · mercenary −3.6 · archer
  −5.6. **Caveats (protocol):** recruit deltas are at FREE
  acquisition — a negative row means the MARGINAL unit hurts (hand
  dilution); a price cut cannot fix it, so negatives disposition as
  kit watches, not price moves. Values are bot-realized on the cheap
  shadow walker (the §85h bridge verdict: consistent, NOT
  validating) — skill-demanding kits may read under human potential
  (the §57 gap). portBuy unit cells are n=3–22, color only. Recruit
  rows are L5 adds (`startingLevel` 5). **Daemon/packet price-vs-
  directional preliminary (88b firms):** janus (32, +8.7/hop) and
  reroute (9, +7.6/hop) read under-priced; miner (40, −2.6/hop,
  n=20) is the flagship trap-price if 88b confirms; mercury 30 /
  portunus 20 / fortuna 25 / discard-one 5 / shield 6 all negative.
  ⛔ Dispositions = 88c (user session). Proposals: WORKLOG §88a.
- **2026-08-31 (88b) — THE TARGETED GRANT SHORTLIST COHORT** (the §68
  paired same-seed recipe on the v2 thin rows; box-drive 8/8
  artifact-verified at `45c3232`, seeds 4001–4080 — a fresh bank
  disjoint from TRAIN/CHOOSE/the spent SIGN; full ARM, deploy vector,
  soldier; one shared control [win 0.412] + 7 grant arms; probe =
  scratchpad `grant-paired.js`, self-checked all-zero on
  control-vs-control). Paired Δwin (disc, z) · ΔfinalPool · ΔfinalBits:
  **discard-one +0.087 (15/8, 1.46) · +1.18 · +15.5** — the strongest
  arm, against v2's −1.53/hop · janus +0.050 (13/9, 0.85) · +0.61 ·
  +19.2 · patricians-seal +0.050 (11/7, 0.94) · +1.19 · −6.7 ·
  portunus +0.050 (11/7, 0.94) · +1.18 · +3.3 · miner +0.025 (9/7,
  0.50) · +0.86 · +6.4 · minerva +0.025 (12/10, 0.43) · +0.74 · +14.3
  · reroute +0.013 (14/13, 0.19) · +0.65 · +7.1. ⭐ **The headline:
  every free endowment reads ≥ 0 — none of the shortlist is
  kit-harmful, and all three negative-directional v2 rows (miner,
  portunus, discard-one) FAIL to replicate as harm.** The shadow's
  site rows measure value RELATIVE to the site's alternatives with
  price/opportunity cost riding; the grant measures ABSOLUTE
  free-endowment value — different questions, both real (the miner
  disposition: v2's −40.65 was the 40-bit price against a ≈null
  causal lift, i.e. a TRAP-PRICE, not a broken kit — the 85g2b
  promise answered). Positive-directional rows (janus, minerva, seal,
  reroute) all direction-consistent with v2, magnitudes shrunken
  (grant-at-construction vs in-situ; a single packet is one-shot —
  reroute's causal null at one copy vs +7.6/hop in-situ). **Caveats:**
  no arm clears z=2 at n=80 (the 84d bridge-underpowered caveat
  reproduces — fit for sign/ordering price dispositions, NOT
  per-item magnitude signing); the 7 arms share ONE control (never
  pool their sign tests); uniform positivity is parsimoniously "free
  daemons/packets don't dilute anything" (unlike unit recruits).
  ⛔ Dispositions = 88c. Proposals: WORKLOG §88b.
- **2026-08-31 (88c) — THE DISPOSITION SESSION (user-signed in chat) +
  the horizon-blindness class audit + the Dis Pater daemonization.**
  Signed: halberdier uncommon→rare · rioter uncommon→common · janus
  32→40 · discard-one HOLD 5 (the +0.087 read RETRACTED as
  stream-perturbation noise — z=1.46, shared control, and the designer's
  mechanical read says strictly-negative; the 85g6c lesson applies) ·
  mercury HOLD 30 + named watch (the one directional negative without a
  causal read) · all other tiers/prices HOLD · the 1/1.5/2/3 curve HOLD
  (every defect was an assignment defect). Officer/reaver/catapult =
  the NAMED KIT WATCH (negative at free acquisition — no §88 lever
  fixes them; → the Round 9 charter at 88e). **The miner reversal
  (user-challenged, data-confirmed):** the cut proposal was WITHDRAWN —
  decisions.csv showed **2,057 fire-miner considerations across the
  grant arm, chosen 0** (3,312/0 across all 8 batches, including
  port-bought miners): a run-duration packet is STRUCTURALLY INVISIBLE
  at its fire site (within-horizon payoff ≈0), so the grant read
  measured a never-installed miner and the v2 shadow row (−40.65 ≈ the
  40-bit price) measured pure price. In human hands (~200+ kills/run ×
  2 bits) it is ~10× its price — the user's OP read stands. **The
  class audit** (twice-bitten, same-day): miner was the ONLY
  `duration:"run"` packet; fire rates are monotone in payoff distance
  (surge 8.8% · patch 7.8% · reroute 5.2% · venom 4.4% ·
  hype/shield/discard-one 1–3% · overclock 0.3% [next-encounter payoff
  — the NAMED soft watch] · miner 0.0%). **The fix: miner shipped as
  the `dis-pater` DAEMON** (Idol of Dis Pater — the Roman god of
  underworld wealth; passive, no fire decision to be blind at; price
  40 carries; the mine event grants the idol; packets-boss slot →
  reroute; the daemons reward table gains him) + a GUARD in
  packets.test.ts: no shipped packet may inject a run-duration rule.
  ⚠ The v2 `packet:miner` prior row is stale by id and dis-pater has
  no row (prior 0) until the next table build — 88d docket. Named for
  the 88d amendment: the fire-site horizon blindness (acquisition
  sites got the §85 fold; fire sites judge within-horizon only) ·
  the overclock fire-rate watch · the mercury price watch.
- **2026-09-01 (88d) — THE AMENDMENT BOARD RUN: ⭐⭐ the first fully-
  MANIFESTED full board (the §86e pre-registration DELIVERED), integrity
  PASS 17/17 at one HEAD.** 25 batches box-drive 25/25 artifact-verified
  at `2bfe8a9` (~5 h, box destroyed on drain); anchors local; the ten
  n=120 rows pooled via `--merge-stages`. ⭐ **The verdict's second real
  catch — its maiden pooled read:** all 10 merged dirs FAILed the arm
  check (a merge manifest's argv is the MERGE invocation; the 86d2 merge
  and the 86e2 verdict had never met a pooled board). Fixed at `10fb692`
  (merged manifests certify the stages' common arm via `armArgv`;
  fail-closed when a stage ran unmanifested; +5 pins), re-merged,
  re-read: **VERDICT 0 FAIL / 0 WARN · DRIFT 0 FAIL / 8 WARN.**
  PASSing: all six act-1 win refs at the 85g6d pins (arb-regen 0.683 ·
  arb-deploy 0.717 · priest 0.592/0.708 · gambler 0.667/0.733) · banks/
  fires/tx all in-band (the fold economy HOLDS at the 88c prices) ·
  forced bosses King 0.792 / Queen 0.767 (order held) · deploy-walk
  seam/wall in-band (16.98 / 0.328). **The 8 WARNs are two stories:**
  (1) the standing deploy-reach overperformance watch rides unchanged
  (0.558 vs 0.567 — stable, the design-target question); its derived-win
  twin follows. (2) ⚠ A NEW cluster — **the regen walk degraded (reach
  0.467→0.375 UNDER · wall 0.304→0.422 OVER · win 0.217) and three of
  four ceiling deltas went NEGATIVE (deploy −0.133 · walk-regen −0.083 ·
  walk-deploy −0.175)** — arb below its doctrine control, the λ=0-era
  signature the fold was signed to close. Candidate mechanisms, ordered:
  ⚠ **dis-pater has NO prior row** (the fold prices the strongest-class
  daemon at 0 — an ARB-ONLY degradation, doctrine never consults the
  prior; the v3 table rebuild is the candidate repair) · the 88c reality
  hits both arms (halberdier offer weight 3→2 = the best unit rarer;
  rioter commoner; the daemon pools diluted 10→11) · n=120 walk noise
  (~1.7σ on the wall alone). HEALTH: anchor tie 0.275/0.275 (the
  pre-registered narrow-gap noise class; greedy<ARM ok at 0.717).
  ⛔ Dispositions + re-pins + the band promote question = the signing
  session; the v3 prior rebuild + the protocol's amendment-board fresh
  `--search` derive are the open docket items there.
- **2026-09-01 (88d2/88d3) — PRIOR TABLE v3 + THE FRESH DERIVE READ** (both
  overnight drives artifact-verified, boxes destroyed on drain; both at
  `251514d`). **v3** (batch `20260901-124612-251514d`: the 85g2b shape on
  TRAIN 1001–1120, n=120, run-horizon shadow, ONE named deviation —
  `--prior-lambda=0.5` rides the arm per the 85h deployed-semantics rule;
  ~1.5 h box): 52,008 rows / 8,185 long-horizon / **2,085 long-horizon
  decisions**; provenance `measured @251514d · built @3cc8a6c`. 35 items,
  **21 SIGNABLE** (the 17 units n=166–487 + portunus n=82 · overclock 87 ·
  shield 90 · surge 88 — the fold SHOPS, so the port rows fattened
  22–31→43–90 and four non-units crossed the floor for the first time),
  14 directional. Units: stormcaller +23.98 · halberdier +20.27 · healer
  +9.39 · shaman +7.15 · archer +4.99 · gunslinger +4.54 · adventurer
  −0.85 · corrupter −2.08 · mercenary −3.42 · mage −4.57 · reaver −5.48 ·
  rioter −6.67 · ronin −12.73 · bandit −13.20 · officer −14.52 · catapult
  −14.65 · rogue −18.29 (five signable SIGN FLIPS vs v2: archer −5.98→+4.99
  · gunslinger −0.07→+4.54 · corrupter +8.31→−2.08 · mage +7.34→−4.57 ·
  ronin +0.99→−12.73; the top-2/bottom-3 order HELD — the 88c rarity
  read's spine survives). Daemons (directional unless noted): minerva
  +51.3 · janus +25.5 (was +72.7) · cornucopia +16.4 · fortuna +15.5 ·
  moneta +8.9 · laverna +0.4 · portunus +0.3 (SIGNABLE, was −24.9) ·
  patricians-seal −6.9 (was +36.3) · ⭐ **dis-pater −11.25 (n=55) — the
  daemonized miner's FIRST read is NEGATIVE: the trap-price shape the 88b
  grant cohort found on the packet survives the daemonization** (holding
  value, price NOT netted — a directional read on the §88 list) · mercury
  −23.5. Packets: patch +20.2 · reroute +9.6 (was +39.4) · hype +5.8 ·
  overclock +2.3 · surge −0.25 · shield −2.3 (was −14.7) · discard-one
  −12.3 · venom −13.1 (was +6.7). `packet:miner` RETIRED with the packet.
  ⚠ v2→v3 deltas are NOT drift evidence — two protocol changes at once
  (λ=0.5 joins the measuring arm; the 88c catalog) — the 85g2b caveat
  carried verbatim. **The fresh derive** (batch `20260901-141819-251514d`,
  the 85g5 hybrid-light recipe VERBATIM, sampler 85, ~2.7 h box): base
  best-of-96 **42.31%** (index 80; then 30/54 at 38.46%) — **the same
  42.31% the 85g5 base top-3 tied at**: the searched-upper base ceiling is
  UNMOVED at the 88c config; refine 42.3%→50.0% (1/3 finalists improved;
  85g5: →46.2%); held-out 16.7% (1/6; 85g5 33.3% = 2/6 — n=6, noise). The
  ceiling READ only — no selection cohort, no deploy (the 85g5 finalist-56
  stays the deployed vector; the 85g4 refine-inverts-under-arb thesis is
  unexercised here by scope). Landing: the v3 table + the derived-artifact
  tripwire (`tests/prior-table-coverage.test.ts` — the negative probe
  against the v2 file fails on EXACTLY `daemon:dis-pater` missing +
  `packet:miner` stale) + the registry section (header layer) in one
  commit; the scoped ceiling re-read (`88d3-ceiling.queue`, 12 batches)
  launches at that HEAD. WORKLOG §88d3.
- **2026-09-02 (88d3) — THE SCOPED CEILING RE-READ at the v3-table HEAD**
  (`output/box-batches/88d3-ceiling.queue`, 12 batches box-drive 12/12
  artifact-verified at `6433cbb`, ~3.4 h, box destroyed on drain; the 4
  arb rows pooled to n=120 via `--merge-stages`, the 4 doctrine controls
  n=40; `--only=` the 8 ids — ⚠ **a named PARTIAL read, never a signing
  board**). Integrity PASS 8/8, verdict 0 WARN. **The doctrine controls
  reproduce their 88d values EXACTLY** (regen 0.725 · deploy 0.850 ·
  walk-regen 0.300 · walk-deploy 0.550 — the prior can't touch them; the
  same-seed byte-parity across the HEAD change is the determinism check
  passing). **Same-seed paired arb rows, 88d (v2 table) → 88d3 (v3 table),
  n=120:** arb-regen 0.683→0.675 (Δ −0.008, 9/10 discordant, z −0.2) ·
  **arb-deploy 0.717→0.825 (Δ +0.108, 16/3, z 2.98)** · arb-walk-regen
  0.217→0.292 (Δ +0.075, 19/10, z 1.67) · arb-walk-deploy 0.375→0.442
  (Δ +0.067, 18/10, z 1.51). The lift lands where the table is consulted:
  the deploy rows SHOP (tx 0.80/0.78), the regen rows barely (0.23).
  **Ceilings: three of four BACK IN BAND** — regen −0.050 (was −0.042) ·
  deploy −0.025 (was −0.133 WARN) · walk-regen −0.008 (was −0.083 WARN) ·
  walk-deploy −0.108 (was −0.175, halved, still WARN). **The mechanism,
  read in the per-item rows:** at 88d the fold priced Dis Pater 0 and the
  arb ACCEPTED him at every reward offer (declined 0/19 · 0/16 · 0/17 ·
  0/15 across the arb rows); at 88d3 the v3 row (−11.25) tilts the fold
  and the arb DECLINES him 18/18 · 16/16 · 24/24 · 26/27 — and the LIVE
  paired margin of declining reads +4.3 pool HP (rewardDaemon Δ, the
  rollout's own verdict): the daemonized miner is net-negative to hold on
  both the shadow and the live read. Drift 8 WARN → 5: the regen walk
  reach 0.375→**0.400** (band edge, PASS) and win 0.217→**0.292** (PASS);
  the walls SWUNG — regen 0.422 OVER → **0.271 UNDER**, deploy 0.328 →
  **0.293** hair-under (the 83f floor-hugging shape; ±0.15 on the same
  seeds between table versions says the wall metric's deep-end
  denominator is noise-wide at n=120 — a §89 full-board read, not a band
  move); the deploy-walk overperformance watch SHARPENED — reach
  0.558→**0.625**, derived win 0.442, and the DOCTRINE walk-deploy control
  wins 0.550: the design-target question now reads on both arms. HEALTH:
  no inert classes; anchors out of scope (partial). ⛔ The sheet
  amendment (prose-only, no numeric re-pin — every checked ref PASSED at
  the 85g6d pins on the 88d full board) = the signing docket, WORKLOG
  §88d4. Board dir `output/board-runs/88d3` + `88d3-report.txt`.
- **2026-09-03 (89c) — THE ALPHA-STRIKE BASELINE** (the casualty
  experiment's pre-rule read, encounter-feel-spec §Kickoff; box-drive
  cohort `tests/fuzz/output/queue-89c.txt` at `9b4423a`, 6/6
  artifact-verified, 23:46→02:52Z ≈ 3.1 h, box destroyed on drain;
  every manifest at HEAD, dirty false; every batch recomputed
  independently from results.json and matched its render exactly).
  **Shape: six ARM two-act WALK arms** (soldier/priest/gambler ×
  regen/deploy), n=120 each, `--per-encounter --emit-results` — the
  first walk reads of the priest/gambler twins (the board reads them at
  `--hops=11` only). Instrument: the 89a `pools:chipped` applied pools +
  the 89b/89b2 reader (`alpha-strike.csv` in each batch). Pool max 20.
  **Per arm** (defeats = pool deaths in every arm, no cap-losses; win ·
  act-1 clear · act-2 clear): soldier/regen 85 (0.29 · 0.675 · 0.43) ·
  soldier/deploy 67 (0.44 · 0.825 · 0.54) · priest/regen 99 (0.175 ·
  0.65 · 0.27) · priest/deploy 72 (0.40 · 0.758 · 0.53) · gambler/regen
  91 (0.24 · 0.725 · 0.33) · gambler/deploy 74 (0.38 · 0.742 · 0.52).
  **POOLED, 720 runs / 488 pool deaths:** ⭐ **the deaths are
  ATTRITION-shaped, finished by a big blow** — arrival pool at the
  killing turn p25/p50/p75 **3 / 5 / 8**, 44.9% arrived under 5; the
  killing blow p50 **10** (a lost turn vs 6–8 survivors); **AlphaApp
  12.7%** (arrived with ≥ 10 and lost it all in one turn; per arm
  9–18%) vs **AlphaBlow 60.9%** (the blow was ≥ 10; per arm 55–67%).
  ⭐⭐ **OVERKILL** (blow − arrival = the pool the run would have needed
  on top): p25/p50/p75 **2 / 4 / 6**; **≥ 1: 84.4% · ≥ 3: 60.7% · ≥ 5:
  38.9% · ≥ 10: 8.4%** (per arm ≥ 3: 57 / 67 / 57 / 64 / 63 / 58%;
  act 1 56.9% · act 2 63.1%); histogram (2-wide bins) 0:113 · 2:113 ·
  4:95 · 6:81 · 8:45 · 10:25 · 12:11 · 14:5. **Per-turn** applied loss:
  p50 0 · p90 **30%** (6 pool) · max **80%** (16) · ≥ 25%: 12–13% of
  turns · ≥ 50%: 3.0–4.5%. **Seam** (n=525 crossings): p25/p50/p75
  **17 / 20 / 20**, under 10: **6.5%** (per arm 4.0–11.5%, the gambler
  regen walk widest) — inside the signed 15–18 band's spirit; the tail
  is the seam hazard, measured. **Act split:** act-1 deaths 195 / act-2
  293; act-1 clear pooled 0.73, act-2 0.44 (the signed per-act targets
  are 0.6 / 0.5 — act 1 reads EASIER than target on every arm, act 2
  harder on four of six). ⛔ **89d = the threshold pin (user-signed):**
  the docket is WORKLOG §89d — the recommendation is criterion 1 on the
  OVERKILL ≥ 3 share (0.61 pooled baseline), not on either alpha
  definition. Batch dirs `output/box-batches/2026090{2-234741,3-002114,
  3-005836,3-012601,3-015515,3-022441}-9b4423a`.
- **2026-09-03 (§90) — THE SEAM FLOOR, the paired read** (the casualty
  experiment's floor, encounter-feel-spec §The seam floor; box-drive
  cohort `tests/fuzz/output/queue-90d.txt` at `71a5000`, 4/4
  artifact-verified, 03:23→05:29Z ≈ 2.1 h, box destroyed on drain;
  every manifest at HEAD, dirty false; every batch recomputed
  independently from results.json and matched its render exactly).
  **Shape: the two soldier ARM two-act WALK twins** (regen / deploy) ×
  `health.seamHealFloor` **1** (HEAD as shipped) vs **0** (the pre-§90
  carry via `--set=health.seamHealFloor=0`), n=120 same seeds,
  `--per-encounter --emit-results`. **The floor at 1.0 (win · act-1 clear
  · act-2 clear · act-2 openings at a full pool):** regen **0.308 · 0.675
  · 0.457 · 100%** · deploy **0.475 · 0.825 · 0.576 · 100%**. **Floor 0:**
  regen 0.292 · 0.675 · 0.432 · 53% · deploy 0.442 · 0.825 · 0.535 · 54%.
  **Paired same-seed Δ (floor 1 − 0):** regen win **+0.017** (3/1
  discordant, z 1.00) · deploy **+0.033** (6/2, z 1.41) · pooled
  +0.025 (9/3, z 1.73) — act-2 clear +2.5 / +4.1 pt. Small, inside
  per-arm paired noise, pooled borderline: the 89c reading stands ("cheap
  insurance for a 1-in-15 tail, not a rescue" — 6.2% / 4.0% of crossings
  arrived under 10). ⭐⭐ **Two byte-identities:** (1) act 1 is IDENTICAL
  across the legs (81/81 and 99/99 seam values equal; the seam column
  reads PRE-floor on both — 17/20/20, mean 17.27 / 17.77 — by
  construction, 90a); (2) **both floor-0 legs' summary.csv are
  BYTE-IDENTICAL to the 89c batches at `9b4423a`** — the §90 build
  (floor · payload · harness read · `restHealFraction` · `DP_TAIL_SCALE`)
  AND 89e are byte-neutral at floor 0 on 240 n=120 walk runs, a stronger
  no-baseline-change proof than the suite's absence of two-act pins.
  **What the sheet does with it:** the seam pool is a DIAGNOSTIC now (the
  header note above); the §91 rule-flip read starts from the floor-1
  numbers as its survivors-rule baseline (regen 0.308 / 0.457 · deploy
  0.475 / 0.576 — act-2 clear brackets the signed 0.5 from both sides).
  Batch dirs `output/box-batches/20260903-{032344,035305,042229,
  045544}-71a5000` (regen 1 · regen 0 · deploy 1 · deploy 0).
- **2026-09-04 (§91f) — THE CASUALTY RULE'S FLIP READ, three-way** (the
  casualty experiment, encounter-feel-spec §The casualty chip rule; the
  prediction on file WORKLOG §91f-pre; box-drive cohort
  `tests/fuzz/output/queue-91f.txt` at `4c06999`, 4/4 artifact-verified
  (`results.json`), 13:52→17:25Z ≈ 3.6 h (~55 min per n=120 leg — the
  new-table survivors legs fight ~30% more turns), box destroyed on drain;
  every manifest HEAD `4c06999`, dirty false, seeds 1–120). **Shape: the
  two soldier ARM two-act WALK twins** (regen / deploy, the 90d shape) ×
  {**casualties@HEAD** = the shipped default on the 91b/91e2 table,
  **survivors@HEAD** via `--set=health.chipMode=survivors
  --set=health.capPenalty=survivors`}, n=120 same seeds as 90d; the 90d
  floor-1 legs are the third arm (survivors on the OLD table). **The
  read is on the UNCHANGED arm — the finalist vectors were searched under
  survivors (§85g5), so this measures the rule on a bot that learned to
  spend units; the drop is the pre-registered expectation, not the
  verdict (§92 re-searches; §93 judges).**
  | twin · leg | win | act-1 clear | pool lost / run | turns | draw | cap | enemy burn / turn | overkill ≥ 3 |
  |---|---|---|---|---|---|---|---|---|
  | regen · survivors@90d | 0.308 | 0.675 | 29.8 | 2964 | 0.012 | — | 4.25 | 0.578 |
  | regen · survivors@HEAD | 0.267 | 0.750 | 29.5 | 3895 | 0.019 | 0.018 | 3.45 | 0.443 |
  | regen · **casualties@HEAD** | **0.042** | **0.467** | 39.4 | 1985 | 0.022 | 0.022 | 5.04 | 0.391 |
  | deploy · survivors@90d | 0.475 | 0.825 | 27.3 | 2656 | 0.015 | — | 4.12 | 0.698 |
  | deploy · survivors@HEAD | 0.392 | 0.792 | 28.0 | 3361 | 0.012 | 0.010 | 3.15 | 0.466 |
  | deploy · **casualties@HEAD** | **0.300** | **0.817** | 44.6 | 2189 | 0.035 | 0.034 | 4.75 | 0.417 |
  **The rule flip, paired same-seed (casualties vs survivors@HEAD):**
  regen 1 casualties-only win vs **28** survivors-only (z −5.0) · deploy
  16 vs 27 (z −1.7). **The twins SPLIT:** regen collapses (−22.5 pt win,
  −28 pt act-1 clear), deploy holds (−9 pt win, act-1 clear +2.5 pt) —
  the "maladapted arm" is ARM-specific: the deploy finalist spends fewer
  units. **The table alone (survivors@HEAD vs 90d, same rule, same
  seeds):** win −4 / −8 pt, act-1 clear +7.5 / −3.3 pt, turns +31% /
  +27% (flat power 1 shrinks the old rule's chips, so fights run longer),
  enemy burn/turn 4.2 → 3.4 / 3.2 — and overkill ≥ 3 fell 0.58 → 0.44 /
  0.70 → 0.47 on the table ALONE (the instrument reads the roster mix,
  not the rule — a caveat on criterion 1). **Which knob moves (the 91f-pre
  question): BOTH pools, the player's most.** Player pool lost per run
  ×1.34 / ×1.59 vs survivors@HEAD — under the desk's ×2.2 / ×1.8 because
  runs DIE sooner and stop spending (regen fights 1985 turns vs 3895);
  per TURN the burn is ×2.6 / ×3.1. The enemy pool burns FASTER per turn
  (5.04 / 4.75 vs 3.45 / 3.15): the wipes.
  **Pacing under casualties (won instances; the user's targets normal
  2–3 / elite 4–5 / boss 6+):** normal **1.59 / 1.64** turns (54–58% clear
  on turn 1 — BIMODAL: the swarms highwaymen / plagueVictims / deserters /
  artillery / brigands / plagueDoctors 1.00–1.10, the small waves
  ronin-vs-mages 3.2–3.4 · adventurer-with-guards 2.3–2.4 · infernalColumn
  2.5 · elementalTrio 2.0) · elite **2.44 / 3.03** · boss **2.75 / 2.90**
  (banditQueen / witch-hunt 3.3–3.5, bandit-king / generalissimo 2.3–2.5).
  Player cost per encounter: normal 3.3 / 3.2 (survivors 1.1–1.2) · elite
  8.5 / 10.8 (7.3 / 7.1) · boss 7.7 / 9.1 (6.6 / 8.6) — the elite ÷ normal
  ratio 6.4 → 2.6 / 6.1 → 3.4.
  **The pre-read, checked:** (1) direction and mechanism RIGHT (the player
  pool, the arm), magnitude over-called on pool/run (truncation by early
  deaths) and the twin split unforeseen; (2) turns: bosses spot-on (pred
  2.74 / 2.84), normals close (pred 1.31 / 1.35 — the bimodality
  predicted), elites UNDER (pred 2.0 / 1.8 vs 2.4 / 3.0) — darkMagicPosse
  predicted ~1 turn, measured 3.5 / 4.4: the survivors-era kills there
  were warlock-summoned ghouls, which 91e2 prices at 0 — the summoner
  bias the pre-read flagged was the whole story for that encounter; (3)
  the elite bite-loss RIGHT. ⛔ **The decision-point read (cap-draw share,
  casualties vs survivors@HEAD):** regen 0.022 vs 0.018 (43 / 1985 vs 70 /
  3895 turns — flat) · deploy **0.034 vs 0.010** (74 / 2189 vs 34 / 3361 —
  ×3.4, unambiguous). A RISE on one twin. Mechanism caveat: the searcher is
  pool-blind, so this is not a stall INCENTIVE — the mix shifts toward the
  slog fights once swarms clear in one turn, and those are where the cap
  bites (ronin-vs-mages, the guards). The `capPenalty` docket → WORKLOG
  §91f (the user's call). **Criterion 1 PREVIEW (not a signing read; §93
  judges on the rebalanced build):** overkill ≥ 3 share 0.391 / 0.417
  under casualties — down from 0.58 / 0.70, above the pinned 0.30 keep
  line, deploy a hair over the 0.40 per-arm ceiling; and most of the drop
  came with the TABLE, not the rule. Batch dirs
  `output/box-batches/20260904-{135211,145221,154006,164816}-4c06999`
  (regen casualties · regen survivors · deploy casualties · deploy
  survivors); the read script is a scratchpad probe (recompute from
  `results.json`: outcome / sectorsCleared / battles / telemetry.poolChips
  with reason, and alpha-strike.csv's `shareOverkillGe3` row `all`).
- **2026-09-05 (§92f) — THE CANDIDATE READ at the 92d table** (the casualty
  rebalance, ROADMAP §92; box-drive cohort `tests/fuzz/output/queue-92f.txt`
  at `1d51d06`, 4/4 artifact-verified (`results.json` + the 92a `pacing.csv`),
  02:05→04:39Z ≈ **2.6 h** (~38 min per n=120 walk leg — the 8 h estimate
  was carried from the 91f table; the new pools make FEWER, longer fights),
  box destroyed on drain; every manifest at HEAD, dirty false, seeds 1–120).
  **Config under read:** `playerHealthMax` **40** · the twelve 92d pools
  (swarms 19–30 · elites 20 / 29 · bosses 36 / 39 / 44 / 36) · the four boss
  overrides (adventurer 6 · luminant 6 · banshee 3 · officer 3) · the ARM
  with the RE-SEARCHED deploy vector (`92c2-winner.json`) and
  `DP_TAIL_SCALE` 10 · the v3 prior table (stale units — v4 at 92g).
  **Shape:** the two soldier ARM two-act WALK twins × fatigue {0 (shipped),
  0.1 via `--set=health.fatiguePerStack=0.1`}, n=120 same seeds as 90d/91f.
  | leg | win | act-1 clear | pool lost / run |
  |---|---|---|---|
  | regen · fatigue 0 | 0.142 | 0.467 | 72.7 |
  | regen · fatigue 0.1 | 0.058 | 0.375 | 69.3 |
  | **deploy · fatigue 0** | **0.350** | **0.717** | 79.3 |
  | deploy · fatigue 0.1 | 0.292 | 0.592 | 75.1 |
  For scale (the 91f casualties legs at pool 20, the OLD deploy vector):
  regen 0.042 / 0.467 · deploy 0.300 / 0.817 — the deploy twin's WIN rose
  +5 pt while its act-1 clear fell −10 pt (the pool carries the deep end
  better than act 1 now; a §92h board read, not a 92f lever); the regen
  twin's act-1 clear is UNCHANGED at 0.467 on a doubled pool — the arm
  spends what it is given (its cost per instance 5.8 / 16.6 / 15.2 by kind).
  **Pacing on the shipped default (the two fatigue-0 twins pooled, 240 runs;
  turns per WON instance · booked burn / player cost per turn · cost per
  instance · cap share):**
  | kind | turns/won | burn | cost/turn | cost/inst | cap | vs target |
  |---|---|---|---|---|---|---|
  | normal (all 11) | **2.81** | 7.75 | 2.05 | 5.7 | 0.6% | 2.5: +12% in band |
  | · the six MOVED swarms | 3.00–3.07 each (3.04 pooled) | 7.7–12.2 | 0.27–3.4 | 0.8–10.3 | ≤ 3% | +22% (the flagged reading) |
  | · the four held small waves | 2.03 / 2.36 / 2.56 / 3.26 | 3.0–6.3 | 1.7–5.0 | 3.9–12 | ≤ 2% | unchanged from 91f |
  | elite (all 4) | **4.13** | 4.52 | 4.07 | 17.1 | 2.7% | 4.5: −8% in band |
  | · brigand-champions / warband-vanguard | 4.71 / 4.61 | 6.4 / 4.5 | 3.8 / 3.0 | 17.0 / 13.6 | 0 | in band |
  | · darkMagicPosse / plagueSpreaders (held) | 3.78 / 2.54 | 1.6 / 4.7 | 4.9 / 6.9 | 21.2 / 19.2 | **6.2% / 12.5%** (was 15 / 42) | the slogs, §94 |
  | boss (all 4) | **5.58** | 7.30 | 3.28 | 17.3 | 0.9% | 6: −7% in band |
  | · king / queen / generalissimo / witch-hunt | 5.52 / 5.90 / 5.19 / 5.46 | 6.8–7.9 | 3.1–4.2 | 15.7–20.5 | ≤ 1.7% | the override at work |
  The swarms went from ONE turn (91f: 1.00–1.10) to THREE, the elites from
  2.2–2.3 to 4.6–4.7, the bosses from 2.4–3.4 to 5.2–5.9 — the desk's
  `pool ≈ burn × T` arithmetic landed within 10–20% on every moved
  encounter (the burn per turn barely moved: 7.7–12.2 on the swarms, as
  the 91f table said it would). Player cost per instance rose with the
  turns (normals 3.3 → 5.7 · elites 10 → 17 · bosses 9 → 17) at an
  unchanged cost per TURN (2.05 / 4.07 / 3.28 vs 2.06 / 3.52 / 3.31) —
  kickoff finding 2 exactly; the pool max 40 + rests of 10 carry it to an
  act-1 clear of 0.717 on the deploy twin (the signed 0.6 is met).
  **THE PRE-SIGNED 92f2 RULE (WORKLOG §92 pre-signatures (d)), applied:**
  R1 — the deploy twin's act-1 clear 0.717 ≥ 0.6 → **pool max HOLDS at 40**
  (50 not taken). R2 — per KIND: normal 2.81 (+12%) · elite 4.13 (−8%) ·
  boss 5.58 (−7%) → all inside 20% → **no rescale**. ⚠ Read over the MOVED
  encounters only (the session's announced interpretation, WORKLOG §92f):
  the swarms 3.04 = +22%, a hair over the line, ×0.822 would be the move
  (19 → 16 · 29 → 24 · 22 → 18 · 21 → 17 · 30 → 25) — NOT applied: the
  rule as signed reads the kind, the user's own band is 2–3 turns and 3.0
  sits inside it; FLAGGED for the morning (a one-commit, one-cohort
  reversal if the user wants 2.5). R3 — fatigue 0.1 vs 0, paired
  same-seed wins: regen only-at-0 **13** · only-at-0.1 3 (z −2.50, OUTSIDE
  noise) · deploy 24 · 17 (z −1.09, inside) → **fatigue back to 0** (it was
  never on; the rate stays 0 — the constitution seam stays, the effect is
  NOT shipped: at −10%/stack it costs the player wins on both twins now
  that fights run 3–6 turns and deployments stack; the spec's "bites only
  if encounters lengthen" — it does, and it bites the wrong side of the
  budget). **Config FROZEN at `1d51d06`** — no 92f2 commit; 92g launches on
  it. Batch dirs `output/box-batches/20260905-{020849,025007,032632,040238}-1d51d06`
  (regen 0 · regen 0.1 · deploy 0 · deploy 0.1); the read = the 92a
  `pacing.csv` per leg + the scratchpad `read-92f.ts` over `results.json`
  (the rule evaluator; its output kept at the session scratchpad).
- **2026-09-05 (§92g-v4) — THE PRIOR TABLE v4** (BALANCE §"The derived-artifact
  registry"; ROADMAP §92g; the overnight pre-signatures (d)/(D) — box-drive
  cohort `tests/fuzz/output/queue-92g.txt` line 1 at `7dc07a3`, batch
  `20260905-044439-7dc07a3`, 04:44→06:46Z ≈ **2.0 h**, artifact-verified,
  manifest at HEAD, dirty false, seeds 1001–1120). **The recipe, one
  deviation from v3 named:** the 85g2b shadow shape on the TRAIN bank under
  the full ARM (`--shadow-horizon=run`) — measured under the RE-SEARCHED
  **deploy vector** (`92c2-winner.json`) instead of v3's regen vector (the
  regen twin wins 4% of runs under casualties; a table on it would price
  items on runs that die in act 1 — WORKLOG §92 kickoff finding D), at the
  FROZEN 92d config (pool max 40 · the twelve pools · the boss overrides ·
  `DP_TAIL_SCALE` 10). The bank under the deployed vector: **win 0.342 ·
  act-1 clear 0.733** (n=120; the 92f deploy twin on seeds 1–120 read 0.350
  / 0.717 — the banks agree). 66,533 decision rows, **9,879 long-horizon**
  → `npm run prior:table` → [tests/fuzz/board/prior-table.json](tests/fuzz/board/prior-table.json)
  (v4, measured @`7dc07a3`); the coverage tripwire green. **What moved
  (meanΔ, the holding margin in pool HP — now at the 40-pool scale, so the
  v3 numbers are not directly comparable):** the healer reads **+14.1**
  (v3-era: a marginal unit) and the shaman +8.0 / reaver +23.4 / gunslinger
  +27.7 / rioter +9.1 / corrupter +5.3 positive; the glass and the
  expensive read NEGATIVE — officer **−40.4** · catapult −26.5 · bandit
  −24.4 · adventurer −24.1 · halberdier −18.7 · ronin −15.7 · rogue −13.9
  · mercenary −13.2 · mage −7.8 · stormcaller −2.6 · archer −4.4. Daemons:
  janus **+106** (n=54·, under the floor) · minerva +83 (n=44·) ·
  cornucopia +6.9 · fortuna −0.4 · Dis Pater **−11.0** (n=72·, the §88
  watch — negative again, thin again); packet:venom +30.5. The spec's
  "keeping units alive is now worth pool — healers/Shield/defense rise,
  glass cannons fall" reads in the table's SIGN pattern on its first
  measurement; the §88 rarity / price re-read is 92i's (a desk read on this
  table + the 92h board), not a signing. Directional rows (n < 80): the five
  daemons — the §88 targeted-grant list stands.
- **2026-09-05 (§92h/§92i) — THE CLOSING COHORT at the frozen casualty
  config + the reads** (ROADMAP §92h/§92i; box-drive cohort
  `tests/fuzz/output/queue-92h.txt` at `9c6c60d`, **33/33** artifact-verified,
  07:02→19:00Z ≈ **12.0 h**, box destroyed on drain; staged to
  `output/board-runs/92h/` (ten n=120 pools via `--merge-stages`, the two
  anchors run locally at HEAD) → `board-report.txt`: **integrity 17/17 PASS
  at `9c6c60d`, 0 FAIL / 16 WARN** — the WARNs are the sheet's pool-20-era
  refs reading a pool-40 casualty game; the DRAFT lineage (WORKLOG §92i)
  re-pins them, §93 decides, §94 signs). **Config:** the FROZEN 92d table
  (pool max 40 · twelve pools · the boss overrides) · the deployed 92c2
  vector · prior v4 · `DP_TAIL_SCALE` 10 · roster table v2 (built off this
  cohort's eight ARM rows, `9c6c60d`).
  **The board (act-1 rows n=120 pooled; walks n=120):**
  | row | value | the 88d read | note |
  |---|---|---|---|
  | arb-regen win | **0.483** | 0.683 | the hand-authored regen vector is maladapted under casualties (28:1 at 91f) — the anchor twin, not a defect |
  | arb-deploy win | **0.725** | 0.717 | the re-searched vector holds act 1 at the old level |
  | priest regen / deploy | 0.542 / **0.775** | 0.592 / 0.708 | deploy parity +5.0 (hair), regen +5.9 |
  | gambler regen / deploy | 0.408 / **0.733** | 0.667 / 0.733 | deploy parity +0.8; regen −7.5 (the named item, on the maladapted vector) |
  | wall-king / wall-queen (doctrine, forced) | **0.592 / 0.567** | 0.792 / 0.767 | the 6-turn bosses are ~20 pt harder — the design target, read as a wall |
  | arb-walk-regen seam · reach · wall · win | 14.7 · 0.250 · 0.467 · 0.133 | 16.4 · 0.375 · 0.422 · 0.217 | the regen walk collapses under casualties |
  | arb-walk-deploy seam · reach · wall · win | **16.6 · 0.517 · 0.323 · 0.350** | 17.0 · 0.558 · 0.328 · 0.375 | ON the old bands (reach a hair over, the standing watch) — the seam is now 41% of a 40 pool, the band must become a FRACTION |
  | banks firer / shopper | 89.5 / 61.8 | 114.5 / 73.2 | fires 2.65 / 3.02 (1.50 / 1.73) · tx 0.36 / 0.89 (0.23 / 0.78) — the longer game fires and shops more |
  | fire channel Δ | +0.150 | +0.075 | in band (0.05–0.15) |
  | gradient anchors | random 0.100 < greedy 0.125 < ARM 0.725 | 0.275 ≥ 0.275 INVERTED < 0.717 | the harder game separated the anchors |
  | ⚠ ceilings (arb − doctrine, paired) | **−0.092 · −0.200 · −0.042 · −0.250** | −0.050 · −0.025 · −0.008 · −0.108 (88d3, post-v3) | arbitration is NET-NEGATIVE under the frozen config: doctrine deploy 0.925 act-1 / 0.600 walk vs arb 0.725 / 0.350 |
  **The six ARM walk arms (n=120 each, `--per-encounter --emit-results`;
  criterion 1 + pacing):**
  | arm | win | act-1 | pool lost / run | pool deaths | overkill ≥ 6 (0.15 × 40) | ≥ 3 abs. |
  |---|---|---|---|---|---|---|
  | soldier regen / deploy | 0.133 / 0.350 | 0.483 / 0.725 | 74 / 79 | 104 / 78 | 0.067 / 0.038 | 0.41 / 0.42 |
  | priest regen / deploy | 0.092 / 0.342 | 0.542 / 0.775 | 77 / 78 | 109 / 79 | **0.138** / 0.013 | 0.50 / 0.27 |
  | gambler regen / deploy | 0.075 / 0.292 | 0.408 / 0.733 | 71 / 79 | 111 / 85 | 0.081 / 0.071 | 0.48 / 0.52 |
  | **pooled (criterion 1)** | | | | **566** | **0.072** (41/566) | 0.438 |
  **Criterion 1: 0.072 pooled, no arm above 0.138** — against the pinned ≤
  0.30 / no arm > 0.40, and under the spec's own "≤ 0.15 = the mechanism
  working as designed" line; the 89c baseline read 0.61 (per arm
  0.57–0.67) at pool 20. The SAME-TABLE survivors comparator (the two
  soldier survivors@HEAD twins, seeds 1–120) reads **0.200 / 0.209** at the
  scaled threshold — the rule, not the table, carries most of the fall
  (the 91f caveat answered). Pacing on the six arms pooled: **normal 2.82
  · elite 4.19 · boss 5.66** turns per won instance (targets 2.5 / 4.5 /
  6), burn 7.8 / 4.6 / 7.1, cost per turn 1.96 / 4.08 / 3.32, cost per
  instance 5.5 / 17.1 / 17.6, cap share 0.5% / 3.0% / 0.7%.
  **The survivors comparator on the 92d table** (soldier twins, paired
  same-seed): regen — casualties 0.133 vs survivors 0.233 (8 / 20
  discordant, z −2.27); deploy — 0.350 vs 0.250 (25 / 13, z +1.95): the
  twins SPLIT by vector again (the re-searched vector prefers the rule it
  was searched under; the hand-authored regen prefers survivors). The old
  rule on the new table is a SLOG — survivors pacing normal 4.2–4.8 ·
  elite 6.5–6.9 · boss 9.5–12.6 turns (the table was designed for
  casualties; a §93 rollback reverts the table too — the 91f rider).
  Batch dirs `output/box-batches/20260905-{070222…175356}-9c6c60d` (33);
  the reads = the 92a `pacing.csv` per arm + the scratchpad `read-92i.ts`
  (criterion 1 via `alphaStrikeStats` at the scaled threshold; the paired
  comparator); the board = `output/board-runs/92h/board-report.txt`.

- **2026-09-06 §94a — THE λ=0 PAIRED PROBE on the negative arbitration
  ceilings (the §92i ARM docket; box `abox-20260906-123511`, 8 batches
  `20260906-{123606,124640,125307,130751,131827,133119,134423,140729}-77a1ced`,
  ~2.2 h, box destroyed by the driver).** The four 92h arb rows verbatim at
  `--prior-lambda=0` (base n=40 + ext n=80 → n=120, the 88d3-ceiling shape),
  paired same-seed against the 92h λ=0.5 rows (n=120) and the 92h doctrine
  controls (n=40, seeds 1–40) — a PROBE read (WORKLOG §94 kickoff), the
  mixed-HEAD partial-board rule does not bind it; code + config
  byte-identical to 9c6c60d (docs commits only). Read: the scratchpad
  `read-94a.mjs`.
  | row | win λ=0 (n=120) | win λ=0.5 (92h) | doctrine (92h n=40) | ceiling λ=0 − doc (seeds 1–40) | ceiling λ=0.5 − doc (the 92h board) | paired λ=0 vs λ=0.5 (ab/ba · z · Δ, n=120) |
  |---|---|---|---|---|---|---|
  | arb-regen (act 1) | 0.442 | 0.483 | 0.575 | −0.125 | −0.092 | 7/12 · −1.15 · −0.042 |
  | arb-deploy (act 1) | 0.608 | 0.725 | **0.925** | **−0.325** | −0.200 | **6/20 · −2.75 · −0.117** |
  | arb-walk-regen | 0.142 | 0.133 | 0.175 | −0.075 | −0.042 | 6/5 · +0.30 · +0.008 |
  | arb-walk-deploy | 0.300 | 0.350 | 0.600 | **−0.325** | −0.250 | 16/22 · −0.97 · −0.050 |
  **The fold is NOT the cause — it is the one thing helping.** At λ=0 every
  ceiling is as negative or worse than at λ=0.5 (deploy act-1 −0.325 vs
  −0.225 on the same seeds), and removing the fold COSTS the arbitrated arm
  on the deploy shape (act-1 6/20 discordant, z −2.75, −11.7 pt; the walk
  −5 pt (16/22, z −0.97, ns)); on the regen shapes the fold is a null (7/12 · 6/5 —
  the maladapted regen vector has little for the prior to price). The
  doctrine arm's lead (0.925 vs 0.725 act-1 deploy) is the ROLLOUT's, not
  the prior's: under the 40-scale the arbitrated futures mis-price the
  trade-offs by ~20 pt on the vector that ships. Lead suspect for 94g: the
  evaluator's exchange rate (`DP_TAIL_SCALE` 10 — re-pinned mechanically at
  92d with the pool max; the 92d judgment call) → the `--set`-able dial +
  a 5-vs-10 paired read; the pool-relative ordinals
  (`RUN_DEATH_PENALTY` / `RUN_COMPLETION_BONUS` / the cap) are the
  second-tier suspects if 5 does not close it.

- **2026-09-06 §94c — THE PER-ENCOUNTER READ of the 94b table (the six ARM
  walk arms n=120 `--per-encounter --emit-results` at `36776f5`; box
  `abox-20260906-144920`, batches `20260906-{145014,152738,160509,164831,
  172603,180025}-36776f5`, 3.6 h, box destroyed).** The seven moved rows,
  pooled over the six arms (the reader self-checked against the 92h pool):
  | row | kind | n (won) | turns/won ← 92h | burn/turn | cost/turn | cost/inst ← 92h | cap share ← 92h |
  |---|---|---|---|---|---|---|---|
  | adventurer-with-guards (20) | normal | 866 (844) | 4.28 ← 2.40 | 5.11 | 1.50 | 6.3 ← 4.3 | 0.1% ← 0.0% |
  | elementalTrio (21) | normal | 394 (386) | 3.29 ← 2.02 | 6.70 | 1.85 | 6.0 ← 3.6 | 1.6% ← 0.2% |
  | infernalColumn (21) | normal | 82 (65) | 3.65 ← 2.57 | 5.71 | 3.52 | 12.4 ← 11.9 | 0.0% ← 0.4% |
  | miscreants (24) | normal | 107 (97) | 3.23 ← 2.06 | 8.86 | 3.41 | 10.7 ← 8.0 | 0.9% ← 0.0% |
  | ronin-vs-mages (16) | normal | 480 (457) | 3.81 ← 3.24 | 4.69 | 3.17 | 12.1 ← 9.1 | 0.1% ← 0.1% |
  | darkMagicPosse (18) | elite | 117 (78) | 4.15 ← 4.19 | 3.82 | 4.77 | 20.6 ← 20.2 | 6.7% ← 4.9% |
  | plagueSpreaders (22) | elite | 104 (84) | 4.05 ← 2.56 | 5.75 | 5.25 | 20.7 ← 20.6 | 13.2% ← 16.6% |
  Kind means: normal 3.37 (2.82) · elite 4.53 (4.19) · boss 5.62 (5.66)
  turns per won instance; cost/instance normal 6.4 (5.5) · elite 17.0
  (17.1) · boss 16.7 (17.6); cap share 0.6 / 3.1 / 0.9%. **The burn per
  turn saturates at the player's kill throughput (~5–7 booked power a
  turn from a 6-card hand), not at the wave's fielded power** — the
  desk model overshot on the tougher held rows (a ×1.2 guard wave burns
  5.1, not 7). Both elites in band (HOLD); five normals breach the
  pre-signed rule (turns and/or cost/instance > 1.5 × 6.4): the rule's
  trims 20 → 14 · 21 → 19 · 21 → 17 · 24 → 22 · 16 → 13, or the override
  alternative (lift the burn per kill, keep the pools) — the user's
  call (WORKLOG §94c); the config does not freeze until the re-read.
  **Disposition (user-signed 2026-09-06): the rule's trims**, landed as
  the five-line config commit; the re-read = the same six arms
  (`94c-reread.queue`) → its own entry below.
- **2026-09-07 §94c RE-READ — the five trims measured + ⛔ THE FREEZE
  (the six ARM walk arms n=120 `--per-encounter --emit-results` at
  `d9675b6`; box `abox-20260906-231259`, batches `20260906-{231342,234713}
  -d9675b6` + `20260907-{002255,010228,013812,020743}-d9675b6`, 3.4 h, box
  destroyed).** The seven rows pooled over six arms (the reader self-checked
  against the 94c pool):
  | row | pool | turns/won ← 94c | burn/turn | cost/turn | cost/inst ← 94c | cap share |
  |---|---|---|---|---|---|---|
  | adventurer-with-guards | 14 | 2.49 ← 4.28 | 5.84 | 2.38 | 5.9 ← 6.3 | 0.0% |
  | elementalTrio | 19 | 3.23 ← 3.29 | 6.67 | 1.93 | 6.2 ← 6.0 | 1.7% |
  | infernalColumn | 17 | 3.22 ← 3.65 | 5.81 | 3.29 | 10.6 ← 12.4 | 0.7% |
  | miscreants | 22 | 3.09 ← 3.23 | 8.83 | 3.33 | 10.2 ← 10.7 | 1.4% |
  | ronin-vs-mages | 13 | 3.32 ← 3.81 | 4.74 | 3.21 | 10.6 ← 12.1 | 0.2% |
  | darkMagicPosse | 18 | 4.32 ← 4.15 | 4.12 | 4.58 | 19.6 ← 20.6 | 5.1% |
  | plagueSpreaders | 22 | 3.91 ← 4.05 | 5.73 | 5.29 | 20.9 ← 20.7 | 12.4% |
  Kind means: normal **2.98** (3.37) · elite 4.53 (4.53) · boss 5.61
  (5.62) turns per won instance; cost/instance normal 6.2 (6.4) · elite
  16.8 (17.0) · boss 17.0 (16.7); cap share 0.6 / 2.7 / 0.8%. The noise
  scale off the untouched elites (4.15 → 4.32, 4.05 → 3.91): ±0.15 turns
  at n≈100 — the three hair-width band breaches sit inside it. **Turns:
  every row HOLDS; the normal mean lands on the 3.0 target.** **Cost: the
  three deep-end rows (column 10.6 · miscreants 10.2 · ronin 10.6) stay
  over the 1.5× line (9.3)** — a pre-94b property (92h: 11.9 / 8.0 / 9.1
  vs 8.3) carried by their cost/TURN (3.2–3.3 vs the normal mean 2.1),
  which the pool lever cannot close. ⛔ **FROZEN at `d9675b6`
  (user-signed 2026-09-07)**; the cost residual = a §94 sheet flag + TODO
  (WORKLOG §"94c — the re-read + the freeze").
- **2026-09-07 §94g-2 — the DP_TAIL_SCALE 5-vs-10 paired read: NULL BY
  CONSTRUCTION (eight batches at `d9675b6`; box `abox-20260907-023636`,
  batches `20260907-{023733,024600,025839,031523}-d9675b6` (dp=5) +
  `20260907-{034025,034853,040138,041819}-d9675b6` (the same-HEAD dp=10
  controls), 2.1 h, box destroyed).** dp=5 vs dp=10, n=120 per row: act-1
  deploy 0/0 discordant · walk deploy 0/0 discordant · Δ 0.000 · the
  artifacts byte-identical (summary sha256 `ed3c0c07` / `4e14002e` on
  both sides). **The DP tail is 0.000 on every node-choice row of every
  board since 70e** (88d 852 rows · 88d3 861 · 92h 856 + 1382 · 94g 284 +
  428 — zero nonzero): the CLI never hands the arbitration the vector's
  weights, so the tail prices with the default vector's all-zero path
  weights (WORKLOG §94g-2). Re-graded, not re-signed: the 92d exchange-rate
  re-pin and the 92i/94a exchange-rate hypothesis concerned a constant
  multiplying zero; every signed ARM read stands as the measurement of the
  tail-less arm. The override count (the doctrine nominee overridden on
  4–5 % of node choices; portBuy 93–99 %, rewardDaemon 22–31 %,
  eventChoice 21–26 %, preTurn packets 13–15 %) bounds the tail's lever
  and moves the ceilings' suspect to the high-override sites. Informational
  cross-config column (92h doctrine n=40): ceiling dp5 − doc −0.350 act-1 ·
  −0.375 walk. ⛔ the ARM disposition re-posed (delete vs wire; WORKLOG).
- **2026-09-07 §94g-3 — the DP tail WIRED and read, then DELETED
  (four batches at `565bff1`; box `abox-20260907-135049`, batches
  `20260907-{135136,141246}-565bff1` act-1 + `20260907-{140005,142726}
  -565bff1` walk, 1.0 h, box destroyed; the tail-off baseline = the
  94g-2 dp=10 rows at `d9675b6`, byte-identical to the wiring HEAD at
  `dpTailScale=0`).** Paired by seed, n=120 per row: act-1 deploy 0.617
  vs 0.625 (9/10, z −0.23, Δ −0.008 — null) · **walk deploy 0.175 vs
  0.275 (10/22, z −2.12, Δ −0.100 — the wired tail HURTS)**. Node choice
  overridden 15–16 % with the tail on vs 5 % off, into battle / elite
  nodes (55 + 13 of 93 walk overrides) on ~11-point tail gaps with ~1
  point of rollout support (tail-off overrides: ~8-point rollout gaps).
  The mechanism: the 70e composition prices the road beyond the entered
  node in DP currency and the entered node in pool HP — the two disagree
  on what a rest or a port is worth (gotcha #132). ⛔ **DELETED
  (user-signed)**: the ARM is byte-identical in outcome to `d9675b6`
  (perf-oracle: summary + rosters PASS; `decisions.csv` differs only in
  the `tailBonus` column, "0.000" → blank on node-choice rows). The
  cross-config ceiling column (92h doctrine n=40): on −0.375 / −0.500 ·
  off −0.350 / −0.375. The exchange-rate flag is CLOSED (no exchange
  rate exists); the ceilings' suspect stays the high-override sites
  (portBuy 93–99 % · rewardDaemon · eventChoice · preTurn — the 94g-2
  count) → the 94h board read. WORKLOG §"94g-3 — the tail-on read".
- **2026-09-08 §94h — THE SIGNING BOARD at the frozen §94 config
  (`4d3fa22`; the derive box `abox-20260907-153213`, batch
  `20260907-153300-4d3fa22`, 3.0 h; the board box `abox-20260907-183445`,
  26 batches `20260907-{183538 … 233350}-4d3fa22`, 6.9 h; both destroyed
  on drain; the anchors local at `4d3fa22`; staged by the 92h recipe into
  `output/board-runs/94h`, report `94h-report.txt`). Integrity **17/17
  PASS** at HEAD; **0 FAIL / 17 WARN** before the re-pin → **0 FAIL / 8
  WARN** after (the eight = the carried watches below). USER-SIGNED
  2026-09-08 — the sheet amendment `signed-sheet.json` "AMENDED
  2026-09-08".**
  ⭐ **Every band SIGNED at the §94 shape-lock PASSES on both walk arms:**
  | band | regen walk | deploy walk | signed |
  |---|---|---|---|
  | seamPool (0.40–0.45 × 40) | 16.02 | 16.97 | 16–18 |
  | pacing normal | 2.955 | 2.972 | 2.5–3.25 |
  | pacing elite | 4.386 | 4.565 | 4–5 |
  | pacing boss | 5.484 | 5.636 | 5–6.5 |
  The seven §94 rows on the board's ARM walk rows (n=30–296 pooled over
  four arms) reproduce the 94c re-read row for row (2.43 · 3.29 · 3.09 ·
  3.06 · 3.30 · 4.17 · 3.89; kind means 2.96 / 4.47 / 5.58).
  **The re-pins (n=120 pooled; 92h in parentheses):** act-1 wins soldier
  0.408 / 0.625 (0.483 / 0.725) · priest 0.508 / 0.767 (0.542 / 0.775) ·
  gambler 0.392 / 0.692 (0.408 / 0.733) · the forced bosses King 0.483 /
  Queen 0.458 (0.592 / 0.567, order preserved) · banks firer 87.7 /
  shopper 58.0 (89.5 / 61.8) · firer fires 2.73 (2.65) · tx 0.358 / 0.908
  (0.358 / 0.892) · the fire channel 0.125 HELD (0.150). The walk shape:
  regen reach 0.183 · wall 0.727 · win 0.050 (0.250 / 0.467 / 0.133) ·
  deploy reach 0.508 · wall 0.459 · win 0.275 (0.517 / 0.323 / 0.350).
  **The user's three calls:** (1) the WALL band 30–35 HELD as a named
  watch (the bosses unchanged since 92d; the roster arrives weaker under
  casualties because the 94b act-1 openers are real fights); (2) the
  PRIEST parity breach NAMED for Round 7 (+14.2 deploy · +10.0 regen over
  the soldier; 92h +5.0 / +5.9; the gambler +6.7 / −1.6); (3) the cost of
  the pacing targets ACCEPTED — the ARM −8..11 on every act-1 row, the
  deploy walk 0.350 → 0.275, **the fresh derive 57.7 → 42.3 % train
  (held-out 33.3 → 16.7 %, n=6) on identical arguments** — the searched
  ceiling at the §94 config (92c1 42.3 · 92g 57.7 · 94h 42.3).
  **Carried:** the ceilings arb − doctrine −0.142 / −0.175 / −0.075 (in
  band) / −0.200 (92h −0.092 / −0.200 / −0.042 / −0.250) — unchanged by
  the tail's deletion, as a zero term predicts; the suspect = the
  high-override sites (94g-2's count) → Round 7 with the tail redesign ·
  the skill gradient random 0.075 = greedy 0.075 (3/40 each, the check
  reads a tie as INVERTED — noise at n=40; 92h 0.100 < 0.125) · the deploy
  reach hair 0.508 · the regen vector's walk collapse (a doctrine-era
  control). Criterion 1 at the final config: not re-read (the 92i 0.072 at
  the same rule; the 94b/94c rows moved pools, not the rule).
  **Derived artifacts (measured at `4d3fa22`):** prior table **v5**
  (9,372 long-horizon rows off the shadow leg, seeds 1001–1120, walk win
  0.267; the tripwire green) · roster table **v3** (21,221 rows off the
  eight ARM rows, 4.6 MB — the compaction rider stands). Detail: WORKLOG
  §94h · ROADMAP 94h.

- **2026-10-08 §117c — THE ESCALATION SMOKE: six levels paired on the
  seed. A smoke, not the board.** The first measurement of the Escalation
  ladder (Round 8 spec D8; `config/escalation.json`), and of the wave
  lever under the casualty rule. One HEAD (`467cd9f`), a clean tree,
  local. **What ran:** `npm run fuzz -- --count=39 --escalation=<n>` for
  n = 0 to 5, so the two default strategies on seeds 1 to 39 at each
  level, 78 runs a level; every batch above level 0 printed its level as
  read from its runs. **What it can show:** a lever that does nothing or
  goes clearly backwards. **What it cannot:** rank two levels 10% apart,
  say anything about act 2 or a boss, or read a win rate. These two bots
  win 0 of 39 at every level, and 3 of 39 reach act 2 at level 0, so this
  is a read of the first act's opening fights by weak play.

  | level | adds | pure-random: battles · enemy deaths · bits at the end | greedy: the same |
  |---|---|---|---|
  | 0 | | 15.9 · 114.1 · 49.1 | 15.8 · 110.6 · 56.1 |
  | 1 | level budget +10% | 15.2 · 105.8 · 44.3 | 14.9 · 103.4 · 51.8 |
  | 2 | wave +10% | 14.0 · 103.8 · 41.0 | 13.7 · 99.8 · 41.8 |
  | 3 | bits −25% | 14.0 · 103.7 · 31.3 | 13.8 · 99.9 · 32.2 |
  | 4 | level budget +20% in all | 12.6 · 87.0 · 24.0 | 12.3 · 84.7 · 24.4 |
  | 5 | wave +20% in all | 11.2 · 75.7 · 21.1 | 11.1 · 75.6 · 20.6 |

  Paired on the seed, each level against the one under it, by where the
  run ended (won, then sectors cleared, then hop): ended less deep / the
  same / deeper, with a two-sided sign test on the discordant pairs.

  | step | pure-random | greedy |
  |---|---|---|
  | 1 over 0 | 12 / 21 / 6, p 0.238 | 16 / 17 / 6, p 0.052 |
  | 2 over 1 | 14 / 24 / 1, p 0.001 | 17 / 18 / 4, p 0.007 |
  | 3 over 2 | 0 / 39 / 0 | 0 / 38 / 1 |
  | 4 over 3 | 16 / 19 / 4, p 0.012 | 15 / 21 / 3, p 0.008 |
  | 5 over 4 | 14 / 20 / 5, p 0.064 | 13 / 22 / 4, p 0.049 |
  | 5 over 0 | 33 / 5 / 1 | 33 / 5 / 1 |

  **The read.** No level came out easier than the one under it. Every
  step that changes a fight (1, 2, 4, 5) leans harder on both bots, and
  against level 0 the harder count climbs 12, 18, 18, 26, 33 and 16, 22,
  21, 27, 33. **The wave lever is not inverted:** raised with its budget
  and its pool it is the firmest step here (2 over 1), so the worry that
  a bigger wave pays out more enemy morale than it costs does not show
  on these bots. **Level 3 is unread.** The bits lever reached the runs
  (the bits held at the end fall by about a quarter, 41.0 → 31.3 and
  41.8 → 32.2) and changed no outcome, because these two strategies
  hardly spend. A flat row from bots that do not use the lever is not
  evidence that the lever is soft; it needs an arm that shops.
  **Not run to its end: the board's arm.** The arbitrated arm
  (`--strategy=tests/fuzz/fixtures/92c2-winner.json --searcher --audition
  --redraw=level:2 --empower=level:hi --arbitrate --prior-lambda=0.5`,
  24 seeds a level, `--jobs=3`) was estimated at 15 minutes from one
  39-second run that died at hop 6. At 14.5 minutes level 0 had 3 of its
  12 chunks, so it was killed under the twice-the-estimate rule: its
  runs go two acts deep and cost several minutes each. The six seeds
  every level had finished (1 to 6) are a fragment, not a sample:
  reached act 2 at levels 0 to 5 in 5, 5, 3, 4, 3, 0 of 6, and won in 0,
  1, 0, 0, 0, 0. At that pace six levels of 24 seeds are about an hour
  on 18 local cores, so the levels' read on this arm is the box's, with
  §118's board. **Artifacts** (ignored, this machine):
  `tests/fuzz/output/117c-smoke/` holds each level's `summary.csv` and
  `manifest.json`, the fragment's rows, and the script that made the
  tables (`analyze-smoke.mjs`, with its known answers). Detail: WORKLOG
  §117c.

- **2026-10-10 §118b — THE SIGNING BOARD RUN AGAIN: byte-identical to the
  94h archive, the arbitrated rows under the table they were measured
  under.** Round 8's exit asks that Escalation off reproduce the signed
  sheet exactly. **What ran:** the 25 board batches of the 94h cohort's
  own queue (15 rows at n=40, the ten checked rows extended to n=120;
  1,400 runs), on one box (`cpx42`, 8 cores, `--jobs=8`), one HEAD
  (`841e7a3`), a clean tree, 4 h 34 min; the 16 arbitrated batches with
  `--prior-table=tests/fuzz/fixtures/prior-table-v4.json`; and the two
  anchors locally at the same HEAD (80 runs). **The result:** every batch
  is its archive twin's, byte for byte: 25 pairs, 855 files
  (`summary.csv`, `rosters.csv`, and where a row writes them
  `decisions.csv`, `pacing.csv`, `per-encounter.csv`, `alpha-strike.csv`
  and every failure trace), and both anchors' `summary.csv` and
  `rosters.csv`. The comparison leaves out the four files that record a
  run and not its result (`manifest.json`, `timings.csv`, `batch.log`,
  `args`); it checks the new manifests (clean, one HEAD, the table named
  on the arbitrated batches and on no other); and it passes its own check
  first: the archive against itself, one changed byte seen, one missing
  file seen. **What it shows:** the game, the run layer, the arm and the
  harness at `841e7a3` are those of `4d3fa22` on these runs. **What it
  does not:** the sheet's numbers under the table that ships. The
  committed table (v5) was built from the 94h board's own shadow leg and
  landed with the signing, so the sheet's eight arbitrated rows have
  never been measured under it; three seeds of `arb-deploy` under v5
  differ from the archive in port purchases, bits and ticks (the §118
  kickoff's audit). The first board read of the arm as it ships is the
  ladder cohort's level 0 (118e). `--report` was not run on these
  batches: it holds a batch's argv to its instrument's arm and refuses
  the flag. **Artifacts** (ignored, this machine):
  `output/box-batches/20261010-*-841e7a3/`, `118b-drive.log` and
  `118b-reproduction.queue` beside them, and `scratch/118b-reproduction/`
  (the queue's maker, `compare.mjs`, `result.txt`). Detail: WORKLOG "The
  §118 kickoff", §118b.

- **2026-10-10 §118e — THE ESCALATION LADDER ON THE BOARD'S ARM: four
  steps read harder and are told apart; level 3, the bits cut, is not.**
  The first board-arm read of the ladder (`config/escalation.json`, its
  numbers placeholders), and at level 0 the first read of the arm as it
  ships: the committed prior table (v5) and the three events rewritten.
  **What ran:** levels 0 to 5 on `arb-deploy` (act 1, `--hops=11`) and
  `arb-walk-deploy` (two acts), soldier, seeds 1 to 120, each a batch of
  40 and one of 80; 24 batches, one box (`cpx42`, `--jobs=8`), one HEAD
  (`987b0cb`), a clean tree, 5 h 57 min. Level 0 names no level. Pooled by
  each batch's own manifest (12 cells of 120 seeds), then read by the
  smoke's script, which first reproduced its 2026-10-08 table from its
  own data.

  | level | adds | act 1: won · bought · bits at the end | two acts: won · reached act 2 · bought · bits at the end |
  |---|---|---|---|
  | 0 | | 83 · 1.67 · 69.8 | 26 · 83 · 3.52 · 129.4 |
  | 1 | level budget +10% | 72 · 1.67 · 63.3 | 19 · 72 · 3.30 · 102.6 |
  | 2 | wave +10% | 51 · 1.64 · 54.8 | 13 · 51 · 2.76 · 77.4 |
  | 3 | bits −25% | 55 · 1.34 · 42.6 | 12 · 55 · 2.49 · 64.1 |
  | 4 | level budget +20% in all | 32 · 1.29 · 34.3 | 2 · 32 · 1.84 · 39.9 |
  | 5 | wave +20% in all | 17 · 1.14 · 31.5 | 2 · 17 · 1.46 · 37.4 |

  Won is of 120; bought is port purchases a run. The two rows' counts
  agree where they must: at every level as many seeds reach act 2 as win
  the act-1 row (the counts were compared, not the seeds one by one).
  Paired on the seed, each level against the one under it, by where the
  run ended (won, then sectors cleared, then hop): ended less deep / the
  same / deeper, two-sided sign test on the discordant pairs.

  | step | act 1 | two acts |
  |---|---|---|
  | 1 over 0 | 22 / 89 / 9, p 0.029 | 45 / 52 / 23, p 0.010 |
  | 2 over 1 | 44 / 65 / 11, p < 0.001 | 60 / 41 / 19, p < 0.001 |
  | 3 over 2 | 5 / 106 / 9, p 0.424 | 10 / 95 / 15, p 0.424 |
  | 4 over 3 | 40 / 65 / 15, p 0.001 | 51 / 53 / 16, p < 0.001 |
  | 5 over 4 | 43 / 63 / 14, p < 0.001 | 45 / 61 / 14, p < 0.001 |
  | 5 over 0 | 83 / 36 / 1 | 96 / 23 / 1 |

  **The read, by the criterion signed at the §118 kickoff.** Steps 1, 2,
  4 and 5 read harder on both rows and each is told apart on both; the
  spec's worry that a 10% step would drown at this size did not come
  true. **Step 3 is a finding:** more seeds end deeper than less deep on
  both rows, and neither is told apart from no change. The lever reached
  the arm, so this is not the smoke's unread row: purchases fall (1.64 →
  1.34 and 2.76 → 2.49 a run) and so does the bank, and the outcomes do
  not follow. On this arm a quarter fewer bits buys fewer things and
  costs no depth. Whether that is the arm (a port buy worth little to it
  at the margin) or the game is not something these rows can say.
  **Level 0 against the sheet** (`balance:board --report
  --only=arb-deploy,arb-walk-deploy`, a partial board and never a
  signing; integrity PASS): act 1's four references in band (win 0.692,
  bank 69.8, transactions 0.867, fires 2.95); the walk's seam 17.4, the
  three pacing targets and terminal reach 0.483 in band; **two WARN**,
  the boss wall 0.552 against 30–35 (0.459 at the signing, a named
  watch) and the walk's win 0.217 against 26–35 (0.275 at the signing).
  Both moved about one standard error of a difference at this size, and
  the tree differs from the signing's by the table and the events'
  stream; a re-pin is the user's call and needs a full board.
  **Artifacts** (ignored, this machine):
  `output/box-batches/20261010-*-987b0cb/`, `118e-drive.log` and
  `118e-ladder.queue` beside them, `output/board-runs/118e-L0/`, and
  `scratch/118e-ladder/` (the queue's maker, `pool.mjs`, `spend.mjs`,
  the twelve pooled cells, `result.txt`, `level0-report.txt`). Detail:
  WORKLOG §118e.
- **2026-10-28 — each dodgeable weapon's hit rate in play, under hit or
  miss** (§136's close; the input to §137's conversion, which deletes the
  roll). At `d11299b6`, the frozen config, default run config, seeds
  1000–1039 on `greedy` (609 battles) and `pure-random` (581).
  `scratch/136/hitrate.ts` wraps `World.applyDamage` and `missStrike`,
  observing only, and counts each evadable strike by its attacker's
  archetype and the strike's base accuracy. Its checks: the misses it
  counts equal the bus's `unit:missed` (21,898 and 20,899), and with
  `CONTROL=1` (hit chance floor = cap = 0.5, 4 seeds) the rows over 600
  strikes read 49.9 to 51.4 % (the ronin's 103 strikes, 43.7 %, within
  two standard errors). Pooled over both bots, ± two standard errors:

  | unit · weapon | accuracy | strikes | hit rate |
  |---|---|---|---|
  | rogue · gambit | 0.85 | 1,158 | 77.4 % ± 2.5 |
  | luminant · light ray | 0.70 | 76 | 71.1 % ± 10.4 |
  | archer · bow | 0.70 | 18,038 | 67.1 % ± 0.7 |
  | adventurer · whip | 0.70 | 706 | 62.2 % ± 3.7 |
  | reaver · cleaver | 0.65 | 652 | 56.6 % ± 3.9 |
  | ronin · katana | 0.60 | 2,557 | 55.8 % ± 2.0 |
  | prodigy · sword | 0.60 | 153 | 53.6 % ± 8.1 |
  | mercenary · sword | 0.60 | 27,306 | 51.9 % ± 0.6 |
  | ghoul · claw | 0.60 | 2,534 | 42.8 % ± 2.0 |
  | halberdier · halberd | 0.55 | 230 | 41.7 % ± 6.5 |
  | officer · cane | 0.35 | 219 | 40.2 % ± 6.6 |
  | gunslinger · pistol | 0.35 | 2,098 | 29.7 % ± 2.0 |
  | bandit · club | 0.40 | 26,049 | 28.9 % ± 0.6 |

  Over every strike, 47.7 %. The rate folds in the attacker's precision
  against its targets' evasion, its levels and the tiles, so it sits off
  the weapon's accuracy either way (the club 0.40 → 28.9 %, the cane 0.35
  → 40.2 %). The rows under about 250 strikes are wide; §137 re-measures
  them. Outputs (ignored, this machine): `scratch/136/out/`. Detail:
  WORKLOG §136, "The trial rolled back, and the re-cut".
- **2026-10-28 — each dodgeable weapon's hit rate in play, re-measured at
  400 seeds a bot** (137a; the input to 137c's conversion, which deletes
  the roll). At `a042bf2c`, the frozen config, default run config, seeds
  1000–1399 on `greedy` (6,119 battles, 347 s) and `pure-random` (6,072,
  505 s), run one at a time on this machine. The same probe as the entry
  above, `scratch/136/hitrate.ts`, unchanged; its seeds include that
  entry's 40. Its checks: the misses it counts equal the bus's
  `unit:missed` (208,128 and 206,865), and `CONTROL=1` on 4 seeds reads
  the rows over 600 strikes at 49.9 to 51.4 %, the same reading as
  before. Pooled by `scratch/137a/pool.mjs`, which reproduces the entry
  above from its outputs within 0.1 point. Pooled over both bots, ± two
  standard errors:

  | unit · weapon | accuracy | strikes | hit rate |
  |---|---|---|---|
  | rogue · gambit | 0.85 | 13,353 | 81.1 % ± 0.7 |
  | luminant · light ray | 0.70 | 632 | 69.6 % ± 3.7 |
  | archer · bow | 0.70 | 182,155 | 68.4 % ± 0.2 |
  | adventurer · whip | 0.70 | 8,852 | 64.6 % ± 1.0 |
  | reaver · cleaver | 0.65 | 4,963 | 59.7 % ± 1.4 |
  | ronin · katana | 0.60 | 24,000 | 54.7 % ± 0.6 |
  | prodigy · sword | 0.60 | 190 | 53.7 % ± 7.2 |
  | mercenary · sword | 0.60 | 282,149 | 52.4 % ± 0.2 |
  | halberdier · halberd | 0.55 | 3,103 | 50.0 % ± 1.8 |
  | ghoul · claw | 0.60 | 24,782 | 44.0 % ± 0.6 |
  | bandit · club | 0.40 | 251,267 | 29.3 % ± 0.2 |
  | gunslinger · pistol | 0.35 | 11,202 | 29.2 % ± 0.9 |
  | officer · cane | 0.35 | 4,151 | 24.0 % ± 1.3 |

  Over every strike, 48.82 %. Three rows moved outside the old entry's
  intervals: the officer (40.2 % on 219 strikes to 24.0 %), the
  halberdier (41.7 % to 50.0 %) and the rogue (77.4 % to 81.1 %). The
  prodigy, a legendary, stays thin at 190 strikes; by the cut, a thin row
  is not measured further. Outputs (ignored, this machine):
  `scratch/137a/out/`. Detail: WORKLOG §137, 137a.
- **2026-10-29 — each converted unit's damage a swing in play, before
  and after every strike landed** (§139's kickoff). At `a042bf2c` (the
  frozen config under hit or miss, 137a's commit) and `7bd65732` (137c's
  conversion), default run config, seeds 1000–1199 on `greedy` and
  `pure-random`, one run at a time on this machine (about 4 minutes
  each). `scratch/139/swing.ts` runs unchanged on both trees: it wraps
  `World.applyDamage`, observing only, and for each call by one of the
  thirteen converted units (each carries one damage ability; a status
  tick does not come through it) adds the `unit:attacked` damage emitted
  inside the call, so a miss counts 0 on the old tree; it keeps the
  attacker's side, its crits and the target's defense. Its check: the
  calls with no `unit:attacked` equal the bus's `unit:missed` on the old
  tree (105,083 and 104,250) and are 0 at `7bd65732`. Pooled over both
  bots by `scratch/139/compare.mjs`; the rows with at least 1,000 swings
  on both trees (neutral is the camps' wild units):

  | unit · side | old: swings · hit · damage a swing · target's defense | converted: swings · damage a swing · target's defense | change |
  |---|---|---|---|
  | rogue · enemy | 4,286 · 0.802 · 3.74 · 5.00 | 3,603 · 5.44 · 2.30 | +46 % |
  | rogue · player | 2,988 · 0.808 · 3.87 · 4.61 | 2,418 · 5.69 · 2.06 | +47 % |
  | archer · enemy | 20,727 · 0.688 · 6.06 · 4.38 | 17,355 · 7.11 · 2.08 | +17 % |
  | archer · player | 70,708 · 0.687 · 5.97 · 4.29 | 58,821 · 7.15 · 1.91 | +20 % |
  | adventurer · player | 3,106 · 0.643 · 5.57 · 4.69 | 3,272 · 6.56 · 2.03 | +18 % |
  | reaver · enemy | 1,119 · 0.567 · 6.81 · 4.71 | 1,412 · 7.77 · 2.27 | +14 % |
  | reaver · player | 1,929 · 0.589 · 7.38 · 4.52 | 1,777 · 7.90 · 2.05 | +7 % |
  | ronin · enemy | 8,940 · 0.549 · 8.47 · 4.42 | 7,916 · 9.00 · 2.14 | +6 % |
  | ronin · player | 2,695 · 0.553 · 8.85 · 4.55 | 2,353 · 8.61 · 1.99 | −3 % |
  | mercenary · enemy | 22,839 · 0.514 · 5.08 · 4.59 | 20,171 · 5.61 · 2.23 | +10 % |
  | mercenary · player | 118,646 · 0.528 · 5.32 · 4.34 | 104,183 · 5.83 · 1.95 | +10 % |
  | ghoul · enemy | 4,572 · 0.503 · 1.12 · 4.96 | 3,354 · 1.35 · 2.13 | +21 % |
  | ghoul · neutral | 3,510 · 0.327 · 0.62 · 4.38 | 2,855 · 1.06 · 1.92 | +71 % |
  | ghoul · player | 6,129 · 0.509 · 0.94 · 4.38 | 4,454 · 1.16 · 1.96 | +24 % |
  | officer · player | 2,001 · 0.249 · 0.95 · 4.45 | 2,307 · 1.09 · 1.93 | +15 % |
  | gunslinger · player | 5,006 · 0.300 · 2.15 · 4.36 | 5,598 · 1.76 · 1.97 | −18 % |
  | bandit · enemy | 124,600 · 0.297 · 1.42 · 4.61 | 101,364 · 1.07 · 2.19 | −25 % |
  | bandit · neutral | 1,884 · 0.347 · 1.56 · 3.89 | 3,307 · 1.11 · 1.81 | −29 % |
  | bandit · player | 2,118 · 0.312 · 1.63 · 4.64 | 1,784 · 1.16 · 2.06 | −29 % |

  The thinner rows read the same way: the adventurer as an enemy +17 %
  (1,343 and 843 swings), the luminant +18 % (326 and 256), the
  halberdier as the player's 0 % (1,589 and 882); the prodigy, the
  officer's and the gunslinger's enemy rows and the halberdier's hold
  under 170 swings. Over every converted swing, 4.12 a swing before and
  4.54 after (+10 %), and 66.5 swings a battle before and 52.8 after, so
  battles end sooner. **The read:** 15 of the 19 rows sit outside ±10 %,
  by the attacker's old hit rate. A swing averaged `h·(raw − d)` under the
  roll; 137c set the strike to about `h·raw` and every target's defense to
  `0.488·d`, so a swing now pays the pooled rate's share of the defense it
  meets, not its attacker's. Above the pooled rate a unit pays less
  defense than before (the rogue paid about 3.9 of the 4.8 it met, now
  about 2.2), below it more (the bandit paid about 1.4 of 4.6, now 2.2, so its
  strike of 2 sits on the floor of 1). The floor moved too: a swing now
  deals at least 1 where a hit did, so the units whose strikes sit on it
  (the ghoul, the officer) rose by about the inverse of their old rate.
  137c's check compared each base strike with the old mean before
  defense, which this term does not reach. Outputs (ignored, this
  machine): `scratch/139/out/`. Detail: WORKLOG §139, the kickoff.
- **2026-10-29 — the swing read on 139b's moves** (the entry above's
  probe, seeds and bots, on 139b's config: the rogue's, the adventurer's
  and the ghoul's strength, the luminant's and the archer's ranged a point
  down, the bandit's strength and the gunslinger's ranged a point up).
  Each unit pooled over its sides and both bots; the old tree, 137c's
  conversion (rule C) and the moves:

  | unit | old: damage a swing | rule C | moved | rule C's change | the moves' change |
  |---|---|---|---|---|---|
  | rogue | 3.79 | 5.54 | 4.25 | +46.1 % | +12.0 % |
  | archer | 5.98 | 7.13 | 5.99 | +19.2 % | +0.2 % |
  | adventurer | 5.86 | 6.77 | 5.68 | +15.6 % | −3.0 % |
  | reaver | 7.17 | 7.84 | 7.87 | +9.3 % | +9.8 % |
  | mercenary | 5.28 | 5.79 | 5.78 | +9.7 % | +9.5 % |
  | ronin | 8.56 | 8.91 | 8.84 | +4.2 % | +3.4 % |
  | ghoul | 0.92 | 1.19 | 1.02 | +30.3 % | +11.7 % |
  | officer | 0.96 | 1.09 | 1.06 | +13.9 % | +11.1 % |
  | gunslinger | 2.15 | 1.76 | 2.38 | −17.9 % | +10.9 % |
  | bandit | 1.43 | 1.07 | 1.29 | −25.0 % | −9.6 % |

  Rows of at least 1,000 swings on every tree. Under it: the halberdier
  +1.6 % (910 swings moved), the luminant −4.5 % (247), the prodigy
  −17.6 % (87). **By the bar signed at the kickoff** (within ±10 %, or at
  the nearer whole point with no base strike under 1): the rogue's next
  point down is about −21 % (predicted from its crit share, not run), the ghoul's and the officer's would be a
  strike of 0, and the gunslinger's other point is the −17.9 %; the
  prodigy is too thin to place and keeps rule C's numbers. Over every
  converted swing, 4.12 old, 4.54 rule C, 4.31 moved (+4.6 %); swings a
  battle 66.5, 52.8 and 56.4. Outputs (ignored, this machine):
  `scratch/139/out/d1-*.txt`; the pooled table by
  `scratch/139/compare.mjs 1000 old d1 --pool`. Detail: WORKLOG §139, 139b.
- **2026-10-29 — the board on three trees** (§139c). §118e's two rows,
  `arb-deploy` (act 1, `--hops=11`) and `arb-walk-deploy` (two acts,
  `--per-encounter`), the arm as it ships, soldier, level 0, seeds 1 to
  120 in two stages (40 and 80), at the old game (`a042bf2c`), rule C
  (`ca97b9fc`, the commit before 139b) and 139b's moves (`e6fdd8c2`):
  three `box-drive.sh` cohorts on `cpx42`, 3 h 32 min of box, every
  batch exit 0 and its manifest's head its cohort's. §118e's level 0
  (`987b0cb`) beside. Each tree's runs won, and the port buys a run:

  | tree | act 1: won | buys | two acts: won | reached act 2 | buys |
  |---|---|---|---|---|---|
  | §118e level 0 | 83 | 1.67 | 26 | 83 | 3.52 |
  | old game | 83 | 1.67 | 24 | 83 | 3.56 |
  | rule C | 83 | 1.54 | 47 | 83 | 3.38 |
  | 139b's moves | 80 | 1.55 | 52 | 80 | 3.34 |

  Paired on the seed by depth (won, then sectors cleared, then the final
  hop): seeds that ended less deep / the same / deeper, the two-sided
  exact sign test, and the change in wins against the bar signed at the
  kickoff (within one Escalation step of the old game: 11 of 120 on act
  1, 7 on two acts):

  | pair | act 1 | wins | two acts | wins |
  |---|---|---|---|---|
  | moves vs old | 20 / 80 / 20, p 1.000 | −3, inside | 26 / 41 / 53, p 0.003 | **+28, outside** |
  | rule C vs old | 18 / 84 / 18, p 1.000 | 0, inside | 28 / 44 / 48, p 0.029 | **+23, outside** |
  | moves vs rule C | 13 / 97 / 10, p 0.678 | −3 | 25 / 72 / 23, p 0.885 | +5 |
  | old vs §118e level 0 | 1 / 118 / 1, p 1.000 | 0 | 7 / 111 / 2, p 0.180 | −2 |

  The control: rule C is told apart from the old game on two acts, so
  the board sees a miss of its size there, and 139b's moves are not told
  apart from rule C on either row. Rule C and the moves carry 137c's bot
  vector (the deploy vector's precision and evasion weights dropped) and
  the old game the old one, so their rows against the old game carry
  that change too; the moves against rule C are free of it.

  Each encounter's pool damage taken per instance on the two-act row
  (instances in brackets), old / rule C / moves, and the moves' change:

  | encounter | act, kind | old | rule C | moves | moves' change |
  |---|---|---|---|---|---|
  | bandit-king | 1, boss | 16.0 (61) | 15.5 (60) | 15.0 (57) | −6 % |
  | banditQueen | 1, boss | 20.9 (49) | 22.3 (51) | 22.2 (53) | +6 % |
  | brigand-champions | 1, elite | 14.8 (26) | 11.3 (27) | 10.6 (26) | −28 % |
  | warband-vanguard | 1, elite | 12.4 (35) | 14.0 (33) | 12.3 (37) | −1 % |
  | brigands | 1, normal | 7.3 (55) | 6.0 (56) | 5.5 (58) | −25 % |
  | deserters | 1, normal | 4.7 (56) | 1.8 (57) | 2.8 (58) | −41 % |
  | highwaymen | 1, normal | 4.3 (66) | 1.5 (68) | 2.4 (65) | −46 % |
  | ronin-vs-mages | 1, normal | 10.3 (80) | 16.5 (76) | 16.3 (76) | +59 % |
  | adventurer-with-guards | 1 and 2, normal | 6.1 (134) | 5.3 (134) | 5.2 (134) | −15 % |
  | artillery | 1 and 2, normal | 5.4 (115) | 4.2 (109) | 4.8 (113) | −11 % |
  | generalissimo | 2, boss | 20.8 (29) | 16.7 (32) | 15.0 (32) | −28 % |
  | witch-hunt | 2, boss | 19.3 (28) | 13.9 (35) | 14.2 (33) | −27 % |
  | darkMagicPosse | 2, elite | 22.4 (27) | 13.7 (28) | 13.9 (24) | −38 % |
  | plagueSpreaders | 2, elite | 22.5 (17) | 16.6 (18) | 16.2 (20) | −28 % |
  | elementalTrio | 2, normal | 6.3 (94) | 6.0 (86) | 6.0 (85) | −5 % |
  | infernalColumn | 2, normal | 10.2 (19) | 10.6 (14) | 10.2 (19) | 0 % |
  | miscreants | 2, normal | 9.3 (18) | 11.0 (21) | 8.9 (21) | −5 % |
  | plagueDoctors | 2, normal | 10.1 (71) | 9.0 (72) | 9.3 (71) | −8 % |
  | plagueVictims | 2, normal | 0.5 (72) | 0.6 (65) | 0.8 (69) | +50 % |

  The board writes each encounter's means only, so the bar's two
  standard errors cannot be read from these files. The rosters' mix on
  the two-act row hardly moves: archers and mercenaries are 78.6 to 79.7 %
  of the slots on every tree, and no other archetype moves by more than
  1.1 points (the healer 2.9 to 4.0 %, the rogue 0.6 to 1.3 %, the
  gunslinger 1.4 to 0.8 %).

  **Against the sheet** (`balance:board --report
  --only=arb-deploy,arb-walk-deploy` on each pooled tree, a partial board
  and never a signing; integrity PASS, 0 FAIL on each): the old game
  WARNs on the two the level 0 did, the boss wall 0.579 against 30–35 and
  the walk's win 0.200 against 26–35. Rule C has 5 WARN: the boss wall
  0.299, the win 0.392, reach 0.558 against 40–50, the seam 18.1 against
  16–18, act 1's bank 75.0 against 43–73. The moves have 4: the boss wall
  0.200, the win 0.433, reach 0.542, act 1's bank 73.7. The deep boss's
  wall goes from above its band on the old game to below it on the
  moves. **Artifacts** (ignored, this machine):
  `output/box-batches/20261029-*`, the pooled trees and their reports in
  `output/board-runs/139c-{old,C,D}/`, `scratch/139/board-drive.log`,
  and the read by `scratch/139/board.mjs` (its self-checks: the pairing
  and the sign test on known answers, and §118e's level 0 recovered from
  its archive). Detail: WORKLOG §139, 139c.
- **2026-10-29 — the old game with 137c's bot vector** (§139e). The
  two-act row as above (seeds 1 to 120, 40 and 80) at `a042bf2c`, with
  the strategy file carried to the box (`--carry`): the old tree's
  `92c2-winner.json` with its precision and evasion weights at 0 (sha256
  `4ecb8421`; its `total` term still sums the two stats, which only code
  at the old commit could drop). One cohort on `cpx42`, 53 min of box,
  both batches exit 0, each holding the carried bytes.

  | tree | two acts: won | reached act 2 | reach | wall |
  |---|---|---|---|---|
  | old game | 24 | 83 | 0.475 | 0.579 |
  | old game, 137c's vector | 20 | 82 | 0.450 | 0.630 |
  | rule C | 47 | 83 | 0.558 | 0.299 |
  | 139b's moves | 52 | 80 | 0.542 | 0.200 |

  Paired on the seed as above: against the old game 26 / 75 / 19, p
  0.371, wins −4; against rule C 55 / 40 / 25, p 0.001, −27; against the
  moves 57 / 36 / 27, p 0.001, −32. The vector does not carry the
  crossing: the old game with it stays with the old game, and the
  conversion's trees stay apart from both. Its encounters track the old
  game's (the highwaymen 0 %, the deserters +1 %, the ronin and the mages
  +1 %, act 2's bosses −12 % and −7 %). `--report` refuses the cohort
  (its strategy is not the instrument's arm), so reach and wall come
  from the board's own `computeMetrics`, which reads the three 139c trees
  as their reports did. **Artifacts** (ignored, this machine):
  `output/box-batches/20261029-21*-a042bf2c/`,
  `output/board-runs/139e-V/`, `scratch/139/vector-drive.log`,
  `vector.queue`, and the read by `scratch/139/vector.mjs` and
  `wall.ts`. Detail: WORKLOG §139, 139e.
- **2026-11-02 — the board on three acts** (§146b). The board's 17
  rows at `d4b2af3a` on the walk The Periphery → The Start → The Deep
  End, act 1 the first: the ten ARM rows at seeds 1 to 120 in two
  stages (40 and 80), the five doctrine controls at 1 to 40, the anchors
  at 1 to 40 run locally. 25 batches on one `cpx42` in 5 h 54 min, every
  batch exit 0. `balance:board --report`: integrity PASS on all 17
  (head `d4b2af3a`), 0 FAIL, 25 WARN; every band on the sheet is
  reference-grade, so nothing gates.

  | row | won | the sheet's band |
  |---|---|---|
  | arb-regen | 73 / 120, 0.608 | 0.33–0.49 |
  | arb-deploy | 99 / 120, 0.825 | 0.55–0.70 |
  | arb-priest-regen | 79 / 120, 0.658 | 0.43–0.59 |
  | arb-priest-deploy | 106 / 120, 0.883 | 0.69–0.85 |
  | arb-gambler-regen | 69 / 120, 0.575 | 0.31–0.47 |
  | arb-gambler-deploy | 104 / 120, 0.867 | 0.61–0.77 |
  | wall-king (act 1) | 88 / 120, 0.733 | 0.38–0.58 |
  | wall-queen (`--act=3`) | 31 / 120, 0.258 | 0.36–0.56 |
  | arb-walk-regen | 11 / 120, 0.092 | 0.26–0.35 |
  | arb-walk-deploy | 44 / 120, 0.367 | 0.26–0.35 |
  | regen · deploy · fire-ablated | 29 · 38 · 29 of 40 | — |
  | walk-regen · walk-deploy | 7 · 29 of 40 | — |
  | anchor-random · anchor-greedy | 11 · 11 of 40 | — |

  Each act on the walk rows, reach and boss wall, and the pool crossing
  into the next act (runs crossing in brackets):

  | row | act 1 | act 2 | act 3 | seams 1→2, 2→3 |
  |---|---|---|---|---|
  | arb-walk-regen | 0.833, 0.270 | 0.392, 0.553 | 0.125, 0.267 | 21.04 (73), 14.52 (21) |
  | arb-walk-deploy | 0.967, 0.147 | 0.708, 0.247 | 0.483, 0.241 | 23.80 (99), 17.42 (64) |
  | walk-regen | 0.900, 0.194 | 0.500, 0.300 | 0.225, 0.222 | 18.79 (29), 11.79 (14) |
  | walk-deploy | 0.975, 0.026 | 0.900, 0.111 | 0.775, 0.065 | 23.97 (38), 22.50 (32) |

  The rest of the drift table: banks 102.8 against 72.7–102.7 (firer)
  and 74.5 against 43–73 (shopper); fires 2.46 and 2.68, transactions
  0.317 and 0.875, all four in band; turns per won instance on the walk
  rows, all acts pooled, normal 2.83 and 2.86 (band 2.50–3.25), elite 3.80
  and 3.94 (4.00–5.00), boss 4.96 and 5.38 (5.00–6.50); the fire channel
  0.000 (regen 29, fire-ablated 29); the ceilings −0.117, −0.125, −0.083
  and −0.358. The ceiling subtracts the control's 40 runs from the ARM
  row's 120, though its source line says "paired same-seed"; on seeds 1
  to 40 alone the four read −0.125, −0.100, −0.100 and −0.300. Every
  row's inert-class tripwire reads all classes live. The skill gradient's
  check reads the anchors' tie as INVERTED, as at 94h (3 and 3 of 40).

  **The fresh derive**, the registry's line (`--search --refine
  --searcher --audition --preset=heavy --vectors=96 --seeds=32
  --sampler-seed=85 --seed-offset=1000`), its own cohort on a second
  `cpx42`, 5 h 53 min, exit 0: the best of 96 vectors trains at 42.3 %
  before refinement and 50.0 % after (13 of 26), and wins 33.3 %
  held-out (2 of 6). 94h's, on two acts with The Start first: 42.3 %
  and 16.7 %. The heavy preset plays the whole walk. **Artifacts**
  (ignored, this machine): the 26 batches,
  `output/box-batches/2026110{2,3}-*-d4b2af3a/`, the pooled board and its report in
  `output/board-runs/146b/`, the derive's vector in
  `output/box-batches/20261102-193047-d4b2af3a/best-strategy.json`,
  `scratch/146/146b-{board,derive}-drive.log`. Detail: WORKLOG §146,
  146b.
- **2026-11-03 — act 1 read off the board** (§146d), from
  `output/board-runs/146b/` (the entry above) and 139c's moves tree
  (`output/board-runs/139c-D/`, `0.2.0`'s game). The seeds do not pair
  across the two (act 1 took sector index 0), so the comparisons with
  `0.2.0` are two-sample, Fisher's exact test, two-sided
  (`scratch/146/fisher.mjs`, self-checked on two known tables).

  *Against `0.2.0`*, the ARM on the deploy vector, n = 120 each: act 1
  alone won 99 (The Periphery) against 80 (The Start), p 0.007; the
  whole run won 44 of three acts against 52 of two, p 0.356.

  *Where runs died*, off each defeat's trace (`scratch/146/walls.mjs`,
  the trace count equal to each row's defeats on all twelve rows read),
  deaths at each boss against its instances; act 1 of each of the four
  walk rows dies exactly as its act-alone row:

  | boss | `0.2.0`: act, wall | now: act, ARM deploy | p | now: ARM regen |
  |---|---|---|---|---|
  | bandit-king | 1 (The Start), 10 / 57, 0.175 | 1 (The Periphery), 7 / 56, 0.125 | 0.600 | 14 / 48, 0.292 |
  | bear | — | 1 (The Periphery), 10 / 60, 0.167 | — | 13 / 52, 0.250 |
  | generalissimo | 2 (The Deep End), 7 / 32, 0.219 | 2 (The Start), 10 / 40, 0.250 | 0.788 | 10 / 24, 0.417 |
  | witch-hunt | 2 (The Deep End), 6 / 33, 0.182 | 2 (The Start), 11 / 45, 0.244 | 0.587 | 16 / 23, 0.696 |
  | banditQueen | 1 (The Start), 20 / 53, 0.377 | 3 (The Deep End), 14 / 58, 0.241 | 0.150 | 4 / 15, 0.267 |

  The forced rows (doctrine, the regen vector): the King at act 1, 12
  deaths of 100 arrivals; the Queen at `--act=3`, 24 of 55, where the
  run starts cold in act 3, so 65 of 120 die before reaching her. Other
  deaths in act 1, ARM deploy: the cats 3, the rat hunt 1; ARM regen:
  the cats 15, five normals 1 each.

  *Act 1 by encounter* on the ARM walk rows, deploy / regen: instances,
  pool damage per instance, turns per won instance (the signed targets:
  normal 2.50–3.25, elite 4.00–5.00, boss 5.00–6.50), and the share of
  turns that ended at the time cap:

  | encounter | kind | instances | pool / instance | turns / won | cap share |
  |---|---|---|---|---|---|
  | bandit-king | boss | 56 / 48 | 18.75 / 16.79 | 5.80 / 5.53 | 0 / 0 |
  | bear | boss | 60 / 52 | 14.03 / 13.77 | **4.35 / 4.34** | 0.004 / 0 |
  | cats | elite | 34 / 52 | 18.91 / 21.65 | **3.97** / 4.12 | 0.007 / 0 |
  | vermin-lords | elite | 25 / 37 | 1.52 / 0.84 | **2.88 / 2.86** | **0.083 / 0.047** |
  | poachers | normal | 74 / 98 | 9.22 / 9.46 | 3.09 / 3.11 | 0.004 / 0 |
  | brigands (acts 1 and 2) | normal | 142 / 169 | 4.74 / 5.47 | 3.00 / 3.00 | 0 / 0 |
  | rat-hunt | normal | 58 / 107 | 3.91 / 3.29 | **2.40 / 2.36** | 0 / 0 |
  | canids | normal | 82 / 95 | 3.11 / 3.55 | 3.00 / 3.00 | 0.004 / 0 |
  | wolfpack | normal | 54 / 87 | 1.83 / 1.54 | 3.00 / 3.00 | 0 / 0 |
  | rats-nest | normal | 83 / 118 | 0.10 / 0.21 | **2.00 / 2.00** | 0 / 0 |

  In bold, outside the signed turn targets. The Vermin Lords' cap share
  is the act's highest and near act 3's plague and dark-magic elites
  (0.070 to 0.087 on ARM deploy); the whole walk's is 0.008.

  *The arbitration on the walk.* `walk-deploy` and `arb-walk-deploy`
  differ in `--arbitrate --prior-lambda=0.5` alone. Paired on seeds 1
  to 40 (`scratch/146/pair.mjs`, its control a row against itself):
  both won 17, the doctrine row alone 12, the ARM alone 0, neither 11,
  the exact sign test p 0.0005. On act 1 alone (`deploy` against
  `arb-deploy`) 5 against 1, p 0.219; on the regen walk 7 against 3, p
  0.344. **The derive's harness** is not a board row's (no `--redraw` or
  `--empower` level, seeds from 1001), so its 50.0 % compares with the
  derives on the same line only: 92c1 42.3, 92g 57.7, 94h 42.3, now
  50.0 on a walk one act longer. Detail: WORKLOG §146, 146d.
- **2026-11-03 — act 1's four short encounters tuned in isolation**
  (§146e). Each fought alone on a roster drawn from the v4 table
  (`--roster=sampled:0:5`, the bear `sampled:0:10`), one fight a run at
  a full pool: the rats' nest and the rat hunt at hop 1 of `--hops=3`
  with elites, ports and events off, the Vermin Lords as the stamped
  first node (`--hops=2 --first-node=elite`), the bear alone
  (`--hops=2`). The board's doctrine player on the deploy vector
  (`--searcher --audition --redraw=level:2 --empower=level:hi`); its
  turns on these four match the ARM's on the board within 0.15. The
  lever is `difficulty.waveSizeMultiplier`, which shrinks a wave's count
  and keeps its level budget. 40 tuning seeds from 2001
  (`scratch/146/146e/sweep.sh`), turns per won instance:

  | encounter | ×1.0 | ×0.85 | ×0.7 | ×0.55 | ×0.4 | target |
  |---|---|---|---|---|---|---|
  | rats-nest | 2.00 | 2.00 | **3.00** | 3.00 | 4.00 | 2.50–3.25 |
  | rat-hunt | 2.28 | **3.00** | 3.13 | 4.00 | 5.03 | 2.50–3.25 |
  | vermin-lords | 2.90 | 3.03 | 3.90 | **4.75** | 5.73 | 4.00–5.00 |
  | bear | 4.10 | 4.20 | **5.20** | 5.35 | 6.23 | 5.00–6.50 |

  At ×1.0 each sits within 0.25 of the board's in-situ turns (2.00,
  2.40, 2.88, 4.35 on ARM deploy), the bear the farthest. The Vermin Lords step with their bodies, four
  healers fixed: 14, 11, 9 (×0.7 and ×0.65), 8 (×0.6, 3.95 turns), 7;
  their time-cap share on the tuning seeds 6.9, 7.4, 9.0, 9.5, 10.5 %.
  The pool lever, measured beside it (`enemyMoraleMultiplier` at the full
  wave): ×1.4 3.03 turns, ×1.5 3.90, ×1.8 4.03, ×2.0 4.90 with a cap
  share of 6.6 %.

  *Baked* (the bold column) into each wave's hand-count factor, to two
  places: the rats' nest 2 → 1.4; the rat hunt 1.85 → 1.57 and 1.5 →
  1.28; the Vermin Lords 2.25 → 1.24; the bear 1.75 → 1.23, 1.5 → 1.05
  and 1.5 → 1.05. On the tuning seeds the baked config's row for each
  encounter is byte-identical to its multiplier arm's; the rows that
  differ are the closing boss's, which the run-wide multiplier also
  shrank. **Held out**, seeds 5001 to 5040:

  | encounter | turns / won | won | pool / instance | cap share |
  |---|---|---|---|---|
  | rats-nest | 3.00 | 40 / 40 | 0.03 | 0 |
  | rat-hunt | 3.00 | 40 / 40 | 2.38 | 0 |
  | vermin-lords | 4.73 | 40 / 40 | 1.70 | 0.069 |
  | bear | 5.26 | 39 / 40 | 11.55 | 0 |

  The old Vermin Lords wave on the same held-out seeds: 2.95 turns, a
  cap share of 0.042. Pooled over both seed sets the new wave stalls in
  33 of 379 turns against 13 of 234, Fisher p 0.159: not told apart,
  and turns within one fight are not independent. The rats' nest costs
  nothing at any wave size measured (0 to 0.13 pool an instance).
  The journal corpus diverged on 24 of 33 and was re-recorded; two rows
  stopped trading and were replaced from a survey of 40 (chaos 15 and
  26 for chaos 7 and the Gambler's 37), 20 of the 21 command kinds
  again. The in-situ read is 146f's board. Detail: WORKLOG §146, 146e.
- **2026-11-03 — the Vermin Lords at the pool lever** (§146e, the
  user's call at the stop). The full wave again (hand factor 2.25, four
  healers and ten rats at a hand of six) with its pool doubled,
  `healthPool` 30 → 60: the sweep's `enemyMoraleMultiplier` ×2.0 arm,
  baked. On the tuning seeds the baked config's Vermin Lords rows
  (`pacing.csv`, `per-encounter.csv`) equal that arm's byte for byte;
  the rows that differ are the closing boss's, whose pool the run-wide
  multiplier also doubled. Held out, seeds 5001 to 5040, beside the
  same seeds' other two waves:

  | wave | turns / won | won | pool / instance | cap share |
  |---|---|---|---|---|
  | the old wave (2.25, pool 30) | 2.95 | 40 / 40 | 1.08 | 0.042 |
  | 146e's (1.24, pool 30) | 4.73 | 40 / 40 | 1.70 | 0.069 |
  | now (2.25, pool 60) | 4.95 | 40 / 40 | 1.75 | 0.030 |

  In the elite target (4.00–5.00), near its top. The corpus diverged on
  7 of 33 and was re-recorded: 20 of 21 kinds, 0 of 33 differing.
- **2026-11-03 — the verify board** (§146f). The full board at
  `3476d272` (146e's config, the Vermin Lords at the pool lever), 94h's
  shape as at 146b: 25 batches on one `cpx42`, 14:20Z to 20:46Z (6 h 25
  min), every batch fetched with exit 0 and verified, the box destroyed
  by its driver; the anchors local at the same HEAD. Pooled into
  `output/board-runs/146f/` by `scratch/146/merge.mjs`. Integrity PASS
  on all 17 rows, 0 FAIL, 18 WARN (146b: 25). The ten checked rows
  against 146b's, paired on seeds 1 to 120 (`scratch/146/pair.mjs`,
  the exact sign test):

  | row | 146b | 146f | 146b alone / 146f alone | p |
  |---|---|---|---|---|
  | arb-regen | 0.608 | 0.542 | 11 / 3 | 0.057 |
  | arb-deploy | 0.825 | 0.792 | 9 / 5 | 0.424 |
  | arb-priest-regen | 0.658 | 0.558 | 18 / 6 | 0.023 |
  | arb-priest-deploy | 0.883 | 0.800 | 13 / 3 | 0.021 |
  | arb-gambler-regen | 0.575 | 0.517 | 14 / 7 | 0.189 |
  | arb-gambler-deploy | 0.867 | 0.775 | 12 / 1 | 0.003 |
  | wall-king | 0.733 | 0.717 | 4 / 2 | 0.688 |
  | wall-queen (`--act=3`) | 0.258 | 0.258 | 0 / 0 | 1 |
  | arb-walk-regen | 0.092 | 0.075 | 7 / 5 | 0.774 |
  | arb-walk-deploy | 0.367 | 0.375 | 12 / 13 | 1 |

  The doctrine rows, of 40: regen 31 (146b 29), deploy 38 (38),
  fire-ablated 27 (29), walk-regen 5 (7), walk-deploy 28 (29); the
  anchors pure-random 11 (11) and greedy 7 (11), the skill gradient's
  inverted WARN as at 146b. Act 1 alone is harder for the ARM, told
  apart on three of six rows; the whole walk is not told apart from
  146b's. The Queen's row starts in act 3 and meets none of act 1's
  fights: its 120 seeds end as at 146b. Against `0.2.0` (139c's rows):
  act 1 on deploy 95 of 120 against 80 (Fisher p 0.042), the three-act
  walk 45 against the two-act run's 52 (p 0.430).

  *Act 1, ARM walk rows, deploy / regen:* the seam into act 2 21.01 /
  19.91 (146b 23.80 / 21.04; the band 16–18); act 1's wall 0.188 / 0.337
  (0.147 / 0.270). Deaths by boss: the King 7 of 56 / 11 of 48 (146b 7 of
  56 / 14 of 48); the bear 15 of 61 / 22 of 50 (10 of 60, Fisher p 0.370
  / 13 of 52, p 0.060); the cats 2 of 33 / 14 of 51. By encounter, turns
  per won instance against the signed targets, and pool an instance:

  | encounter | kind | turns / won | target | pool / instance |
  |---|---|---|---|---|
  | bandit-king | boss | 5.72 / 5.55 | 5.00–6.50 | 19.11 / 16.06 |
  | bear | boss | 5.69 / 5.82 | 5.00–6.50 | 19.16 / 20.04 |
  | cats | elite | 4.09 / 4.36 | 4.00–5.00 | 19.94 / 22.51 |
  | vermin-lords | elite | 4.88 / 4.89 | 4.00–5.00 | 2.67 / 1.66 |
  | poachers | normal | 3.11 / 3.04 | 2.50–3.25 | 9.45 / 9.41 |
  | brigands (acts 1 and 2) | normal | 3.00 / 3.01 | 2.50–3.25 | 5.04 / 5.60 |
  | rat-hunt | normal | 3.07 / 3.04 | 2.50–3.25 | 4.22 / 3.69 |
  | canids | normal | 3.00 / 3.00 | 2.50–3.25 | 2.94 / 3.35 |
  | wolfpack | normal | 3.00 / 3.00 | 2.50–3.25 | 1.84 / 1.58 |
  | rats-nest | normal | 3.00 / 3.00 | 2.50–3.25 | 0.02 / 0.09 |

  Every act-1 encounter in its turn target on both rows. The bear's
  longer fight costs more pool (14.0 / 13.8 at 146b). The Vermin Lords'
  time-cap share in situ, 11 of 117 turns and 8 of 186, pooled 19 of 303
  against 146b's 11 of 178 (p 1.000): the isolation read's 3.0 % did not
  carry into the walk. The walk's pacing checks pass on both rows. The
  roster table rebuilt from the eight ARM rows as v5 (the registry above).
- **2026-11-03 — the sheet amended, and acts 2 and 3 recorded**
  (§146g, user-signed). Act 1's entries re-pinned at the verify board's
  values: the six act-1 win refs, the banks, the firer's fires, the two
  transaction rates and the forced King (act 1) and Queen (act 3); seam
  1 re-signed at 0.475–0.55 of max and act 1's wall signed for the first
  time at 0.15–0.38, each one band over both walk rows; the fire channel,
  the terminal pair and the pacing bands unchanged. The values are the
  sheet's (`tests/fuzz/board/signed-sheet.json`, its 2026-11-03 entry).
  Read on its own board (`output/board-runs/146f/`): every act-1 entry
  PASS, 0 FAIL, 8 WARN (146f before the re-pin: 18): the terminal pair
  and derived win on the walk rows, and the ceilings on regen, deploy
  and walk-deploy (TODO, Round 11). Its control, the same sheet on a copy
  of 146b's board: WARN on the priest's two rows and the gambler's
  deploy row, on the deploy seam (23.8) and wall (0.147), and on the
  elite and boss pacing (3.80 to 4.96), where act 1 moved between the
  two boards.

  *Acts 2 and 3 at 146f, Rounds 21 and 22's starting points* (arrivals
  at the act's boss, reach, wall, the seam out of the act with the runs
  that crossed it):

  | row | act 2 (The Start) | act 3 (The Deep End) |
  |---|---|---|
  | arb-walk-deploy | 84, 0.700, 0.250, 17.43 (63) | 57, 0.475, 0.211 |
  | arb-walk-regen | 39, 0.325, 0.487, 11.00 (20) | 14, 0.117, 0.357 |
  | walk-deploy (doctrine) | 36, 0.900, 0.083, 21.24 (33) | 31, 0.775, 0.097 |
  | walk-regen (doctrine) | 20, 0.500, 0.350, 15.62 (13) | 7, 0.175, 0.286 |

  Deaths at the bosses, ARM deploy / regen: the Generalissimo 8 of 39 /
  10 of 20, the Witch Hunt 13 of 45 / 9 of 19, the Queen 12 of 57 / 5 of
  14; the Queen forced at act 3, 0.258 (as at 146b; her row meets none
  of act 1). Acts 2 and 3's encounters were not retuned. Outside the
  turn targets, deploy / regen: the adventurer with guards under (2.23 /
  2.38, a normal of acts 2 and 3), the ronin against the mages over (3.77
  / 3.61), the infernal column over on deploy (3.31, 13 instances), and
  act 3's elites under: the plague spreaders 3.85 / 3.40 and, on regen,
  the dark-magic posse 3.40 (7 and 10 instances).
- **2026-11-05 — the stat sheet's strike model against the sim's own
  swings** (§149, 149c). At `1b1aa683`'s config (146f's game), default
  run config, seeds 1000–1199 on `greedy` and `pure-random`, two runs
  side by side on this machine (426 s and 448 s; 4,391 and 4,388
  battles). `scratch/149/swing.ts`, §139's probe extended: for each
  strike by a unit with a single-target weapon it reads, at impact, the
  attacker's effective stats and the target's effective defense, and
  sets the damage taken (the strike's own `unit:attacked`) beside the
  model's expectation on those inputs (`tools/stat-sheet/model.ts`,
  `expectedStrike`). Its self-checks: every strike counted, kept or
  stale (509,775); each strike with exactly one hit event of its own
  (0 without). Stale, a rolled damage neither the base nor its crit, so
  stats moved in flight: 2, both the catapult's. Pooled by
  `scratch/149/report.mjs` (the full table: `scratch/149/out/report.txt`,
  ignored, this machine).

  **The gate**, on the 24 rows with at least 1,000 strikes: the mean of
  (taken − expected) within three standard errors of zero. All 24 pass;
  the largest |z| is 2.85 (the tiger as an enemy, 9,404 strikes: 8.771
  taken, 8.675 expected), and the largest row, the player's mercenary,
  138,358 strikes, 6.278 against 6.273 (z 0.79). Its control, the same
  statistic on three planted versions of the rule: defense taken before
  the crit fails 24 of 24 rows, the crit left out 23 of 24, the floor
  dropped 9 of 24 (the rows whose strikes meet it: the wolf, the bandit,
  the giant rat, the ghoul, the officer and others). Crit rate against
  the mean chance, the same rows: within 0.019 on every gated row
  (the rogue as an enemy, 0.256 against 0.275).

  **Uptime**, strikes over what the standing cadence would give across
  each unit's ticks alive in a battle, not gated: 0.15 to 0.36 on the
  player's and enemies' gated rows (the mercenary 0.281, the archer
  0.297, the gunslinger 0.344, the officer 0.358; the fox 0.148, the
  giant rat 0.146, the rogue 0.161), 0.03 to 0.05 for the camps' idle
  wild units. So a unit in play strikes at a sixth to a third of the
  sheet's standing rate, its ticks alive including the approach,
  retargeting, statuses and the battle's tail; the sheet's DPS is a
  ceiling by that factor, not a forecast.
- **2026-11-05 — the ceiling deltas on the shared seeds** (§150, 150b).
  Each `ceiling-*` delta now reads the ARM row and its doctrine control
  on the seeds both ran (`deltaValue` in `tests/fuzz/board/board.ts`),
  where it had subtracted the doctrine row's 40 runs from the ARM row's
  120. Re-read at 146f (`output/board-runs/146f/`, this machine), shared
  seeds 1 to 40 against the old pooled value: regen −0.200 (pooled
  −0.233), deploy −0.150 (−0.158), the walk on regen −0.075 (−0.050), the
  walk on deploy −0.350 (−0.325); the walk on regen inside ±0.08, the
  other three WARN as before. The seeds one arm won and the other lost,
  ARM against doctrine: 0 to 8, 0 to 6, 2 to 5 and 1 to 15. A second
  reader on the raw CSVs, its own parser
  (`scratch/150/ceiling-raw.mjs`), gives the same four; the board code
  on 146b's rows gives the four figures 146b recorded on the shared
  seeds (−0.125, −0.100, −0.100, −0.300) and the pooled four beside
  them.
- **2026-11-05 — the skill gradient's random < greedy leg against its
  noise** (§150, 150c). The leg now reads the two anchors on their
  shared seeds by an exact sign test, WARN only when random wins more of
  the seeds they split at one-sided p < 0.05. Re-read on the boards whose
  dirs are on this machine (`output/board-runs/`): 146f random 11 of 40,
  greedy 7, split 6 to 2, p 0.145; 146b 11 each, 3 to 3, p 0.656; 94h 3
  each on the same seeds, 0 to 0, p 1; 92h 4 against 5, 1 to 2, p 0.875.
  All four read ok; the old rule (`random < greedy`, strictly) WARNed at
  146f, 146b and 94h. A second reader on the raw CSVs gives the same
  counts. The smallest split that WARNs is 5 to 0.
- **2026-11-05 — the ARM with doctrine's pick as the null arm at the
  grant and fire sites** (§150, 150f). `--arb-null=nominee` (150e) on
  the four ceiling shapes, seeds 1 to 40, at `66e221f1`, with the four
  doctrine controls at the same HEAD (batches `20261105-194749` to
  `-205611`, `output/box-batches/`, this machine). The controls match
  146f's on every seed. Paired ceiling deltas, nominee ARM minus
  doctrine: act 1 regen 0.000 (1 : 1), act 1 deploy +0.025 (2 : 1), the
  walk on regen +0.225 (12 : 3), the walk on deploy −0.025 (8 : 9);
  146f's pass ARM read −0.200, −0.150, −0.075, −0.350. Against 146f's
  pass ARM on the same seeds the nominee ARM wins 8 : 0, 7 : 0, 13 : 1
  and 14 : 1 (win rates 0.775, 0.975, 0.350, 0.675 against 0.575,
  0.800, 0.050, 0.350 on seeds 1 to 40). The ARM now fires at least as
  often as doctrine a battle and takes the empower nominee on 98.6 to
  99.5 % of asks; the port site, untouched, still buys less on the walk on
  deploy (8.15 a run against doctrine's 11.65). Not yet the default: the
  ARM rows and the sheet are as at 146f (WORKLOG §150, 150f).
- **2026-11-06 — the prior table v6, under the ARM with doctrine's pick
  as the null** (§150, 150h). The registry's recipe at `4c4fecec` (the
  nominee the default since 150g, the fold reading v5): seeds 1001 to
  1120 in three 40-seed batches, `20261105-222058`, `-235239` and
  `20261106-012343`, all `-4c4fecec`, on one `cpx42`, 22:20Z to 02:59Z
  (31.2 CPU-hours; v5's batch 13.7), every batch fetched with exit 0 and
  the box destroyed by its driver. The bank: 78 of 120 runs won (0.650),
  113 out of act 1, 94 into act 3; v5's bank, two acts, won 0.267.
  120,822 decision rows, 20,411 at the long horizon (v5 9,372), 4,424
  long-horizon decisions (2,389); 35 items as in v5, 34 over the n = 80
  floor (v5 29), Minerva under it at 79. The coverage tripwire green.
  A second reader on the raw CSVs (`scratch/150/150h/item-deltas.mjs`)
  gives the table's meanΔ on the four items it was pointed at: hype
  0.000 (336 deltas zero, 99 above, 89 below, the half-point scores
  summing to 0), surge −0.296, shield −0.581, the mage +11.13.

  *What moved,* meanΔ v5 → v6 (pool HP), the largest: Mercury −6.2 →
  +34.5, Fortuna +3.8 → +19.2, Cornucopia +20.7 → −3.7, Janus +90.6 →
  +125.9; discard-one −6.7 → +12.8, venom −7.8 → +10.2, hype +14.9 →
  0.0, overclock +15.9 → +0.9, surge +10.1 → −0.3, shield +8.0 → −0.6;
  the halberdier +4.1 → +30.0, the mage −21.4 → +11.1, the archer
  −18.1 → +7.0, the corrupter +22.1 → −7.0, the reaver 0.0 → −15.7, the
  officer −48.4 → −17.9, the bandit −42.0 → −16.5. The game moved
  between the two tables as well as the ARM (three acts, act 1 tuned at
  146e), so a row's move is not the null arm's alone. The full table:
  `scratch/150/150h/v5-v6.txt` (ignored, this machine).
- **2026-11-06 — the ARM's board, doctrine's pick the null** (§150,
  150h). The full board at `8a63a20e` (the nominee the default since
  150g, the prior table v6), 146f's shape and queue line for line: 25
  batches on one `cpx42`, 03:14Z to 08:42Z (5 h 28 min), every batch
  fetched with exit 0 and verified, the box destroyed by its driver; the
  anchors local at the same HEAD. Pooled into `output/board-runs/150h/`
  by `scratch/146/merge.mjs`. Integrity PASS on all 17 rows, 0 FAIL, 16
  WARN (146f: 18). The seven doctrine rows (regen, deploy, fire-ablated,
  the two walks, the King and the Queen) and both anchors are 146f's
  byte for byte, the control that the game did not move. The ten checked
  rows against 146f's, paired on seeds 1 to 120 (`scratch/146/pair.mjs`,
  the exact sign test):

  | row | 146f | 150h | 146f alone / 150h alone | p |
  |---|---|---|---|---|
  | arb-regen | 0.542 | 0.775 | 1 / 29 | < 0.0001 |
  | arb-deploy | 0.792 | 0.942 | 1 / 19 | < 0.0001 |
  | arb-priest-regen | 0.558 | 0.667 | 3 / 16 | 0.004 |
  | arb-priest-deploy | 0.800 | 0.858 | 4 / 11 | 0.119 |
  | arb-gambler-regen | 0.517 | 0.608 | 3 / 14 | 0.013 |
  | arb-gambler-deploy | 0.775 | 0.808 | 7 / 11 | 0.481 |
  | wall-king | 0.717 | 0.717 | identical | — |
  | wall-queen (`--act=3`) | 0.258 | 0.258 | identical | — |
  | arb-walk-regen | 0.075 | 0.283 | 3 / 28 | < 0.0001 |
  | arb-walk-deploy | 0.375 | 0.692 | 3 / 41 | < 0.0001 |

  *The ceilings,* ARM minus doctrine on the 40 shared seeds (ARM alone :
  doctrine alone): regen +0.025 (2 : 1), deploy +0.025 (2 : 1), the walk
  on regen +0.125 (9 : 4, WARN, above the ±0.08 band in the ARM's
  favour), the walk on deploy −0.025 (5 : 6); 146f −0.200, −0.150,
  −0.075, −0.350. Against 150f's nominee cohort on seeds 1 to 40, the
  same game and ARM under the v5 table (150h alone : 150f alone): regen
  32 against 31 won (2 : 1), deploy 39 and 39, the walk on regen 10
  against 14 (4 : 8), the walk on deploy 27 and 27 (5 : 5).

  *Parity on act 1* (the ±5 principle), against the soldier at n = 120,
  paired on the seeds (the character alone : the soldier alone): the
  priest −10.8 on regen (5 : 18, p 0.011) and −8.3 on deploy (2 : 12, p
  0.013), the gambler −16.7 (0 : 20, p < 0.0001) and −13.3 (1 : 17, p
  0.0001); at 146f +1.7, +0.8, −2.5, −1.7, none told apart. The
  soldier's rows gained the most from the null (+23.3 and +15.0, against
  the priest's +10.8 and +5.8 and the gambler's +9.2 and +3.3); why is
  not read.

  *The walk against the signed bands* (seam 1, act 1's wall, the
  terminal pair; none moved), deploy / regen: seam 1 24.84 / 22.44 of 40
  (0.621 / 0.561 of max, the band 0.475–0.55); act 1's wall 0.042 /
  0.155 (0.15–0.38); act 2 reach 0.858 / 0.642, wall 0.049 / 0.377;
  the terminal reach 0.783 / 0.342 (0.40–0.50) and wall 0.117 / 0.171
  (0.30–0.35); win 0.692 / 0.283 (derived 0.26–0.35). Doctrine's walk
  rows, unchanged since 146f: terminal reach 0.775 / 0.175, wall 0.097 /
  0.286. The pacing bands pass on both rows (normal 2.95 / 2.95, elite
  4.03 / 4.20, boss 5.36 / 5.30).

  *The economy,* firer / shopper: banks 130.0 / 83.3 (146f 114.9 /
  80.0), fires a run 4.69 / 5.44 (2.50 / 2.61), transaction rates 0.292
  / 0.900 (0.308 / 0.875). On seeds 1 to 40 the ARM fires more than
  doctrine on act 1 (4.88 against 2.83 on regen, 5.70 against 3.58 on
  deploy) and on the walk on regen (9.95 against 6.97), and a little
  less on the walk on deploy (14.95 against 16.32), in as many battles.
  The fire channel 0.100, as at 146f. The skill gradient: pure-random
  0.275, greedy 0.175, 6 : 2 on the shared seeds, one-sided p 0.145, ok
  under 150c's leg (the same anchors as 146f's); greedy under the ARM.
  A second reader on the raw CSVs (`scratch/150/150h/raw-read.mjs`)
  gives the board's win rates, banks, fires and transaction rates on all
  eight ARM rows, and on 146f's board the sheet's parity gaps and 150b's
  ceilings. The roster table rebuilt from the eight ARM rows as v6 (the
  registry above).
- **2026-11-06 — the sheet amended at the ARM's board** (§150, 150h,
  user-signed). Act 1's ARM entries re-pinned at the board's n = 120
  values: the six win refs (0.775 / 0.942, 0.667 / 0.858, 0.608 /
  0.808), the banks 130.0 / 83.3, the firer's fires 4.69, the
  transaction rates 0.292 / 0.900, and the deploy row's fires, a literal
  in `tests/fuzz/board/board.ts` held at 2.0 since 72f, at 5.44. The fire
  channel and the forced King and Queen (doctrine rows) hold, and no band
  moved. The values are the sheet's (`tests/fuzz/board/signed-sheet.json`,
  its 2026-11-06 entry). Read on its own board (`output/board-runs/150h/`):
  every act-1 entry PASS, 0 FAIL, 9 WARN (before the re-pin 16): the
  walk rows against seam 1, act 1's wall on deploy and the terminal pair,
  and the regen walk's ceiling. Its control, the same sheet on
  146f's board: WARN on seven of the twelve act-1 entries (the soldier's
  two wins, the firer's bank and fires, the deploy row's fires, the
  priest's and the gambler's regen), PASS on the five that moved less than
  their tolerance (the deploy wins of the priest and the gambler, the
  shopper's bank, both transaction rates).
- **2026-11-06 — the empower by stat, and the tables without the bandit**
  (§151, 151a and 151b). *151a:* the `level` empower policies spend a
  buff on a card whose abilities read a stat it raises. Under Mars the
  corrupter and the rioter, whose attacks read none of his three stats,
  are now passed over. Doctrine's rows at HEAD against 150h's at
  `8a63a20e`, seeds 1 to 30, run locally: deploy (act 1) 29 identical,
  seed 10 moved; walk-deploy 26 identical, seeds 8, 10, 15 and 23 moved;
  every outcome and final hop unchanged, and each moved seed by one pick
  of a corrupter or a rioter (WORKLOG 151a). The ARM rows were not run.
  *151b:* the bandit out of the draft, so both derived tables were rebuilt
  from their own 150h sources under the new catalog, no box: the roster
  table v7, v6 less the 66 battles holding a bandit (28,551 to 28,485, 52
  buckets), and the prior table v7, v6 less `unit:bandit`'s row (n 509;
  35 items to 34, 4,424 decisions). Each diff against v6 shows those rows
  and the build stamp alone.
- **2026-11-06 — the draftable units' worth on the prior table v7, with
  its noise** (§152's kickoff, at the user's question). The table's 16
  `unit:*` rows recomputed from its three sources (the 150h ARM batches
  at `4c4fecec`: the Soldier, seeds 1001 to 1120, the run's horizon):
  each unit candidate's score less its decision's null, at the recruit
  site (free) and the port (bought; bits score 0, so the price rides as
  opportunity cost). The check: n and meanDelta equal the table's on all
  16; the bandit, dropped at 151b, is the one row it fails. The table
  keeps no error, so the errors here are clustered by run, since a unit
  is offered more than once a run. *Recruit*, the protocol's disposition
  row: the rioter −33.4 ± 10 (n 318), the halberdier +31.3 ± 14 (220),
  the stormcaller +25.1 ± 14 (282), the officer −20.9 ± 14 (231), the
  shaman −19.9 ± 13 (265), the healer +16.1 ± 14 (308), the catapult
  −14.7 ± 13 (215), the other nine within about one error of 0. *Port*:
  the gunslinger +74.6 ± 18 (162) and the adventurer −59.4 ± 24 (248),
  at the same price (25 × 1.5, uncommon); the healer −33.3 ± 23 (85) and
  the corrupter −30.4 ± 22 (96); the rest within 1.5 errors. With 16
  units read, about one row would pass two errors by chance; the
  rioter's recruit row (3.3) and the gunslinger's port row (4.1) pass
  three. A death scores −440 against a few tens for a run that lives,
  and 20 to 31 % of each unit's instances changed whether the run died
  (a delta of 200 or more either way). One character and one bot's play, on
  the numbers before §152 moves any. `scratch/152/unit-worth.mjs`.
- **2026-11-06 — the stat sheet's before record** (§152, 152a). The
  sheet's own model, headless, by `scratch/152/sheet.ts --record` on the
  config as at `9d7cbb4c` (nothing in `config/` has moved since): the 16
  draftable units' duel at five points, the weapon table, and the ranks
  of strength, ranged, magic and defense, base and growth, in both
  groups. A duel stands the unit in range of each fielded enemy in turn,
  so an area weapon reads per target; "defense takes" is the share of the
  strike alone (riders left out) the fielded mix's defense takes. Two
  rows matched against the page in the Browser pane: the reaver at act
  1's level 3 (9.7 dealt, 1.8 taken, 1.5 s and 19.2 s) and the archer at
  act 3's level 14 (7.5, 5.4, 2.7 s, 10.7 s); the control, the reaver at
  level 4, reads 10.1 and 2.1. 152c prints the same tables on the signed
  numbers, each moved cell `before → after`.

  *act 1 normal, level 3*, against fox 3 (17 %, defense 1), wolf 3 (16 %, defense 2), wolf 2 (13 %, defense 2), giant_rat 3 (13 %, defense 1), giant_rat 4 (12 %, defense 1), bandit 3 (11 %, defense 2), fox 2 (9 %, defense 1), archer 3 (6 %, defense 1), archer 2 (2 %, defense 1), bandit 4 (1 %, defense 2), bandit 2 (1 %, defense 2), archer 4 (0 %, defense 1):

  | unit | rarity | weapon | HP | strike | period s | dealt /s | taken /s | kills in s | killed in s | defense takes |
  |---|---|---|---|---|---|---|---|---|---|---|
  | reaver | rare | cleaver | 26 | 8.41 | 1.00 | 9.66 | 1.76 | 1.5 | 19.2 | 17 % |
  | ronin | uncommon | katana | 24 | 8.81 | 1.00 | 7.39 | 1.78 | 2.2 | 17.5 | 16 % |
  | rogue | common | gambit_strike | 17 | 5.43 | 0.60 | 6.67 | 2.56 | 2.5 | 9.0 | 26 % |
  | mercenary | common | sword | 24 | 6.97 | 1.00 | 5.54 | 1.76 | 2.9 | 17.5 | 20 % |
  | adventurer | uncommon | whip | 21 | 6.06 | 0.90 | 5.15 | 2.56 | 3.3 | 11.1 | 24 % |
  | mage | uncommon | magic_bolt | 21 | 11.09 | 1.95 | 4.95 | 3.20 | 2.8 | 9.3 | 13 % |
  | stormcaller | legendary | chain_lightning | 19 | 11.09 | 1.95 | 4.95 | 3.20 | 2.8 | 8.4 | 13 % |
  | halberdier | rare | halberd | 30 | 8.13 | 1.55 | 4.32 | 1.39 | 3.4 | 24.1 | 18 % |
  | catapult | rare | catapult_shot | 21 | 10.85 | 2.35 | 4.01 | 1.76 | 3.5 | 15.6 | 13 % |
  | gunslinger | uncommon | pistol | 17 | 3.58 | 0.55 | 3.91 | 2.56 | 4.9 | 9.0 | 40 % |
  | archer | common | bow | 20 | 7.04 | 1.45 | 3.87 | 2.56 | 3.9 | 10.2 | 20 % |
  | corrupter | rare | vial | 22 | 2.07 | 1.80 | 2.93 | 2.40 | 6.2 | 12.6 | 49 % |
  | rioter | common | molotov | 16 | 2.12 | 1.80 | 2.39 | 3.36 | 7.4 | 6.9 | 48 % |
  | officer | rare | cane | 21 | 1.24 | 0.55 | 1.85 | 2.48 | 9.6 | 11.8 | 18 % |
  | healer | common | - | 17 | 0.00 | ∞ | 0.00 | 3.28 | ∞ | 7.1 | - |
  | shaman | legendary | - | 21 | 0.00 | ∞ | 0.00 | 1.76 | ∞ | 15.6 | - |

  *Dealt · taken a second at the other four points:*

  | unit | act 1 elite, 5 | act 1 boss, 5 | act 2 normal, 8 | act 3 normal, 14 |
  |---|---|---|---|---|
  | reaver | 9.5 · 2.9 | 9.4 · 4.3 | 11.1 · 2.4 | 15.7 · 4.2 |
  | ronin | 9.1 · 2.9 | 8.2 · 4.3 | 9.9 · 2.5 | 15.3 · 4.4 |
  | rogue | 10.1 · 3.3 | 8.3 · 5.2 | 9.9 · 3.2 | 13.5 · 5.4 |
  | mercenary | 6.9 · 2.9 | 5.9 · 4.2 | 7.0 · 2.4 | 10.5 · 4.2 |
  | adventurer | 6.8 · 3.3 | 5.7 · 5.2 | 7.1 · 3.2 | 11.8 · 5.4 |
  | mage | 5.9 · 3.6 | 5.4 · 5.8 | 6.4 · 3.5 | 9.1 · 5.2 |
  | stormcaller | 5.9 · 3.6 | 5.4 · 5.8 | 6.4 · 3.5 | 9.1 · 5.2 |
  | halberdier | 5.2 · 2.4 | 4.6 · 3.4 | 5.3 · 2.0 | 7.0 · 3.0 |
  | catapult | 4.6 · 2.7 | 4.2 · 4.2 | 4.8 · 2.4 | 6.3 · 4.1 |
  | gunslinger | 5.8 · 3.3 | 4.3 · 5.2 | 5.2 · 3.2 | 8.8 · 5.4 |
  | archer | 4.8 · 3.3 | 4.1 · 5.2 | 5.0 · 3.2 | 7.5 · 5.4 |
  | corrupter | 2.9 · 3.1 | 2.9 · 4.8 | 3.3 · 2.6 | 3.6 · 4.3 |
  | rioter | 2.5 · 3.7 | 2.5 · 6.0 | 2.6 · 4.2 | 2.7 · 6.3 |
  | officer | 2.2 · 3.2 | 2.0 · 5.0 | 2.3 · 2.9 | 3.2 · 4.9 |
  | healer | 0.0 · 3.7 | 0.0 · 5.9 | 0.0 · 3.9 | 0.0 · 5.7 |
  | shaman | 0.0 · 2.7 | 0.0 · 4.2 | 0.0 · 2.4 | 0.0 · 4.1 |

  *The draftable units' weapons:*

  | weapon | wielders | might | scaling | cooldown s | reach | crit | riders |
  |---|---|---|---|---|---|---|---|
  | sword | mercenary, prodigy | 3 | strength | 1.5 | 1 | 0.05 | - |
  | whip | adventurer | 2 | strength | 1.5 | 1 | 0.05 | - |
  | katana | ronin | 2 | strength | 1.5 | 1 | 0.2 | - |
  | bow | archer | 3 | ranged | 2 | 2 to 3 | 0.05 | - |
  | gambit_strike | rogue | 1 | strength | 1.2 | 1 | 0.1 | - |
  | heal_ally | healer | 0 | magic | 2 | 3 | 0 | - |
  | magic_bolt | mage | 0 | magic | 2.5 | 2 to 5 | 0 | - |
  | catapult_shot | catapult | 0 | ranged | 3 | 4 to 6 | 0 | - |
  | cleaver | reaver | 2 | strength | 1.5 | 1 | 0.05 | bleed |
  | vial | corrupter | 2 | none | 2.5 | 2 to 5 | 0 | poison |
  | chain_lightning | stormcaller | 0 | magic | 2.5 | 2 to 5 | 0 | - |
  | molotov | rioter | 2 | none | 2.5 | 2 to 4 | 0 | burn |
  | pistol | gunslinger | 1 | ranged | 0.8 | 2 to 4 | 0.05 | - |
  | halberd | halberdier | 4 | strength | 2 | 2 | 0.05 | - |
  | cane | officer | 0 | strength | 0.8 | 1 | 0.05 | - |

  *Ranks within the draftable units*, value (percentile; base, then growth):

  | unit | strength | ranged | magic | defense | g.strength | g.ranged | g.magic | g.defense |
  |---|---|---|---|---|---|---|---|---|
  | reaver | 5 (97 %) | 0 (41 %) | 0 (34 %) | 2 (78 %) | 0.33 (97 %) | 0 (41 %) | 0 (34 %) | 0.1 (56 %) |
  | ronin | 4 (91 %) | 0 (41 %) | 0 (34 %) | 2 (78 %) | 0.25 (81 %) | 0 (41 %) | 0 (34 %) | 0.07 (34 %) |
  | rogue | 3 (75 %) | 0 (41 %) | 0 (34 %) | 1 (44 %) | 0.2 (66 %) | 0 (41 %) | 0 (34 %) | 0.05 (16 %) |
  | mercenary | 3 (75 %) | 0 (41 %) | 0 (34 %) | 2 (78 %) | 0.21 (72 %) | 0 (41 %) | 0 (34 %) | 0.1 (56 %) |
  | adventurer | 3 (75 %) | 0 (41 %) | 0 (34 %) | 1 (44 %) | 0.26 (91 %) | 0 (41 %) | 0 (34 %) | 0.05 (16 %) |
  | mage | 0 (28 %) | 0 (41 %) | 10 (94 %) | 0 (13 %) | 0 (28 %) | 0 (41 %) | 0.35 (88 %) | 0.15 (84 %) |
  | stormcaller | 0 (28 %) | 0 (41 %) | 10 (94 %) | 0 (13 %) | 0 (28 %) | 0 (41 %) | 0.35 (88 %) | 0.15 (84 %) |
  | halberdier | 3 (75 %) | 0 (41 %) | 0 (34 %) | 3 (97 %) | 0.25 (81 %) | 0 (41 %) | 0 (34 %) | 0.17 (97 %) |
  | catapult | 0 (28 %) | 10 (97 %) | 0 (34 %) | 2 (78 %) | 0 (28 %) | 0.3 (97 %) | 0 (34 %) | 0.1 (56 %) |
  | gunslinger | 0 (28 %) | 2 (84 %) | 0 (34 %) | 1 (44 %) | 0 (28 %) | 0.1 (84 %) | 0 (34 %) | 0.05 (16 %) |
  | archer | 0 (28 %) | 3 (91 %) | 0 (34 %) | 1 (44 %) | 0 (28 %) | 0.24 (91 %) | 0 (34 %) | 0.05 (16 %) |
  | corrupter | 0 (28 %) | 0 (41 %) | 6 (84 %) | 1 (44 %) | 0 (28 %) | 0 (41 %) | 0.15 (72 %) | 0.15 (84 %) |
  | rioter | 0 (28 %) | 0 (41 %) | 0 (34 %) | 0 (13 %) | 0 (28 %) | 0 (41 %) | 0 (34 %) | 0.05 (16 %) |
  | officer | 1 (59 %) | 0 (41 %) | 0 (34 %) | 1 (44 %) | 0.06 (59 %) | 0 (41 %) | 0 (34 %) | 0.1 (56 %) |
  | healer | 0 (28 %) | 0 (41 %) | 4 (78 %) | 0 (13 %) | 0 (28 %) | 0 (41 %) | 0.4 (97 %) | 0.1 (56 %) |
  | shaman | 0 (28 %) | 0 (41 %) | 3 (72 %) | 2 (78 %) | 0 (28 %) | 0 (41 %) | 0.3 (78 %) | 0.1 (56 %) |

  *Ranks within the enemies (never drafted)*, value (percentile; base, then growth):

  | unit | strength | ranged | magic | defense | g.strength | g.ranged | g.magic | g.defense |
  |---|---|---|---|---|---|---|---|---|
  | bandit | 2 (62 %) | 0 (42 %) | 0 (42 %) | 2 (81 %) | 0.06 (38 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | ice_mage | 0 (23 %) | 6 (96 %) | 0 (42 %) | 1 (42 %) | 0 (15 %) | 0.35 (96 %) | 0 (42 %) | 0.05 (31 %) |
  | warlock | 0 (23 %) | 0 (42 %) | 10 (92 %) | 0 (8 %) | 0 (15 %) | 0 (42 %) | 0.35 (92 %) | 0.15 (77 %) |
  | luminant | 0 (23 %) | 3 (88 %) | 0 (42 %) | 1 (42 %) | 0 (15 %) | 0.24 (88 %) | 0 (42 %) | 0.05 (31 %) |
  | banshee | 0 (23 %) | 0 (42 %) | 10 (92 %) | 0 (8 %) | 0 (15 %) | 0 (42 %) | 0.35 (92 %) | 0.15 (77 %) |
  | ghoul | 0 (23 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.09 (54 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | prodigy | 2 (62 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.35 (96 %) | 0 (42 %) | 0 (42 %) | 0.22 (96 %) |
  | wolf | 2 (62 %) | 0 (42 %) | 0 (42 %) | 2 (81 %) | 0.06 (38 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | giant_rat | 0 (23 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.09 (54 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | fox | 2 (62 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.2 (65 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | puma | 3 (85 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.26 (81 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | tiger | 5 (96 %) | 0 (42 %) | 0 (42 %) | 2 (81 %) | 0.33 (88 %) | 0 (42 %) | 0 (42 %) | 0.1 (65 %) |
  | bear | 3 (85 %) | 0 (42 %) | 0 (42 %) | 3 (96 %) | 0.25 (73 %) | 0 (42 %) | 0 (42 %) | 0.17 (88 %) |

- **2026-11-06 — the draft on the sheet** (§152, 152b). The bow 2.0 →
  2.5 s and its might 3 → 4; the rioter's base defense 0 → 1; nothing
  else. Sized on the sheet by `scratch/152/size.ts` (the parsed config
  patched in memory): at 2.5 s the bow's might 4 holds the archer's
  damage a second against act 1's mix at level 3 within a tenth (3.87 →
  3.72, −4 %), and might 5 does not (4.32, +12 %). Might 4 falls further
  down the walk, since the archer's ranged growth makes the might a
  smaller share of a strike: 4.77 → 4.44 at act 1's elite (−7 %), 4.12 →
  3.92 at its boss, 5.03 → 4.78 at act 2's level 8, 7.54 → 6.73 at act
  3's level 14 (−11 %); might 5 holds act 3 (7.53). For the rioter, the
  molotov's might 3 moves its damage 2 to 12 % across the points, and a
  point of defense cuts the damage it takes by 9 to 24 %, its time to be
  killed at act 1's level 3 6.9 → 8.4 s (from the shortest of the 16 to
  level with the stormcaller); the draft takes the defense. Every other
  draftable unit's numbers move by a hundredth or two at most, through
  act 1's enemy archers; the enemies' ranks do not move. 152c records
  the signed numbers in full beside 152a's.

- **2026-11-06 — the stat sheet's after record** (§152, 152c, the
  exit's record). 152a's tables on the numbers signed at 152b (config as
  at `4a8eb0df`), by `scratch/152/sheet.ts --record` and `--md` against
  152a's record; a cell that moved reads `before → after`. 31 lines hold
  a moved cell: the archer's and the rioter's rows, the bow's, a
  hundredth or two on the other units' damage taken and time to be
  killed (act 1's enemy archers strike slower), and the draftable group's
  defense percentiles, which shift because the rioter's 1 joins the
  group's 1s. No cell of the enemies' ranks moved.

  *act 1 normal, level 3*, against fox 3 (17 %, defense 1), wolf 3 (16 %, defense 2), wolf 2 (13 %, defense 2), giant_rat 3 (13 %, defense 1), giant_rat 4 (12 %, defense 1), bandit 3 (11 %, defense 2), fox 2 (9 %, defense 1), archer 3 (6 %, defense 1), archer 2 (2 %, defense 1), bandit 4 (1 %, defense 2), bandit 2 (1 %, defense 2), archer 4 (0 %, defense 1):

  | unit | rarity | weapon | HP | strike | period s | dealt /s | taken /s | kills in s | killed in s | defense takes |
  |---|---|---|---|---|---|---|---|---|---|---|
  | reaver | rare | cleaver | 26 | 8.41 | 1.00 | 9.66 | 1.76 | 1.5 | 19.2 → 19.1 | 17 % |
  | ronin | uncommon | katana | 24 | 8.81 | 1.00 | 7.39 | 1.78 | 2.2 | 17.5 | 16 % |
  | rogue | common | gambit_strike | 17 | 5.43 | 0.60 | 6.67 | 2.56 → 2.55 | 2.5 | 9.0 | 26 % |
  | mercenary | common | sword | 24 | 6.97 | 1.00 | 5.54 | 1.76 | 2.9 | 17.5 | 20 % |
  | adventurer | uncommon | whip | 21 | 6.06 | 0.90 | 5.15 | 2.56 → 2.55 | 3.3 | 11.1 → 11.2 | 24 % |
  | mage | uncommon | magic_bolt | 21 | 11.09 | 1.95 | 4.95 | 3.20 → 3.18 | 2.8 | 9.3 | 13 % |
  | stormcaller | legendary | chain_lightning | 19 | 11.09 | 1.95 | 4.95 | 3.20 → 3.18 | 2.8 | 8.4 → 8.3 | 13 % |
  | halberdier | rare | halberd | 30 | 8.13 | 1.55 | 4.32 | 1.39 → 1.41 | 3.4 | 24.1 → 24.0 | 18 % |
  | catapult | rare | catapult_shot | 21 | 10.85 | 2.35 | 4.01 | 1.76 | 3.5 | 15.6 → 15.5 | 13 % |
  | gunslinger | uncommon | pistol | 17 | 3.58 | 0.55 | 3.91 | 2.56 → 2.55 | 4.9 | 9.0 | 40 % |
  | archer | common | bow | 20 | 7.04 → 8.12 | 1.45 → 1.80 | 3.87 → 3.72 | 2.56 → 2.55 | 3.9 | 10.2 → 10.1 | 20 % → 18 % |
  | corrupter | rare | vial | 22 | 2.07 | 1.80 | 2.93 | 2.40 → 2.39 | 6.2 | 12.6 → 12.5 | 49 % |
  | rioter | common | molotov | 16 | 2.12 | 1.80 | 2.39 | 3.36 → 2.55 | 7.4 | 6.9 → 8.4 | 48 % |
  | officer | rare | cane | 21 | 1.24 | 0.55 | 1.85 | 2.48 → 2.47 | 9.6 | 11.8 | 18 % |
  | healer | common | - | 17 | 0.00 | ∞ | 0.00 | 3.28 → 3.26 | ∞ | 7.1 → 7.2 | - |
  | shaman | legendary | - | 21 | 0.00 | ∞ | 0.00 | 1.76 | ∞ | 15.6 → 15.5 | - |

  *Dealt · taken a second at the other four points:*

  | unit | act 1 elite, 5 | act 1 boss, 5 | act 2 normal, 8 | act 3 normal, 14 |
  |---|---|---|---|---|
  | reaver | 9.5 · 2.9 | 9.4 · 4.3 | 11.1 · 2.4 | 15.7 · 4.2 |
  | ronin | 9.1 · 2.9 | 8.2 · 4.3 | 9.9 · 2.5 | 15.3 · 4.4 |
  | rogue | 10.1 · 3.3 | 8.3 · 5.2 | 9.9 · 3.2 | 13.5 · 5.4 |
  | mercenary | 6.9 · 2.9 | 5.9 · 4.2 | 7.0 · 2.4 | 10.5 · 4.2 → 10.5 · 4.1 |
  | adventurer | 6.8 · 3.3 | 5.7 · 5.2 | 7.1 · 3.2 | 11.8 · 5.4 |
  | mage | 5.9 · 3.6 | 5.4 · 5.8 | 6.4 · 3.5 | 9.1 · 5.2 → 9.1 · 5.1 |
  | stormcaller | 5.9 · 3.6 | 5.4 · 5.8 | 6.4 · 3.5 | 9.1 · 5.2 → 9.1 · 5.1 |
  | halberdier | 5.2 · 2.4 | 4.6 · 3.4 | 5.3 · 2.0 | 7.0 · 3.0 |
  | catapult | 4.6 · 2.7 | 4.2 · 4.2 | 4.8 · 2.4 | 6.3 · 4.1 |
  | gunslinger | 5.8 · 3.3 | 4.3 · 5.2 | 5.2 · 3.2 | 8.8 · 5.4 |
  | archer | 4.8 · 3.3 → 4.4 · 3.3 | 4.1 · 5.2 → 3.9 · 5.2 | 5.0 · 3.2 → 4.8 · 3.2 | 7.5 · 5.4 → 6.7 · 5.4 |
  | corrupter | 2.9 · 3.1 | 2.9 · 4.8 | 3.3 · 2.6 | 3.6 · 4.3 |
  | rioter | 2.5 · 3.7 → 2.5 · 3.3 | 2.5 · 6.0 → 2.5 · 5.1 | 2.6 · 4.2 → 2.6 · 3.2 | 2.7 · 6.3 → 2.7 · 5.3 |
  | officer | 2.2 · 3.2 | 2.0 · 5.0 | 2.3 · 2.9 | 3.2 · 4.9 |
  | healer | 0.0 · 3.7 | 0.0 · 5.9 → 0.0 · 5.8 | 0.0 · 3.9 | 0.0 · 5.7 |
  | shaman | 0.0 · 2.7 | 0.0 · 4.2 | 0.0 · 2.4 | 0.0 · 4.1 |

  *The draftable units' weapons:*

  | weapon | wielders | might | scaling | cooldown s | reach | crit | riders |
  |---|---|---|---|---|---|---|---|
  | sword | mercenary, prodigy | 3 | strength | 1.5 | 1 | 0.05 | - |
  | whip | adventurer | 2 | strength | 1.5 | 1 | 0.05 | - |
  | katana | ronin | 2 | strength | 1.5 | 1 | 0.2 | - |
  | bow | archer | 3 → 4 | ranged | 2 → 2.5 | 2 to 3 | 0.05 | - |
  | gambit_strike | rogue | 1 | strength | 1.2 | 1 | 0.1 | - |
  | heal_ally | healer | 0 | magic | 2 | 3 | 0 | - |
  | magic_bolt | mage | 0 | magic | 2.5 | 2 to 5 | 0 | - |
  | catapult_shot | catapult | 0 | ranged | 3 | 4 to 6 | 0 | - |
  | cleaver | reaver | 2 | strength | 1.5 | 1 | 0.05 | bleed |
  | vial | corrupter | 2 | none | 2.5 | 2 to 5 | 0 | poison |
  | chain_lightning | stormcaller | 0 | magic | 2.5 | 2 to 5 | 0 | - |
  | molotov | rioter | 2 | none | 2.5 | 2 to 4 | 0 | burn |
  | pistol | gunslinger | 1 | ranged | 0.8 | 2 to 4 | 0.05 | - |
  | halberd | halberdier | 4 | strength | 2 | 2 | 0.05 | - |
  | cane | officer | 0 | strength | 0.8 | 1 | 0.05 | - |

  *Ranks within the draftable units*, value (percentile; base, then growth):

  | unit | strength | ranged | magic | defense | g.strength | g.ranged | g.magic | g.defense |
  |---|---|---|---|---|---|---|---|---|
  | reaver | 5 (97 %) | 0 (41 %) | 0 (34 %) | 2 (78 %) | 0.33 (97 %) | 0 (41 %) | 0 (34 %) | 0.1 (56 %) |
  | ronin | 4 (91 %) | 0 (41 %) | 0 (34 %) | 2 (78 %) | 0.25 (81 %) | 0 (41 %) | 0 (34 %) | 0.07 (34 %) |
  | rogue | 3 (75 %) | 0 (41 %) | 0 (34 %) | 1 (44 %) → 1 (41 %) | 0.2 (66 %) | 0 (41 %) | 0 (34 %) | 0.05 (16 %) |
  | mercenary | 3 (75 %) | 0 (41 %) | 0 (34 %) | 2 (78 %) | 0.21 (72 %) | 0 (41 %) | 0 (34 %) | 0.1 (56 %) |
  | adventurer | 3 (75 %) | 0 (41 %) | 0 (34 %) | 1 (44 %) → 1 (41 %) | 0.26 (91 %) | 0 (41 %) | 0 (34 %) | 0.05 (16 %) |
  | mage | 0 (28 %) | 0 (41 %) | 10 (94 %) | 0 (13 %) → 0 (9 %) | 0 (28 %) | 0 (41 %) | 0.35 (88 %) | 0.15 (84 %) |
  | stormcaller | 0 (28 %) | 0 (41 %) | 10 (94 %) | 0 (13 %) → 0 (9 %) | 0 (28 %) | 0 (41 %) | 0.35 (88 %) | 0.15 (84 %) |
  | halberdier | 3 (75 %) | 0 (41 %) | 0 (34 %) | 3 (97 %) | 0.25 (81 %) | 0 (41 %) | 0 (34 %) | 0.17 (97 %) |
  | catapult | 0 (28 %) | 10 (97 %) | 0 (34 %) | 2 (78 %) | 0 (28 %) | 0.3 (97 %) | 0 (34 %) | 0.1 (56 %) |
  | gunslinger | 0 (28 %) | 2 (84 %) | 0 (34 %) | 1 (44 %) → 1 (41 %) | 0 (28 %) | 0.1 (84 %) | 0 (34 %) | 0.05 (16 %) |
  | archer | 0 (28 %) | 3 (91 %) | 0 (34 %) | 1 (44 %) → 1 (41 %) | 0 (28 %) | 0.24 (91 %) | 0 (34 %) | 0.05 (16 %) |
  | corrupter | 0 (28 %) | 0 (41 %) | 6 (84 %) | 1 (44 %) → 1 (41 %) | 0 (28 %) | 0 (41 %) | 0.15 (72 %) | 0.15 (84 %) |
  | rioter | 0 (28 %) | 0 (41 %) | 0 (34 %) | 0 (13 %) → 1 (41 %) | 0 (28 %) | 0 (41 %) | 0 (34 %) | 0.05 (16 %) |
  | officer | 1 (59 %) | 0 (41 %) | 0 (34 %) | 1 (44 %) → 1 (41 %) | 0.06 (59 %) | 0 (41 %) | 0 (34 %) | 0.1 (56 %) |
  | healer | 0 (28 %) | 0 (41 %) | 4 (78 %) | 0 (13 %) → 0 (9 %) | 0 (28 %) | 0 (41 %) | 0.4 (97 %) | 0.1 (56 %) |
  | shaman | 0 (28 %) | 0 (41 %) | 3 (72 %) | 2 (78 %) | 0 (28 %) | 0 (41 %) | 0.3 (78 %) | 0.1 (56 %) |

  *Ranks within the enemies (never drafted)*, value (percentile; base, then growth):

  | unit | strength | ranged | magic | defense | g.strength | g.ranged | g.magic | g.defense |
  |---|---|---|---|---|---|---|---|---|
  | bandit | 2 (62 %) | 0 (42 %) | 0 (42 %) | 2 (81 %) | 0.06 (38 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | ice_mage | 0 (23 %) | 6 (96 %) | 0 (42 %) | 1 (42 %) | 0 (15 %) | 0.35 (96 %) | 0 (42 %) | 0.05 (31 %) |
  | warlock | 0 (23 %) | 0 (42 %) | 10 (92 %) | 0 (8 %) | 0 (15 %) | 0 (42 %) | 0.35 (92 %) | 0.15 (77 %) |
  | luminant | 0 (23 %) | 3 (88 %) | 0 (42 %) | 1 (42 %) | 0 (15 %) | 0.24 (88 %) | 0 (42 %) | 0.05 (31 %) |
  | banshee | 0 (23 %) | 0 (42 %) | 10 (92 %) | 0 (8 %) | 0 (15 %) | 0 (42 %) | 0.35 (92 %) | 0.15 (77 %) |
  | ghoul | 0 (23 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.09 (54 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | prodigy | 2 (62 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.35 (96 %) | 0 (42 %) | 0 (42 %) | 0.22 (96 %) |
  | wolf | 2 (62 %) | 0 (42 %) | 0 (42 %) | 2 (81 %) | 0.06 (38 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | giant_rat | 0 (23 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.09 (54 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | fox | 2 (62 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.2 (65 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | puma | 3 (85 %) | 0 (42 %) | 0 (42 %) | 1 (42 %) | 0.26 (81 %) | 0 (42 %) | 0 (42 %) | 0.05 (31 %) |
  | tiger | 5 (96 %) | 0 (42 %) | 0 (42 %) | 2 (81 %) | 0.33 (88 %) | 0 (42 %) | 0 (42 %) | 0.1 (65 %) |
  | bear | 3 (85 %) | 0 (42 %) | 0 (42 %) | 3 (96 %) | 0.25 (73 %) | 0 (42 %) | 0 (42 %) | 0.17 (88 %) |
- **2026-11-07 — act 1 on the new power table** (§153, 153c). At
  `ee480b32`: power's growth draw out (153a) and power by rarity at
  1 / 1 / 2 / 3 (153b), on §152's bow and rioter. Act 1 alone on the two
  Soldier ARM rows, 150h's `arb-regen` and `arb-deploy` queue lines at
  one count of 120 with `--per-encounter`: batches `20261107-151629`
  (regen) and `20261107-154848` (deploy), both `-ee480b32`, on one
  `cpx42`, 15:16Z to 16:21Z, each fetched with exit 0 and the box
  destroyed by its driver. 3.7 CPU-hours a row, 110 and 112 s a seed
  (150h's act-1 rows ran 58 and 71; the cut's estimate of 4.3 CPU-hours
  for both rows missed by 3.1). Read by `scratch/153/act1-read.mjs`,
  which gives the 150h walk rows' act-1 table and 150h's act-1 wins and
  seam 1 (113 and 93 of 120; 24.84 and 22.44) as its known answer.

  *Act 1 cleared,* deploy / regen: 114 / 80 of 120 (150h 113 / 93).
  Paired on the seeds against 150h's rows (`scratch/146/pair.mjs`, 150h
  alone : now alone): deploy 5 : 6 (p 1.000), regen 19 : 6 (p 0.015),
  so the regen row loses act 1 more often, told apart. The game moved
  three ways between the two reads (§152's bow and rioter, the stream
  re-baseline, the scale), and these rows cannot tell which. *Seam 1*
  (the pool of the runs that cleared act 1): 24.62 / 19.59 of 40, 0.616
  / 0.490 of max against the band 0.475–0.55 (150h 24.84 / 22.44).

  *By encounter*, against the turn targets and the per-kind cost bands;
  in bold, outside:

  | encounter | kind | turns / won (target) | pool an instance (band) | cap share |
  |---|---|---|---|---|
  | bandit-king | boss | 5.63 / 5.76 (5.00–6.50) | 15.48 / 17.75 (10–30) | 0 / 0 |
  | bear | boss | 5.44 / 5.35 | 14.02 / 15.07 | 0.003 / 0 |
  | cats | elite | **3.79** / 4.02 (4.00–5.00) | 15.82 / **19.64** (6–18) | 0.008 / 0.005 |
  | vermin-lords | elite | 4.90 / 4.89 | **2.34 / 1.16** | 0.085 / 0.039 |
  | poachers | normal | 3.00 / 3.06 (2.50–3.25) | **7.70 / 8.76** (2–6) | 0 / 0 |
  | brigands | normal | 3.01 / 3.00 | 4.23 / 5.13 | 0 / 0 |
  | rat-hunt | normal | 3.04 / 3.03 | 2.89 / 3.16 | 0.006 / 0 |
  | canids | normal | 3.00 / 3.00 | 2.15 / 2.49 | 0 / 0 |
  | wolfpack | normal | 3.02 / 3.00 | **1.52 / 1.44** | 0.006 / 0 |
  | rats-nest | normal | 3.00 / 3.00 | **0.06 / 0.02** | 0 / 0 |

  The brigands here are act 1's alone; 150h's walk rows pooled acts 1
  and 2. By kind (`scratch/148/kind-cost.mjs`), an instance, deploy /
  regen: boss 14.71 / 16.37 (target 20), elite 9.62 / 12.04 (12), normal
  3.09 / 3.47 (4), each kind's mean in its band with five fights outside
  theirs. The King under the scale (its catapults at power 2): 5.63 /
  5.76 turns and 15.48 / 17.75 pool, against 5.58 / 5.46 and 13.82 /
  14.08 in act 1 of 150h's walk rows; in both targets.

  *The rats' nest in isolation* (153d's step zero; 146e's shape, the
  doctrine player on the deploy vector, seeds 2001 to 2010 only),
  `difficulty.levelBudgetMultiplier` ×1, ×2, ×3, ×4, ×5: pool an
  instance 0.00, 0.10, 0.70, 2.80, 8.90; turns 3.00 until ×5's 3.40.
  Its wave's level budget is 1.65 × the roster's mean level × the hand
  of six, over eight rats, about 1.24 times the mean level a rat, so ×4
  fields rats near five times the hand's mean level.
- **2026-11-07 — act 1's five moved fights in isolation** (§153, 153e).
  Each fight forced alone, 146e's shapes (the normals at hop 1 of
  `--hops=3`, the elites as the stamped first node of `--hops=2`, a
  roster drawn from the roster table v7 by `--roster=sampled:0:5`), the
  doctrine player on the deploy vector, seeds 2001 to 2040, on the box at
  `4846ef07` in two cohorts (23 and 12 batches, one `cpx42` each, every
  batch fetched with exit 0 and both boxes destroyed by their driver).
  The levers through `--set`: `L` the run's level-budget multiplier, `W`
  its wave-size multiplier, `M` its enemy-pool multiplier. Turns per won
  instance / pool an instance (cap shares 0 but where given):

  | fight | arms |
  |---|---|
  | poachers | L1 3.05 / 8.22 · L0.85 3.02 / 6.45 · L0.7 3.00 / 5.95 · L0.55 3.00 / 4.55 |
  | wolfpack | L1 3.00 / 0.80 · L1.25 0.88 · L1.5 1.15 · L1.6 1.40 · L1.7 1.63 · L1.8 2.45 · L2 3.02 / 4.00 (turns 3.00 elsewhere) |
  | rats' nest | L1 0.10 · L3 0.82 · L3.25 1.30 · L3.5 2.17 · L3.75 3.15 · L4 4.42 (turns 3.00, 3.02 at L4) · W=L=M ×1.5 0.25 · ×2 0.45 · ×2.5 0.85 |
  | cats | ×1 3.95 / 17.68 · L1 M1.1 4.26 / 18.90 · L0.9 M1.1 4.13 / 17.32 · L0.8 M1.1 4.13 / 17.93 · W0.85 L0.85 4.45 / 15.40 · W0.75 L0.75 4.60 / 14.55 · W0.85 L0.7 4.41 / 15.30 · W0.75 L0.65 4.47 / 13.50 |
  | Vermin Lords | L1 5.00 / 1.80 (cap 0.055) · L1.5 5.05 / 2.83 · L2 5.08 / 3.77 · L2.5 5.03 / 3.77 · W=L=M ×1.5 5.08 / 4.38 · ×2 5.10 / 5.63 · ×2.5 5.13 / 8.13 (cap 0.054 to 0.074) |

  The whole wave's level lever flattens on the Vermin Lords at 3.77,
  since it raises the healers with the rats. Their rats' share of the
  level cannot be swept through `--set`, so it was probed locally on
  seeds 2001 to 2020 (`--jobs=16`) with `config/encounters.json` edited
  per arm and put back (`scratch/153/vl-set.mjs`): the rats' level
  weight 2r with the level budget raised to hold the healers' level, r =
  1 (the control) 4.95 / 1.70, 2 5.05 / 3.40, 3 5.05 / 4.85, 4 5.05 /
  5.30; r = 3 with the count ×1.5 and the pool 90, 5.15 / 7.05; r = 2
  with the count ×2 and the pool 120, 5.15 / 9.95. The bot's time a
  seed grows with the bodies: 13.2 s at r = 1, 23.4 at r = 3 with ×1.5,
  28.8 at r = 2 with ×2; on the box 14.9 at L1 and 41.9 at W=L=M ×2.5.

  *Calibrated* against 153c's in-situ cost at today's config (in situ ÷
  isolation, deploy / regen): the poachers 0.94 / 1.07, the wolfpack 1.9
  / 1.8, the Vermin Lords 1.3 / 0.64 (29 and 37 instances), the cats 0.89
  / 1.11 on cost and 0.96 / 1.02 on turns; the rats' nest has no ratio,
  its cost near nothing both ways. *Baked* (`scratch/153/bake.mjs`, to
  four places so the config reproduces the multiplier): the poachers L0.55,
  the wolfpack L1.7, the rats' nest L3.5, the cats W0.75 L0.75 at pool 30,
  the Vermin Lords r = 3 with the count ×1.5 and the pool 86 (90 held the
  turns at 5.15; 86 is the arithmetic for about 4.9). Predicted in situ,
  isolation × ratio, unmeasured until 153f: the poachers about 4.3 / 4.9,
  the wolfpack about 3.1 / 2.9, the rats' nest about 2 to 4, the cats
  about 4.4 / 4.7 turns and 12.9 / 16.2 pool, the Vermin Lords about 8.8
  / 4.3 pool and 4.8 turns.
- **2026-11-08 — 153e's held-out turns, and the Vermin Lords' pool**
  (§153, 153e). The five moved fights forced alone as baked, in the
  entry above's shapes, seeds 5001 to 5040 with no `--set`, at
  `96bb26ed` (`0b9a326c`'s game; the commit between is docs only): five
  batches, `20261108-154715` to `20261108-155613`, all `-96bb26ed`, on
  one `cpx42`, each fetched with exit 0 and the box destroyed by its
  driver. Read by `scratch/153/sweep-read.mjs`. Turns per won instance /
  pool an instance alone, against each fight's baked arm on the tuning
  seeds 2001 to 2040; every instance won, cap shares 0 but where given:

  | fight | turn target | held out, 5001–5040 | baked arm, 2001–2040 |
  |---|---|---|---|
  | poachers | 2.50–3.25 | 3.00 / 4.35 | 3.00 / 4.55 |
  | wolfpack | 2.50–3.25 | 3.00 / 2.25 (cap 0.008) | 3.00 / 1.63 |
  | rats' nest | 2.50–3.25 | 3.00 / 2.85 | 3.00 / 2.17 |
  | cats | 4.00–5.00 | 4.35 / 12.97 | 4.60 / 14.55 |
  | Vermin Lords, pool 86 | 4.00–5.00 | **5.13** / 6.42 (cap 0.029) | 5.10 / 7.35 (cap 0.039) |

  The cost alone moves with the seed set by up to a third (the wolfpack
  2.25 against 1.63, the rats' nest 2.85 against 2.17), which is one more
  reason the cost is read in situ, at 153f.

  *The Vermin Lords' pool.* Swept on the tuning seeds at `96bb26ed`
  through `difficulty.enemyMoraleMultiplier` (the pool is
  `round(86 × M)`, `scaledEnemyPool`), batches `20261108-155907` to
  `20261108-161620`, one `cpx42`, each fetched with exit 0, the box
  destroyed: pool 86 5.10 / 7.35, 82 5.03 / 7.25, 80 4.33 / 6.60, 78
  4.28 / 6.35, 76 4.22 / 6.33, 72 4.20 / 6.28 (cap 0.039 to 0.046). The
  wave fields 20 bodies against a hand of six (`count` hand × 3.375), so
  each turn that clears it burns about 20, and the turns step from five to
  four at 80; no pool lands near 4.9. The rule set before the sweep, the
  highest pool reading at or under 4.90 there, took 80: baked at
  `1cedbd9d`. Held out at the bake, seeds 6001 to 6040: 4.28 / 6.15 (cap
  0.047); seeds 5001 to 5040: 4.25 / 5.42 (cap 0.029). Batches
  `20261108-162944` and `20261108-163234`, `-1cedbd9d`, one `cpx42`, each
  fetched with exit 0, the box destroyed. Predicted in situ from the three
  seed sets' 5.42 to 6.60 alone and 153e's ratios (1.3 / 0.64 on cost;
  turns 0.1 lower, as at ×1): about 7.0 to 8.6 / 3.5 to 4.2 pool and 4.2
  turns, unmeasured until 153f; the regen row under the elite band
  (6–18), as was predicted at 86.
- **2026-11-08 — act 1 after the tune** (§153, 153f). 153c's queue, the
  two Soldier ARM rows at n = 120 with `--per-encounter`, at `305cab62`
  (153e signed; `1cedbd9d`'s game): batches `20261108-174057` (regen)
  and `20261108-180643` (deploy), both `-305cab62`, on one `cpx42`,
  17:40Z to 18:29Z, each fetched with exit 0 and the box destroyed by its
  driver; 85.1 and 73.9 s a seed (153c's 110 and 112). Read by
  `scratch/153/act1-read.mjs`, `scratch/148/kind-cost.mjs` and
  `scratch/146/pair.mjs`, the same seeds as 153c.

  *Act 1 cleared,* deploy / regen: 115 / 79 of 120 (153c 114 / 80);
  paired on the seeds against 153c (153c alone : now alone), deploy 3 : 4
  and regen 12 : 11, p 1.000 both. *Seam 1:* 23.91 / 17.57 of 40, 0.598
  / 0.439 of max against the band 0.475–0.55 (153c 24.62 / 19.59, the
  regen row then inside it).

  *By encounter*, against the turn targets and the per-kind cost bands;
  in bold, outside; 153c's read in brackets where the fight moved:

  | encounter | kind | turns / won (target) | pool an instance (band) | cap share |
  |---|---|---|---|---|
  | bandit-king | boss | 5.66 / 5.59 (5.00–6.50) | 15.75 / 17.73 (10–30) | 0 / 0.004 |
  | bear | boss | 5.52 / 5.47 | 13.88 / 15.60 | 0 / 0.003 |
  | cats | elite | 4.53 / 4.54 (4.00–5.00) [3.79 / 4.02] | 13.74 / 16.48 (6–18) [15.82 / 19.64] | 0.006 / 0 |
  | vermin-lords | elite | 4.14 / 4.46 [4.90 / 4.89] | **5.79** / 8.26 [2.34 / 1.16] | 0.117 / 0.040 |
  | poachers | normal | 3.00 / 3.01 (2.50–3.25) | 4.65 / 5.03 (2–6) [7.70 / 8.76] | 0.004 / 0.003 |
  | brigands | normal | 3.01 / 3.00 | 4.32 / 5.19 | 0 / 0 |
  | rat-hunt | normal | 3.04 / 3.04 | 3.04 / 3.11 | 0.006 / 0 |
  | canids | normal | 3.00 / 3.00 | 2.02 / 2.40 | 0 / 0 |
  | wolfpack | normal | 3.00 / 3.00 | 2.21 / 2.89 [1.52 / 1.44] | 0 / 0 |
  | rats-nest | normal | 3.00 / 3.02 | **1.73** / 3.00 [0.06 / 0.02] | 0 / 0 |

  Every turn target holds; two costs fall under their bands, both on the
  deploy row: the Vermin Lords (5.79 of 6, 29 instances) and the rats'
  nest (1.73 of 2, 83). Weighted by instances across the two rows, each
  sits at its signed aim: the Vermin Lords 7.2 (aim about 7), the rats'
  nest 2.50 (aim about 2.5). The rows record no per-instance cost, so
  they cannot give either miss a spread. Against 153e's predictions, the
  Vermin Lords' rows came out the other way round (predicted about 8.6 /
  4.2, measured 5.79 / 8.26), so 153c's calibration ratios for that fight
  (29 and 37 instances) did not carry.

  By kind, an instance, deploy / regen: boss 14.75 / 16.57 (target 20),
  elite 10.08 / 12.96 (12), normal 3.01 / 3.61 (4), each kind's mean in
  its band. *Act 1's cost a run* (the kinds' pool a run summed): 31.0 /
  43.3, against 153c's 30.5 / 42.0, so act 1 costs 0.5 and 1.3 more a run;
  153d's desk estimate was 1.0 more and 0.7 less.
- **2026-11-08 — the prior table v8, and the units' worth on it** (§153,
  153g). The registry's recipe at `3f051b43`, 153f's HEAD, the three
  lines v6 ran: batches `20261108-183935`, `-202101` and `-220147`, all
  `-3f051b43`, on one `cpx42`, each fetched with exit 0 and the box
  destroyed by its driver; 5 h 4 min from creation to teardown, 33.7
  CPU-hours (v6 31.2). The bank completed 80 of 120 runs (v6's batches
  78). `npm run prior:table`: 36 items from 4,475 long-horizon decisions
  (20,314 long-horizon rows of 130,180), 34 over the floor of 80, Janus
  (78) and Minerva (75) under it as in v7 (84, 79). Diana (n 194,
  meanΔ +23.4) and Hecate (143, +79.7) have rows for the first time; the
  coverage test failed on their PENDING acknowledgments until those were
  deleted, then passed.

  *The table moved down.* The mean margin over items went from +10.1 (v7,
  34 items) to −1.5 (v8, 36): daemons +27.5 to +9.0, packets +10.7 to
  +1.8, units −1.2 to −10.9. The largest moves: Janus −83.7 (under the
  floor both times), the Patrician's Seal −47.8, the officer −36.8,
  Mercury −34.8, Cornucopia −32.6, the halberdier −30.4, reroute −29.4;
  up, the adventurer +16.0, the reaver +15.3, Dis Pater +15.2, the
  rioter +13.2. Between the two measurements (`4c4fecec`, `3f051b43`)
  Mars was narrowed with Diana and Hecate beside him (151c), the bow and
  the rioter moved (152b), power went by rarity (153b) and act 1 was
  tuned (153e); no one of them is isolated here.

  *The units' worth*, by `scratch/152/unit-worth.mjs` on v8's sources,
  read as 2026-11-06's on v7 (errors clustered by run). Its check: n and
  meanΔ equal the table's on all 16 units, 0 mismatches; a planted 0.01
  on the officer's meanΔ reads 1. The same reader on v7 reproduces
  2026-11-06's numbers. v7's in brackets:

  | unit | rarity | all | recruit (free) | port (bought) |
  |---|---|---|---|---|
  | mage | uncommon | +17.6 ± 10 [+11.1] | **+29.3 ± 14** (360) [+10.1] | +1.3 ± 18 (258) [+12.4] |
  | healer | common | +15.4 ± 8 [+5.5] | +8.8 ± 11 (377) [+16.1] | +24.1 ± 16 (286) [−33.3] |
  | gunslinger | uncommon | +12.7 ± 10 [+26.0] | +13.0 ± 11 (382) [+8.4] | +10.9 ± 21 (81) [+74.6] |
  | ronin | uncommon | −0.1 ± 10 [+9.4] | +9.1 ± 11 (353) [+2.7] | −19.8 ± 19 (165) [+20.6] |
  | reaver | rare | −0.3 ± 11 [−15.7] | +10.9 ± 16 (185) [−10.3] | −18.4 ± 17 (115) [−27.7] |
  | halberdier | rare | −0.4 ± 15 [+30.0] | +5.3 ± 17 (211) [+31.3] | −32.0 ± 33 (38) [+26.1] |
  | stormcaller | legendary | −6.6 ± 13 [+17.3] | +2.9 ± 16 (256) [+25.1] | −28.0 ± 20 (114) [+2.4] |
  | adventurer | uncommon | −12.4 ± 10 [−28.4] | −19.8 ± 12 (370) [−10.5] | −1.7 ± 19 (258) [−59.4] |
  | archer | common | −12.5 ± 9 [+7.0] | −2.0 ± 11 (374) [−0.1] | −31.2 ± 16 (210) [+16.4] |
  | rioter | common | −13.0 ± 9 [−26.2] | −4.1 ± 8 (402) [−33.4] | −23.1 ± 14 (358) [−16.9] |
  | corrupter | rare | −16.4 ± 14 [−7.0] | −12.0 ± 18 (207) [+2.2] | −23.7 ± 18 (122) [−30.4] |
  | rogue | common | −21.4 ± 9 [−16.8] | −19.0 ± 10 (384) [−9.0] | −24.3 ± 14 (325) [−26.9] |
  | mercenary | common | −24.4 ± 8 [−3.1] | −10.7 ± 9 (411) [−1.1] | **−41.2 ± 12** (335) [−6.2] |
  | catapult | rare | −28.0 ± 13 [−1.4] | −25.5 ± 13 (208) [−14.7] | −32.6 ± 28 (114) [+21.9] |
  | shaman | legendary | −30.1 ± 14 [−8.5] | −15.7 ± 16 (237) [−19.9] | **−59.1 ± 22** (118) [+7.7] |
  | officer | rare | −54.7 ± 14 [−17.9] | **−50.1 ± 17** (237) [−20.9] | **−68.8 ± 33** (77) [−10.1] |

  In bold, the five site rows past two errors of 0; with 32 site rows,
  about 1.5 would pass by chance, and three pass 2.5 (the mercenary
  bought 3.4, the officer free 2.9, the shaman bought 2.7). The officer is
  the worst row at both sites and pooled (on v7 the rioter's free row and
  the adventurer's bought row were the worst). The rioter's free
  row went from −33.4 to −4.1, the first read since §152 gave him a point
  of defense; the halberdier's and the stormcaller's, +31.3 and +25.1 on
  v7, now read within an error of 0; the gunslinger's and the
  adventurer's bought rows, +74.6 and −59.4 on v7, now read within one.
  The seven rare and legendary draftables moved −19.1 on average (the
  reaver alone up), the nine commons and uncommons −2.5. That fits
  power's casualty cost, since a fallen rare now costs its own pool 2 and
  a legendary 3, but it is not isolated. 23 to 29 % of each unit's
  instances changed whether the run died. One character and one bot's
  play.
- **2026-11-08 — the characters' parity on act 1 under the prior table
  v8** (§154, 154a). 153c's two soldier lines run for each of the
  three characters (`--count=120 --hops=11 --searcher
  --audition --redraw=level:2 --empower=level:hi --arbitrate
  --prior-lambda=0.5 --per-encounter`, the regen vector and the deploy
  winner), at `8ebca66d`, one `cpx42` (the launcher's default), six
  batches in 2 h 25 min, each exit 0. Act 1 cleared of 120, regen /
  deploy: the soldier 85 / 113, the priest 80 / 103, the gambler 65 / 97.

  *Parity* (the ±5 principle), against the soldier, paired on the seeds
  (the character alone : the soldier alone, `scratch/146/pair.mjs`): the
  priest −4.2 on regen (10 : 15, p 0.42) and −8.3 on deploy (4 : 14,
  p 0.031); the gambler −16.7 (7 : 27, p 0.0008) and −13.3 (3 : 19,
  p 0.0009). Three of the four rows are outside ±5 and told apart; the
  priest's regen row is inside and not. At 150h, under v6 at `8a63a20e`:
  −10.8, −8.3, −16.7 and −13.3. The gambler's two gaps and the priest's
  deploy gap equal 150h's to the run; the priest's regen gap is 6.7
  points narrower, unpaired against 150h's row (another HEAD and table).

  *The soldier under v8 against v7* (153f's rows at `305cab62`, the same
  arguments): regen 79 → 85 (3 : 9, p 0.15), deploy 115 → 113 (3 : 1,
  p 0.63), neither told apart.

  *Act 1 by encounter under v8* (`scratch/153/act1-read.mjs`, the
  soldier's rows): every turn target holds on both rows. The two deploy
  costs 153f kept stay under their bands, the Vermin Lords 5.50 (band
  6–18) and the rats' nest 1.81 (band 2–6); on regen both are inside
  (8.41, 2.96). One bot's play.
- **2026-11-10 — the prior table v9, and the watches re-read on it**
  (§154, 154g). The registry's recipe at `07ce8ed5`, 154e-post's HEAD
  (§154's kits: blind's rule, the officer's +1 DEF, Hecate +4 MAG, the
  area locks retuned with flat cooldowns, the wolf's Harry), the three
  lines v8 ran: batches `20261110-224259`, `20261111-002413` and
  `-015455`, all `-07ce8ed5`, on one `cpx42`, each fetched with exit 0
  and the box destroyed by its driver; 4 h 54 min from creation to
  teardown, 32.3 CPU-hours (v8 33.7). `npm run prior:table`: 36 items
  from 4,312 long-horizon decisions (18,903 long-horizon rows of
  135,618), 35 over the floor of 80; Janus (100) and Minerva (97) over it
  (v8: 78, 75), Hecate (65) under it. The coverage test passed unchanged.

  *The bank completed 97 of 120 runs* (v8's 80), paired on the seeds
  (`scratch/154/complete-pair.mjs`; v8's bank against itself reads 0 : 0,
  the control): 22 seeds completed on v9's bank alone, 5 on v8's alone,
  p 0.0015. Defeats by act, v8 → v9: act 1 7 → 4, act 2 19 → 17, act 3
  14 → 2. Act 3 is where the area locks act, but two changes ride
  together, §154's kits and the prior each bank ran under (v9's under v8,
  v8's under v7); neither is isolated.

  *The table moved up a little.* The mean margin over items −1.5 (v8) →
  +0.1: daemons +9.0 → +17.7, packets +1.8 → +3.1, units −10.9 → −14.6
  (`scratch/154/compare-tables.mjs`). Each item's move in its errors
  (`scratch/154/move-z.mjs`, the readers' clustered errors on both
  tables): the 16 units move with an rms of 0.85 errors, none past two,
  so the units' moves are the table's noise; v7 → v8 read 1.20. The 12
  idols move with an rms of 1.45, three past two: Hecate −79.2 ± 30.0,
  Laverna +29.5 ± 11.5, Cornucopia +46.8 ± 21.9. v7 → v8 read 1.44 over
  10 idols, and the economy idols went down then (Mercury −34.9, Fortuna
  −22.7, Portunus −23.8, Moneta −21.5, Cornucopia −32.6) and up now
  (+39.4, +24.0, +25.9, +5.3, +46.8). So the idols' rows swing past their
  errors between any two tables; whether the prior each bank runs under
  drives the swing is not read.

  *Hecate at +4 MAG*: +0.5 ± 23 (v8 +79.7 ± 19), bought +42.0 ± 37, as a
  reward −32.9 ± 30. Her n fell from 143 to 65 because the bank's prior
  changed: at the port, v8's bank (under v7, where she had no row) bought
  her at none of 101 offers, and v9's (under v8's +79.7) at all 29; as a
  reward, both took her every time (42, 36). So on v9 she is met about
  once a run (65 decisions in 65 runs).

  *The units' worth*, by `scratch/154/item-worth.mjs` (152's reader,
  generalized and taking the table by `TABLE=`). Its check: n and meanΔ
  equal the table's on 16 of 16 units and 12 of 12 idols, 0 mismatches;
  a planted 0.01 on the officer's and Hecate's meanΔ reads 1 in each
  family; on v8's sources the reader reproduces 153g's units. Errors
  are clustered by run. v8's numbers in brackets:

  | unit | rarity | all | recruit (free) | port (bought) |
  |---|---|---|---|---|
  | stormcaller | legendary | +18.8 ± 14 [−6.6] | +34.7 ± 18 (200) [+2.9] | −11.3 ± 19 (106) [−28.0] |
  | healer | common | +16.5 ± 9 [+15.4] | **+32.4 ± 11** (445) [+8.8] | −16.6 ± 14 (215) [+24.1] |
  | gunslinger | uncommon | +11.5 ± 13 [+12.7] | **+29.5 ± 14** (315) [+13.0] | −26.5 ± 21 (150) [+10.9] |
  | ronin | uncommon | +3.2 ± 9 [−0.1] | **+26.8 ± 12** (299) [+9.1] | **−36.9 ± 15** (176) [−19.8] |
  | mage | uncommon | −5.1 ± 10 [+17.6] | +2.7 ± 11 (294) [+29.3] | −18.8 ± 19 (167) [+1.3] |
  | rioter | common | −16.2 ± 7 [−13.0] | −14.6 ± 10 (530) [−4.1] | −18.6 ± 12 (366) [−23.1] |
  | archer | common | −17.1 ± 9 [−12.5] | −19.7 ± 12 (471) [−2.0] | −12.5 ± 12 (273) [−31.2] |
  | mercenary | common | −17.5 ± 7 [−24.4] | **−23.3 ± 10** (505) [−10.7] | −8.9 ± 12 (339) [−41.2] |
  | corrupter | rare | −19.8 ± 13 [−16.4] | −15.1 ± 16 (170) [−12.0] | −27.5 ± 19 (104) [−23.7] |
  | reaver | rare | −26.3 ± 14 [−0.3] | −12.2 ± 16 (169) [+10.9] | **−62.7 ± 29** (65) [−18.4] |
  | shaman | legendary | −27.9 ± 14 [−30.1] | −14.4 ± 14 (197) [−15.7] | −55.3 ± 30 (97) [−59.1] |
  | adventurer | uncommon | −28.4 ± 12 [−12.4] | −6.6 ± 11 (314) [−19.8] | **−70.7 ± 26** (162) [−1.7] |
  | catapult | rare | −28.7 ± 17 [−28.0] | **−49.2 ± 19** (173) [−25.5] | +13.7 ± 27 (84) [−32.6] |
  | rogue | common | −29.5 ± 9 [−21.4] | **−31.0 ± 11** (458) [−19.0] | −27.2 ± 15 (289) [−24.3] |
  | halberdier | rare | −30.9 ± 16 [−0.4] | −12.7 ± 16 (168) [+5.3] | **−81.7 ± 36** (60) [−32.0] |
  | officer | rare | −36.0 ± 14 [−54.7] | −28.3 ± 16 (158) [−50.1] | **−57.2 ± 26** (57) [−68.8] |

  In bold, the 11 site rows past two errors of 0 (v8: 5); with 32 site
  rows, about 1.5 would pass by chance. Bought, 15 of the 16 rows read
  below the null, mean −32.4 (v8: 13 of 16, −23.0); taken free, 11 of
  16 below it, mean −6.3. The officer's +18.7 is 0.95 errors, and units whose own kits §154
  left alone moved further (the halberdier −30.5, the reaver −26.0,
  the stormcaller +25.4, the mage −22.7), so the table cannot read his
  +1 DEF; he is still the lowest row pooled, 5.1 under the halberdier,
  and his free row is no longer past two errors (1.75). Free rows negative on
  all three tables since v7: 8 of 16, among them the officer (v7, v8, v9:
  −20.9, −50.1, −28.3), the rogue (−9.0, −19.0, −31.0), the catapult
  (−14.7, −25.5, −49.2) and the mercenary (−1.1, −10.7, −23.3); the
  three tables measure three HEADs under three priors, so they are not
  repeats. 20 to 27 % of each unit's instances
  changed whether the run died.

  *The idols' worth*, by the same reader (the reward site's sign
  flipped, as `priorTable.ts` does), v8's in brackets:

  | idol | all | port (bought) | reward (taken) |
  |---|---|---|---|
  | Minerva | +55.0 ± 20 [+38.4] | **+49.4 ± 23** (66) [+22.9] | +66.9 ± 38 (31) [+53.6] |
  | Mercury | +39.0 ± 19 [−0.4] | **+54.5 ± 23** (118) [−11.6] | −11.6 ± 30 (36) [+23.7] |
  | Janus | +37.3 ± 22 [+42.3] | +47.1 ± 30 (61) [+19.0] | +22.0 ± 30 (39) [+74.0] |
  | Diana | +29.4 ± 20 [+23.4] | +22.2 ± 26 (77) [+14.1] | +44.4 ± 26 (37) [+54.3] |
  | Dis Pater | +22.9 ± 20 [+19.7] | +43.0 ± 30 (47) [+28.7] | −0.1 ± 25 (41) [+0.2] |
  | Fortuna | +20.5 ± 18 [−3.5] | +24.8 ± 25 (99) [−10.6] | +10.3 ± 22 (41) [+11.6] |
  | Laverna | +14.7 ± 8 [−14.8] | +11.5 ± 10 (147) [−5.3] | +24.5 ± 14 (49) [−61.3] |
  | Portunus | +13.5 ± 12 [−12.4] | +16.2 ± 17 (128) [−18.2] | +7.4 ± 17 (55) [+9.5] |
  | Cornucopia | +10.5 ± 16 [−36.3] | +7.9 ± 23 (100) [−37.5] | +15.3 ± 22 (53) [−33.0] |
  | Hecate | +0.5 ± 23 [+79.7] | +42.0 ± 37 (29) [+80.7] | −32.9 ± 30 (36) [+77.2] |
  | Moneta | −5.6 ± 10 [−10.9] | −7.8 ± 10 (156) [−4.6] | +0.3 ± 25 (57) [−37.9] |
  | the Patrician's Seal | −25.8 ± 17 [−17.6] | −28.4 ± 19 (139) [−33.2] | −17.4 ± 39 (43) [+12.2] |

  Mars is unmeasurable, the soldier's start idol. One character and one
  bot's play.
- **2026-11-11 — the officer study: what his slot costs a fight**
  (§154, after 154g's sign, the user's invitation). The driver,
  `scratch/154/officer-study.ts` (machine-local): one forced fight a run
  (a normal at the root, an elite by `firstNode=elite`, a boss by
  `hops=1`), the soldier with `daemon=none` and a six-card roster, so the
  hand is the roster: three mercenaries, two archers and a sixth card,
  all at one level. The probe kit's driver plays it (Fight with the hand
  as dealt, nothing else chosen). An arm changes only the sixth card or
  the officer's config, set in the process before any run, and each arm
  is paired on the run seed against the sixth card a mercenary. The
  metric is the pool the player lost over the encounter, which is the
  casualty rule's fallen power on 44,885 of the 45,811 runs not lost
  (the rest held a capped turn). Two grids: act 1's eight fights
  at level 3, 13 arms × 200 seeds (20,800 runs, 20 min on 28 processes);
  every act's ten fights at the bot's hand levels on v9's bank (act 1 6.7,
  act 2 9.6, act 3 11.7, run at 7, 10 and 12), 9 arms × 120 seeds
  (32,400 runs, 24 min). The check: power moves only the pool, so on a
  seed neither arm lost, the power-1 arm's fight is the shipped
  officer's and its pool loss one less per officer death; it holds on
  1,354 of 1,355 pairs, and a planted fault on one pair reads 1,353.
  `scratch/154/study-read.mjs` reads the grids, `study-check.mjs` the
  check.

  Pool loss over the encounter, the arm less the mercenary arm, mean
  over the fights weighted equally (the officer arms' errors 0.13 to
  0.20; the mercenary arm lost 11.8, 13.9, 17.5 and 12.6):

  | arm | act 1, L3 | act 1, L7 | act 2, L10 | act 3, L12 |
  |---|---|---|---|---|
  | the officer as shipped | +3.30 | +3.30 | +2.15 | +2.23 |
  | his aura off | +4.98 | +5.60 | +4.49 | +4.76 |
  | his aura as before 154c, +2 MOB alone | +4.63 | | | |
  | his aura over the whole board | +2.96 | +2.88 | +1.75 | +1.67 |
  | his power 1 | +1.03 | +0.84 | −0.10 | +0.07 |
  | his base mobility 4, the mercenary's | +2.02 | +2.54 | +1.75 | +1.64 |
  | his constitution 30 | +2.00 | +1.89 | +1.23 | +1.28 |
  | his aura +1 SPD | +2.65 | | | |
  | his aura +2 SPD | +1.90 | +1.32 | +0.64 | +0.47 |
  | his aura +2 STR | +0.49 | | | |
  | an archer | −0.32 | −0.07 | −0.24 | +0.04 |
  | a healer | −1.41 | | | |

  A turn he is dealt (act 1 L7, act 2, act 3), the officer dies 0.81,
  0.80 and 0.71 times against a sixth mercenary's 0.60, 0.69 and 0.59,
  deals 12.7, 11.1 and 15.3 damage against its 35.1, 29.0 and 45.8, and
  lives 296, 255 and 297 ticks against 381, 309 and 374. Inspire's status
  is on 86 to 88 % of the allies' living ticks while he lives (69 to 71 %
  stand within 4 cells; the rest carry it out). In a fight at level 3 his
  mobility reads 9 (6 base, 1 from his levels, and his own aura's +2,
  since an aura covers its carrier; 7 with the aura's mods emptied), an
  inspired mercenary's 7.

  So the officer costs the pool 2.2 to 3.3 more an encounter than a
  sixth mercenary at every act and level read, where an archer costs
  what a mercenary does (within a third of a point). Power 2 is the largest single
  part: at power 1 he costs 0.8 to 1.0 more at act 1 and nothing more at
  acts 2 and 3, since he dies the most of the six and each death costs
  2. The aura works: off, he costs 1.7 to 2.5 more. Its reach is not the
  problem (the whole board saves 0.3 to 0.6), and before 154c it was
  worth 0.35 at act 1, level 3; 154c's +1 DEF is 1.33 of the shipped
  aura's 1.68 there. His body is the fastest and among the frailest, so
  he arrives first and falls first: the mercenary's mobility saves 0.4 to
  1.3, ten more constitution 0.9 to 1.4. His own damage is a third of a
  mercenary's. Of the kit levers read, an aura of +2 STR closes all but
  0.5 at act 1, level 3, and +2 SPD 1.4 to 2.0 at every act.

  The limits: one forced fight from a full pool, a hand of mercenaries
  and archers at one level, no daemon and no empower, the driver's fixed
  play; a fight's pool loss, not the table's long-horizon margin. The bot
  fielded the officer in none of 6,547 hands on v9's bank, so this reads
  his slot, not what a player builds around him.

- **2026-11-11 — the officer at base mobility 3 (the user's change)**.
  The user cut the officer's base mobility from 6 to 3, so with his own
  aura's +2 he walks faster than an uninspired mercenary (4) and slower
  than an inspired one (6). Measured with that one line of
  `config/units.json` in the working tree at `ccc70cd5`: the study's
  officer and mercenary arms rerun on its fights, seeds and levels
  (10,400 runs, 10 min on 28 processes). The check: the mercenary arm's
  hand holds no officer, so its rows must equal the study's byte for
  byte wherever the enemy has none either, and 5,080 of 5,080 do; a row
  planted +1 drops the count to 5,079. At the generalissimo, whose band
  holds an officer, 0 of 120 do. In a fight at level 3 his mobility now
  reads 5 or 6 (it read 9). The main suite passes on the change, 3,963
  of 3,963.

  His pool cost against a sixth mercenary, per encounter:

  | the officer | act 1 L3 | act 1 L7 | act 2 L10 | act 3 L12 |
  |---|---|---|---|---|
  | base 3 | +1.60 ± 0.14 | +1.87 ± 0.17 | +1.27 ± 0.16 | +1.59 ± 0.18 |
  | base 6, the study | +3.30 | +3.30 | +2.15 | +2.23 |
  | base 4, the study's arm | +2.02 | +2.54 | +1.75 | +1.64 |
  | base 3 less base 6, paired on the seed | −1.70 ± 0.12 | −1.44 ± 0.14 | −0.82 ± 0.13 | −0.64 ± 0.15 |

  A turn he is dealt (the same four columns), he dies 0.57, 0.66, 0.72
  and 0.63 times (at base 6, 0.77, 0.81, 0.80 and 0.71; a sixth
  mercenary 0.52, 0.60, 0.69 and 0.59), lives 392, 360, 298 and 338
  ticks (317, 296, 255 and 297), and deals 10.6, 11.3, 9.9 and 12.7
  damage (12.5, 12.7, 11.1 and 15.3; a mercenary 29 to 46). So the cut
  takes 52 % and 44 % off his cost at act 1 and 38 % and 29 % at acts 2
  and 3, by keeping him alive: he now dies nearly as often as a mercenary,
  and deals a little less than he did. Left over: 1.3 to 1.9 per
  encounter. The study's other levers (power 1, the aura's +2 STR or
  +2 SPD, more constitution) were read at base 6, not on top of this.

  The generalissimo: the change reaches the enemy's officers too, since
  his band holds one at power 3. On the study's mercenary hand at act 2,
  level 10 (n 120, paired), the enemy's pool loses 4.08 ± 0.67 less,
  clears fall from 64.2 % to 45.0 % (−19.2 ± 4.6 points), defeats rise
  from 55.0 % to 64.2 % (+9.2 ± 4.6), and the player's pool loss moves
  +0.67 ± 0.52. The enemy losing less pool fits his officer falling
  later or less often; that is not traced.

  Limits: those of the study (one forced fight, its hand, the driver's
  fixed play). The bank's hands and its generalissimo fights are not
  read.
- **2026-11-12 — the closing board** (§155, 155a to 155c). 150h's board
  line for line at `5d3bcba8`, under the prior table v9 with the
  officer's base mobility 3: the 15 box rows at n=40, the ten checked
  rows extended to n=120, on one `cpx42`, the two anchors locally; then
  Dis Pater's grant pair, n=80 on seeds 7001 to 7080; and a fresh
  `--search` derive on a second `cpx42`. Every batch fetched with exit 0
  at that HEAD (batch 26 and line 27 by hand after a Windows Update
  restart killed the driver, WORKLOG 155a). Pooled into
  `output/board-runs/155a/` by `scratch/146/merge.mjs`; `--report`
  integrity PASS on all 17 rows, 0 WARN; DRIFT 0 FAIL, 16 WARN.

  *Against 150h* (`output/board-runs/150h/`), paired on the seeds
  (`scratch/146/pair.mjs`, only 150h : only 155a), wins of 120 or 40:

  | row | 150h | 155a | paired | p |
  |---|---|---|---|---|
  | arb-regen | 93 | 85 | 19 : 11 | 0.20 |
  | arb-deploy | 113 | 115 | 4 : 6 | 0.75 |
  | wall-king | 86 | 79 | 17 : 10 | 0.25 |
  | wall-queen | 31 | 49 | 6 : 24 | 0.0014 |
  | arb-priest-regen | 80 | 63 | 24 : 7 | 0.0033 |
  | arb-priest-deploy | 103 | 104 | 5 : 6 | 1.0 |
  | arb-gambler-regen | 73 | 63 | 21 : 11 | 0.11 |
  | arb-gambler-deploy | 97 | 101 | 6 : 10 | 0.45 |
  | arb-walk-regen | 34 | 24 | 21 : 11 | 0.11 |
  | arb-walk-deploy | 83 | 92 | 14 : 23 | 0.19 |
  | regen (40) | 31 | 28 | 6 : 3 | 0.51 |
  | deploy (40) | 38 | 35 | 4 : 1 | 0.38 |
  | fire-ablated (40) | 27 | 17 | 13 : 3 | 0.021 |
  | walk-regen (40) | 5 | 4 | 1 : 0 | 1.0 |
  | walk-deploy (40) | 28 | 24 | 8 : 4 | 0.39 |

  150h's doctrine rows are 146f's byte for byte, so against 146f they
  read the same. Against 146f the ARM rows read: arb-regen 65 → 85 (11 :
  31, p 0.003), arb-deploy 95 → 115 (3 : 23, p 0.0001), the walk rows 9
  → 24 (p 0.006) and 45 → 92 (p < 0.0001), the priest 67 → 63 and 96 →
  104, the gambler 62 → 63 and 93 → 101 (none told apart). Act 1 cleared
  on each walk row equals its act-alone row on the same seeds (regen 93
  → 85, deploy 113 → 115), a check the two rows give each other.

  *Act 1 on the ARM walk rows*, pooled over both by instances
  (`scratch/155/act1-pooled.mjs`, self-checked: one batch equals
  `scratch/153/act1-read.mjs`, a batch pooled with itself equals one, two
  batches pooled equal a hand-worked mean), turns per won instance /
  pool an instance: the King 5.59 / 16.19, the bear 5.40 / 14.46, the
  cats 4.53 / 14.99, the Vermin Lords 4.28 / 6.71, the poachers 3.01 /
  4.74, the brigands (acts 1 and 2 on a walk row) 3.00 / 4.90, the rat
  hunt 3.02 / 3.04, the canids 3.00 / 2.25, the wolfpack 3.00 / 2.61,
  the rats' nest 3.02 / 2.58. Every fight is inside its turn target and
  its cost band. On the deploy row alone two costs are under, as at 153f
  and 154a: the Vermin Lords 5.29 (band 6–18) and the rats' nest 1.58
  (2–6).

  *Seam 1 and act 1's wall:* the seam 16.73 regen, 24.46 deploy (band
  19–22 of 40); the wall 0.227 and 0.034 (0.15–0.38). The regen seam
  sits 6.51 ± 1.23 under 150h's on the 74 seeds that crossed on both
  (52 down, 17 up), 1.96 ± 1.47 under 146f's; deploy's is 0.16 ± 0.96
  under 150h's. On the act-alone soldier rows (pool at act 1's clear,
  seeds both cleared), the regen drop is all at 150h → 153f, −6.38 ±
  1.23 on 72 seeds, then 153f → 154a −0.05 ± 0.52 and 154a → 155a −0.15
  ± 0.97; deploy moves −0.66, −0.67 and +1.17 across the same steps,
  each inside its error.

  *Per act on the walk rows* (reach, wall, seam pool with the runs
  crossing; 150h's in brackets):

  | row | act 1 | act 2 | act 3 |
  |---|---|---|---|
  | arb-walk-regen | 0.917, 0.227, 16.73 (85) [0.917, 0.155, 22.44 (93)] | 0.492, 0.424, 12.65 (34) [0.642, 0.377, 15.25 (48)] | 0.242, 0.172 [0.342, 0.171] |
  | arb-walk-deploy | 0.992, 0.034, 24.46 (115) [0.983, 0.042, 24.84 (113)] | 0.883, 0.094, 23.39 (96) [0.858, 0.049, 23.01 (98)] | 0.792, 0.032 [0.783, 0.117] |
  | walk-regen | 0.950, 0.263, 11.25 (28) [0.900, 0.139, 18.16 (31)] | 0.400, 0.375, 10.20 (10) [0.500, 0.350, 15.62 (13)] | 0.200, 0.500 [0.175, 0.286] |
  | walk-deploy | 1.000, 0.125, 21.66 (35) [1.000, 0.050, 21.58 (38)] | 0.825, 0.242, 20.76 (25) [0.900, 0.083, 21.24 (33)] | 0.600, 0.000 [0.775, 0.097] |

  The terminal pair against the wall watch (C17): reach 0.242 and 0.792
  (band 0.40–0.50), wall 0.172 and 0.032 (0.30–0.35). Act 3's one boss,
  the Bandit Queen, kills 5 of 29 instances on regen (150h 7 of 41) and
  3 of 95 on deploy (11 of 94); her forced row clears 49 of 120 against
  31.

  *The bosses in situ*, deaths of instances (`scratch/146/walls.mjs`) and
  turns per won instance, regen / deploy, 150h → 155a: the generalissimo
  14 of 34 → 15 of 32 and 3 of 48 → 3 of 52, turns 5.00 → 4.29 and 5.02
  → 4.32; the witch hunt 15 of 43 → 10 of 27 and 2 of 55 → 7 of 54, turns
  5.42 → 5.00 and 5.30 → 5.02; the King 7 of 52 → 14 of 52 and 1 of 56 →
  2 of 56; the bear 10 of 58 → 11 of 58 and 4 of 62 → 2 of 63.

  *Acts 2 and 3 by encounter*, pooled over the two ARM walk rows, turns
  per won instance / pool an instance, where a value is outside its
  target or band: act 2, the ronin-vs-mages 3.57 / 13.82 (both over),
  the deserters' cost 1.70 and the highwaymen's 1.24 (under), the
  generalissimo's turns 4.31 (under); acts 2 and 3, the adventurer with
  guards' turns 2.13 (under); act 3, the plague doctors' turns 2.16, the
  dark magic posse's 3.29 and the plague spreaders' 3.18 (under), the
  infernal column's cost 9.79 (over), the plague victims' 0.17 and the
  Queen's 9.69 (under). The rest inside both.

  *The parity gaps (C16)*, the class against the soldier on the same
  seeds (only the class : only the soldier): the priest −18.3 on regen
  (63 against 85; 7 : 29, p 0.0003) and −9.2 on deploy (104 against 115;
  3 : 14, p 0.013); the gambler −18.3 (63; 7 : 29, p 0.0003) and −11.7
  (101; 3 : 17, p 0.0026). The priest's and the gambler's regen rows
  pair alike against the soldier but differ on 28 of 120 seeds. Against
  154a's rows on the same seeds (154a : 155a): the soldier 85 → 85 (7 :
  7) and 113 → 115 (2 : 4); the priest 80 → 63 (21 : 4, p 0.0009) and
  103 → 104 (5 : 6); the gambler 65 → 63 (11 : 9) and 97 → 101 (4 : 8).
  The priest's regen defeats by encounter, 154a → 155a: the King 15 →
  21, the bear 14 → 22, the cats 4 → 6, the wolfpack 0 → 2, the rest 7
  → 6; 40 → 57. Between those rows ride §154's kits, the prior table v9
  and the officer's base mobility; none is isolated.

  *The rest of the drift table:* banks 126.7 regen and 92.2 deploy, in
  band; deploy's transactions 0.733 against 0.80–1.00 (WARN); fires 4.42
  and 4.81, in band; pacing on the walk rows, all acts pooled, normal
  2.94 and 2.89, elite 4.28 and 4.05, boss 5.20 and 5.12, all in band;
  the fire channel 0.275 against 0.05–0.15 (WARN), the fire-ablated
  doctrine row 27 → 17; the ceilings +0.075, +0.125, +0.075 and +0.125
  (two WARN, the ARM over doctrine on the deploy shapes); the anchors
  pure-random 6 and greedy 7 of 40, random < greedy < the ARM ok.

  *The fresh derive*, the registry's line, 4 h 15 min, exit 0: the best
  of 96 vectors trains at 57.7 % before refinement and after (15 of 26),
  and wins 1 of 6 held-out (146b: 42.3 % and 50.0 %, 2 of 6). The
  deployed vector wins 24 of 40 on the doctrine walk row, 92 of 120
  under the ARM; the search finds nothing above it.

  *Dis Pater's grant pair* (`scratch/155/grant-paired.mjs`, 88b's terms;
  it reads all zero on the control against itself and matches
  `pair.mjs` on a known pair): the control wins 57 of 80, the grant 64.
  Δwin +0.087 (11 : 4, z 1.81, sign test p 0.12), ΔfinalPool +2.23,
  ΔfinalBits +663, acts cleared +0.063. The grant arm is never offered
  him at a port (0 offers; the summary's `daemon` column holds the
  start idol alone, mars, so it cannot show a grant); the control is
  offered him 25 times and buys him 17 times, in 17 runs, all in acts 2
  and 3, at 40 bits. On those 17 seeds the pair ties (0 : 0, Δpool
  +0.41); the margin is the other 63 (11 : 4, Δpool +2.71), a split on
  the control's own path, so descriptive. The grant arm buys more at
  ports, 5.30 a run against 4.42. v9's row for him: meanDelta +22.9 at
  n=88, signable (the port +43.0 at 47, a reward pick −0.07 at 41). As
  at 88b, no arm clears z 2 at n=80; the read is fit for a sign, not a
  magnitude.

  Artifacts (ignored, this machine): the 28 batches,
  `output/box-batches/2026111{1,2}-*-5d3bcba8/`, the pooled board and
  its report in `output/board-runs/155a/`, the anchors in
  `output/155a-anchors/`, the derive's vector in
  `output/box-batches/20261111-235011-5d3bcba8/best-strategy.json`, the
  logs in `scratch/155/`. Detail: WORKLOG §155, 155a to 155c.
- **2026-11-12 — the priest's regen row under v8** (§155, 155h). The
  board's arb-priest-regen line with the ARM on the prior table v8
  (`--prior-table`, the file from git at `07ce8ed5` carried to the box,
  sha256 `76e7e2e1` on both ends), n=120 on seeds 1 to 120, at
  `f6787d04` (the board's game; the commits since `5d3bcba8` are docs and
  the roster table, which this row does not read), one `cpx42`, 28 min,
  exit 0. Act 1 cleared 66 of 120. Paired on the seeds
  (`scratch/146/pair.mjs`): against the board's row under v9 (63), 5 : 8,
  p 0.58, not told apart; against 154a's row under v8 at `8ebca66d`
  (80), 20 : 6, p 0.009; against the soldier's row on the board (85), 8 :
  27, p 0.002. Its defeats by encounter: the King 19, the bear 22, the
  cats 6, the rest 7 (the board's v9 row 21, 22, 6 and 8; 154a's 15, 14,
  4 and 7). So the priest's regen drop is not the table's: it came with
  the game between `8ebca66d` and `5d3bcba8`, §154's kits and the
  officer's base mobility 3, none isolated. The bear's fight fields
  wolves, whose Harry is §154's; the King's fields no officer.
- **2026-11-12 — the sheet amended under arm A** (§155g, user-signed).
  Act 1's entries re-pinned at the closing board's values: the six act-1
  win refs (soldier 0.708 / 0.958, priest 0.525 / 0.867, gambler 0.525 /
  0.842), the banks 126.7 / 92.2, the firer's fires 4.42, the deploy
  row's 4.81 (a literal in `board.ts`), the transaction rates 0.275 /
  0.733, and the forced King 0.658 (act 1) and Queen 0.408 (act 3). Seam
  1 and act 1's wall became a band a vector, each walk row reading its
  own: the seam regen 0.37–0.47 and deploy 0.56–0.66 of max (each ±2
  pool), the wall regen 0.15–0.31 and deploy 0.00–0.11 (each ±0.08). One
  band wide enough for both vectors, 0.40–0.64 of max by 146g's margins,
  would have held 153f's regen seam drop (22.44 → 16.73) as a PASS. The
  fire channel, the terminal pair and the pacing bands unchanged. The
  values are the sheet's (`tests/fuzz/board/signed-sheet.json`, its
  2026-11-12 entry). Read on its own board (`output/board-runs/155a/`):
  every act-1 entry and both seam and wall bands PASS, 0 FAIL, 9 WARN
  (before the re-pin: 16): the terminal pair and derived win on the walk
  rows, the fire channel 0.275, and the ceilings on deploy and
  walk-deploy (+0.125). Its control, the same sheet on 150h's board: the
  regen seam 22.44 WARNs against 14.8–18.8, as do the priest's and the
  gambler's regen refs, the deploy row's transactions (0.900) and the
  Queen (0.258).
- **2026-11-20 — the census of falls** (§160.5, 160.5d). A push or a pull
  into chasm or deep water drops its victim since `3c967784`. Seeds 1–20,
  the deploy vector (`tests/fuzz/fixtures/92c2-winner.json`, the
  harness's Soldier), full runs, local, at `6f449b0a` and paired at
  `be14743d` (the commit before the fall), by `scratch/160.5/fall-census.ts`
  (a wrap on `World.landForcedMove` and the bus's `unit:fell`, which agreed:
  33 and 33; forced moves 491 and 491). After: 577 battles, 491 forced
  moves, **33 falls in 14 battles** (2.4% of battles; 1 in 15 forced
  moves). By the victim's side: enemy 20, a camp's 7, the player's 6. By
  pusher: the player's grenadiers 21, telekinetics 4, adventurer 2; the
  enemy's grenadiers 6 (the player's 6, all in seed 4: four in its battle
  20 and two in its battle 22, both on the isthmus). By board: icebergs 21 (deep
  water), isthmus 7 (deep water), the spiral 5 (chasm); none on
  `junctionAmbush`'s chasms in 58 battles. Before: 537 battles, 435 forced
  moves, 0 falls (the control). Paired outcomes: 19 seeds end where they
  ended before; seed 8 goes farther (died in act 1, now in act 3, its run
  holding 9 falls); seed 19 completes in both. Twenty seeds read the rate,
  not the balance, which is §162's board.
- **2026-11-26 — the prior table v10, and the newcomers' desk read**
  (§162, 162a and 162b). The registry's recipe at `c339879d`, §161.5's
  HEAD (20 draftable units: the grenadier and the ninja uncommon, the
  telekinetic and the cavalier rare; the adventurer's Snag and the
  ronin's whirlwind; the newcomers enemy-side in acts 2 and 3), 154g's
  three lines byte for byte: batches `20261126-193209`, `-210343` and
  `-223426`, all `-c339879d`, on one `cpx42`, each fetched with exit 0
  and the box destroyed by its driver; 4 h 34 min from creation to
  teardown, 30.9 CPU-hours (the sum of `timings.csv`, which reads v9's
  batches as 32.3, the figure v9's entry gives). `npm run prior:table`:
  40 items from 4,032 long-horizon decisions (17,754 long-horizon rows
  of 129,796), 38 over the floor of 80; Mercury (77) and Minerva (70)
  under it (v9: 154, 97), Hecate (137) and Janus (81) over it (v9: 65,
  100). Every newcomer has a row: the grenadier n=318, the ninja 297,
  the cavalier 164, the telekinetic 151. The coverage test failed on the
  four unit PENDING lines before they were dropped (its rule 3, the
  control) and passed after, 7 of 7.

  *The bank completed 84 of 120 runs* (v9's 97), paired on the seeds
  (`scratch/154/complete-pair.mjs`): 9 seeds completed on v10's bank
  alone, 22 on v9's alone, p 0.029. Defeats by act, v9 → v10: act 1
  4 → 8, act 2 17 → 19, act 3 2 → 9. Two changes ride together, the
  content between `07ce8ed5` and `c339879d` and the prior each bank ran
  under (v10's under v9, v9's under v8); neither is isolated. The board
  reads the acts at 162e.

  *The table moved up a little* (`scratch/154/compare-tables.mjs`): the
  mean margin over items +0.1 → +2.7; daemons +17.7 → +20.9, packets
  +3.1 → +8.3, units −14.6 (16) → −10.6 (20). Each item's move in its
  clustered errors (`scratch/154/move-z.mjs`): the 16 units v9 read move
  with an rms of 0.95, none past two (v8 → v9: 0.85); the 12 idols with
  an rms of 1.23, none past two (v8 → v9: 1.45), the largest Janus
  +58.0 ± 29.6 and Moneta +27.7 ± 14.3, both at 1.9.

  *The units' worth*, by `scratch/154/item-worth.mjs`. Its check: n and
  meanΔ equal the table's on 20 of 20 units and 12 of 12 idols, 0
  mismatches. Errors are clustered by run. v9's numbers in brackets; the
  newcomers in bold:

  | unit | rarity | all | recruit (free) | port (bought) |
  |---|---|---|---|---|
  | healer | common | +9.9 ± 9 [+16.5] | −3.0 ± 10 (464) [+32.4] | +32.7 ± 14 (261) [−16.6] |
  | rioter | common | −2.4 ± 9 [−16.2] | −4.5 ± 10 (546) [−14.6] | +1.7 ± 16 (280) [−18.6] |
  | mercenary | common | −9.9 ± 7 [−17.5] | −3.6 ± 10 (497) [−23.3] | −20.5 ± 11 (299) [−8.9] |
  | archer | common | −28.8 ± 9 [−17.1] | −30.1 ± 11 (484) [−19.7] | −26.3 ± 15 (263) [−12.5] |
  | rogue | common | −40.2 ± 8 [−29.5] | −41.4 ± 10 (471) [−31.0] | −38.1 ± 16 (278) [−27.2] |
  | gunslinger | uncommon | +21.8 ± 11 [+11.5] | +23.7 ± 15 (191) [+29.5] | +19.0 ± 15 (128) [−26.5] |
  | **grenadier** | uncommon | +15.4 ± 12 | +13.1 ± 14 (219) | +20.5 ± 22 (99) |
  | ronin | uncommon | +13.1 ± 13 [+3.2] | +21.6 ± 16 (207) [+26.8] | −4.5 ± 17 (99) [−36.9] |
  | mage | uncommon | +5.5 ± 12 [−5.1] | −3.8 ± 14 (203) [+2.7] | +23.1 ± 21 (107) [−18.8] |
  | **ninja** | uncommon | +3.6 ± 12 | +7.7 ± 15 (190) | −3.9 ± 18 (107) |
  | adventurer | uncommon | −1.4 ± 13 [−28.4] | −10.0 ± 12 (201) [−6.6] | +17.6 ± 28 (91) [−70.7] |
  | catapult | rare | +4.7 ± 18 [−28.7] | −10.3 ± 18 (119) [−49.2] | +37.2 ± 33 (55) [+13.7] |
  | reaver | rare | −2.9 ± 17 [−26.3] | −3.7 ± 20 (114) [−12.2] | −0.5 ± 29 (41) [−62.7] |
  | corrupter | rare | −9.6 ± 14 [−19.8] | −14.4 ± 20 (119) [−15.1] | −1.1 ± 15 (67) [−27.5] |
  | halberdier | rare | −21.8 ± 12 [−30.9] | −30.6 ± 13 (121) [−12.7] | −5.9 ± 25 (67) [−81.7] |
  | **telekinetic** | rare | −35.0 ± 14 | −32.0 ± 17 (114) | −44.2 ± 25 (37) |
  | officer | rare | −38.1 ± 19 [−36.0] | −10.6 ± 19 (119) [−28.3] | −116.2 ± 36 (42) [−57.2] |
  | **cavalier** | rare | −40.0 ± 17 | −40.7 ± 20 (120) | −37.9 ± 32 (44) |
  | stormcaller | legendary | −7.9 ± 11 [+18.8] | +10.1 ± 12 (197) [+34.7] | −41.0 ± 18 (107) [−11.3] |
  | shaman | legendary | −47.4 ± 12 [−27.9] | −51.1 ± 13 (199) [−14.4] | −41.3 ± 24 (120) [−55.3] |

  *The newcomers against their tiers, taken free* (the rarity protocol's
  step 1). Every newcomer's recruit row is over 80, so no grant pair
  runs (lean 5 of §162's cut). The uncommons: the grenadier +13.1 ± 14
  and the ninja +7.7 ± 15, against the gunslinger +23.7, the ronin
  +21.6, the mage −3.8 and the adventurer −10.0. The rares: the
  telekinetic −32.0 ± 17 and the cavalier −40.7 ± 20, against the
  reaver −3.7, the catapult −10.3, the officer −10.6, the corrupter
  −14.4 and the halberdier −30.6; the two newcomers are their tier's
  lowest free rows, the halberdier within an error of both. Their
  dispositions are 162e's.

  *Bought against kept bits* (TODO's Round 17 watch): 13 of the 20
  units' bought rows sit below the null (mean −11.5), 10 of the 16 that
  v9 read (mean −10.3; v9 15 of 16, −32.4, which the reader reproduces
  on v9's sources). Taken free, 15 of 20 sit below (mean −10.7; the 16
  13 of 16, −10.1; v9 11 of 16, −6.3).

  *The fire census* (`scratch/162/fire-census.ts`, 160.5d's census of
  falls extended to count every action's casts by its id and its
  caster's side and archetype): seeds 1–20 of the deploy vector, full
  runs, local, at the board's code (the census reads no prior table),
  43 s, 432 battles. Every run ends in defeat, 15 in act 1 and 5 in act
  2 (160.5d's census: 19 of 20 on both arms), so act 3's fights are not
  in it and the board reads them. Its checks: falls on two surfaces 9
  and 9; the ninja's blink 44 casts against 44 `unit:dashed` blinks; no
  caster unresolved. Casts, the player's side, with the battles that
  fielded the unit (corrected at 171c, the first counts in brackets: the
  census looked a unit placed at a battle's setup up in the previous
  battle's world; rerun at `5f277acc` with the world taken at `addUnit`,
  every cast and fall is the same, and rerun without, the first counts
  come back): the grenadier (42 [22]) grenade 146; the ninja (35 [7])
  dagger 330 and blink 44; the cavalier (10 [3]) sabre 50 and charge 6;
  the telekinetic (5 [1]) punch 11 and repulse 10. The enemy's side: the
  grenadier (12 [11]) grenade 82; the cavalier (8 [3]) sabre 38 and
  charge 7; the ice mage (1 [0]) icicle 4 and ice storm 1; no enemy ninja
  or telekinetic. In the camps: the warlock (41 [44]) jinx 16 and hex 9;
  the ice mage (19 [23]) icicle 8 and ice storm 5. Falls: 9 in 6
  battles (160.5d: 33 in 14 of 577). By pusher: the player's grenadiers
  4 (a bandit and three wolves), the enemy's grenadiers 3 (all the
  player's, seed 4 on the isthmus, as at 160.5d), the player's
  telekinetic 2 (a bandit and a camp's archer).

- **2026-11-27 — the closing board at v10** (§162, 162c and 162d). 155a's
  board line for line at `5f277acc`, under the prior table v10: the 15
  box rows at n=40, the ten checked rows and the fire channel's two rows
  (regen, fire-ablated) extended to n=120, 27 batches on `cpx42` boxes,
  the two anchors locally; and a fresh `--search` derive on a second
  `cpx42`. Every batch fetched with exit 0 at that HEAD (the drivers
  died with a PC restart at 02:12Z; batch 9 fetched by hand, lines 10 to
  27 relaunched verbatim on a fresh box, the derive watched to its end,
  WORKLOG 162c). Box time: the board 8 h 1 min over two boxes, the
  derive 5 h 21 min. Pooled into `output/board-runs/162c/` by
  `scratch/146/merge.mjs`; `--report` integrity PASS on all 17 rows, 0
  WARN; DRIFT 0 FAIL, 12 WARN.

  *The roster table v9*, from the eight ARM rows: 26,985 battles in 52
  buckets, every newcomer drafted by all three characters (the
  grenadier in 1,973 battles, the ninja 1,508, the telekinetic 784, the
  cavalier 386, counted in the raw sidecars).

  *Against 155a* (`output/board-runs/155a/`), paired on the seeds
  (`scratch/146/pair.mjs`, only 155a : only 162c; its control, a row
  against itself, reads 0 : 0 on 85 wins, and an awk join gives the
  wall-queen pair the same), wins of 120 or 40:

  | row | 155a | 162c | paired | p |
  |---|---|---|---|---|
  | arb-regen | 85 | 85 | 11 : 11 | 1.0 |
  | arb-deploy | 115 | 114 | 5 : 4 | 1.0 |
  | wall-king | 79 | 75 | 11 : 7 | 0.48 |
  | wall-queen | 49 | 34 | 19 : 4 | 0.0026 |
  | arb-priest-regen | 63 | 76 | 6 : 19 | 0.015 |
  | arb-priest-deploy | 104 | 103 | 5 : 4 | 1.0 |
  | arb-gambler-regen | 63 | 68 | 13 : 18 | 0.47 |
  | arb-gambler-deploy | 101 | 107 | 8 : 14 | 0.29 |
  | arb-walk-regen | 24 | 15 | 13 : 4 | 0.049 |
  | arb-walk-deploy | 92 | 83 | 17 : 8 | 0.11 |
  | regen (40 shared) | 28 | 22 | 7 : 1 | 0.070 |
  | deploy (40) | 35 | 37 | 1 : 3 | 0.63 |
  | fire-ablated (40 shared) | 17 | 19 | 2 : 4 | 0.69 |
  | walk-regen (40) | 4 | 2 | 3 : 1 | 0.63 |
  | walk-deploy (40) | 24 | 24 | 6 : 6 | 1.0 |

  Of 15 tests, the wall-queen row alone clears a Bonferroni line
  (0.0033). The regen and fire-ablated rows read 64 and 51 of 120.

  *Act 1 on the ARM walk rows*, pooled over both by instances
  (`scratch/155/act1-pooled.mjs`; 155a's pool reproduces its entry's
  figures, and a row pooled with itself gives the same rates), turns per
  won instance / pool an instance: the King 5.61 / 16.38, the bear 5.37 /
  13.69, the cats 4.61 / 17.15, the Vermin Lords 4.31 / 6.90, the
  poachers 3.01 / 5.05, the brigands 3.01 / 4.89, the rat hunt 3.03 /
  3.06, the canids 3.00 / 2.31, the wolfpack 3.00 / 2.41, the rats' nest
  3.03 / 2.74. Every fight is inside its turn target and its cost band;
  each value within 0.1 turns and 2.2 of pool of 155a's. On the deploy
  row alone one cost is under, the rats' nest 1.79 (155a: it and the
  Vermin Lords).

  *155g's sheet:* the seam 16.41 regen, 24.32 deploy (bands 14.8–18.8,
  22.4–26.4); act 1's wall 0.190 and 0.034 (0.15–0.31, 0.00–0.11); the
  six act-1 refs: arb-regen 0.708, arb-deploy 0.950, the priest 0.633
  (band 0.45–0.60, WARN, over) and 0.858, the gambler 0.567 and 0.892;
  banks 120.1 and 85.1, fires 4.68 and 5.28, transactions 0.308 and
  0.875 (0.63–0.83, WARN, over); the King's forced row 0.625; the
  Queen's 0.283 (0.31–0.51, WARN, under). Pacing, all acts pooled: the
  deploy row's elite 3.95 (4.0–5.0, WARN); act 1's two elites alone, the
  cats 4.61 and the Vermin Lords 4.31, are inside.

  *The fire channel*, regen − fire-ablated on 120 shared seeds: 0.108
  (band 0.05–0.15, PASS), 18 : 5 (p 0.011); on seeds 1 to 40 alone
  0.075 (22 against 19). 155a read 0.275 at n=40 (28 against 17, 11 : 0).

  *Acts 2 and 3 by encounter*, pooled over the two ARM walk rows
  (`scratch/162/acts-pooled.mjs`, act1-pooled's sums over every fight,
  labelled by act; its act-1 rows equal act1-pooled's on both boards,
  and on 155a's rows its acts 2 and 3 give the figures of 155a's entry),
  155a's in brackets, where a value is outside its target or band or
  moved: act 2, the ronin-vs-mages 3.45 / 13.69 (both over) [3.57 /
  13.82], the deserters' cost 1.52 and the highwaymen's 1.37 (under)
  [1.70, 1.24], the generalissimo's turns 4.31 (under) [4.31], the
  Brigand Champions 4.45 / 16.49 [4.21 / 12.17], the warband vanguard
  4.10 / 10.92 [4.53 / 12.79], the witch hunt 5.20 / 14.36 [5.01 /
  12.36]; acts 2 and 3, the adventurer with guards' turns 2.09 (under)
  [2.13], the Artillery Company 3.00 / 5.88 [3.00 / 3.01]; act 3, the
  Queen 5.21 / 11.13, inside now [5.07 / 9.69], the dark magic posse's
  turns 3.13 [3.29], the plague spreaders' 3.03 [3.18] and the plague
  doctors' 2.12 [2.16] (under), the infernal column's cost 8.48 [9.79]
  and the Miscreants' 7.32 [2.61] (over), the plague victims' 0.19
  [0.17] (under), the Elemental Trio 3.03 / 2.92 [3.00 / 3.20].

  *Deaths by encounter*, pooled over the two ARM walk rows
  (`scratch/146/walls.mjs`, traces equal to defeats on all four rows),
  155a → 162c, by the trace's sector: 124 → 142 in all. Act 1: 40 → 41.
  Act 2: the Brigand Champions 3 → 15, the witch hunt 17 → 24, the
  generalissimo 18 → 14, the ronin-vs-mages 17 → 16, the warband
  vanguard 7 → 6, the Artillery Company 0 → 4, the rest 8 → 5; 70 → 84.
  Act 3: the Queen 8 → 6, the Artillery Company 1 → 2, the rest 5 → 9;
  14 → 17. In situ, deaths of
  instances regen / deploy: the generalissimo 11 of 24 and 3 of 48, the
  witch hunt 14 of 26 and 10 of 55, the King 12 of 49 and 3 of 56, the
  bear 8 of 56 and 1 of 62, the Queen 3 of 18 and 3 of 86 (155a 5 of 29,
  3 of 95).

  *The Artillery Company*, the enemy grenadier's fight: 266 instances
  over the two walk rows, 262 won, 3.00 turns, 5.88 a pool an instance
  (band 2–6), 6 runs ended in it (155a 279, 278, 3.00, 3.01, 1). The
  fire census's falls by the enemy's grenadiers: 3 in 432 battles, all
  the player's units, on one seed (BALANCE 2026-11-26).

  *The parity gaps (C16)*, the class against the soldier on the same
  seeds (only the class : only the soldier): the priest −7.5 on regen (76
  against 85; 6 : 15, p 0.078) and −9.2 on deploy (103 against 114; 4 :
  15, p 0.019); the gambler −14.2 (68; 3 : 20, p 0.0005) and −5.8 (107;
  3 : 10, p 0.092). 155a: the priest −18.3 and −9.2, the gambler −18.3
  and −11.7.

  *The terminal pair against the wall watch (C17)*: reach 0.150 and
  0.717 (band 0.40–0.50), wall 0.167 and 0.035 (0.30–0.35); 155a 0.242
  and 0.792, 0.172 and 0.032. Per act on the walk rows (reach, wall):
  arb-walk-regen act 2 0.417, 0.500 [0.492, 0.424]; arb-walk-deploy act
  2 0.858, 0.126 [0.883, 0.094].

  *The ceilings:* arb − doctrine +0.175 on regen (120 shared seeds,
  WARN), +0.075 deploy, +0.125 walk-regen (WARN), +0.075 walk-deploy;
  the anchors pure-random 4 and greedy 6 of 40, random < greedy < the
  ARM ok.

  *The newcomers on the board*, the share of the eight ARM rows' 960
  runs that field a unit at some hop (the raw sidecars): the grenadier
  0.227 and the ninja 0.171 (the uncommons: the ronin 0.458, the mage
  0.222, the gunslinger 0.126, the adventurer 0.042); the telekinetic
  0.120 and the cavalier 0.053 (the rares: the catapult 0.164, the reaver
  0.107, the halberdier 0.093, the officer 0.032, the corrupter 0.021).

  *The fresh derive*, the registry's line, 5 h 9 to 5 h 19 min by its
  watcher's polls, exit 0: the
  best of 96 vectors trains at 23.1 % before refinement and 26.9 % after
  (7 of 26), and wins 1 of 6 held-out (155a: 57.7 % both, 1 of 6). The
  deployed vector wins 24 of 40 on the doctrine walk row, 83 of 120
  under the ARM; the search finds nothing above it.

  Artifacts (ignored, this machine): the 27 board batches and the
  derive's, `output/box-batches/20261127-*-5f277acc/`, the pooled board
  and its report in `output/board-runs/162c/`, the anchors in
  `output/162c-anchors/`, the derive's vector in
  `output/box-batches/20261127-002025-5f277acc/best-strategy.json`, the
  logs in `scratch/162/`.
- **2026-11-27 — the sheet re-pinned at v10** (§162, 162f, user-signed).
  Act 1's refs at the closing board's values, no content moved (162e's
  first call, signed 2026-11-27): the six act-1 win refs (soldier 0.708
  / 0.950, priest 0.633 / 0.858, gambler 0.567 / 0.892), the banks
  120.1 / 85.1, the firer's fires 4.68, the deploy row's 5.28 (a literal
  in `board.ts`), the transaction rates 0.308 / 0.875, and the forced
  King 0.625 (act 1) and Queen 0.283 (act 3). The Queen's row fell 49 →
  34 of 120 against 155a with no cause read, named in the sheet's entry.
  Held: seam 1 and act 1's wall by vector (16.41 and 24.32 of 40, walls
  0.190 and 0.034, each inside 155g's band), the terminal pair, the
  pacing bands and the fire channel's signed +0.10. The values are the
  sheet's (`tests/fuzz/board/signed-sheet.json`, its 2026-11-27 entry),
  written by `scratch/162/amend-sheet.mjs`. Read on its own board
  (`output/board-runs/162c/`): every re-pinned entry PASS, 0 FAIL, 9
  WARN (before the re-pin: 12): the terminal pair and derived win on the
  walk rows, the deploy walk's elite turns 3.95 (against 4.00), and the
  ceilings on regen (+0.175) and walk-regen (+0.125). Its control, the
  same sheet on 155a's board: the priest's regen row (0.525), the deploy
  row's transactions (0.733) and the Queen (0.408) WARN, 12 in all.

  *Acts 2 and 3 at 162c, Rounds 21 and 22's starting points* (arrivals
  at the act's boss, reach, wall, the seam out of the act with the runs
  that crossed it; 146f's are in the 2026-11-03 entry; by encounter and
  the deaths, the board's entry above):

  | row | act 2 (The Start) | act 3 (The Deep End) |
  |---|---|---|
  | arb-walk-deploy | 103, 0.858, 0.126, 21.36 (90) | 86, 0.717, 0.035 |
  | arb-walk-regen | 50, 0.417, 0.500, 14.80 (25) | 18, 0.150, 0.167 |
  | walk-deploy (doctrine) | 33, 0.825, 0.121, 20.17 (29) | 28, 0.700, 0.143 |
  | walk-regen (doctrine) | 9, 0.225, 0.556, 17.00 (4) | 2, 0.050, 0.000 |

- **2026-11-28 — the conscript at power 0, a desk read** (§166, 166f).
  Two local probes, run before his numbers were picked; neither is a
  board, and the bot is greedy with no searcher.

  *The body* (`scratch/166f/duel.ts`): mercenary teams on 40 procedural
  act-2 boards, one side given a candidate's stats at the mercenary's
  growth, each side in turn, 80 fights a row. The mirror, the control,
  wins 46 % and 56 % of its 5 v 5s.

  | body | 5 v 5, level 1 / 6 | 6 v 5, level 1 / 6 |
  |---|---|---|
  | the mercenary (mirror) | 46 % / 56 % | 78 % / 84 % |
  | CON 20 | 31 % / 39 % | 64 % / 71 % |
  | CON 18 | 26 % / 30 % | 56 % / 61 % |
  | DEF 1 | 31 % / 31 % | 63 % / 61 % |
  | STR 2 | 14 % / 13 % | 39 % / 44 % |
  | CON 20 DEF 1 | 13 % / 16 % | 33 % / 38 % |
  | CON 18 STR 2 DEF 1 | 6 % / 1 % | 6 % / 10 % |

  *The run* (`scratch/166f/arms*.mjs`): act 2 alone (`--act=2 --hops=11
  --strategy=greedy`), 20 seeds an arm, every body at level 6, power 0
  unless said. Wins · runs that reached the boss · mean hop (0 to 10):

  | roster | wins | boss | hop |
  |---|---|---|---|
  | 10 mercenaries | 0 | 2 | 5.1 |
  | 10 conscripts, STR 2 | 10 | 18 | 9.4 |
  | 10 conscripts, CON 18 STR 2 DEF 1 | 7 | 16 | 9.3 |
  | 10 conscripts, the mercenary's body | 12 | 19 | 9.6 |
  | 5 and 5, STR 2 | 1 | 11 | 8.0 |
  | the company (6 mercenaries, 4 archers) | 0 | 2 | 5.6 |
  | and 4 mercenaries / 4 conscripts, STR 2 | 0 / 1 | 3 / 6 | 5.7 / 6.5 |
  | and 8 mercenaries / 8 conscripts, STR 2 | 0 / 1 | 2 / 10 | 5.8 / 7.5 |
  | and 8 conscripts, CON 18 STR 2 DEF 1 | 2 | 6 | 6.9 |
  | and 8 conscripts, CON 15 STR 1 DEF 1 | 1 | 5 | 6.5 |
  | and 8 conscripts, a ghoul's body | 0 | 5 | 5.8 |
  | and 8 conscripts, STR 2, power 1 | 0 | 2 | 5.2 |
  | 4 archers and 8 conscripts, STR 2 | 1 | 18 | 9.4 |

  Read: power 0 carries him and his body barely does. Ten conscripts
  reach the boss in 16 to 19 runs of 20 whatever their stats, since a
  hand that costs no morale loses none in battle but at a turn's cap;
  drafted into the company, eight at STR 2 are worth about 1.7 hops over
  eight mercenaries and only a ghoul's body draws level. At power 1 the
  same body is a little under the mercenary, as a weaker body should be.
  Twenty seeds and one bot: the directions, not the sizes, are the read.

- **2026-11-29 — what would make a human wave, a desk read** (§166, 166g).
  The user found power 0 too strong on a common and asked for designs.
  Prototyped in a detached worktree at `1919d0d3`
  (`scratch/166g/prototype.mjs`), on 166f's harness: act 2 alone, the
  greedy bot, every body at level 6, the conscript's body CON 18 STR 2
  DEF 1 throughout; `scratch/166g/arms*.mjs`. The controls reproduce
  166f's: as built, eight in the company 2 wins, 6 at the boss, hop 6.9;
  ten alone 7, 16, 9.3.

  *Ten of him and nothing else*, where a design is degenerate or it isn't
  (runs that reached the boss · mean hop; 20 seeds, † 40):

  | roster | boss | hop |
  |---|---|---|
  | 10 mercenaries † | 3 of 40 | 4.9 |
  | as built, power 0 | 16 of 20 | 9.3 |
  | power 1, and each one drawn draws another card (to 10) | 1 of 20 | 2.5 |
  | power 0, a fallen one sits out the encounter | 4 of 20 | 5.6 |
  | power 1, and each brings one summoned body † | 2 of 40 | 3.1 |
  | power 1, and each keeps two summoned bodies up † | 23 of 40 | 8.0 |

  *Drafted into the company* (40 seeds; the company alone 8 of 40, 5.8):

  | drafted | boss | hop |
  |---|---|---|
  | 4 mercenaries / archers / rogues / healers / rioters | 7 / 6 / 6 / 10 / 8 | 5.5 / 5.3 / 4.7 / 5.7 / 5.7 |
  | 4 ronin / grenadiers (uncommon) | 10 / 11 | 6.2 / 6.0 |
  | 4 conscripts as built | 9 | 6.2 |
  | 4 conscripts at power 1 | 6 | 4.9 |
  | 4 at power 0, a fallen one sits out | 10 | 5.9 |
  | 1 / 2 / 4 officers as shipped | 5 / 6 / 5 | 5.6 / 4.7 / 3.9 |
  | 1 / 2 / 4 officers who call conscripts, 8 s, two live | 10 / 14 / 20 | 6.5 / 7.3 / 7.7 |
  | 1 / 2 / 4 officers who call conscripts, 15 s, two live | 10 / 13 / 15 | 6.5 / 6.7 / 7.0 |

  Read: a wave that charges morale by the body loses, one that charges
  nothing can't, and the fix is a free body limited by something else (a
  supply, or a caller's clock). A called conscript is a summon, booked at 0
  already. The caller's worth grows slowly with copies, and the clock moves
  it. Four conscripts as built read with the good uncommons, so the trouble
  is the stack. A mean hop's error here is about 0.4, so only the larger
  gaps are a read. The callers' arm gave the ability to the enemy's officers
  too, three entries' worth. Two bodies called once each read as one did
  (5.2 and 5.2 at four copies), and why was not looked at.

- **2026-11-30 — what a dodge's share does, a desk read** (§167's kickoff).
  At `64d23385`, nothing built: two probes over the shipped game
  (`scratch/167/`, outputs in its `out/`).

  *How many strikes a carrier meets* (`strikes.ts`, observing only). Seeds
  1000 to 1199 on `greedy` (4,019 battles) and `pure-random` (4,106); a
  life is one unit in one turn, since a turn builds its units afresh. Its
  checks: strikes counted equal the bus's `unit:attacked` (286,954 and
  285,079); every strike outside an action's boundary is a stormcaller's,
  the chain's later hops; the control, every boundary's strike counted as
  evadable (20 seeds, same battles), moves the not-evadable column to 0
  but for those hops. Evadable strikes a life, greedy / random (the last
  three columns summed from rounded shares, good to a point or two):

  | unit, side | lives | a life | lives that meet 3 or more | 4 or more | 5 or more |
  |---|---|---|---|---|---|
  | rogue, player | 468 / 395 | 4.72 / 4.45 | 70 / 66 % | 56 / 53 % | 40 / 38 % |
  | ninja, player | 308 / 237 | 7.60 / 7.45 | 90 / 92 % | 80 / 82 % | 69 / 71 % |
  | adventurer, player | 193 / 164 | 5.79 / 5.62 | 77 / 74 % | 62 / 64 % | 46 / 52 % |
  | rogue, enemy | 236 / 219 | 2.78 / 2.80 | 59 / 63 % | 26 / 26 % | 9 / 9 % |
  | adventurer, enemy boss | 35 / 41 | 4.66 / 4.61 | 97 / 91 % | 77 / 76 % | 54 / 44 % |

  Of the HP these lose to strikes, 84 to 97 % goes to evadable ones. At
  most 1.5 % of the strikes met find the carrier held (stunned, frozen or
  panicked).

  *A prototype of the meter* (`share.ts`, patched over `applyDamage` in its
  own process: n a strike, dodged at d, empty at each spawn). One forced
  fight a run from a fresh start, on the officer study's shape: three
  mercenaries, two archers and the carrier, no daemon, seeds 1 to 40, every
  arm on the same seeds. Its checks: a share of 0 replays the unpatched
  fight on every seed of every fight; dodges equal `unit:missed`; each
  life's dodged strikes are the ones `floor(k·n/d)` names. Five fights
  pooled (brigands and the wolfpack at level 3, deserters and the Elemental
  Trio at 6, the Miscreants at 9; 200 runs a row), the player's pool lost a
  fight, the change ± one standard error, and the lives that dodge at all:

  | share | rogue | ninja | adventurer |
  |---|---|---|---|
  | none | 10.68 | 10.38 | 10.03 |
  | 1 in 6 | −0.28 ± 0.09 · 29 % | −0.03 ± 0.12 · 57 % | −0.33 ± 0.11 · 49 % |
  | 1 in 5 | −0.33 ± 0.10 · 40 % | −0.25 ± 0.20 · 69 % | −0.43 ± 0.14 · 60 % |
  | 1 in 4 | −0.45 ± 0.14 · 54 % | −0.56 ± 0.16 · 83 % | −0.76 ± 0.18 · 73 % |
  | 1 in 3 | −0.86 ± 0.16 · 72 % | −0.95 ± 0.23 · 94 % | −1.14 ± 0.17 · 80 % |
  | 2 in 5 | −1.09 ± 0.18 · 72 % | −1.55 ± 0.30 · 94 % | −1.54 ± 0.20 · 80 % |
  | 1 in 2 | −1.59 ± 0.23 · 83 % | −2.69 ± 0.30 · 97 % | −2.23 ± 0.22 · 87 % |

  In the carrier's place with no dodge, a mercenary loses 9.01, a
  gunslinger 8.31 and a ronin 8.07. A share comes out under its card in
  play, since a turn's leftover is lost: at 1 in 3 the rogue dodges 26 % of
  the strikes it meets and the ninja 29 %, at 1 in 5 the adventurer 14 %.

  *The same on the enemy's side* (the same roster with a mercenary in the
  carrier's place). The adventurer leading the Guarded Adventurer and the
  Bandit King: at 1 in 5, +0.06 ± 0.03 on 20.70 over both, 30 % of his
  lives dodging; at 1 in 4, +0.09 ± 0.12, 64 %. Rogues alone: at 1 in 3 the
  Guarded Adventurer +0.25 ± 0.14 on 8.55 and the Bandit King +0.50 ± 0.27
  on 32.85. **The Miscreants**, a swarm of rogues and ninjas, over their
  band already (BALANCE 2026-11-27, 7.32 a fight):

  | the Miscreants (40 seeds) | pool lost | won |
  |---|---|---|
  | none | 19.13 | 36 |
  | rogues alone, 1 in 4 · 1 in 3 | 20.05 · 22.85 | 36 · 33 |
  | rogues and ninjas, 1 in 4 · 1 in 3 | 22.90 · 28.10 | 35 · 27 |
  | and their count ×1.34 for ×1.5: none · 1 in 4 · 1 in 3 | 13.18 · 14.95 · 20.95 | 38 · 35 · 32 |
  | and ×1.17 | 11.32 · 13.70 · 21.40 | 38 · 38 · 36 |
  | and ×1 | 17.15 · 20.77 · 25.75 | 34 · 31 · 30 |

  The count is not a monotone lever: ×1 fields fewer bodies than ×1.17 and
  costs more. Why was not looked at.

  *In phase.* A meter could lock onto one attacker of a fixed rotation (two
  quick strikes and a slow one at 1 in 3 dodges the slow one each time). It
  doesn't in these fights: of the pairs where one attacker struck one
  carrier three times or more in a life, every strike dodged, against
  independent draws at the share: the rogue at 1 in 3, 2 of 456 (10.4), the
  ninja 6 of 795 (19.1); at 2 in 5, 6 of 491 (19.5) and 16 of 870 (36.3).

  The fights are first fights with a level roster, so the sizes are not a
  run's; the board at §171 reads those.

- **2026-11-30 — the Miscreants' count under the dodge, a desk read** (167c).
  At `08976fb4`, before the carriers shipped: §167's prototype
  (`scratch/167/share.ts`, the meter patched over `applyDamage`) at 1 in 3
  on the Miscreants' rogues and ninjas, then the shipped config.

  *The study's shape, more seeds and two more levels* (three mercenaries,
  two archers and a mercenary, level as given, no daemon; pool lost a
  fight):

  | the study, at level | 7 (100 seeds) | 9 (200 seeds) | 11 (100 seeds) |
  |---|---|---|---|
  | ×1.5, no dodge | 18.31 | 18.39 | 13.78 |
  | ×1.5, 1 in 3 | 28.47 | 27.00 | 20.59 |
  | ×1.34, 1 in 3 | 22.70 | 19.91 | 20.24 |
  | ×1.17, 1 in 3 | 23.82 | 19.98 | 23.35 |
  | ×1, 1 in 3 | — | 27.34 | — |

  The count is whole bodies (a hand of six: nine, eight, seven, six), and the
  level budget is a total, so fewer bodies are each a higher level: the cost
  falls to eight or seven bodies and rises again.

  *The hands the board fields there.* §162's board (`rosters.csv`, the arm's
  act-3 turns at hops 3 to 9, six cards) has 642 hands, with drafted
  units in them, and the study's level 9 is under what the fight is met at:
  of the 240 picked, the mean level is 11.8 (quartiles 11.2 and 12.3). Each
  fought once on its own seed with no daemon, the arms paired on them, the
  change against ×1.5 with no dodge ± one standard error:

  | arm | pool lost | change | turns | won |
  |---|---|---|---|---|
  | ×1.5, no dodge | 13.49 | | 3.47 | 206 |
  | ×1.5, 1 in 3 | 16.99 | +3.50 ± 0.39 | 3.77 | 187 |
  | ×1.34, 1 in 3 | 14.85 | +1.37 ± 0.53 | 3.64 | 198 |
  | ×1.17, 1 in 3 | 16.91 | +3.42 ± 0.60 | 4.04 | 195 |
  | ×1, 1 in 3 | 18.66 | +5.17 ± 0.60 | 4.58 | 186 |
  | ×0.84, 1 in 3 | 17.06 | +3.57 ± 0.67 | 4.68 | 195 |
  | ×1.34, 1 in 4 | 12.55 | −0.93 ± 0.51 | 3.42 | 199 |
  | ×1.34 and the level budget ×0.95 | 13.67 | +0.18 ± 0.47 | 3.53 | 196 |
  | ×1.34 and ×0.9 | 12.05 | −1.43 ± 0.47 | 3.40 | 205 |
  | ×1.5 and ×0.9 · ×0.8 | 14.97 · 13.93 | +1.48 · +0.44 | 3.53 · 3.48 | 196 · 201 |

  Its checks: a share of 0 replays the unpatched fight on all 240; each
  life's dodged strikes are the ones `floor(k·n/d)` names. **×1.34 ships**,
  the count nearest to holding, in the study at 9 and in the hands.

  *The shipped dodge, unpatched, on the same 240:* the prototype's ×1.34 arm
  event for event on the 172 hands with no rogue or ninja of the player's;
  on the other 68 the player's carriers dodge too (14.59 → 13.10). Over all
  240, 14.43, +0.95 ± 0.53, 202 won.

  Read with no daemon and one fight from a full pool, so the sizes are not
  a run's; the board at §171 reads those, the Miscreants named.

- **2026-11-30 — what a lifesteal does, a desk read** (§168's kickoff).
  At `013c27af`, nothing built: the two steals as the design has them,
  patched over the shipped game in its own process (`scratch/168/steal.ts`
  to `steal3.ts`; arms and outputs beside them). One forced fight a run from
  a fresh start, on §167's shape: three mercenaries, two archers and the unit
  under study, no daemon, seeds 1 to 40, every arm on the same seeds, the
  five fights (brigands and the wolfpack at level 3, deserters and the
  Elemental Trio at 6, the Miscreants at 9; 200 runs a row). Its checks: a
  fraction of 0 replays the unpatched game event for event (20 reads of 40
  runs, on the unit's patch and the team's; the enemy's has no such read); the HP a blow removed, measured
  off the target, equals `applyDamage`'s return on every blow; the heals
  counted equal the `unit:healed` seen on the bus (it caught the enemy's
  healers counted in with them, on its first run). The numbers are the
  player's pool lost a fight against a mercenary in the sixth place (9.55),
  ± one standard error.

  *The place, unit by unit:* healer −2.42 ± 0.43 · stormcaller −2.12 ± 0.49 ·
  mage −2.10 ± 0.44 · grenadier −1.54 ± 0.41 · ronin −1.26 ± 0.25 ·
  corrupter −1.10 ± 0.42 · gunslinger −0.79 ± 0.38 · rioter −0.65 ± 0.36 ·
  halberdier −0.63 ± 0.36 · reaver −0.17 ± 0.22 · archer −0.12 ± 0.35 ·
  ninja +0.06 ± 0.49 · adventurer +0.58 ± 0.37 · shaman +0.70 ± 0.41 ·
  catapult +0.88 ± 0.43 · rogue +1.26 ± 0.33 · officer +1.70 ± 0.40 ·
  cavalier +2.44 ± 0.37 · telekinetic +4.41 ± 0.36. A rare's fall costs the pool
  2 and a legendary's 3, so those rows hold the deaths and their price.

  *The vampire.* A bite of might 2, crit 5 %, 1.5 s, a rare's power 2, on
  three bodies: the reaver's; a thin, quick one (CON 18, STR 4, DEF 1, SPD 8,
  MOB 5); and the thin one slower (CON 20, SPD 6, MOB 4):

  | steals | 0 | 1/4 | 1/3 | 1/2 | 3/4 | all |
  |---|---|---|---|---|---|---|
  | the reaver's body, the change | +0.45 ± 0.20 | −0.54 ± 0.22 | −0.76 ± 0.21 | −1.14 ± 0.23 | −1.39 ± 0.22 | −1.95 ± 0.24 |
  | and healed a life, lost at full HP | 0 | 7.34 · 43 % | 8.48 · 47 % | 11.16 · 57 % | 13.56 · 65 % | 15.5 · 69 % |
  | thin and quick, the change | +3.98 ± 0.33 | +2.38 ± 0.33 | +2.10 ± 0.33 | +1.11 ± 0.31 | +0.23 ± 0.30 | −0.23 ± 0.30 |
  | and healed a life, lost at full HP | 0 | 7.23 · 24 % | 9.17 · 27 % | 15.11 · 36 % | 19.37 · 47 % | 22.5 · 54 % |
  | thin and slow, the change | +3.08 ± 0.25 | +1.67 ± 0.22 | +1.42 ± 0.22 | +0.77 ± 0.24 | +0.40 ± 0.23 | −0.04 ± 0.22 |
  | and healed a life, lost at full HP | 0 | 6.16 · 27 % | 7.97 · 30 % | 12.87 · 37 % | 16.38 · 48 % | 18.47 · 55 % |

  A steal lasts a turn, as a wound does, since each turn builds its units
  afresh. The thin bodies lose the least of it to the cap. The thin, quick
  one at power 1 (an uncommon's): 1/2 −0.41 ± 0.27, all −1.42 ± 0.28; at power
  2 with CON 20, 3/4 −0.47 ± 0.31, all −0.89 ± 0.31.

  *The team's steal* (the idol's and the packet's rule, on every blow of the
  player's side, rounded a blow at a time):

  | fraction | 0.05 | 0.1 | 0.15 | 0.2 | 0.25 | 1/3 | 0.5 |
  |---|---|---|---|---|---|---|---|
  | the change | −0.26 ± 0.12 | −1.21 ± 0.16 | −2.21 ± 0.18 | −2.42 ± 0.20 | −3.05 ± 0.25 | −3.38 ± 0.26 | −4.34 ± 0.33 |
  | blows that heal nothing by rounding | 93 % | 35 % | 11 % | 7 % | 3 % | 3 % | 0 % |
  | lost at full HP | 36 % | 41 % | 39 % | 40 % | 45 % | 49 % | 57 % |
  | "+N"s a second of battle, the whole team | 0.05 | 0.49 | 0.72 | 0.75 | 0.77 | 0.76 | 0.77 |

  The share it comes to before the cap is 0.121 at 0.1, 0.177 at 0.15, 0.198
  at 0.2 and 0.264 at 0.25. Beside it, on the same seeds: Venom
  −2.87 ± 0.35; Fortuna −0.21 ± 0.11; the empower idols with each turn's grant
  spent on the hand's first mercenary (Diana's on its first archer): Mars
  −2.60 ± 0.31, Minerva −2.21 ± 0.30, Diana −2.27 ± 0.34. Of the mercenary
  row's blows 0.05 % land on scenery (a rioter's row 2.4 %, a ronin's 1.4 %)
  and 1.4 % on the striker's own side, confused.

  *The enemy's vampire,* in the Dark Magic Posse's first wave, beside the
  shaman and the warlock (act 3, level 10; a mercenary, a ronin, two archers,
  a mage and a gunslinger; seeds 1 to 60; all of its bite, the thin, quick
  body). The wave's levels are a total of about 60, so a body added takes
  its share of them from the other two: by the resolver, about level 20 at
  weight 1 and 12 at 1/2.

  | the Posse | pool lost | turns | he heals a life |
  |---|---|---|---|
  | as shipped, its pool 18 | 6.02 (+0.00 ± 0.00) | 2.9 | — |
  | its pool 21 | 6.1 (+0.08 ± 0.05) | 2.97 | — |
  | a mercenary, weight 1, power 3 | 6.97 (+0.95 ± 0.76) | 2.22 | — |
  | the vampire, 1/2, power 3, steal 0 | 5.35 (−0.67 ± 0.69) | 2.07 | — |
  | and stealing all | 6.73 (+0.72 ± 0.69) | 2.27 | 18.35 |
  | and the pool 21 | 8.23 (+2.22 ± 0.76) | 2.88 | 19.55 |
  | weight 3/4, the pool 21 | 10.05 (+4.03 ± 1.02) | 3.17 | 24.17 |
  | weight 1, the pool 21 | 12.75 (+6.73 ± 1.00) | 3.43 | 27.67 |

  On §162's board the Posse costs 6.94 an instance in 3.13 turns (32
  instances). In the Queen's last stage, one of her three reavers made a
  vampire (the reaver's body) reads +1.88 ± 1.01 stealing nothing, +3.60 ±
  1.02 a half and +4.33 ± 1.01 all, against +2.67 ± 0.91 for a mercenary
  there (40 seeds, level 11).

  Single fights from a full pool with a level roster and no daemon, so the
  sizes are not a run's; the board at §171 reads those.

- **2026-12-01 — what a global heal does, a desk read** (§169's kickoff).
  At `eee2d9c1`, nothing built: an instant heal of every living ally but
  scenery, patched over the shipped game in its own process as the shaman's
  second ability (`scratch/169/gheal.ts`, `gheal2.ts`; arms and outputs beside
  them, the cells below printed by `tables.mjs`). §168's shape: three
  mercenaries, two archers and the unit under study, no daemon, seeds 1 to 40,
  the five fights (brigands and the wolfpack at level 3, deserters and the
  Elemental Trio at 6, the Miscreants at 9; 200 runs a row). The heal is might
  and his magic, on a flat cooldown, a 0.5 s wind-up, ahead of a raise, cast
  when an ally is hurt unless a row says otherwise. Its checks: a heal that
  never proposes replays the unpatched game event for event (200 runs of his,
  120 and then 40 of the enemy's); a heal of one more HP parts from a heal (its pool lost 7.30 for 7.41); the
  HP healed equals the `unit:healed` seen on the bus. The first arm that
  started the heal on its cooldown read identical to its twin, so it had not
  reached the code (the spawn's event comes before the kit); it is re-read
  below. The numbers are the player's pool lost a fight against a mercenary
  in the sixth place (9.55), ± one standard error.

  *The place:* the shaman as shipped +0.70 ± 0.41, the healer −2.42 ± 0.43, the
  stormcaller −2.12 ± 0.49 (§168's cells, replayed).

  | cooldown | might 0 | 2 | 4 | 6 |
  |---|---|---|---|---|
  | 8 s | −1.14 ± 0.45 | −1.90 ± 0.43 | −2.79 ± 0.42 | −3.13 ± 0.42 |
  | 12 s | −0.88 ± 0.44 | −1.33 ± 0.44 | −1.77 ± 0.40 | −2.14 ± 0.39 |
  | 16 s | −0.52 ± 0.44 | −1.03 ± 0.43 | −1.41 ± 0.39 | −1.65 ± 0.39 |

  Beside them: 10 s at 4, 6 and 10, −2.18 ± 0.42, −2.56 ± 0.41 and −3.19 ± 0.44;
  12 s at 8, −2.46 ± 0.39; 20 s at 4 and 8, −1.14 ± 0.40 and −1.43 ± 0.42; 10 s
  at 4 scaled by his speed, −3.23 ± 0.42. At might 4 he casts 3.3, 2.9, 2.5, 2.1
  and 1.7 times a life at 8, 10, 12, 16 and 20 s, and a cast puts back 12.1,
  12.0, 11.4, 10.4 and 9.7 HP.

  | might 4, 12 s, cast when | the change | casts a life | HP a cast | bodies a cast |
  |---|---|---|---|---|
  | an ally is hurt | −1.77 ± 0.40 | 2.5 | 11.4 | 2 |
  | two are | −1.61 ± 0.42 | 1.83 | 14.9 | 2.7 |
  | three are | −1.58 ± 0.42 | 1.15 | 19.5 | 3.6 |
  | it would put back a quarter of its whole | −1.70 ± 0.41 | 1.37 | 19.4 | 3.2 |
  | a half | −0.34 ± 0.43 | 0.53 | 28.2 | 4.2 |
  | an ally is hurt, and it starts on its cooldown | −1.53 ± 0.40 | 1.94 | 14 | 2.3 |

  A raise ahead of it reads −1.68 ± 0.43, a 1 s wind-up −1.60 ± 0.42. At might 6
  and 12 s, a hurt ally: −2.14 ± 0.39, the bodies a cast mends 0 (4 % of casts),
  1 (44 %), 2 (24 %), 3 or more (28 %; 9 at most), 83 % of the heal over the
  cap, 26 % of it on ghouls, the first cast at 8 s for 8.4 HP; two hurt: −1.99 ±
  0.42, one body in 6 % of casts, two in 50 %, the rest more. His XP a
  battle, his hand's mean beside it: 70 to 136 as shipped, 159 to 142 so; the
  healer's 168 to 143. Turns that run to the cap, of about 630: 17 as shipped,
  9 so, the mercenary's 1.

  *The enemy's shaman* (act 3, level 10; a mercenary, a ronin, two archers, a
  mage and a gunslinger; seeds 1 to 120; might 6, 12 s):

  | | the Dark Magic Posse | the Plague Spreaders |
  |---|---|---|
  | as shipped | 9.20 | 18.04 |
  | a hurt ally | 12.74 (+3.54 ± 0.62) | 19.42 (+1.38 ± 0.69) |
  | two hurt | 12.57 (+3.38 ± 0.56) | 19.70 (+1.66 ± 0.66) |
  | a hurt ally, levels ×0.9 | 10.07 (+0.88 ± 0.56) | 18.70 (+0.66 ± 0.52) |
  | a hurt ally, levels ×0.85 | 9.32 (+0.13 ± 0.69) | 17.82 (−0.23 ± 0.57) |

  The levels are the Posse's two waves' and the Spreaders' last stage's. On 60
  seeds (8.23 as shipped) and at might 4 the Posse with its pool back at 18 read
  10.17 (+1.93 ± 0.88). A fight's turns go 2.89 × 37.0 s → 3.20 × 40.8 s in the
  Posse and 3.62 × 41.1 s → 3.78 × 43.5 s in the Spreaders. On §162's board the
  two cost 6.94 an instance (32 of them, before the Posse's vampire) and 10.22
  (37).

  *The shipped rite (169e),* replayed beside the prototype on his 200 runs: 190
  event for event, and 10 in the Miscreants, whose warlock confuses him, where
  the shipped rite mends both sides and the prototype's did not (15 of his casts
  were confused). It reads 7.57 a fight, −1.98 on the mercenary's 9.55, for the
  prototype's 7.41 and −2.14. The enemy's 240 are event for event.

  Single fights from a full pool with a level roster and no daemon, so the sizes
  are not a run's; the board at §171 reads those.

- **2026-12-01 — the ranged release, the officer and the commissar, a desk
  read** (§170's kickoff). At `d8874b02`, nothing built: each arm config set in
  its own process over the shipped game (units, abilities, statuses and waves
  merged over the parsed records; a weapon's recovery made 0.3 s), on §169's
  play loop (`scratch/170/kits3.ts`, run by `run3.mjs`; arms and outputs beside
  them, the grid read by `grid.mjs`). Two shapes: §167's five fights (brigands
  and the wolfpack at level 3, deserters and the Elemental Trio at 6, the
  Miscreants at 9), three mercenaries, two archers and the unit under study, no
  daemon, seeds 1 to 80 (400 runs a row); and the 2026-11-11 study's second
  grid, ten fights an act at levels 7, 10 and 12 on the same hand, seeds 1 to 60
  (600 runs an act), pooled over an act's fights weighted equally. An arm whose
  new ability stood in on a fighter's own id (the bear's Maul, the tiger's Rake,
  the vampire's Bite) had those fights re-run on ids nobody there carries: six
  cells of 480, found by a census of the lives each run recorded. Its checks: on
  seeds 1 to 40 with the camps' shaman's Mending Rite taken out it replays
  §169's kickoff cells to the hundredth (the mercenary 8.175 / 3.625 / 4.6 /
  10.4 / 20.95, the healer −2.42 ± 0.43); with the rite in, as shipped, §169's
  own probe re-run today and this one agree cell for cell (the healer −2.44,
  three fights a few points apart over their 40 runs, where the Frost Coven's
  shaman mends since 169e); no arm's rows equal their twin's on every seed. The
  numbers are the player's pool lost a fight, the arm less the sixth card a
  mercenary, paired on the seed, ± one standard error.

  *What the release frees* (`holds.ts`, at each unit's speed at levels 1, 7 and
  12; a step takes 0.50 to 0.85 s, the catapult's 1.90 to 2.05): the bow 1.2 to
  1.6 s, the halberd 1.1 to 1.3, the light ray 0.9 to 1.2, the vial and the
  molotov 0.6 to 1.1, the chain 0.65 to 0.9, the pistol 0.10 to 0.25, the bolt 0
  to 0.15; the catapult's shot would hold 0.1 to 0.2 s longer than its cadence,
  since its fixed phases nearly fill it and a timeline with no `fill` is not
  clamped.

  *What it moves* (five fights; a carrier against the same carrier by `fill`):

  | arm | the change | archers' shots / steps a second |
  |---|---|---|
  | the bow alone, the hand's archers and the enemy's | −0.05 ± 0.14 | 0.193 → 0.203 / 0.630 → 0.696 |
  | all nine | −0.06 ± 0.15 | as the bow's |
  | an archer, his bow | −0.05 ± 0.17 | |
  | a rioter, his molotov | −0.27 ± 0.12 | |
  | a stormcaller, his chain | −0.26 ± 0.15 | |
  | a corrupter, a gunslinger, a halberdier, a mage, a catapult | −0.07 to +0.07, ± 0.08 to 0.12 | |
  | six archers | −0.90 ± 0.25 (on 14.86) | |
  | four halberdiers and two archers, the halberd | +0.04 ± 0.18 | |

  Turns that ran to the cap: 2 and 2 of about 1,300 (six archers 0 and 2). With
  all nine released, the Generalissimo's fight reads −0.60 ± 0.56 on 34.03 and
  the Warband Vanguard's +0.56 ± 0.43 on 20.31 (120 seeds each, the hand below).

  *The officer at base mobility 3*, against a sixth mercenary: +1.79 ± 0.28 on
  the five fights; on the grid +1.50 ± 0.25, +1.57 ± 0.22 and +1.51 ± 0.28 at
  acts 1, 2 and 3. The study read +1.87, +1.27 and +1.59 on 120 seeds of the
  grid before §167 to §169 (2026-11-11). His aura's parts (five fights): off
  +5.30 ± 0.28, its +2 mobility alone +3.81 ± 0.26, its +1 defense alone +2.56 ±
  0.22. He deals 11.3 a turn he is dealt and dies 0.62 times (a mercenary 36.2
  and 0.52), and earns 55 XP a battle where his hand earns 141.

  The rares on the five fights, beside him: reaver −0.40 ± 0.15, vampire −0.27 ±
  0.21, halberdier −0.34 ± 0.23, corrupter −1.02 ± 0.27, catapult +0.96 ± 0.29,
  cavalier +2.01 ± 0.25, telekinetic +4.13 ± 0.25; the healer, a common, −2.39 ±
  0.28.

  *The officer's arms* (five fights, then the grid's acts 1, 2 and 3):

  | arm | five fights | act 1, L7 | act 2, L10 | act 3, L12 |
  |---|---|---|---|---|
  | the officer as shipped | +1.79 ± 0.28 | +1.50 ± 0.25 | +1.57 ± 0.22 | +1.51 ± 0.28 |
  | A, a sidearm: every 1.5 s, might 1 on ranged 1 (+0.06 a level), 2 to 4 cells, for the cane | −0.50 ± 0.26 | −0.31 ± 0.26 | −0.03 ± 0.25 | −0.27 ± 0.31 |
  | B, a rally: every 12 s, +2 strength, ranged and magic for 5 s to every ally on the board | −0.61 ± 0.30 | −0.80 ± 0.26 | −0.22 ± 0.26 | −1.01 ± 0.31 |
  | C, CON 26 and DEF 3 | −0.20 ± 0.27 | +0.10 ± 0.25 | +0.10 ± 0.25 | +0.02 ± 0.29 |
  | D, the aura +1 strength, ranged and magic | −0.27 ± 0.27 | −0.72 ± 0.26 | −0.26 ± 0.25 | −1.16 ± 0.29 |
  | CON 30 | +0.17 ± 0.26 | +0.67 ± 0.25 | +0.46 ± 0.24 | +0.70 ± 0.28 |
  | base mobility 4 | +1.70 ± 0.27 | +2.16 ± 0.25 | +2.01 ± 0.24 | +1.53 ± 0.30 |
  | power 1 (a bound) | −0.03 ± 0.27 | −0.39 ± 0.25 | −0.42 ± 0.22 | −0.67 ± 0.28 |
  | the aura +2 SPD | +0.03 ± 0.26 | −0.71 ± 0.25 | −0.44 ± 0.25 | −1.12 ± 0.31 |
  | the aura +2 STR | −1.15 ± 0.27 | −1.73 ± 0.26 | −0.91 ± 0.25 | −1.79 ± 0.30 |
  | the aura over the board | +1.37 ± 0.28 | +1.35 ± 0.24 | +1.29 ± 0.22 | +1.05 ± 0.30 |
  | the reaver, a rare, beside them | −0.40 ± 0.15 | −0.67 ± 0.18 | −0.25 ± 0.17 | −1.01 ± 0.23 |
  | all nine released, a mercenary sixth | −0.06 ± 0.15 | −0.03 ± 0.15 | −0.28 ± 0.15 | −0.62 ± 0.20 |

  A turn he is dealt, he dies 0.66, 0.75 and 0.72 times as shipped on the grid,
  0.41, 0.58 and 0.54 with the sidearm, 0.53, 0.67 and 0.64 with the rally (a
  mercenary 0.62, 0.72 and 0.69). Five fights only: support movement +1.07 ±
  0.28; the cane at might 2 +0.81 ± 0.27; a sword and STR 3 −0.46 ± 0.25; the
  gunslinger's pistol at his ranged 2 −2.72 ± 0.27, at 0 −0.75 ± 0.23; the bow
  −1.61 ± 0.25; the aura +2 to all three −1.84 ± 0.29, DEF 2 −0.01 ± 0.27. The
  sidearm at 0.8 s, might 0, 4 cells −0.88 ± 0.23; at 1.5 s, might 1, 3 cells
  −0.24 ± 0.26; at 2 s, 4 cells −0.14 ± 0.25; at 1.5 s, might 2, 3 cells, ranged
  1 (+0.1) −1.06 ± 0.27; at 1.5 s, might 0, 3 cells, ranged 0 +0.20 ± 0.25. The
  rally: +1 to all three every 10 s +0.02 ± 0.26, +2 every 8 s −1.21 ± 0.28, 10
  s −0.89 ± 0.30, 15 s −0.30 ± 0.30, +3 every 12 s −1.73 ± 0.31, +4 every 10 s
  −3.02 ± 0.32; +4 SPD every 10 s −0.83 ± 0.26; +2 DEF −0.73 ± 0.27; +2 to all
  three every 10 s over 4 cells, not the board, −0.67 ± 0.29. With all nine
  released, the officer +1.66 ± 0.27, the sidearm −0.43 ± 0.28, the rally −0.84
  ± 0.27 (each against a mercenary with all nine released).

  *The commissar's arms*, the officer's body and cane with an aura of its own
  for Inspire (radius 4) and, where named, a call: a summon of one draftee at
  the commissar's own level, on a flat clock, a 0.5 s wind-up, up to so many
  alive (five fights):

  | arm | the change | draftees a life | each lives | each deals |
  |---|---|---|---|---|
  | +2 SPD alone | +3.00 ± 0.25 | | | |
  | +3 SPD alone | +2.35 ± 0.24 | | | |
  | +2 SPD and +1 DEF | +0.86 ± 0.24 | | | |
  | no aura, a call every 8 s, two alive | +0.54 ± 0.22 | 2.12 | 18.3 s | 16.5 |
  | no aura, 15 s, two | +1.31 ± 0.23 | 1.69 | 18.3 s | 16.6 |
  | +2 SPD, 8 s, two | −0.68 ± 0.24 | 2.11 | 17.7 s | 15.8 |
  | +2 SPD, 12 s, two | −0.46 ± 0.25 | 1.87 | 17.6 s | 15.7 |
  | +2 SPD, 15 s, two | −0.19 ± 0.25 | 1.66 | 18.0 s | 16.3 |
  | +2 SPD, 20 s, two | +0.06 ± 0.24 | 1.44 | 18.5 s | 17.5 |
  | +2 SPD, 12 s, three | −0.51 ± 0.25 | 2.11 | 17.2 s | 14.5 |
  | +2 SPD, 12 s, one | +0.15 ± 0.25 | 1.22 | 18.5 s | 19.6 |
  | +2 SPD, 15 s, two at a time, two alive | −1.56 ± 0.27 | 2.35 | 19.4 s | 18.2 |
  | +2 SPD and +1 DEF, 15 s, two | −2.10 ± 0.25 | 1.72 | 18.6 s | 17.2 |
  | +2 SPD and +1 DEF, 20 s, one | −1.72 ± 0.24 | 1.11 | 20.8 s | 21.9 |
  | +2 SPD, level-1 draftees, 8 s, three | +0.48 ± 0.23 | 2.60 | 16.7 s | 8.4 |

  Beside them, the shaman's ghouls (seeds 1 to 40): 6.44 a life, 13.2 s each,
  2.1 dealt each. With the 12 s call he earns 109 XP a battle to his hand's 126
  (a draftee's damage is booked to him at 0.75). On the grid the +2 SPD, 12 s,
  two arm reads −1.61 ± 0.23, −0.56 ± 0.21 and −1.63 ± 0.27 at acts 1, 2 and 3,
  and +2 SPD alone +2.95 ± 0.22, +2.42 ± 0.18 and +2.83 ± 0.25.

  *The enemy's side* (act 2 at level 10, a hand of three mercenaries, a ronin
  and two archers, seeds 1 to 120). The Generalissimo is an officer at power 3
  in each of his stages: as shipped 34.03, the player's side lost in 50 % of
  runs; with the sidearm +2.33 ± 0.66 (72 %), the rally +2.59 ± 0.61 (66 %), the
  aura's +1 to all three +2.27 ± 0.57 (66 %), CON 26 and DEF 3 +2.23 ± 0.49 (64
  %). The Warband Vanguard as shipped 20.31; with an officer added to its wave
  −1.69 ± 0.86, with a commissar (+2 SPD, a call every 15 s, two alive) +4.02 ±
  0.82, every 12 s +4.15 ± 0.81. On §162's board the Generalissimo cost 13.82 an
  instance (a boss's target 20) and the Vanguard 10.92 (an elite's 12).

  Single fights from a full pool with a level roster and no daemon, so the sizes
  are not a run's, and an officer who earns less than half his hand's XP falls
  behind it by levels in a run, which a fight at one level does not show; the
  board at §171 reads those.

- **2026-12-01 — the commissar on the Sidearm's body, a desk read** (170c's
  stop). At `7148079f`, the officer shipped with the Sidearm (170b): the
  kickoff's harness and five fights (`scratch/170/kits3.ts`, `run3.mjs`, 80
  seeds a fight; arms in `scratch/170c/armsK.mjs` and `armsK2.mjs`), the sixth
  of the hand against a sixth mercenary. The commissar is an arm over the
  officer's record: Drive, +2 SPD to allies within 4 for 5 s refreshed, on the
  spare id `bite`; the call on `rake`, a draftee every N s with at most M alive,
  `{ base: −k, stat: 'level', perPoint: 1 }`; no Inspire. Known answers, each
  first in its batch: the kickoff's "sidearm, +2 SPD, calls 15 s, 2 live"
  again, 400 of 400 digests equal; and the cane body as the kickoff read it,
  now the Generalissimo's record with Drive and the call, 400 of 400 rows equal
  with his id mapped to the officer's at 15 s and at 12 s (the digests equal
  in the 114 and 121 runs where the sixth never died, the death's payload
  naming his archetype).

  | the commissar | five fights | dies a turn | calls a life | a draftee deals |
  |---|---|---|---|---|
  | the Sidearm, no call | +0.79 ± 0.26 | 0.35 | | |
  | the Sidearm, 15 s, 2 alive, his level | −1.90 ± 0.25 | 0.21 | 1.84 | 25.9 |
  | the Sidearm, 20 s, 2 alive | −1.61 ± 0.25 | 0.23 | 1.54 | 24.4 |
  | the Sidearm, 25 s, 2 alive | −1.47 ± 0.25 | 0.23 | 1.34 | 23.0 |
  | the Sidearm, 30 s, 2 alive | −1.42 ± 0.25 | 0.24 | 1.22 | 22.3 |
  | the Sidearm, 20 s, 1 alive | −1.46 ± 0.26 | 0.23 | 1.23 | 23.4 |
  | the Sidearm, 30 s, 1 alive | −1.36 ± 0.25 | 0.24 | 1.09 | 22.3 |
  | the Sidearm, 15 s, 2 alive, level −2 | −1.45 ± 0.24 | 0.22 | 1.88 | 20.3 |
  | the Sidearm, 20 s, 1 alive, level −2 | −1.18 ± 0.24 | 0.24 | 1.29 | 17.5 |
  | the Sidearm, 15 s, 2 alive, level −3 | −1.32 ± 0.24 | 0.23 | 1.90 | 18.1 |
  | the Sidearm, 20 s, 2 alive, level −3 | −1.07 ± 0.24 | 0.25 | 1.57 | 16.4 |
  | the Sidearm, 20 s, 1 alive, level −4 | −0.84 ± 0.25 | 0.25 | 1.29 | 14.3 |
  | the cane, 15 s, 2 alive, his level | −0.19 ± 0.25 | 0.47 | 1.66 | 27.1 |
  | the cane, 12 s, 2 alive, his level | −0.46 ± 0.25 | 0.46 | 1.87 | 29.4 |

  The reaver beside them −0.40 ± 0.15, the vampire −0.27. On the Sidearm the
  call places him past every rare at any clock read: his first draftee comes
  0.5 s in and a fight lasts about 26 s, so past 25 s the clock barely counts
  (1.09 calls a life at 30 s, one alive), and the draftee two to four levels
  below his own takes back 0.7 to 1.1. What the Sidearm adds is the body: he
  dies 0.21 to 0.25 a turn where on the cane he dies 0.46, and deals 11.5 to
  12.6 where the cane deals 7.1.

  *The release, its rates* (the kickoff's T batch, mercenary against mercenary
  with all nine weapons released, 400 runs each, a unit's `unit:attacked`
  events as attacker and its `unit:moved` over its seconds alive): the
  player's archers attack 0.193 times a second and step 0.630 times as
  shipped, 0.203 and 0.696 released; the enemy's archers 0.214 and 0.588, then 0.226 and 0.657; the
  luminant 0.288 and 0.613, then 0.274 and 0.715. The step rates rise 10 to 17
  % and the attack rates move within 6 %; 170c's one pane fight (38 shots
  against 47) is one fight.

  Not read: the Sidearm commissar on the grid or in the Warband Vanguard (the
  kickoff's +4.02 ± 0.82 on 20.31 is the cane's body, a call every 15 s, two
  alive); a draftee below his level on the cane.

- **2026-12-02 — the commissar as shipped, the grid and the Vanguard**
  (170e). On 170e's tree (the config hash `5715a04d`, the six ranged weapons
  released at 170d): the kickoff's grid, ten fights an act at levels 7, 10
  and 12 on its hand, seeds 1 to 60, the sixth against a sixth mercenary
  (`scratch/170e/kits.ts`, `run.mjs`, read by `grid.mjs`; arms in
  `G1.json` to `G3.json`). Known answer first: the shipped commissar against
  his prototype on the five fights, 400 of 400 runs equal, digests and rows,
  with his id mapped; the control, the prototype calling every 15 s, 360 of
  400 differ. On the five fights he reads −0.31 ± 0.23.

  | the sixth | act 1, L7 | act 2, L10 | act 3, L12 |
  |---|---|---|---|
  | the commissar | −1.72 ± 0.23 | −0.61 ± 0.20 | −1.27 ± 0.26 |
  | the reaver, a rare | −1.17 ± 0.19 | −0.27 ± 0.15 | −0.86 ± 0.21 |
  | the officer, the Sidearm | −0.82 ± 0.27 | −0.05 ± 0.27 | −0.18 ± 0.31 |

  A turn he is dealt, the commissar dies 0.47, 0.66 and 0.61 times (a
  mercenary 0.61, 0.73 and 0.69; the officer 0.39, 0.59 and 0.53), deals
  7.5, 5.6 and 7.2 himself, and earns 136, 99 and 141 XP a battle to his
  hand's 130, 113 and 146, his draftees' damage booked to him at 0.75; the
  officer earns 72, 64 and 87 to 142, 120 and 165. The kickoff read the
  commissar's +2 SPD, 12 s, two-alive arm at −1.61 ± 0.23, −0.56 ± 0.21 and
  −1.63 ± 0.27 before the release, and the reaver at −0.67 ± 0.18, −0.25 ±
  0.17 and −1.01 ± 0.23.

  *The Warband Vanguard* (act 2 at level 10, a hand of three mercenaries, a
  ronin and two archers, seeds 1 to 120, `V.json`): without the commissar
  the player's side loses 20.88 of its pool (it wins 94 % of runs, and its
  pool runs out in 3 %); with one in the wave, as shipped, 24.70, +3.83 ±
  0.82 (92 % and 8 %). The
  kickoff read 20.31 shipped, and +4.15 ± 0.81 with the commissar at 12 s
  on the cane, before the release. On §162's board an elite's target is 12
  an instance; §171's board reads the Vanguard's cost with him.

  Not read: the commissar in a run (the levels he keeps with his hand),
  which §171's board reads.

- **2026-12-02 — the prior table v11, and the newcomers' desk read**
  (§171, 171b and 171c). The registry's recipe at `c00fd459`, §171's
  HEAD (22 draftable units: the vampire and the commissar rare; the
  Leech Jar and Leech in the reward pools and the port; the round's
  kits: the dodge, the Mending Rite, the ranged release, the officer's
  Sidearm), 162a's three lines byte for byte: batches
  `20261202-190819`, `-205943` and `-225036`, all `-c00fd459`, on one
  `cpx42`, each fetched with exit 0 and the box destroyed by its
  driver; 5 h 34 min from creation to teardown, 36.5 CPU-hours (the sum
  of `timings.csv`, which reads v10's batches as 30.9, the figure v10's
  entry gives). `npm run prior:table`: 44 items from 4,173 long-horizon
  decisions (18,763 long-horizon rows of 125,488), 40 over the floor of
  80; Diana (72), Dis Pater (67), Hecate (72) and Janus (71) under it
  (v10: 100, 82, 137, 81), Mercury (118) and Minerva (113) over it (v10:
  77, 70); the idols' rows sum to 1,530 (v10's twelve: 1,358). Every
  newcomer has a row: the vampire n=126 (83 taken free), the commissar
  116 (96 free), the Leech Jar 108, Leech 484. The coverage test failed
  on the four PENDING lines before they were dropped (its rule 3, the
  control) and passed after, 7 of 7.

  *The bank completed 86 of 120 runs* (v10's 84), paired on the seeds
  (`scratch/154/complete-pair.mjs`): 16 seeds completed on v10's bank
  alone, 18 on v11's alone, p 0.86. Defeats by act, v10 → v11: act 1
  8 → 6, act 2 19 → 27, act 3 9 → 1. Two changes ride together, the
  content between `c339879d` and `c00fd459` and the prior each bank ran
  under (v11's under v10, v10's under v9); neither is isolated. The
  board reads the acts at 171f.

  *The table held its level* (`scratch/154/compare-tables.mjs`): the
  mean margin over items +2.7 → +2.4; daemons +20.9 (12) → +23.2 (13),
  packets +8.3 (8) → +3.1 (9), units −10.6 (20) → −10.2 (22). Each
  item's move in its clustered errors (`scratch/154/move-z.mjs`): the 20
  units v10 read move with an rms of 1.12, one past two, the officer
  +61.2 ± 25.0 at 2.45 (v9 → v10: 0.95, none); the 12 idols with an rms
  of 1.09, none past two (v9 → v10: 1.23), the largest Moneta −30.6 ±
  17.0 at 1.8 and Janus −54.6 ± 32.0 at 1.7; the 8 packets with an rms
  of 1.01, none past two, the largest Reroute −18.5 ± 11.7 at 1.6.

  *The units' worth*, by `scratch/154/item-worth.mjs`. Its check: n and
  meanΔ equal the table's on 22 of 22 units, 13 of 13 idols and 9 of 9
  packets, 0 mismatches. Errors are clustered by run. v10's numbers in
  brackets; the newcomers in bold:

  | unit | rarity | all | recruit (free) | port (bought) |
  |---|---|---|---|---|
  | healer | common | +25.3 ± 9 [+9.9] | +18.0 ± 10 (457) [−3.0] | +44.1 ± 22 (177) [+32.7] |
  | rioter | common | −4.2 ± 9 [−2.4] | +3.0 ± 10 (519) [−4.5] | −13.8 ± 14 (388) [+1.7] |
  | archer | common | −6.3 ± 9 [−28.8] | −6.1 ± 9 (494) [−30.1] | −6.6 ± 16 (249) [−26.3] |
  | mercenary | common | −17.9 ± 8 [−9.9] | −15.7 ± 10 (517) [−3.6] | −21.3 ± 15 (327) [−20.5] |
  | rogue | common | −22.4 ± 8 [−40.2] | −12.8 ± 10 (448) [−41.4] | −33.8 ± 12 (375) [−38.1] |
  | grenadier | uncommon | +13.1 ± 12 [+15.4] | +20.5 ± 13 (219) [+13.1] | −3.9 ± 26 (96) [+20.5] |
  | gunslinger | uncommon | +4.5 ± 14 [+21.8] | +12.4 ± 15 (199) [+23.7] | −14.9 ± 34 (81) [+19.0] |
  | ronin | uncommon | +3.5 ± 14 [+13.1] | +18.6 ± 19 (216) [+21.6] | −24.3 ± 26 (118) [−4.5] |
  | mage | uncommon | −2.3 ± 14 [+5.5] | −3.9 ± 17 (208) [−3.8] | +1.0 ± 20 (102) [+23.1] |
  | adventurer | uncommon | −10.8 ± 14 [−1.4] | −10.0 ± 16 (219) [−10.0] | −12.8 ± 24 (89) [+17.6] |
  | ninja | uncommon | −12.6 ± 15 [+3.6] | +2.1 ± 16 (188) [+7.7] | −40.2 ± 34 (100) [−3.9] |
  | officer | rare | +23.1 ± 17 [−38.1] | +31.3 ± 23 (91) [−10.6] | +8.0 ± 23 (49) [−116.2] |
  | **commissar** | rare | +10.0 ± 21 | +28.9 ± 22 (96) | −80.5 ± 47 (20) |
  | corrupter | rare | +3.0 ± 18 [−9.6] | +7.7 ± 23 (104) [−14.4] | −11.4 ± 33 (34) [−1.1] |
  | halberdier | rare | −10.5 ± 15 [−21.8] | +18.1 ± 24 (90) [−30.6] | −50.6 ± 19 (64) [−5.9] |
  | catapult | rare | −18.0 ± 19 [+4.7] | −16.2 ± 23 (101) [−10.3] | −22.9 ± 33 (37) [+37.2] |
  | **vampire** | rare | −19.6 ± 23 | −24.9 ± 26 (83) | −9.3 ± 47 (43) |
  | reaver | rare | −39.6 ± 21 [−2.9] | −27.0 ± 24 (91) [−3.7] | −66.3 ± 40 (43) [−0.5] |
  | cavalier | rare | −53.8 ± 21 [−40.0] | −42.3 ± 25 (88) [−40.7] | −83.8 ± 45 (34) [−37.9] |
  | telekinetic | rare | −67.2 ± 20 [−35.0] | −60.7 ± 29 (102) [−32.0] | −81.7 ± 34 (46) [−44.2] |
  | stormcaller | legendary | −9.2 ± 12 [−7.9] | −4.2 ± 15 (212) [+10.1] | −20.2 ± 19 (98) [−41.0] |
  | shaman | legendary | −12.5 ± 13 [−47.4] | −2.4 ± 10 (197) [−51.1] | −41.2 ± 40 (70) [−41.3] |

  *The newcomers against the rares, taken free* (the rarity protocol's
  step 1). Both free rows are over 80 (the vampire 83, the commissar
  96), so no grant pair runs (lean 5 of §171's cut). The commissar
  +28.9 ± 22 and the vampire −24.9 ± 26, against the officer +31.3, the
  halberdier +18.1, the corrupter +7.7, the catapult −16.2, the reaver
  −27.0, the cavalier −42.3 and the telekinetic −60.7: the commissar is
  the tier's second free row, a tenth of an error under the officer he
  extends; the vampire is sixth of nine, within an error of the catapult
  and the reaver on either side. Bought, the commissar −80.5 ± 47 on 20
  rows and the vampire −9.3 ± 47 on 43, too thin to place. Their
  dispositions are 171f's.

  *The Leech Jar against the idols*: +94.3 ± 20.5 (108), the top idol,
  4.6 errors over the null and 35.5 over the next, Minerva's +58.8 ±
  18.5; bought +102.0 ± 32 (60), as a reward +84.7 ± 24 (48). The rest:
  Diana +56.5, Janus +40.7, Fortuna +27.5, the Patrician's Seal +17.5,
  Dis Pater +12.5, Hecate +11.9, Laverna +4.7, the Cornucopia +3.6,
  Portunus −7.6, Moneta −8.5, Mercury −10.1. *Leech against the
  packets*: +8.8 ± 8.0 (484), third of nine, behind Patch +32.5 ± 12.0
  and Venom +17.3 ± 9.1; then Hype +2.4, Surge −1.8, Shield −3.5,
  Overclock −4.5, Cull −10.5, Reroute −12.7. Both over the floor; their
  dispositions are 171f's.

  *The kit watches against v10*, each move in its clustered errors (the
  20 units' rms 1.12): the officer with the Sidearm −38.1 → +23.1,
  +61.2 ± 25.0 at 2.45, the one move past two (one in 20 is what chance
  gives at that line, and the Sidearm is a reason for this row to move;
  the board reads it); the shaman, with the Mending Rite, −47.4 → −12.5
  at 1.96; the rogue −40.2 → −22.4 at 1.54; the telekinetic −35.0 →
  −67.2 at 1.34; the catapult +4.7 → −18.0 at 0.88; the ninja +3.6 →
  −12.6 at 0.86; the mercenary −9.9 → −17.9 at 0.72; the halberdier
  −21.8 → −10.5 at 0.59; the cavalier −40.0 → −53.8 at 0.51; the
  adventurer −1.4 → −10.8 at 0.50; the rioter −2.4 → −4.2 at 0.14. §162's
  two rares stay their tier's lowest rows, lower than at v10: the
  telekinetic −67.2 ± 20 (free −60.7 ± 29), the cavalier −53.8 ± 21
  (free −42.3 ± 25).

  *Bought against kept bits* (TODO's Round 17 watch): 19 of the 22
  units' bought rows sit below the null (mean −26.7), 17 of the 20 that
  v10 read (mean −24.8; v10 13 of 20, −11.5, which the count reproduces
  on v10's desk). Taken free, 12 of 22 sit below (mean −3.0; the 20 11
  of 20, −3.5; v10 15 of 20, −10.7).

  *The fire census* (`scratch/171/fire-census.ts`, 162b's extended to
  Round 13's mechanics): seeds 1–20 of the deploy vector, full runs,
  local at `c00fd459`, whose code the board's HEAD keeps (the census
  reads no prior table), 34 s, 555 battles. Every run ends in defeat, 11
  in act 1, 8 in act 2 and 1 in act 3. Its checks, each count on a
  second surface: falls 43 and 43; the ninja's blink 48 casts against 48
  `unit:dashed` blinks; no caster unresolved; dodges 178 on the wrap of
  `applyDamage`, 178 `unit:missed`, and 178 predicted from the spec's
  meters (a unit struck k times in a battle dodges floor(k·n/d), the
  meter empty as the unit is built; read with the rogue at 1 in 4, the
  prediction is 158, the control); steals 200 calls and 352 HP on the
  wrap of `stealHp` and on `unit:healed` with `stolenFrom`; 33,365 spawns,
  each the unit the world added last, 0 mismatched (looked up in the
  world taken at `tick` alone, 31,113 mismatch, the control, and the
  flaw §162's census had: its correction is in its entry, 2026-11-26);
  every draftee called by a commissar.

  *Dodges*, by the struck unit, dodged of evadable strikes: the player's
  ninja 93 of 318 (0.29), rogue 39 of 138 (0.28); the enemy's rogue 37
  of 178 (0.21), ninja 4 of 16, adventurer 5 of 56 (0.09). The shares sit
  under the meter's 1 in 3 and 1 in 5 because the meter empties each
  battle, and a unit struck fewer than d times dodges none.

  *Steals*, by source: the Leech Jar (0.15) 33 steals, 39 HP (the
  player's mercenary 16, archer 9, mage 5, ronin 3); Leech (0.25) 167
  steals, 313 HP (the mercenary 105, archer 39, ronin 12, cavalier 8,
  rogue 2, draftee 1); the vampire's Bite (1) none: no vampire on either
  side in 555 battles, so the board reads the vampire.

  *The Mending Rite*: the player's shaman (18 battles) 36 casts, 264
  bodies mended, 401 HP; the enemy's (2 battles) 24 casts, 244 bodies,
  237 HP; the camps' (29 battles) 23 casts, 110 bodies, 171 HP.

  *The commissar*: the enemy's (7 battles) cane 21, the Call-Up 9, 9
  draftees; the player's (1 battle) cane 5, the Call-Up 1, 1 draftee.
  Drive applied 38 times on the enemy's side and 10 on the player's.
  *The officer's Sidearm*, the player's (2 battles): 7 casts. The
  Generalissimo (22 battles): the cane 97.

  *Falls*: 43 in 16 battles; by pusher the player's grenadiers 27, the
  enemy's 11, the player's telekinetic 3, the player's adventurer 1, one
  with none.

- **2026-12-03 — the closing board at v11** (§171, 171d to 171f).
  §162's board line for line at `8eac10f5`, under the prior table v11:
  the 15 box rows at n=40, the ten checked rows and the fire channel's
  two rows extended to n=120, 27 batches on one `cpx42`, the two anchors
  locally; a fresh `--search` derive on a second `cpx42`. Every batch
  fetched with exit 0 at that HEAD, no driver died. Box time: the board
  7 h 35 min, the derive 5 h 33 min. Pooled into
  `output/board-runs/171d/` by `scratch/146/merge.mjs`; `--report`
  integrity PASS on all 17 rows, 0 WARN; DRIFT 0 FAIL, 12 WARN.

  *The roster table v10*, from the eight ARM rows: 27,682 battles in 52
  buckets; the vampire in 902 battles and the commissar in 529, each
  drafted by all three characters.

  *Against 162c* (`output/board-runs/162c/`), paired on the seeds
  (`scratch/146/pair.mjs`, only 162c : only 171d; its control, a row
  against itself, reads 0 : 0 on 90 wins), wins of 120 or 40:

  | row | 162c | 171d | paired | p |
  |---|---|---|---|---|
  | arb-regen | 85 | 90 | 6 : 11 | 0.33 |
  | arb-deploy | 114 | 115 | 2 : 3 | 1.0 |
  | wall-king | 75 | 88 | 6 : 19 | 0.015 |
  | wall-queen | 34 | 30 | 10 : 6 | 0.45 |
  | arb-priest-regen | 76 | 81 | 7 : 12 | 0.36 |
  | arb-priest-deploy | 103 | 108 | 4 : 9 | 0.27 |
  | arb-gambler-regen | 68 | 87 | 4 : 23 | 0.0003 |
  | arb-gambler-deploy | 107 | 110 | 5 : 8 | 0.58 |
  | arb-walk-regen | 15 | 27 | 4 : 16 | 0.012 |
  | arb-walk-deploy | 83 | 87 | 16 : 20 | 0.62 |
  | regen | 64 | 80 | 8 : 24 | 0.0070 |
  | deploy (40) | 37 | 39 | 1 : 3 | 0.63 |
  | fire-ablated | 51 | 63 | 7 : 19 | 0.029 |
  | walk-regen (40) | 2 | 4 | 1 : 3 | 0.63 |
  | walk-deploy (40) | 24 | 29 | 2 : 7 | 0.18 |
  | anchor-random (40) | 4 | 11 | 0 : 7 | 0.016 |
  | anchor-greedy (40) | 6 | 8 | 3 : 5 | 0.73 |

  Fourteen of the 15 board rows win more, the Queen's forced row alone
  fewer. Of 15 tests, the gambler's regen row alone clears a Bonferroni
  line (0.0033). Two changes ride together, as at 171b: the content
  between `5f277acc` and `8eac10f5` and the prior table each board ran
  under (v10, v11). The pure-random anchor reads no prior table and wins
  4 → 11 of 40 (0 : 7, p 0.016).

  *The prior table moved the ARM's purchases* (`scratch/171/acquired.py`,
  off `decisions.csv`: a chosen port buy, or a reward idol taken, the
  share of the eight ARM rows' 960 runs): Surge 0.326 → 0.001 (its row
  +11.5 → −1.8), Venom 0.002 → 0.254 (+1.4 → +17.3), Hype 0.091 → none,
  Moneta 0.160 → 0.004 (+22.1 → −8.5), Portunus 0.140 → 0.001, the
  Patrician's Seal 0.002 → 0.159 (−1.8 → +17.5), Minerva 0.050 → 0.185
  (+6.0 → +58.8); the newcomers: the Leech Jar 0.203, the second idol
  after Fortuna (0.223), and Leech 0.121, the third packet after Patch
  (0.398) and Venom.

  *Act 1 on the ARM walk rows*, pooled over both by instances
  (`scratch/155/act1-pooled.mjs`; on 162c's rows it gives 162c's
  figures), turns per won instance / pool an instance, 162c's in
  brackets: the King 5.51 / 15.47 [5.61 / 16.38], the bear 5.32 / 12.49
  [5.37 / 13.69], the cats 4.54 / 16.35 [4.61 / 17.15], the Vermin Lords
  4.39 / 7.09 [4.31 / 6.90], the poachers 3.01 / 4.77 [5.05], the
  brigands 3.01 / 4.62 [4.89], the rat hunt 3.02 / 2.68 [3.06], the
  canids 3.00 / 1.87 [2.31], the wolfpack 3.01 / 1.99 [2.41], the rats'
  nest 3.01 / 2.09 [2.74]. Every fight is inside its turn target; two
  costs sit under the band's floor of 2.0, the canids and the wolfpack;
  every cost but the Vermin Lords' fell. On the rows alone: the regen
  row's wolfpack 1.87; the deploy row's Vermin Lords 5.89, canids 1.69
  and rats' nest 1.47.

  *155g's sheet:* the seam 19.90 regen (band 14.8–18.8, WARN, over;
  162c 16.41), 24.85 deploy (22.4–26.4; 24.32); act 1's wall 0.204 and
  0.025 (0.15–0.31, 0.00–0.11; 0.190, 0.034). The six act-1 refs:
  arb-regen 0.750, arb-deploy 0.958, the priest 0.675 and 0.900, the
  gambler 0.725 (band 0.49–0.65, WARN, over) and 0.917; banks 121.4 and
  83.2, fires 4.67 and 5.11, transactions 0.292 and 0.817, all in band;
  the King's forced row 0.733 (0.53–0.72, WARN, over); the Queen's 0.250
  (0.18–0.38). Pacing, all acts pooled: the deploy row's elite 3.76
  (4.0–5.0, WARN; 162c 3.95); act 1's two elites are inside.

  *The fire channel*, regen − fire-ablated on 120 shared seeds: 0.142
  (band 0.05–0.15, PASS), 18 : 1 (p 0.0001); on seeds 1 to 40 alone
  0.200 (26 against 18). 162c: 0.108, 18 : 5.

  *Acts 2 and 3 by encounter*, pooled over the two ARM walk rows
  (`scratch/162/acts-pooled.mjs`; on 162c's rows it gives 162e's file
  value for value), 162c's in brackets, where a value is outside its
  target or band or moved: act 2, the generalissimo's turns 4.21 (under)
  [4.31], the witch hunt 5.10 / 14.12 [5.20 / 14.36], the Brigand
  Champions 4.26 / 13.54 [4.45 / 16.49], the warband vanguard 3.47
  (under) / 11.55 [4.10 / 10.92], the ronin-vs-mages 3.31 / 12.41 (both
  over) [3.45 / 13.69], the deserters' cost 1.02 and the highwaymen's
  0.98 (under) [1.52, 1.37]; acts 2 and 3, the adventurer with guards'
  turns 2.14 (under) [2.09], the Artillery Company 3.02 / 5.29 [3.00 /
  5.88]; act 3, the Queen 5.05 / 9.66 (cost under) [5.21 / 11.13], the
  dark magic posse's turns 3.08 [3.13], the plague spreaders' 3.12
  [3.03] and the plague doctors' 2.12 [2.12] (under), the posse's cost
  7.16 [6.94] and the spreaders' 11.74 [10.22], the infernal column's
  cost 7.32 [8.48] and the Miscreants' 6.04 [7.32] (over), the plague
  victims' 0.14 [0.19] (under), the Elemental Trio 3.05 / 3.51 [3.03 /
  2.92].

  *Deaths by encounter*, pooled over the two ARM walk rows
  (`scratch/146/walls.mjs`, traces equal to defeats on both rows), 162c
  → 171d, by the trace's sector: 142 → 126 in all. Act 1: 41 → 35 (the
  King 15 → 13, the bear 9 → 13, the cats 10 → 5). Act 2: 84 → 76 (the
  witch hunt 24 → 21, the generalissimo 14 → 14, the ronin-vs-mages 16 →
  15, the warband vanguard 6 → 10, the Brigand Champions 15 → 5, the
  Artillery Company 4 → 3, the rest 5 → 8). Act 3: 17 → 15 (the Queen 6
  → 8, the rest 11 → 7).

  *The parity gaps (C16)*, the class against the soldier on the same
  seeds (only the class : only the soldier): the priest −7.5 on regen (81
  against 90; 7 : 16, p 0.093) and −5.8 on deploy (108 against 115; 1 :
  8, p 0.039); the gambler −2.5 (87; 13 : 16, p 0.71) and −4.2 (110; 2 :
  7, p 0.18). 162c: the priest −7.5 (p 0.078) and −9.2 (0.019), the
  gambler −14.2 (0.0005) and −5.8 (0.092). Of four tests none clears a
  Bonferroni line (0.0125).

  *The terminal pair against the wall watch (C17)*: reach 0.258 and
  0.758 (band 0.40–0.50), wall 0.129 and 0.044 (0.30–0.35); 162c 0.150
  and 0.717, 0.167 and 0.035. Per act on the walk rows (reach, wall):
  arb-walk-regen act 2 0.483, 0.379 [0.417, 0.500]; arb-walk-deploy act
  2 0.883, 0.123 [0.858, 0.126].

  *The ceilings:* arb − doctrine +0.083 on regen (120 shared seeds,
  WARN), +0.025 deploy, +0.100 walk-regen (WARN), −0.025 walk-deploy
  (162c +0.175, +0.075, +0.125, +0.075); the anchors pure-random 11 and
  greedy 8 of 40, a flip inside the noise (3 : 0, p 0.125), greedy < the
  ARM ok.

  *The newcomers on the board*, the share of the eight ARM rows' 960
  runs that field a unit at some hop (`scratch/171/field-share.mjs`, off
  the raw sidecars; on 162c's rows it gives 162e's shares), 162c's in
  brackets: the rares, the catapult 0.126 [0.164], the reaver 0.086
  [0.107], **the vampire 0.084**, the telekinetic 0.078 [0.120], the
  officer 0.070 [0.032], **the commissar 0.061**, the halberdier 0.060
  [0.093], the cavalier 0.056 [0.053], the corrupter 0.042 [0.021]; the
  shaman 0.285 [0.265].

  *The fresh derive*, the registry's line, 5 h 33 min, exit 0: the best
  of 96 vectors trains at 50.0 % (13 of 26) before refinement and after,
  and wins 1 of 6 held out (162c: 23.1 % and 26.9 %, 1 of 6). The search
  runs without the board's `--redraw` and `--empower` flags, so its rates
  do not compare with the board's rows. Run locally on the walk-deploy
  row's line at `8eac10f5` (seeds 1 to 40, `output/171f-derive-walk/`),
  the derived vector wins 24 of 40 against the deployed vector's 29,
  9 : 4 on the seeds (only the deployed : only the derived, p 0.27). The
  search finds nothing above the deployed vector.

  Artifacts (ignored, this machine): the 27 board batches and the
  derive's, `output/box-batches/20261203-*-8eac10f5/`, the pooled board
  and its report in `output/board-runs/171d/`, the anchors in
  `output/171d-anchors/` (copied from the worktree at the close), the
  derive's vector in
  `output/box-batches/20261203-005645-8eac10f5/best-strategy.json`, the
  logs and the readers' outputs in `scratch/171/`.
- **2026-12-03 — the sheet re-pinned at v11** (§171, 171g, user-signed
  at 171f). Act 1's refs at the closing board's values, no content moved
  (171f's first call, signed 2026-12-03): the six act-1 win refs
  (soldier 0.750 / 0.958, priest 0.675 / 0.900, gambler 0.725 / 0.917),
  the banks 121.4 / 83.2, the firer's fires 4.67, the deploy row's 5.11
  (a literal in `board.ts`), the transaction rates 0.292 / 0.817, and
  the forced King 0.733 (act 1) and Queen 0.250 (act 3). Seam 1's regen
  band re-centred with them, 0.37–0.47 → 0.45–0.55 of max (18.0 to 22.0
  of 40; the regen vector carries 19.90 out of act 1). The misses are
  named in the sheet's entry: the canids' and the wolfpack's costs under
  the floor (1.87, 1.99). Held: seam 1's deploy band (24.85 of 40, in
  band), act 1's wall by vector (0.204, 0.025), the terminal pair, the
  pacing bands and the fire channel's signed +0.10. The values are the
  sheet's (`tests/fuzz/board/signed-sheet.json`, its 2026-12-03 entry),
  written by `scratch/171/amend-sheet.mjs`, which checks every old value
  and refuses a second run (it did, on the moved seam band).

  *The proof:* `--report` on `output/board-runs/171d/` under the amended
  sheet: 0 FAIL, 9 WARN (12 before), every re-pinned entry PASS
  (`scratch/171/171g-report-171d.txt`). The nine left: the terminal pair
  and derived win on both walk rows (six), the deploy walk's elite turns
  3.76 against 4.00, and the ceilings on regen (+0.083) and walk-regen
  (+0.100). The control, the same sheet on 162c's board: the forced King
  (0.625), the gambler's regen row (0.567) and the regen seam (16.41)
  WARN, 12 in all (`scratch/171/171g-report-162c.txt`). Integrity reads
  one WARN on each, the measurement HEAD against this tree's, which the
  re-pin answers by citing `8eac10f5`.

- **2026-12-06 — the druid, a local probe** (§177, 177d). At `4464f36a`,
  the druid as shipped at 177c and four levers patched over it in its own
  process (`scratch/177/druid-probe.ts` and `druid-probe2.ts`; the bar in
  `probe-bar.md`, written before each run; outputs `probe-177d.log` and
  `probe2-177d.log`). One forced fight a run from a fresh start, on
  §167's shape: three mercenaries, two archers and the sixth under study,
  each at the fight's level, the soldier, no daemon, seeds 1 to 40, every
  arm on the same seeds, the five fights (brigands and the wolfpack at
  level 3, deserters and the Elemental Trio at 6, the Miscreants at 9;
  200 runs a row). Its checks: a patch that changes nothing (radius 3 in
  the first run; the body patch path with rejuvenate in the second)
  replays the shipped druid event for event on all 200; no druid tick
  lands on the enemy team; a flat arm's tick never passes its might. The
  numbers are the player's pool lost, paired on the seeds ± one standard
  error, and the HP the sixth mended a turn.

  *The first run, the radius* (1,200 fights, 535 s):

  | the sixth | pool lost | against a mercenary | against the healer | the sixth died | mended a turn |
  |---|---|---|---|---|---|
  | a mercenary | 9.48 | | +2.10 ± 0.39 | 0 % | 0 |
  | the healer | 7.38 | −2.10 ± 0.39 | | 27 % | 48.2 |
  | the druid, radius 3 | 9.84 | +0.35 ± 0.40 | +2.46 ± 0.30 | 39 % | 25.9 |
  | radius 2 | 10.13 | +0.64 ± 0.44 | +2.75 ± 0.32 | 40 % | 22.3 |
  | radius 4 | 9.57 | +0.09 ± 0.44 | +2.19 ± 0.31 | 38 % | 27.9 |

  *The second run, the heal* (1,400 fights, 602 s): Verdure, at radius 3,
  pointed at a status of its own with rejuvenate's duration and merge and
  its own tick: 2 a second, flat; or the druid's magic every 2 or 3
  seconds, the druid on the healer's magic 4 and growth 0.4.

  | the sixth | pool lost | against a mercenary | against the healer | the sixth died | mended a turn |
  |---|---|---|---|---|---|
  | the druid as shipped | 9.84 | +0.35 ± 0.40 | +2.46 ± 0.30 | 39 % | 25.9 |
  | flat 2 | 7.95 | −1.54 ± 0.42 | +0.56 ± 0.28 | 32 % | 44.8 |
  | magic every 2 s | 7.25 | −2.23 ± 0.43 | −0.13 ± 0.21 | 28 % | 50.3 |
  | magic every 3 s | 8.88 | −0.60 ± 0.42 | +1.50 ± 0.24 | 35 % | 35.8 |

  Against the healer, fight by fight (brigands · wolfpack · deserters ·
  Elemental Trio · Miscreants):

  | the sixth | act 1 | act 1 | act 2 | act 2 | act 3 |
  |---|---|---|---|---|---|
  | as shipped | +3.48 ± 0.50 | +0.28 ± 0.27 | +1.93 ± 0.47 | +2.38 ± 0.52 | +4.22 ± 1.10 |
  | flat 2 | +1.82 ± 0.60 | −0.68 ± 0.25 | +0.15 ± 0.25 | −0.07 ± 0.53 | +1.60 ± 1.08 |
  | magic every 2 s | +0.55 ± 0.43 | −0.45 ± 0.23 | −0.15 ± 0.23 | −0.60 ± 0.51 | +0.03 ± 0.78 |
  | magic every 3 s | +2.42 ± 0.51 | −0.15 ± 0.22 | +0.75 ± 0.35 | +1.07 ± 0.42 | +3.40 ± 0.84 |

  The camps took 311 HP of the shipped druid's mending over the 200
  fights (555 under magic every 2 s), so the neutral reach works in these
  fights. Read with no daemon and one fight from a full pool, so the
  sizes are not a run's; the rarity's protocol read is §180's.

- **2026-12-06 — the druid's Bloom, confirmed** (§177, 177d-post). At
  `7ac34aa7`, the druid as shipped (Bloom sustaining Blooming, a heal of its
  magic every 2 seconds; magic 4 and growth 0.4) on the run above's shape
  and seeds, beside the second run's "magic every 2 s" arm patched in the
  same process and a planted near miss, that arm with might 1
  (`scratch/177/druid-probe3.ts`, output `probe3-177d-post.log`; 1,000
  fights, 423 s). The shipped druid replays the patched arm event for event
  on 200 of 200 (the probe's status id read as `blooming`), and the near
  miss differs on 195. So its numbers are that row's: 7.25 pool lost
  pooled, −0.13 ± 0.21 against the healer, 28 % of druids dead, 50.3
  mended a turn, 555 HP to the camps; the healer's and the mercenary's
  rows are unchanged (7.38, 9.48).

- **2026-12-10 — the healing totem on desertFortress, the fuzz diff read**
  (§178, 178f). The healing totem at the fortress's courtyard centre
  (7,8): Mend, radius 3, rejuvenate (1 HP a second, 4 s) on the enemy,
  HP 60, all placeholders until 178j. `perf-oracle.sh f49b12d6`: the arm
  shape identical, the scored shape's summary and rosters moved. Rerun
  with `--per-layout` on both files (`scratch/178/fz-base`,
  `fz-cand`; `--count=4 --hops=4 --character=soldier`, the 59 vector):
  the fortress's 5 waves, the player's wins 3 → 1 and deaths 4.8 → 5.2;
  isthmus, after the fortress in one run, deaths 3.17 → 3.33; every other
  layout's row identical. Five waves and no bot that breaks a totem (the
  rule is 178i), so a direction, not a size; 178j's paired probe is the
  read.

- **2026-12-10 — the board totem on river, the fuzz diff read** (§178,
  178g). The Wellspring at (1,10) on river's enemy bank: rejuvenate on
  every enemy on the board, HP 60, placeholders until 178j.
  `perf-oracle.sh cdc0d889`: the scored shape's summary and rosters
  moved, and on the arm shape the decisions (its summary identical).
  Rerun with `--per-layout` on both files (`scratch/178/fzg-base`,
  `fzg-cand`; the same shape as 178f's): river's row alone, 6 waves at
  0.667 player wins → 8 waves at 0.375 (the run went on to more river
  fights), player deaths 5.0 → 6.6, enemy deaths 4.7 → 3.0; every other
  row identical. No bot breaks a totem yet; 178j's probe is the read.

- **2026-12-10 — the frailty totem on junctionAmbush, the fuzz diff
  read** (§178, 178h). The frailty totem at (5,5), within 3 of every
  player spawn cell: frailty (defense −1, 4 s) on the player's units, HP
  60, placeholders until 178j. `perf-oracle.sh d1fcdf14`: the scored
  shape identical (its runs never roll the junction); the arm shape's
  summary, decisions and rosters moved. Its one run rerun with
  `--per-layout` on both files (`scratch/178/fzh-arm-base`,
  `fzh-arm-cand`): the junction's 3 waves won both times, player deaths
  0 → 0.67 a wave; isthmus, after it in the run, 5 of 5 → 4 of 5 won;
  the run completes both times, its player deaths 7 → 12. One run; 178j's
  probe is the read.

- **2026-12-10 — the three totems, the paired probe** (§178, 178j). At
  `146466c8`, `scratch/178/totem-probe.ts` (logs `probe-<layout>.log`):
  each totem on its layout against the same layout with its totems
  stripped in the process; seeds 1 to 40 × five fights (brigands and
  wolfpack at act 1 level 3, deserters and elementalTrio at act 2 level
  6, miscreants at act 3 level 9), a roster of four mercenaries and two
  archers, no daemon; 2,400 fights, one process a layout (56, 149 and 173 s). `none
  again` replays `none` on 600 of 600; every totem fight differs from
  its stripped twin. Pool lost a fight (pool 40), fights won of 200:

  | Totem, layout | none | at will | the rule | at will − none | rule − at will | break, rule |
  |---|---|---|---|---|---|---|
  | Mend, desertFortress | 11.32 (189) | 12.28 (186) | 16.07 (162) | +0.95 ± 0.30 | +3.79 ± 0.56 | 10.0 s |
  | Wellspring, river | 6.92 (200) | 10.16 (198) | 31.16 (98) | +3.25 ± 0.32 | +20.99 ± 0.76 | 11.7 s |
  | Frailty, junctionAmbush | 10.09 (189) | 15.39 (172) | 16.46 (162) | +5.31 ± 0.33 | +1.06 ± 0.39 | 2.2 s |

  Healed by the totem a fight at will: Mend 80.9, Wellspring 130.1. Strikes
  on a frail unit of the player's a fight: 128.1 at will, 95.8 under the
  rule. The bar and its reading: WORKLOG 178j.

  **Variants**, the same probe with one dial patched in the process (the
  probe's `AT`, `RADIUS`, `LINGER`, `EVERY`; logs `var-*.log`), five
  processes at once:

  | Variant | none | at will | the rule | at will − none | rule − at will | break, rule |
  |---|---|---|---|---|---|---|
  | Frailty at (7,2), the top tunnel | 10.09 (189) | 12.12 (188) | 25.92 (151) | +2.04 ± 0.22 | +13.80 ± 0.68 | 4.6 s |
  | Frailty, radius 2 | 10.09 (189) | 13.37 (181) | 15.29 (163) | +3.29 ± 0.28 | +1.92 ± 0.38 | 2.2 s |
  | Frailty, lingering 1 s | 10.09 (189) | 13.76 (174) | 13.78 (163) | +3.67 ± 0.30 | +0.01 ± 0.40 | 2.2 s |
  | Mend, radius 4 | 11.32 (189) | 12.53 (187) | 16.13 (162) | +1.21 ± 0.32 | +3.60 ± 0.54 | 10.0 s |
  | Wellspring, a heal every 2 s | 6.92 (200) | 8.23 (198) | 30.99 (93) | +1.31 ± 0.23 | +22.75 ± 0.79 | 11.7 s |

  Mend at radius 4 heals 88.5 a fight at will (80.9 at 3); the Wellspring
  every 2 s heals 57.4 (130.1 every second).

- **2026-12-11 — the user's four layouts and their totems, the paired
  probe** (§178, 178o). At `7408a266`, `scratch/178/totem-probe.ts` as
  178j ran it (logs `probe178o-<layout>.log`; ravine's five fights in
  parallel processes through the probe's per-fight cache): forestShrine
  (four Mend totems), fountain (the Wellspring, `wellwater`), ravine
  (eight frailty totems), and bare alone tavern and the three old
  layouts, the proxy's reference; seeds 1 to 40 × the five fights, four
  mercenaries and two archers, no daemon. `none again` replays `none` on
  200 of 200 on each layout, every totem fight differs from its stripped
  twin, and the old layouts' bare arms equal 178j's. Pool lost a fight
  (pool 40), fights won in brackets; act 1 is the bar's (WORKLOG 178o):

  | Act 1 | none | at will | the rule | at will − none | rule − at will | first break, rule |
  |---|---|---|---|---|---|---|
  | forestShrine, 4 × Mend | 4.99 (80) | 6.90 (80) | 40.00 (0) | +1.91 ± 0.32 | +33.10 ± 0.71 | 10.7 s |
  | fountain, the Wellspring | 3.42 (80) | 4.16 (80) | 24.24 (56) | +0.74 ± 0.25 | +20.07 ± 1.24 | 15.5 s |
  | ravine, 8 × frailty | 4.54 (80) | 8.14 (80) | 40.00 (0) | +3.60 ± 0.40 | +31.86 ± 0.61 | 6.2 s |
  | tavern | 6.80 (80) | | | | | |
  | desertFortress · river · junctionAmbush | 5.84 · 4.96 · 3.92 | | | | | |

  | All five fights | none | at will | the rule | at will − none | rule − at will |
  |---|---|---|---|---|---|
  | forestShrine | 8.15 (192) | 10.28 (189) | 39.86 (2) | +2.12 ± 0.31 | +29.59 ± 0.71 |
  | fountain | 5.84 (186) | 7.05 (188) | 28.56 (123) | +1.21 ± 0.34 | +21.51 ± 0.75 |
  | ravine | 7.30 (200) | 10.74 (200) | 39.89 (1) | +3.44 ± 0.30 | +29.15 ± 0.60 |
  | tavern | 8.24 (192) | | | | |
  | desertFortress · river · junctionAmbush | 11.32 · 6.92 · 10.09 | | | | |

  Every turn rebuilds the board with its totems, so the first break is a
  mean over the turns under the rule that broke one (forestShrine 1274 of
  1403, fountain 789 of 1134, ravine 1217 of 1401), from the turn's first
  tick. All of a layout's totems fell in one turn on forestShrine 15
  times (the last at 47.1 s on average), on fountain 789, on ravine
  never. Healed by the totems a fight at will: forestShrine 86.7,
  fountain 52.9 (178j's Wellspring every 2 s on river, 57.4). Strikes on
  a frail unit of the player's a fight at will, ravine: 90.1. Tavern's
  act 1 is brigands 10.28 and wolfpack 3.33.

  **Ravine's variants**, frailty's dials patched in the process for all
  eight totems, the rule's arm left out (logs `var178o-ravine-*.log`):

  | Variant | at will, act 1 | at will − none, act 1 | at will − none, all five |
  |---|---|---|---|
  | as shipped (radius 3, 4 s) | 8.14 | +3.60 ± 0.40 | +3.44 ± 0.30 |
  | radius 2 | 6.95 | +2.41 ± 0.34 | +2.58 ± 0.27 |
  | lingering 1 s | 7.45 | +2.91 ± 0.42 | +2.69 ± 0.31 |
  | radius 2, lingering 1 s | 6.42 | +1.89 ± 0.34 | +1.73 ± 0.29 |

- **2026-12-11 — frailty at radius 2 lingering 1 s, and the user's
  layout edit, as shipped** (§178, 178o signed). Frailty's aura at radius
  2 (its `rangeCells` with it, inert on a totem, which never moves) and
  the status lasting 1 s; the user made forestShrine's shrines breakable
  (its 48 half covers and 22 walls at HP 25) and gave trees to
  forestShrine (14), tavern (21) and fountain (5). The same probe, the
  rule's arm on forestShrine alone (logs `scratch/178/r2/`), pool lost a
  fight on act 1, fights won of 80 in brackets:

  | Layout | none | at will | at will − none, act 1 | all five |
  |---|---|---|---|---|
  | forestShrine | 5.17 (80) | 7.04 (80) | +1.86 ± 0.39 | +1.94 ± 0.30 |
  | fountain | 2.85 (80) | 3.94 (80) | +1.09 ± 0.23 | +1.24 ± 0.35 |
  | ravine | 4.54 (80) | 6.42 (80) | +1.89 ± 0.34 | +1.73 ± 0.29 |
  | tavern | 7.09 (80) | | | |

  Ravine equals the radius-2, 1 s variant to the hundredth on every
  fight, so the shipped dials are the measured ones. On forestShrine the
  rule still loses every fight (40.00, 0 of 80; first break 10.8 s): a
  unit focused on a totem doesn't break the cover in its way (TODO).
  Tavern's act 1 is read again at §180.

- **2026-12-12 — how long a camp ties a squad up, by act** (§179, 179a),
  at `ee2c7c16`. A local isolation probe (`scratch/179/camp-probe.ts`,
  read by `read-probe.cjs`): a squad drawn from the roster table (v10,
  the soldier's buckets, its first six, levelled by `rollUnit`), alone on
  an open 16 by 16 board against one camp ten cells off, ordered onto it
  as a click orders it; no enemy, no idol, no packet. All eight camps, 200
  seeds a cell, 38,400 fights in 160 s, every one ended in the camp's
  clear. The tie-up is the first blow to the clear, pooled over each act's
  own camp mix (the layout pools' weights).

  *The bar* (signed before the probe was written; WORKLOG §179): a deficit
  under 75 % of act 1's start by more than 2 standard errors. **None.**

  | Squad | tie-up, s | of act 1's start | HP lost | fallen a raid |
  |---|---|---|---|---|
  | act 1, hop 1 (level 5.0) | 2.91 ± 0.03 | | 6.1 % | 0.015 |
  | act 1, hop 10 (8.3) | 2.76 ± 0.03 | 95 % | 4.0 % | 0.007 |
  | act 2, hop 0 (8.8) | 2.73 ± 0.03 | 94 % | 4.2 % | 0.009 |
  | act 3, hop 0 (11.2) | 2.48 ± 0.03 | 85 % | 2.8 % | 0.005 |

  *The controls:* a second run of the shipped arm equal on 6,400 of 6,400;
  act 3 against camps raised by 6 longer by 7.7 standard errors, so the
  clock sees a level. The two ratios recomputed from the raw rows by a
  separate reader: 0.937 and 0.849.

  *What a level buys* (the tie-up in s, every member raised):

  | Squad | as shipped | +2 | +4 | +6 | following the squad |
  |---|---|---|---|---|---|
  | act 1, hop 10 | 2.76 | 2.90 | 3.00 | 3.11 | 2.96 (+3.5) |
  | act 2, hop 0 | 2.73 | 2.84 | 2.99 | 3.13 | 2.95 (+3.8) |
  | act 3, hop 0 | 2.48 | 2.59 | 2.73 | 2.83 | 2.85 (+6.2) |

  Six levels add 0.35 s in act 3, since a level is small: a bandit has 22
  HP at level 1 and 26 at 12, with a point of strength (`scaledUnit`).

  *Two companions, added after the bar was read* (200 seeds a cell; the
  patched probe equal to the bar run on 3,840 of 3,840 fights):
  - Idols (`KITS=1`). With Mars on every squad, act 3 is 83 % of act 1.
    With Mars, Diana, Hecate and Fortuna on act 3's and Mars alone on act
    1's, 78 %, still over the bar by 2.5 standard errors. It is a generous
    kit and not a ceiling: an idol's buff stacks over an encounter's
    turns, and no packet is in it.
  - Headcount (`MORE=1`). One more of a camp's first-listed member adds
    0.69 s in act 3 (2.48 to 3.17, 108 % of act 1) and 0.70 s in act 2;
    two add 1.23 s and 1.46 s. One body is worth about twice six levels.

  *Not covered:* the enemy on the board, the walk over a real layout
  (3.3 s to 4.7 s here), and the priest's and the gambler's squads, which
  the table lacks past act 1.

- **2026-12-12 — what a camp raid costs in a whole fight** (§179, 179c),
  at `1f4209a3`. A local paired probe (`scratch/179/raid-probe.ts`, read
  by `read-raid.cjs`, `read-raid2.cjs` and `read-dial.cjs`): whole fights
  through a Run, the enemy on the board, nine boards (eight authored, one
  procedural), two act 1 fights at level 5 and two act 3 fights at level
  11, the soldier's squad of six, no idol, 20 seeds each; 690 of 720 pairs
  have a camp. The arms share the board, squad and first wave; only the
  orders differ, one camp ordered at each turn's start.

  | Arm | Morale lost a fight, against no raid | Camps cleared a fight |
  |---|---|---|
  | no raid | 8.02 ± 0.24 (the base) | 0.20 |
  | raid | +1.01 ± 0.27 | 2.59 |
  | chest: the camp never strikes | −0.04 ± 0.26 | 2.76 |
  | split: two units sent, four at will | +1.81 ± 0.25 | 2.34 |
  | late: raid once one enemy is left | +0.85 ± 0.08 | 1.22 |

  **The teeth are the price, and time is not**: raid less chest is 1.05 ±
  0.21. Turn 1, a camp takes 6.3 % of the squad's HP, the enemy 75.7 %.
  **By act: +1.74 ± 0.34 in act 1, +0.28 ± 0.43 in act 3**, 1.46 ± 0.54
  apart, which 179a's tie-up time could not see.
  **Board size doesn't order the cost** (rank correlation 0.13 on eight
  boards); the gap between the enemy's first strike and the camp's fall
  does (0.83 on nine). Where the camp falls first (forestShrine, tavern)
  raiding saves morale: −2.49 ± 0.76 and −1.16 ± 0.52.
  **The enemy's pull** (152 of 690 first turns) costs the enemy: the squad
  loses 1.80 ± 0.14 on those turns, 2.54 ± 0.09 on the rest (not paired).
  **Pay:** a camp on these boards pays 14.3 bits on average, a normal
  fight 11.5; a Patch is 9 bits for 6 morale.

  **Bigger camps,** by the camp dial, no raid against raid again:

  | Every camp | Raid adds | Act 1 | Act 3 | Morale a camp |
  |---|---|---|---|---|
  | as shipped | 1.01 ± 0.27 | 1.74 ± 0.34 | 0.28 ± 0.43 | 0.42 |
  | +2 bodies | 2.75 ± 0.31 | 3.82 ± 0.35 | 1.68 ± 0.49 | 1.25 |
  | +2 bodies, +5 levels | 4.11 ± 0.36 | 6.09 ± 0.46 | 2.13 ± 0.53 | 2.04 |

  *Controls:* the split arm with the whole squad sent equals raid on 24 of
  24 rows, with two sent on 0 of 24; the dial at 0 equals the main run on
  24 of 24. *Predictions:* the enemy strikes before most raids end, held
  (344 of 580); the teeth under a third of the cost, a late raid near
  free, and a split cheaper than a raid were all wrong.
  *Not covered:* idols, packets, bosses and elites, act 2, a player who
  picks the turn and the camp. 83e's "net-negative" ran under the
  survivors rule, with every camp hostile from the start.

- **2026-12-12 — pressing on after the enemy falls, against a raid in the
  fight** (§179, 179c), at `f74cab66`. The raid probe again, with two arms
  (read by `read-press.cjs` and `read-press2.cjs`): *press* keeps the turn
  open when the last enemy falls and sends the survivors, with the wounds
  they have, at the nearest standing camp; *fit* does so only with half the
  squad's starting HP left. Same nine boards and 690 pairs, every camp
  made bigger by the camp dial. Camps still stand again each turn.

  | Every camp | Raid adds (a camp) | Press adds (a camp) | Fit adds (a camp) |
  |---|---|---|---|
  | +2 bodies | 2.75 ± 0.31 (1.25) | 1.74 ± 0.12 (0.84) | 0.86 ± 0.09 (0.58) |
  | +2 bodies, +5 levels | 4.11 ± 0.36 (2.04) | 2.50 ± 0.15 (1.31) | 1.46 ± 0.12 (1.03) |

  **A press is a gamble the player can read off the health bars** (+2
  bodies, 1,708 presses):

  | Squad HP at the press | Units lost | Camp cleared |
  |---|---|---|
  | under 25 % | 1.35 of 2.1 | 39 % |
  | 25 to 50 % | 0.95 of 3.5 | 77 % |
  | 50 to 75 % | 0.73 of 4.8 | 92 % |
  | over 75 % | 0.30 of 5.6 | 97 % |

  **Which is cheaper turns on the board:** press less raid is −4.40 ± 0.88
  on the fountain and −4.40 ± 1.15 in the ravine, +3.04 ± 1.00 at the
  forest shrine and +0.95 ± 0.70 in the tavern, the two boards where a
  camp falls before the enemy arrives. The enemy clears a camp in 192 of
  690 fights with no raid; 28 of 690 run past four turns.
  *Controls:* the rows shared with the earlier runs are unchanged on 352
  of 352 checked. *Predictions:* a press costing more a camp than a raid
  was wrong; its cost falling steeply with HP held. Twelve presses began
  above 100 % HP and are in no band. *Not covered:* as in the entry above,
  and a fight whose camps stay dead.

  **Corrected the same day:** some presses never ended. The squad stood
  before an untouched camp until the turn's 150 s limit, and the limit's
  survivors charge then took the squad's power off an enemy already dead.
  Rerun at +2 bodies with no such charge: a press adds 1.83 ± 0.12 (0.87 a
  camp), fit 0.91 ± 0.09 (0.60), a raid 2.76 ± 0.31 (1.25), the bands
  within 2 points of the table. 80 of 1,730 presses stuck: 43 of 222 on
  the labyrinth, 16 of 177 on the icebergs, 9 of 209 in the ravine, 8 of
  207 on the quarry, 2 each on the pond and in the tavern, none elsewhere.

- **2026-12-14 — the camps' sizes, taken in the fight and after it** (§179,
  179h), at `c441b626` with camps that follow the squad's level (its mean,
  rounded). Whole encounters on the real rules with each size written into
  the catalog: 21 pairs of a board and one of its camps × 2 fights in act 1
  (brigands, wolfpack; a level 5 squad) and 2 in act 3 (miscreants, the
  elemental trio; level 11). Three arms a seed: *none* leaves camps alone;
  *raid* orders the squad onto the nearest camp from the start of each turn;
  *press* presses on after the enemy falls while the squad holds half its
  starting HP. The cost is morale lost over *none*, a camp cleared. The
  sizes were picked on seeds 1 to 20 and read on 21 to 50
  (`scratch/179/size-probe.ts`, `sz-read.cjs`).

  | Camp | Was | Is (levels over the squad's) | Raid | Press, act 1 | Press, act 3 |
  |---|---|---|---|---|---|
  | Rat burrow | 3 rats | 7 rats (0) | 0.96 ± 0.24 | 0.39 ± 0.09 | 0.04 ± 0.13 |
  | Wolf den | 2 wolves | 5 wolves (+1) | 6.01 ± 0.76 | 0.77 ± 0.11 | 0.58 ± 0.40 |
  | Bandit squatters | 2 bandits | 5 bandits (+1) | 1.62 ± 0.19 | 0.86 ± 0.08 | 0.13 ± 0.11 |
  | Puma lair | 1 puma | 2 pumas (+1) | 4.52 ± 0.46 | 1.12 ± 0.15 | 0.42 ± 0.30 |
  | Ghoul nest | 2 ghouls, warlock | 5 ghouls (+1), warlock (0) | 2.68 ± 0.39 | 1.35 ± 0.13 | 0.10 ± 0.23 |
  | Toll post | bandit, 2 archers | the same (+1, 0) | 2.95 ± 0.25 | 1.62 ± 0.09 | 0.30 ± 0.12 |
  | Banshee barrow | banshee, 2 ghouls | 2 banshees, 3 ghouls (+1) | 4.01 ± 0.84 | 3.80 ± 0.76 | 0.63 ± 0.87 |
  | Frost coven | 2 ice mages, shaman | the same (0) | 8.09 ± 1.88 | 4.53 ± 0.81 | −0.29 ± 0.60 |
  | **Every camp** | | | 2.73 ± 0.13 | 1.20 ± 0.05 | 0.21 ± 0.07 |

  *As they stood* (levels fixed at 1 or 2, seeds 1 to 20): a raid 0.89 ±
  0.12, a press 0.39 in act 1 and −0.14 in act 3, so pressing on was close
  to free. Units lost a press went from 0.39 to 1.03 in act 1 and from 0.06
  to 0.36 in act 3; squads wiped out by one, from 9 of 973 to 54 of 1,546
  in act 1, 33 of them by the frost coven (of 76 presses on it), and from
  none of 970 to 8 of 1,565 in act 3.
  **What sets the price.** Following the level alone takes a press to 0.75
  and 0.18. Bodies then do more than levels, and no size tried closed the
  gap between the acts (the squads', mostly: the next entry): 3 more of each camp's first member, following, cost
  2.17 in act 1 (283 wipes of 2,107 over both acts) and 0.82 in act 3.
  **A fight that leaves camps alone** hardly moves: −0.21 ± 0.07 morale in
  act 1 and −0.08 ± 0.18 in act 3, at the nearest size tried on the same
  seeds.
  **Over whole runs** (the sizes and prizes as built; 196 seeds from act 1, the seeded player, who picks
  its path, recruits and spending at random and never wins): pressing on
  while fit costs 0.33 ± 0.12 of 10.06 nodes and leaves 137 bits against
  82; at every offer, 0.55 ± 0.16. With the old camps, 0.12 ± 0.16 and 0.38
  ± 0.16, so a run does not tell the two sizes apart.
  *Control:* with the old numbers in the catalog and the squad's level
  pinned to 1, 0 of 34 corpus journals differ from the tree before.
  No prediction was written down beforehand. *Not covered:* act 2, bosses,
  Escalation, a player who picks the camp's own moment, what the prizes
  are worth to one who spends them.

- **2026-12-14 — why act 3's camps read easier: the healer** (§179, 179h),
  at `f8b71701`. The entry above fights act 1 with four mercenaries and two
  archers (*early*) and act 3 with two of each, a healer and a ronin
  (*late*), so its two columns differ in squad, level and enemy at once.
  Four probes take them apart (`scratch/179/`).
  **The squads swapped** (`swap-probe.ts`, the same 21 cells, seeds 21 to
  50; 72 of 72 control rows match the entry above), morale a press:

  | Fights | early squad | late squad |
  |---|---|---|
  | act 1, level 5 | 1.20 ± 0.05 | 0.33 ± 0.04 |
  | act 3, level 11 | 0.98 ± 0.07 | 0.21 ± 0.07 |

  **The level** (`lv-camp.ts`: a squad alone on an open board against each
  of the 8 camps, 300 seeds), HP lost at squad levels 5, 8, 11, 14: early
  12.1, 11.2, 12.9, 12.1 %; late 5.7, 5.3, 5.9, 5.6 %. So a camp at the
  squad's level stays as hard as the levels rise. By camp it drifts: the
  pumas 12.1 to 20.0 %, the frost coven 15.6 to 9.3 % (early).
  **The unit** (`lv-who.ts`, level 5 and 11): one mercenary swapped for a
  healer, 12.1 to 5.4 % and 12.9 to 5.8 %; for a ronin, 11.6 and 12.5 %.
  **Real squads** (`lv-real.ts`, the roster table's, 300 a point, errors
  over squads):

  | Squad from | Level | With a healer | HP lost | with one | without |
  |---|---|---|---|---|---|
  | act 1, start | 5.0 | 0 % | 11.9 ± 0.1 % | | 11.9 |
  | act 1, end | 8.5 | 21 % | 9.1 ± 0.2 % | 5.6 | 10.1 |
  | act 2, middle | 10.1 | 20 % | 9.1 ± 0.2 % | 5.5 | 10.0 |
  | act 3, start | 11.2 | 43 % | 8.4 ± 0.2 % | 5.8 | 10.4 |
  | act 3, middle | 12.1 | 37 % | 7.4 ± 0.2 % | 5.0 | 8.8 |

  So camps do get easier over a run, by about a third, and the entry
  above's act 3 column, where every squad has a healer, overstates it. Of
  the fall since act 1's start, more healers are 2.0 of 3.5 points at act
  3's start and 1.4 of 4.5 by its middle; the rest is the other units
  drafted, since squads without a healer lose less too.
  **Encounters** (`lv-enc.ts`: every normal, 120 seeds, and elite, 60, whole,
  on two boards with no camps), morale lost at levels 5, 8, 11, 14: early
  12.6, 12.5, 12.4, 12.7; late 11.0, 10.5, 9.7, 10.1. The level budget holds
  on average here too, and the healer helps here too (the entry above's
  fights with camps left alone: 5.20 to 3.71 in act 1, 12.52 to 8.74 in act
  3). What keeps act 3 harder is its own list: the early squad at level 5
  loses 4.4 to act 1's normals and 14.9 to act 3's. The same 8 camps serve
  every act.
  *One drifts inside its own act:* Rats' Nest costs the early squad 0.8 at
  level 5 and 7.8 at level 8 (its budget puts a rat at about four times the
  squad's mean level, so the gap widens as the squad levels).
  *Not covered:* idols, commands, bosses, Escalation, a press by a real
  squad; the roster table's squads are the bots' drafts, not a player's.
- **2026-12-15 — the prior table v12** (§180, 180b). The registry's
  recipe at `3f3b7f1a`, §180's HEAD (23 draftable units: the druid
  uncommon; Round 14's camps as 179h left them, the totems, the user's
  layouts and frailty), 171b's three lines byte for byte: batches
  `20261215-020117`, `-040252` and `-060434`, all `-3f3b7f1a`, on one
  `cpx42`, each fetched with exit 0 and the box destroyed by its driver;
  6 h 5 min from creation to teardown, 40.1 CPU-hours (v11: 5 h 34 min,
  36.5), the batches 113, 109 and 116 min against v11's about 111.
  `npm run prior:table`: 45 items from 4,054 long-horizon decisions
  (17,726 long-horizon rows of 126,519), 41 over the floor of 80; Diana
  (66), Janus (73), the Leech Jar (62) and Minerva (66) under it (v11:
  72, 71, 108, 113), Dis Pater (93) and Hecate (125) over it (v11: 67,
  72); the idols' rows sum to 1,474 (v11: 1,530). The druid has a row,
  n=310, 221 of them taken free, so no grant pair runs at 180d (lean 5
  of §180's cut). The coverage test failed on the druid's PENDING line
  before it was dropped (its rule 3, the control) and passed after, 7
  of 7.

  *The cost against step zero.* Step zero's four seeds ran 1.40 times
  slower than at §171's commit, seed by seed 1.13 to 1.56; the bank of
  120 took 1.10 times v11's CPU-hours, on a different mix of runs. Four
  seeds overstated it.

  *The bank completed 83 of 120 runs* (v11's 86), paired on the seeds
  (`scratch/154/complete-pair.mjs`): 20 seeds completed on v11's bank
  alone, 17 on v12's alone, p 0.74. Defeats by act, v11 → v12: act 1
  6 → 9, act 2 27 → 24, act 3 1 → 4. Two changes ride together, Round
  14's content and the prior each bank ran under; neither is isolated.

  *The table's level* (`scratch/154/compare-tables.mjs`): the mean
  margin over items +2.4 → +4.9; idols +23.2 (13) → +17.8 (13), packets
  +3.1 (9) → +5.7 (9), units −10.2 (22) → −2.7 (23). The moves in
  their errors and the units' worth are 180c's desk read, below.

  *The units' worth*, by `scratch/154/item-worth.mjs`. Its check: n and
  meanΔ equal the table's on 23 of 23 units, 13 of 13 idols and 9 of 9
  packets, 0 mismatches. Errors are clustered by run. v11's numbers in
  brackets; the newcomer in bold (`scratch/180/desk-table.mjs`, which
  reproduces v11's own counts below from v11's reader output):

  | unit | rarity | all | recruit (free) | port (bought) |
  |---|---|---|---|---|
  | healer | common | +14.1 ± 12 [+25.3] | +11.8 ± 14 (360) [+18.0] | +20.2 ± 19 (137) [+44.1] |
  | rioter | common | +6.9 ± 8 [−4.2] | +9.4 ± 10 (405) [+3.0] | +2.7 ± 17 (254) [−13.8] |
  | archer | common | −6.3 ± 10 [−6.3] | −9.5 ± 14 (382) [−6.1] | −0.4 ± 15 (213) [−6.6] |
  | rogue | common | −21.6 ± 9 [−22.4] | −24.9 ± 12 (339) [−12.8] | −18.0 ± 14 (299) [−33.8] |
  | mercenary | common | −24.5 ± 10 [−17.9] | −11.2 ± 12 (367) [−15.7] | −48.3 ± 15 (205) [−21.3] |
  | **druid** | uncommon | +17.2 ± 11 | +22.1 ± 13 (221) | +4.9 ± 19 (89) |
  | grenadier | uncommon | +10.7 ± 12 [+13.1] | +25.0 ± 15 (193) [+20.5] | −14.2 ± 19 (111) [−3.9] |
  | gunslinger | uncommon | +8.8 ± 12 [+4.5] | +10.1 ± 16 (207) [+12.4] | +6.7 ± 18 (125) [−14.9] |
  | adventurer | uncommon | +8.8 ± 12 [−10.8] | +15.1 ± 15 (210) [−10.0] | −3.3 ± 20 (110) [−12.8] |
  | ninja | uncommon | +7.4 ± 13 [−12.6] | −6.2 ± 18 (190) [+2.1] | +36.4 ± 21 (89) [−40.2] |
  | mage | uncommon | +7.1 ± 12 [−2.3] | +5.8 ± 15 (212) [−3.9] | +10.5 ± 18 (79) [+1.0] |
  | ronin | uncommon | −11.3 ± 12 [+3.5] | −20.2 ± 15 (204) [+18.6] | +8.8 ± 18 (90) [−24.3] |
  | halberdier | rare | +30.8 ± 12 [−10.5] | +31.2 ± 18 (91) [+18.1] | +30.3 ± 17 (67) [−50.6] |
  | officer | rare | +17.6 ± 15 [+23.1] | +21.0 ± 17 (96) [+31.3] | +10.0 ± 32 (43) [+8.0] |
  | reaver | rare | +2.7 ± 20 [−39.6] | −3.6 ± 17 (103) [−27.0] | +12.6 ± 41 (65) [−66.3] |
  | catapult | rare | −0.7 ± 14 [−18.0] | −0.7 ± 17 (105) [−16.2] | −0.6 ± 26 (60) [−22.9] |
  | vampire | rare | −2.8 ± 15 [−19.6] | +8.0 ± 20 (100) [−24.9] | −26.2 ± 24 (46) [−9.3] |
  | commissar | rare | −10.8 ± 17 [+10.0] | −14.1 ± 19 (119) [+28.9] | −1.0 ± 30 (40) [−80.5] |
  | corrupter | rare | −33.9 ± 14 [+3.0] | −43.8 ± 19 (104) [+7.7] | −15.9 ± 29 (57) [−11.4] |
  | telekinetic | rare | −42.2 ± 16 [−67.2] | −40.1 ± 22 (124) [−60.7] | −47.1 ± 16 (53) [−81.7] |
  | cavalier | rare | −46.5 ± 16 [−53.8] | −63.8 ± 19 (96) [−42.3] | −10.2 ± 28 (46) [−83.8] |
  | shaman | legendary | +12.3 ± 16 [−12.5] | +33.1 ± 14 (220) [−2.4] | −48.7 ± 34 (75) [−41.2] |
  | stormcaller | legendary | −6.7 ± 14 [−9.2] | −16.9 ± 17 (241) [−4.2] | +27.1 ± 15 (73) [−20.2] |

  *The druid against the uncommons, taken free* (the rarity protocol's
  step 1): +22.1 ± 13 (221), the tier's second free row, under the
  grenadier's +25.0 ± 15 by a fifth of an error; then the adventurer
  +15.1, the gunslinger +10.1, the mage +5.8, the ninja −6.2 and the
  ronin −20.2. Over both sites it is the tier's top row, +17.2 ± 11, and
  the third of all 23 units, behind the halberdier and the officer.
  Bought, +4.9 ± 19 (89). The free row is over 80, so no grant pair runs
  (lean 5 of §180's cut).

  *The moves against v11*, each in its clustered errors
  (`scratch/154/move-z.mjs`): the 22 units v11 read move with an rms of
  0.91, one past two, the halberdier −10.5 → +30.8, +41.3 ± 19.1 at 2.16
  (one in 22 is what chance gives at that line); then the corrupter +3.0
  → −33.9 at −1.60, the reaver −39.6 → +2.7 at 1.47 and the shaman −12.5
  → +12.3 at 1.22. The 13 idols move with an rms of 0.84, none past two,
  the largest Dis Pater +12.5 → −21.4 at −1.81 and the Leech Jar +94.3 →
  +39.5 at −1.49; the 9 packets with an rms of 0.87, none past two, the
  largest Reroute −12.7 → +5.9 at 1.36 and Cull −10.5 → +6.3 at 1.35.

  *The watches.* The telekinetic −67.2 → −42.2 ± 16 (free −40.1 ± 22)
  and the cavalier −53.8 → −46.5 ± 16 (free −63.8 ± 19) stay the rares'
  two lowest rows, the corrupter third at −33.9 ± 14. The Leech Jar falls
  from the top idol to the fourth, +39.5 ± 30.5 on 62 rows, under the
  floor: bought +77.0 ± 77 (21), as a reward +20.3 ± 24 (41). The idols
  by mean: Janus +77.9, Diana +50.3, Minerva +49.3, the Leech Jar +39.5,
  Hecate +19.9, Mercury +19.2, the Patrician's Seal +10.6, Fortuna +9.2,
  Laverna +5.9, the Cornucopia −5.4, Portunus −11.3, Moneta −12.1, Dis
  Pater −21.4. The packets: Patch +40.2 ± 12.7, then Surge +6.4, Cull
  +6.3, Reroute +5.9, Venom +3.8, Shield +1.7, Hype 0.0, Leech −2.5,
  Overclock −10.2.

  *Bought against kept bits* (TODO's Round 17 watch): 12 of the 23
  units' bought rows sit below the null (mean −2.8), 12 of the 22 that
  v11 read (mean −3.1; v11 19 of 22, −26.7). Taken free, 12 of 23 sit
  below (mean −2.7; v11 12 of 22, −3.0). So the bought rows rose by
  about 24 on average and the free rows held. Round 14's content and the
  prior the bank ran under ride together, so this is not isolated; camps
  that pay bits are one candidate, not measured.

  *The fire census* (`scratch/180/fire-census.ts`, 171c's extended to
  Round 14's mechanics): seeds 1–20 of the deploy vector, full runs,
  local at `0a623929`, whose code the board's HEAD keeps (the census
  reads no prior table), 58 s, 432 battles. Every run ends in defeat, 16
  in act 1 and 4 in act 2. 171c's checks hold: falls 28 and 28; dodges
  85 on the wrap of `applyDamage`, 85 `unit:missed` and 85 predicted from
  the meters; steals 31 calls and 125 HP on both surfaces; 29,771 spawns,
  0 mismatched; no caster unresolved; every draftee called by a
  commissar. Round 14's checks, each on a second surface: the status
  heals less the status damage equal the HP `applyPeriodicEffects` moved
  (2,641 − 10,843 = −8,202); frailty only in battles on a layout the raw
  config gives a frailty totem (278 applications, all on the player's
  side, in 31 of 31 such battles); each camp kill on the bus a camp the
  world holds cleared at the battle's end (18 of 18, none uncredited);
  each cleared camp's sure prize from the raw config offered (14 of 14).
  Each check has a planted control that fails it and no other.

  *Status heals*, HP healed in ticks (of which on a full bar): the
  druid's Bloom on the player's units 1,184 HP in 1,329 ticks (1,082),
  and on camp members 33 in 134 (127), since its aura reaches neutrals;
  the wellspring totem's Wellwater on the enemy 673 in 1,864 (1,191) and
  on camp members 103 in 117 (14); the healing totem's Rejuvenate on the
  enemy 321 in 1,004 (683) and on camp members 1 in 4; Rejuvenate from a
  tile on the player 172, on the enemy 154. The druid was fielded in 29
  of the player's battles.

  *Camps*: 391 stood through their battle and 18 were cleared, 10 by the
  enemy (pumas 4, rats 2, the toll post 2, bandits 1, wolves 1) and 8 by
  the player (pumas 4, and the banshee barrow, the ghoul nest, rats and
  wolves 1 each), which paid 107 bits and their sure prizes: an idol from
  the barrow, a unit from the nest, a packet from each puma lair. No
  totem was broken.

  *Dodges*, by the struck unit, dodged of evadable strikes: the player's
  ninja 49 of 171 (0.29), rogue 3 of 13; the enemy's rogue 29 of 140
  (0.21), adventurer 4 of 38 (0.11). *Steals*: the vampire's Bite 31
  steals, 125 HP, in the 4 battles that fielded one; Leech and the Leech
  Jar stole nothing in these runs (171c's: 167 and 33). *Falls*: 28 in
  10 battles, 25 of them the enemy's; by pusher the player's grenadiers
  25, the enemy's 2, the enemy's adventurer 1.

- **2026-12-15 — the closing board at v12** (§180, 180d to 180f).
  §171's board line for line at `81e38688`, under the prior table v12:
  the 15 box rows at n=40, the ten checked rows and the fire channel's
  two rows extended to n=120, 27 batches over two `cpx42`s (14 and 13,
  the project's limit of two at once), the two anchors locally; a fresh
  `--search` derive on the board's flags (`--redraw=level:2
  --empower=level:hi` added, lean 2), its vector paired with the
  deployed one on `walk-deploy`'s line, seeds 1 to 120 each. Every batch
  fetched with exit 0 at that HEAD; no driver died. Box time: board A
  3 h 49 min, board B 7 h 23 min, the derive 8 h 18 min, the pair
  39 min, and 3 minutes of board B's first box, stopped for the derive;
  with 180b's 6 h 5 min, §180's cohorts came to about 26.3 box hours.
  Pooled into `output/board-runs/180d/` by
  `scratch/180/assemble-board.mjs` (each batch matched to its queue line
  by its `args`, a row with two stages pooled by `--merge-stages`, as
  `scratch/146/merge.mjs` does for one box); `--report` integrity PASS on
  all 17 rows, 0 WARN; DRIFT 0 FAIL, 13 WARN.

  *The roster table v11*, from the eight ARM rows: 28,039 battles in 52
  buckets, the raw sidecars' row count the same; the druid in 1,479
  battles, drafted by all three characters (soldier 1,114, priest 226,
  gambler 139), counted in the sidecars and again from the table's
  compositions.

  *The derive* (`20261215-082151-81e38688`): refined train 76.9 % →
  84.6 % on 26 seeds, 4 of 6 held out. §171's ran without the two flags
  in 5 h 33 min, so neither its rates nor its time compare.

  *The pair*, seeds 1 to 120 on `walk-deploy`'s line: the deployed
  vector completes 82, the derived 83; 61 both, 21 : 22 (only the
  deployed : only the derived), 16 neither, p 1.00. The search finds
  nothing above the deployed vector, as at 171f (24 against 29 of 40).
  The deployed half's seeds 1 to 40 replay the board's `walk-deploy`
  row from box A on the pair's box: summary 40 of 40 rows, `fights.csv`
  2,065 of 2,065, `rosters.csv` 2,065 of 2,065, identical
  (`scratch/180/pair-check.mjs`); its control, the derived half's seeds
  1 to 40, differs in all 40 summary rows with the strategy column
  dropped.

  *The slowdown, line by line* (`scratch/180/slowdown-lines.mjs`): each
  line's summed run time (`timings.csv`) against the same line on 171d,
  matched by argv, the same seeds. Ticks played are 1.04 times §171's on
  both boxes; the time splits by box. Box A's 14 lines: 1.25 times
  (lines 1.05 to 1.68), 1.20 per tick. Box B's 13: 2.54 times (2.14 to
  3.14), 2.45 per tick. The same line on other seeds follows the box
  (regen 2.66 on B, its seeds 41 to 120 1.12 on A; wall-king 1.05 on A,
  its extension 2.14 on B). The pair's box ran the same 40 runs as box
  A's `walk-deploy` in 1.02 times its time (per seed median 1.00, 0.93
  to 1.11), so box B alone is slow: it and the pair's box report AMD
  EPYC-Genoa, box B showed no steal at 16:42Z, and box A's CPU was not
  read. Nothing in `src/sim`, `bot`, `run` or `core` reads the clock,
  and the fuzz harness reads it only for `timings.csv` and progress
  lines, so a slow box changes the wait, not the results.

  *Against 171d* (`output/board-runs/171d/`), paired on the seeds
  (`scratch/146/pair.mjs`, only 171d : only 180d; its control, a row
  against itself, reads 0 : 0 on 98 wins), wins of 120 or 40:

  | row | 171d | 180d | paired | p |
  |---|---|---|---|---|
  | arb-regen | 90 | 98 | 14 : 22 | 0.24 |
  | arb-deploy | 115 | 115 | 5 : 5 | 1.0 |
  | wall-king | 88 | 86 | 21 : 19 | 0.87 |
  | wall-queen | 30 | 48 | 7 : 25 | 0.0021 |
  | arb-priest-regen | 81 | 86 | 18 : 23 | 0.53 |
  | arb-priest-deploy | 108 | 110 | 9 : 11 | 0.82 |
  | arb-gambler-regen | 87 | 95 | 16 : 24 | 0.27 |
  | arb-gambler-deploy | 110 | 112 | 6 : 8 | 0.79 |
  | arb-walk-regen | 27 | 30 | 16 : 19 | 0.74 |
  | arb-walk-deploy | 87 | 90 | 21 : 24 | 0.77 |
  | regen | 80 | 83 | 20 : 23 | 0.76 |
  | deploy (40) | 39 | 39 | 1 : 1 | 1.0 |
  | fire-ablated | 63 | 78 | 14 : 29 | 0.032 |
  | walk-regen (40) | 4 | 4 | 4 : 4 | 1.0 |
  | walk-deploy (40) | 29 | 26 | 9 : 6 | 0.61 |
  | anchor-random (40) | 11 | 6 | 8 : 3 | 0.23 |
  | anchor-greedy (40) | 8 | 8 | 4 : 4 | 1.0 |

  Two of 17 under 0.05: the forced Queen and the fire channel's ablated
  row, each up.

  *Act 1 on the ARM walk rows*, pooled (`scratch/155/act1-pooled.mjs`,
  which gives 171d's 1.87 and 1.99 on 171d's rows), turns per won
  instance / pool an instance, 171d's cost in brackets: the King 5.32 /
  14.13 [15.47], the bear 5.22 / 11.62 [12.49], the cats 4.56 / 15.55
  [16.35], the Vermin Lords 4.25 / 5.64 [7.09], the poachers 3.00 / 4.70
  [4.77], the brigands 3.00 / 4.62 [4.62], the rat hunt 3.00 / 2.64
  [2.68], the canids 3.00 / 2.04 [1.87], the wolfpack 3.01 / 2.09 [1.99],
  the rats' nest 3.02 / 2.31 [2.09]. Every fight inside its turn target;
  one cost outside its band, the Vermin Lords under the elite floor of
  6.0 (on the six act 1 ARM rows 6.41 ± 0.41, inside); the canids and the
  wolfpack back over the floor.

  *The bar for Tavern and Rats' Nest* (`scratch/180/bar-read.mjs`, the
  six act 1 ARM rows, a fight's cost its turns' summed charge, errors
  clustered on the run; its check: on the four walk rows, every sector,
  each encounter's fights and mean cost equal `pacing.csv`'s, 108 of
  108, and with one turn's charge dropped it fails on that encounter).
  Act 1's normal fights cost 3.19 ± 0.06 (3,220). Tavern's: 5.30 ± 0.35
  (178, the six rows 4.81 to 5.96), not over 6 by two errors, so the row
  closes. Rats' Nest by the squad's mean level entering: under 6, 0.80 ±
  0.07 (252), under the floor of 2 by far more than two errors; 6 to 8,
  3.37 ± 0.23 (276); over 8, 4.26 ± 0.47 (90). Its fights under 6 fall
  mostly at hop 1 (132 of 252). The other five normal fights cost 1.68
  to 4.87 under level 6 and change little with level; Rats' Nest's
  cost climbs with it (its waves are 1.4 rats a squad member on a level
  budget of 5.775 times the squad's mean level).

  *The new layouts* (178k's four) against the rest, act 1's normal
  fights: 3.91 ± 0.14 (748) against 2.97 ± 0.06 (2,472), 0.94 dearer on
  23 % of them, so about 0.22 on act 1's mean (the kickoff predicted
  about 0.3). By layout, Tavern the dearest of all 16 at 5.30, then
  junctionAmbush 4.16; ravine 3.64, forestShrine 3.61 and fountain 3.21
  in the middle; spiralFireLife the cheapest, 0.60.

  *The sheet* (171g's): every act 1 win ref, bank, fires and the King
  inside its band. Four WARNs new since 171g's proof: the deploy row's
  transactions 0.692 (band 0.72 to 0.92), the forced Queen 0.400 (0.15 to
  0.35), the regen walk's act 1 wall 0.148 (0.15 to 0.31, signed at
  155g) and the fire channel. The nine 171g left stand: the terminal pair
  and derived win on both walk rows, the deploy walk's elite turns 3.87
  (4.0 to 5.0), and the ceilings on regen (+0.125) and walk-regen
  (+0.125).

  *The fire channel*, regen − fire-ablated on 120 shared seeds: +0.042
  (13 : 8, p 0.38), against the signed +0.10 (band 0.05 to 0.15); 171d
  +0.142 (18 : 1, p 0.0001). The ablated row rose, 63 to 78 (p 0.032);
  regen 80 to 83.

  *The parity gaps*, the class against the soldier on the same seeds
  (only the class : only the soldier): the priest −10.0 on regen (86
  against 98; 9 : 21, p 0.043) and −4.2 on deploy (110 against 115; 3 :
  8, p 0.23); the gambler −2.5 (95; 7 : 10, p 0.63) and −2.5 (112; 3 : 6,
  p 0.51). 171d: the priest −7.5 and −5.8, the gambler −2.5 and −4.2.
  None of four clears the Bonferroni line (0.0125).

  *Acts 2 and 3*, recorded, arrivals of 120 and wall: the regen walk 70
  (0.386) and 33 (0.091), 171d 58 (0.379) and 31 (0.129); the deploy walk
  109 (0.128) and 93 (0.032), 171d 106 (0.123) and 91 (0.044); seam 2
  16.33 and 22.65 of 40 (171d 16.56, 22.59).

  Artifacts (ignored, this machine): the 27 board batches, the derive's
  and the pair's, `output/box-batches/20261215-*-81e38688/`; the pooled
  board and its report in `output/board-runs/180d/`.

- **2026-12-16 — the sheet re-pinned at v12** (§180, 180g, user-signed
  at 180f). Two refs at the closing board's values, no content moved:
  the deploy row's transaction rate 0.817 → 0.692 (83 of 120 runs buy)
  and the forced Queen 0.250 → 0.400 (48 of 120; the King 0.733 held, his
  0.717 in band). Every other act 1 ref is in band and held. The misses
  are named in the sheet's entry and held: the Vermin Lords' cost 5.64
  on the walk rows under the elite floor (6.41 ± 0.41 on the act 1
  rows), the fire channel +0.042 against the signed +0.10 (carried to
  Round 15), the regen walk's act 1 wall 0.148 against 0.15. Rats' Nest
  under level 6 goes to a lever at 180h. The values are the sheet's
  (`tests/fuzz/board/signed-sheet.json`, its 2026-12-16 entry), written
  by `scratch/180/amend-sheet.mjs`, 171g's script with 171g's values as
  the old ones, which checks every old value and refuses a second run
  (it did, on the transaction rate).

  *The proof:* `--report` on `output/board-runs/180d/` under the amended
  sheet: 0 FAIL, 11 WARN (13 before), both re-pinned entries PASS (the
  transactions in 0.59 to 0.79, the Queen in 0.30 to 0.50;
  `scratch/180/180g-report-180d.txt`). The eleven: the nine 171g left,
  the regen walk's act 1 wall and the fire channel. The control, the same
  sheet on 171d's board: both re-pinned entries WARN (0.817, 0.250), 11
  in all (`scratch/180/180g-report-171d.txt`). Integrity reads one WARN
  on each, the measurement HEAD against this tree's, which the re-pin
  answers by citing `81e38688`. Both runs wrote over their board's own
  `board-report.txt`; each is restored, 180d's from the first run's
  output (`scratch/180/board-report-180d-original.txt`), 171d's from
  `scratch/171/board-report-171d-original.txt`.

- **2026-12-16 — Rats' Nest's lever, probed locally** (§180, 180h; the
  bars in WORKLOG 180h, each committed before its run). The fuzz CLI with
  Rats' Nest's wave spec patched in-process (`scratch/180/rats-probe.ts`):
  the soldier, the regen vector, the searcher, audition, redraw, empower,
  no arbitrator (it refuses a forced encounter). *Early*: the natural
  start, `--hops=3 --encounter=rats-nest`, one Rats' Nest fight at hop 1,
  every one at level 5.00. *Late*: the same with `--roster=sampled:10`,
  the board's act 1 rosters at hop 10 (33 fights at 6 to 8, 47 over 8).
  Seeds 1 to 80 each; a fight's cost is its summed `playerCharge`
  (`scratch/180/rats-read.mjs`, whose grouping matches `pacing.csv` on the
  board's four walk rows; a planted drop fails it). "Won" counts fights
  whose last turn was won: no Rats' Nest fight ended a run in any arm
  (each one "lost" ended in its third turn with the player's pool at 25 to
  40 before it), and the three early runs lost were lost at the boss. The
  late columns pair with shipped by seed (a seed keeps its roster).

  | arm | early | won | late 6–8 | vs shipped | late over 8 | vs shipped | lost vs shipped | bar 2 |
  |---|---|---|---|---|---|---|---|---|
  | shipped | 0.74 ± 0.11 | 80 | 4.30 ± 0.89 | | 6.32 ± 1.00 | | (3 lost) | |
  | budget × 1.25 | 1.29 ± 0.15 | 80 | 10.42 ± 1.50 | +6.12 ± 1.04 | 15.00 ± 1.84 | +8.68 ± 1.32 | +8 | fail |
  | budget × 1.5 | 8.16 ± 0.70 | 70 | 22.39 ± 1.99 | +18.09 ± 1.83 | 26.38 ± 1.98 | +20.06 ± 1.63 | +17 | fail |
  | count × 1.25 | 0.51 ± 0.08 | 80 | 0.76 ± 0.16 | −3.55 ± 0.78 | 2.06 ± 0.41 | −4.26 ± 0.92 | −2 | fail |
  | count × 1.5 | 0.61 ± 0.10 | 80 | 0.97 ± 0.22 | −3.33 ± 0.75 | 1.53 ± 0.53 | −4.79 ± 0.97 | −2 | fail |
  | cap 28 | 1.40 ± 0.16 | 80 | 0.88 ± 0.25 | −3.42 ± 0.72 | 1.15 ± 0.27 | −5.17 ± 0.93 | −3 | fail |
  | cap 29 | 4.04 ± 0.36 | 78 | 2.79 ± 0.51 | −1.52 ± 0.52 | 2.02 ± 0.37 | −4.30 ± 0.86 | −2 | PASS |
  | cap 30 | 4.42 ± 0.39 | 76 | 2.85 ± 0.53 | −1.45 ± 0.49 | 2.26 ± 0.40 | −4.06 ± 0.84 | −2 | PASS |
  | cap 32 | 7.53 ± 0.57 | 69 | 4.79 ± 0.89 | +0.48 ± 0.43 | 3.81 ± 0.64 | −2.51 ± 0.81 | 0 | fail |
  | roster + 23 | 2.06 ± 0.26 | 79 | 4.91 ± 0.91 | +0.61 ± 0.42 | 4.06 ± 0.62 | −2.26 ± 0.75 | 0 | PASS |
  | roster + 24 | 4.14 ± 0.36 | 78 | 5.52 ± 1.10 | +1.21 ± 0.49 | 4.17 ± 0.65 | −2.15 ± 0.76 | −2 | fail |
  | roster + 25 | 5.10 ± 0.47 | 69 | 5.03 ± 1.07 | +0.73 ± 0.54 | 4.17 ± 0.66 | −2.15 ± 0.71 | 0 | fail |
  | roster + 27 | 7.70 ± 0.59 | 67 | 5.55 ± 1.08 | +1.24 ± 0.51 | 5.32 ± 0.86 | −1.00 ± 0.52 | +1 | fail |

  "Cap N": every rat at level N (`levelCap` fixed N, with the budget at
  9 × the mean × the hand: 6.75 × the mean a rat at a hand of 6, past
  every cap here at level 5); "roster + D": every rat at the roster's
  highest level + D, the same budget. The four count and budget arms also fail the first bar (late
  at most 6.0 absolute), which shipped itself fails on the late shape
  (6.32). Controls: patched replays shipped byte for byte on both shapes
  in both runs; every arm differs from shipped; shipped on the tree with
  Bloom restricted replays the first run byte for byte. The fight lasts
  3.00 to 3.19 turns early in every arm but the count's (2.00); late,
  3.00 to 3.10 under shipped and every cap, 3.52 and 4.58 under the
  budget's, 2.01 under the count's. Caps 29 and
  roster + 24 were added after the second read, between the arms beside
  them. Outputs: `scratch/180/probe/`, `scratch/180/probe2/`, the reads
  `scratch/180/probe-read-{1,2,3}.txt`.

- **2026-12-17 — the verify board** (§180, 180i). 180d's 27 lines, their
  queue lines unchanged, at `6389d091`: Rats' Nest's rats at the roster's
  highest level + 24, and Bloom mending its allies only (180h). Two
  `cpx42`s (14 and 13 lines), the two anchors locally at the same HEAD;
  every batch fetched with exit 0 at that HEAD, no driver died, and both
  boxes were stood down. Box time: A 7 h 27 min, B 6 h 58 min, about 14.4
  box hours where the ask said about 7.5 (both boxes slow, below), so
  §180's cohorts came to about 40.7. Pooled into
  `output/board-runs/180i/` by `scratch/180/assemble-180i.mjs` (180d's
  assembler, run from the main tree: the 27 batches the drive logs
  fetched, each matched to its queue line by its `args`, every head
  checked); `--report` integrity PASS on all 17 rows, 0 WARN; DRIFT under
  180g's sheet 0 FAIL, 10 WARN.

  *The sheet* (180g's, under which 180d's board read 11 WARN). Three come
  back in band: the regen walk's act 1 wall 0.167 (180d 0.148), its
  derived win 0.292 (0.250), and the fire channel +0.050, on the band's
  floor. Two are new, each just past a band's edge: the King 0.625 (75
  of 120; band 0.63 to 0.83, 180d 0.717) and the regen walk's elite turns
  3.980 (4.0 to 5.0, 180d 4.038). Eight of 171g's nine stand: the
  terminal pair on both walk rows, the deploy walk's derived win and its
  elite turns (3.856), and the ceilings on regen (+0.142) and walk-regen
  (+0.175).

  *The bar for Rats' Nest and Tavern* (`scratch/180/bar-read.mjs`, its
  check 108 of 108 against `pacing.csv`). Rats' Nest by the squad's mean
  level entering, 180d's in brackets: under 6, 4.74 ± 0.31 (246) [0.80];
  6 to 8, 5.34 ± 0.29 (275) [3.37]; over 8, 3.37 ± 0.40 (92) [4.26]. Each
  is inside 2 to 6, so the row closes. The probe's arm read 4.14 ± 0.36
  at level 5 and, against shipped on the same seeds, +1.21 at 6 to 8 and
  −2.15 over 8; the board moved +1.97 and −0.89, unpaired. Over all
  levels 2.45 → 4.80, and act 1's normal fights 3.19 → 3.58 ± 0.07
  (3,202). Tavern 5.30 → 5.84 ± 0.33 (174), not over 6 by two errors, so
  it closes again; Rats' Nest's fights on its layout count in it. The
  other normal fights move by at most 0.16 (the poachers, 4.61 → 4.45).

  *Act 1 on the ARM walk rows*, pooled (`scratch/155/act1-pooled.mjs`),
  turns per won instance / pool an instance, 180d's cost in brackets:
  Rats' Nest 3.07 / 4.76 [2.31]; the King 5.31 / 13.46 [14.13]; the
  Vermin Lords 4.21 / 5.27 [5.64], under the elite floor as named; the
  wolfpack 3.00 / 1.93 [2.09], under the floor of 2 on these rows (2.17 ±
  0.12 on the six act 1 ARM rows). Every fight inside its turn target.

  *Against 180d*, paired on the seeds (`scratch/146/pair.mjs`, only 180d
  : only 180i), wins of 120 or 40:

  | row | 180d | 180i | paired | p |
  |---|---|---|---|---|
  | arb-regen | 98 | 95 | 8 : 5 | 0.58 |
  | arb-deploy | 115 | 115 | 2 : 2 | 1.0 |
  | wall-king | 86 | 75 | 13 : 2 | 0.0074 |
  | wall-queen | 48 | 48 | 0 : 0 | 1.0 |
  | arb-priest-regen | 86 | 87 | 7 : 8 | 1.0 |
  | arb-priest-deploy | 110 | 110 | 1 : 1 | 1.0 |
  | arb-gambler-regen | 95 | 87 | 12 : 4 | 0.077 |
  | arb-gambler-deploy | 112 | 110 | 3 : 1 | 0.63 |
  | arb-walk-regen | 30 | 35 | 10 : 15 | 0.42 |
  | arb-walk-deploy | 90 | 84 | 13 : 7 | 0.26 |
  | regen | 83 | 78 | 9 : 4 | 0.27 |
  | deploy (40) | 39 | 38 | 1 : 0 | 1.0 |
  | fire-ablated | 78 | 72 | 12 : 6 | 0.24 |
  | walk-regen (40) | 4 | 3 | 2 : 1 | 1.0 |
  | walk-deploy (40) | 26 | 25 | 3 : 2 | 1.0 |
  | anchor-random (40) | 6 | 5 | 2 : 1 | 1.0 |
  | anchor-greedy (40) | 8 | 6 | 3 : 1 | 0.63 |

  One of 17 under 0.05, the King's row, short of the Bonferroni line
  (0.0029); its act 1 boss wall 0.211 → 0.312 on 109 arrivals each. The
  forced Queen replays seed for seed: neither change reaches a run that
  starts at act 3. Summed over the 14 rows besides the Queen and the
  anchors, 96 : 58 (the rows share their seeds, so not a test): act 1
  is dearer, as the lever meant.

  *The fire channel*, regen − fire-ablated on 120 shared seeds: +0.050
  (12 : 6, p 0.24), 180d +0.042 (13 : 8, p 0.38), both rows down (regen
  83 → 78, ablated 78 → 72). It passes on the band's floor; the named
  miss stands.

  *The druid*, counted (`scratch/180/druid-read.mjs`, the ten arb and
  wall rows, 1,200 runs): runs fielding one 189 → 170; complete with one
  0.772 → 0.712, without 0.716 → 0.704. Its watch reads at the next prior
  table.

  *The boxes*, batch by batch against 180d's same lines (the drive logs):
  box A 1.96 times 180d's box A (each batch 1.76 to 2.34), box B 0.95
  times 180d's box B (0.83 to 1.25), the box that ran 2.54 times §171.
  Both report AMD EPYC-Genoa, 8 vCPUs, user 100 %, steal 0, read at launch
  and about six hours in. On identical work the gap is the machine: the
  wall-queen line played the same 438,255 ticks on both boards' box A,
  2.20 times the time a tick at 180i.

  *The slowdown on one machine* (`scratch/180/local-pace/`, `run.sh` and
  `read.mjs`). The wall-queen line, box A's dearest against 171d at 180d
  (run time 1.68 times, of 1.05 to 1.68), seeds 1 to 20, `--jobs=8`, on
  the user's PC at §171's board commit (`8eac10f5`, in a worktree, its
  dependencies the same but for the version) and at `6389d091`: a
  discarded warm-up on each, then §171, HEAD, HEAD, §171. Every leg
  replays its own commit's box batch, 20 of 20 summary rows, and 0 of 20
  of the other commit's. Per tick 2.478 and 2.507 ms at §171, 3.758 and
  3.754 at HEAD: 1.51 times, the repeats 1.00 and 1.01; ticks 1.09 times,
  run time 1.65 times. Against this PC at the same commit on the same
  seeds, a tick took 0.90 times as long on 171d's box, 0.83 on 180d's box
  A, 1.74 on 180i's box A. So §171's box and 180d's fast one ran within
  8 % of each other, the 1.51 per tick is the code's on this line, and
  180i's box A ran at about half the fast boxes' speed.

  Artifacts (ignored, this machine): the 27 batches,
  `output/box-batches/2026121*-6389d091/`; the anchors,
  `output/180i-anchors/`; the pooled board and its report,
  `output/board-runs/180i/`.

- **2026-12-17 — the King re-pinned** (§180, 180i, user-signed). One ref
  at the verify board's value, no content moved: the forced King 0.733 →
  0.625 (75 of 120; 86 at 180d, 88 at 171d, 0.625 at 162c), which moved
  with the signed Rats' Nest cap, 13 : 2 against 180d on the seeds. The
  King>Queen order holds, 0.625 against 0.400. Named and held: the regen
  walk's elite turns 3.98 under 4.00, beside the deploy walk's 3.86 (held
  since 171g); the Vermin Lords' cost 5.27 on the walk rows under the
  elite floor. The fire channel's +0.050 sits on its band's floor and
  stays the named miss carried to Round 15. The values are the sheet's
  (`tests/fuzz/board/signed-sheet.json`, its 2026-12-17 entry), written
  by `scratch/180/amend-sheet-180i.mjs`, 180g's script with 180g's values
  as the old ones, which refused its second run (on the King). The
  report's notes in `tests/fuzz/board/board.ts` cite the re-pins that set
  them: the King's here, and the Queen's and the deploy row's
  transactions at 180g, which 180g had left citing 171d.

  *The proof:* `--report` on `output/board-runs/180i/` under the amended
  sheet: 0 FAIL, 9 WARN (10 before), the King PASS in 0.525 to 0.725
  (`scratch/180/180i-report-180i-repinned.txt`). The nine: the terminal
  pair on both walk rows, the deploy walk's derived win, both walks'
  elite turns, and the two regen ceilings. The control, the same sheet on
  171d's board: the King WARN at 0.733, 12 in all
  (`scratch/180/180i-report-171d.txt`). Integrity reads one WARN on each,
  the measurement HEAD against this tree's, which the entry answers by
  citing `6389d091`. Each board's own `board-report.txt` was copied out
  before its run and put back after, both checked byte for byte.

- **2026-12-24 — why the rollouts cost more at §180** (§183, 183e; a
  timing read, no board, no ref moved). Box A's dearest line (wall-queen:
  a searcher with the audition), seeds 1 to 20 on the user's PC, ten at a
  time, `8eac10f5` (§171) against `6389d091` (§180). Milliseconds per
  rollout tick, the 95 % range by resampling seeds:

  | arm | ms | over §171 |
  |---|---|---|
  | §171 | 0.179 | 1 |
  | §180 as shipped | 0.264 | 1.47 (1.29 to 1.72) |
  | §180's code, §171's camp head counts | 0.256 | 1.43 (1.21 to 1.69) |
  | §180's code, those and §171's board pools | 0.196 | 1.09 (0.99 to 1.22) |

  *The code is not slower.* The same fights on both commits, by a hash of
  every unit's place and health on every tick: 1.002 times over six boards,
  and 1.013 with the five traffic scripts deciding each tick. Fights with a
  camp aren't the same fight on the two (179e and 179f changed how they
  go); with §171's camps they cost 0.94 to 1.06 times as much on four boards.

  *What costs more.* The camps §179 grew: 1.05 to 1.11 times on a board that
  holds one, same code. The four boards of 178k: 0.572 ms on the ravine,
  0.300 on the tavern, 0.295 on the forest shrine, 0.139 on the fountain,
  against 0.245 on the rest; the first three are over twice a 15×15's area.
  They are 17 % of the ticks, which gives 1.08 of the 1.47 directly; the
  rest of what the boards' arm takes back is in which boards and rosters
  the runs then met, and 20 seeds don't separate that from chance.

  This answers what the verify board's entry left open (2026-12-17, "The
  slowdown on one machine"): its 1.51 per tick is what that commit plays,
  boards and camps included, and not slower code. Not run: the prior table's line. For a budget, a rollout
  tick costs about half as much again as at §171, and new large boards will
  add to it (`scratch/183/pace/`).

- **2026-12-30, the fight lab's first reading (190f): every encounter
  against the signed curve.** *The user writes their own calls on `0.7.0`
  before reading this.* `9ee9c3f5`; fights opened from the saves of 660 runs
  of the plain bot (seeds 1 to 660), up to 125 an encounter, by the
  searching bot on the shipped scripts and by the plain one; decks rebuilt,
  a deep pool; nothing paired. Morale a fight, ± 1 SE. "Paid" stops where
  the run's morale would have run out, as the curve's own numbers do.

  | act, kind | paid | aim | whole fight | whole, plain bot |
  |---|---|---|---|---|
  | 1, normal | 3.5 ± 0.1 | 3.5 | 3.5 ± 0.1 | 4.7 ± 0.1 |
  | 1, elite | 10.5 ± 0.4 | 11.3 | 10.8 ± 0.5 | 16.4 ± 0.6 |
  | 1, boss | 12.7 ± 0.4 | 12.3 | 13.5 ± 0.5 | 22.9 ± 0.7 |
  | 2, normal | 4.5 ± 0.1 | 3.9 | 4.6 ± 0.2 | 6.0 ± 0.2 |
  | 2, elite | 11.7 ± 0.5 | 12.4 | 12.6 ± 0.5 | 17.9 ± 0.6 |
  | 2, boss | 13.9 ± 0.5 | 13.5 | 15.0 ± 0.6 | 24.1 ± 0.8 |
  | 3, normal | 3.7 ± 0.1 | 4.2 | 3.7 ± 0.1 | 5.3 ± 0.2 |
  | 3, elite | 8.2 ± 0.4 | 13.6 | 8.2 ± 0.4 | 12.0 ± 0.7 |
  | 3, boss | 10.8 ± 0.4 | 14.8 | 10.9 ± 0.4 | 14.0 ± 0.5 |

  Every encounter, by the whole fight; † from an event only.

  | act, kind | encounter | whole fight | band | reads as | plain bot | fights (events', borrowed) |
  |---|---|---|---|---|---|---|
  | 1, normal | brigands | 4.9 ± 0.3 | 2 to 6 | in its band | 6.4 ± 0.4 | 125 (35, 0) |
  | 1, normal | deserters† | 1.3 ± 0.7 | 2 to 6 | too few to tell | 1.7 ± 0.8 | 6 (6, 0) |
  | 1, boss | bandit-king | 14.3 ± 0.7 | 10 to 30 | in its band | 22.9 ± 0.9 | 125 (0, 0) |
  | 1, normal | elementalTrio† | 4.1 ± 0.3 | 2 to 6 | in its band | 6.3 ± 0.4 | 82 (82, 0) |
  | 1, normal | plagueVictims† | 1.0 ± 1.0 | 2 to 6 | too few to tell | 2.3 ± 1.3 | 4 (4, 0) |
  | 1, normal | wolfpack | 1.6 ± 0.2 | 2 to 6 | too easy | 2.8 ± 0.3 | 125 (43, 0) |
  | 1, normal | rats-nest | 4.3 ± 0.3 | 2 to 6 | in its band | 5.7 ± 0.4 | 125 (48, 0) |
  | 1, normal | rat-hunt | 2.5 ± 0.2 | 2 to 6 | in its band | 3.0 ± 0.2 | 125 (32, 0) |
  | 1, normal | poachers | 4.9 ± 0.2 | 2 to 6 | in its band | 6.1 ± 0.2 | 125 (55, 0) |
  | 1, normal | canids | 2.5 ± 0.2 | 2 to 6 | in its band | 3.2 ± 0.3 | 125 (41, 0) |
  | 1, elite | vermin-lords | 5.6 ± 0.6 | 6 to 18 | on the line | 7.6 ± 0.7 | 125 (0, 0) |
  | 1, elite | cats | 15.2 ± 0.7 | 6 to 18 | in its band | 24.1 ± 1.0 | 125 (0, 0) |
  | 1, boss | bear | 12.7 ± 0.7 | 10 to 30 | in its band | 22.9 ± 1.0 | 125 (0, 0) |
  | 2, normal | brigands | 4.8 ± 0.3 | 2.2 to 6.6 | in its band | 5.8 ± 0.4 | 125 (25, 0) |
  | 2, normal | highwaymen | 0.8 ± 0.1 | 2.2 to 6.6 | too easy | 1.0 ± 0.1 | 125 (27, 0) |
  | 2, normal | deserters | 1.5 ± 0.2 | 2.2 to 6.6 | too easy | 1.9 ± 0.3 | 125 (29, 0) |
  | 2, normal | artillery | 5.5 ± 0.4 | 2.2 to 6.6 | in its band | 7.6 ± 0.4 | 125 (30, 0) |
  | 2, normal | ronin-vs-mages | 12.9 ± 0.9 | 2.2 to 6.6 | too hard | 16.1 ± 1.2 | 125 (21, 0) |
  | 2, normal | adventurer-with-guards | 3.9 ± 0.3 | 2.2 to 6.6 | in its band | 5.7 ± 0.3 | 125 (28, 0) |
  | 2, elite | brigand-champions | 13.7 ± 0.8 | 6.6 to 19.8 | in its band | 18.5 ± 0.9 | 125 (0, 14) |
  | 2, elite | warband-vanguard | 11.3 ± 0.7 | 6.6 to 19.8 | in its band | 17.3 ± 0.7 | 125 (0, 17) |
  | 2, normal | elementalTrio† | 3.4 ± 0.4 | 2.2 to 6.6 | in its band | 5.5 ± 0.6 | 46 (46, 0) |
  | 2, normal | infernalColumn† | 6.5 ± 3.5 | 2.2 to 6.6 | too few to tell | 16.0 ± 13.0 | 2 (2, 0) |
  | 2, normal | plagueVictims† | 0.6 ± 0.3 | 2.2 to 6.6 | too few to tell | 1.1 ± 0.7 | 11 (11, 0) |
  | 2, boss | generalissimo | 14.6 ± 0.7 | 11 to 33 | in its band | 24.4 ± 1.0 | 125 (0, 0) |
  | 2, boss | witch-hunt | 15.3 ± 0.9 | 11 to 33 | in its band | 23.8 ± 1.1 | 125 (0, 0) |
  | 3, normal | deserters† | 12.0 ± – | 2.4 to 7.2 | too few to tell | 12.0 ± – | 1 (1, 0) |
  | 3, normal | artillery | 5.1 ± 0.3 | 2.4 to 7.2 | in its band | 6.7 ± 0.4 | 125 (29, 0) |
  | 3, normal | adventurer-with-guards | 3.6 ± 0.3 | 2.4 to 7.2 | in its band | 5.3 ± 0.3 | 125 (25, 0) |
  | 3, elite | darkMagicPosse | 6.7 ± 0.6 | 7.2 to 21.6 | on the line | 9.7 ± 0.8 | 110 (0, 57) |
  | 3, normal | elementalTrio | 3.0 ± 0.2 | 2.4 to 7.2 | in its band | 5.2 ± 0.4 | 125 (42, 0) |
  | 3, boss | banditQueen | 10.9 ± 0.4 | 12 to 36 | too easy | 14.0 ± 0.5 | 125 (0, 0) |
  | 3, normal | plagueDoctors | 4.5 ± 0.4 | 2.4 to 7.2 | in its band | 5.8 ± 0.5 | 125 (28, 0) |
  | 3, normal | infernalColumn | 6.9 ± 0.5 | 2.4 to 7.2 | on the line | 9.2 ± 0.5 | 125 (13, 99) |
  | 3, normal | plagueVictims | 0.3 ± 0.1 | 2.4 to 7.2 | too easy | 0.4 ± 0.1 | 125 (35, 4) |
  | 3, normal | miscreants | 6.1 ± 0.5 | 2.4 to 7.2 | in its band | 8.5 ± 0.5 | 125 (21, 63) |
  | 3, elite | plagueSpreaders | 9.7 ± 0.6 | 7.2 to 21.6 | in its band | 14.2 ± 1.0 | 110 (0, 53) |

  Against December's two arbitrated walks (180i), counted the same way: 32
  encounters, chi-squared 29.4, −0.01 ± 0.13 on average; the one past 2 SE is
  act 3's Artillery Company, 5.1 against 4.3.
- **2026-12-30, what each unit is worth (191a).** `npm run lab -- units
  --n=400`: morale a fight saved by one more of the unit over one more card
  drawn at random from the draft, on the same 400 decks an act of the supply
  `now` (seeds 1 to 660 at `c74d5561`), the plain bot. "Over nothing" is over
  the deck as it was. The last column is the searching bot's, on 50 of them
  an act. Standard errors allow for a run's fights sharing its deck; an
  act's is about twice the whole reading's.

  | rarity | unit | all acts | act 1 | act 2 | act 3 | over nothing | the searching bot |
  |---|---|---|---|---|---|---|---|
  | common | healer | +0.49 ± 0.07 | +0.70 | +0.44 | +0.32 | +0.56 ± 0.17 | +0.67 ± 0.17 |
  | common | archer | −0.05 ± 0.07 | −0.14 | −0.03 | +0.03 | +0.03 ± 0.16 | −0.13 ± 0.16 |
  | common | rogue | −0.11 ± 0.07 | −0.07 | −0.13 | −0.14 | −0.04 ± 0.15 | −0.12 ± 0.14 |
  | common | rioter | −0.12 ± 0.07 | −0.05 | −0.25 | −0.07 | −0.05 ± 0.16 | −0.25 ± 0.15 |
  | common | mercenary | −0.13 ± 0.06 | −0.20 | −0.03 | −0.18 | −0.06 ± 0.15 | −0.20 ± 0.13 |
  | uncommon | ronin | +0.30 ± 0.07 | +0.45 | +0.37 | +0.08 | +0.38 ± 0.15 | +0.27 ± 0.17 |
  | uncommon | druid | +0.28 ± 0.07 | +0.32 | +0.27 | +0.25 | +0.36 ± 0.16 | +0.35 ± 0.16 |
  | uncommon | mage | +0.23 ± 0.07 | +0.08 | +0.45 | +0.17 | +0.31 ± 0.17 | +0.04 ± 0.14 |
  | uncommon | gunslinger | +0.23 ± 0.06 | +0.20 | +0.18 | +0.30 | +0.30 ± 0.16 | +0.23 ± 0.14 |
  | uncommon | ninja | +0.17 ± 0.09 | +0.21 | +0.15 | +0.15 | +0.24 ± 0.16 | +0.11 ± 0.15 |
  | uncommon | grenadier | +0.11 ± 0.07 | −0.01 | +0.24 | +0.11 | +0.19 ± 0.16 | −0.14 ± 0.17 |
  | uncommon | adventurer | −0.04 ± 0.07 | −0.01 | −0.08 | −0.04 | +0.03 ± 0.16 | +0.13 ± 0.17 |
  | rare | vampire | +0.26 ± 0.08 | +0.82 | +0.04 | −0.08 | +0.34 ± 0.16 | +0.27 ± 0.19 |
  | rare | officer | +0.22 ± 0.08 | +0.19 | +0.17 | +0.28 | +0.29 ± 0.16 | +0.01 ± 0.21 |
  | rare | commissar | +0.20 ± 0.07 | +0.34 | +0.23 | +0.04 | +0.28 ± 0.16 | +0.23 ± 0.19 |
  | rare | halberdier | −0.08 ± 0.08 | −0.08 | −0.04 | −0.11 | −0.00 ± 0.16 | +0.17 ± 0.18 |
  | rare | reaver | −0.18 ± 0.07 | −0.22 | −0.02 | −0.29 | −0.10 ± 0.16 | −0.05 ± 0.21 |
  | rare | corrupter | −0.28 ± 0.08 | −0.33 | −0.35 | −0.17 | −0.21 ± 0.16 | −0.29 ± 0.18 |
  | rare | catapult | −0.70 ± 0.08 | −1.05 | −0.66 | −0.38 | −0.62 ± 0.17 | −0.81 ± 0.22 |
  | rare | cavalier | −0.74 ± 0.09 | −1.01 | −0.74 | −0.48 | −0.67 ± 0.16 | −0.47 ± 0.19 |
  | rare | telekinetic | −1.67 ± 0.09 | −2.52 | −1.64 | −0.85 | −1.60 ± 0.17 | −1.05 ± 0.22 |
  | legendary | shaman | +0.09 ± 0.10 | +0.30 | +0.00 | −0.02 | +0.17 ± 0.17 | −0.00 ± 0.23 |
  | legendary | stormcaller | −0.03 ± 0.08 | −0.22 | −0.02 | +0.16 | +0.05 ± 0.17 | +0.14 ± 0.19 |
- **2026-12-30, what each item is worth in a fight (191b).** `npm run lab --
  items --n=400`: morale a fight saved, the same supply and bot. A daemon is
  read in 400 fights an act as they came, owned against not owned. A packet
  is fired once as the fight opens, in up to 400 fights of each act and kind,
  every kind counting the same, so its "All" leans to elites and bosses far
  more than a run's fights do. The searching bot on 20 a cell: WORKLOG 191b.

  | | Price | All | Act 1 | Act 2 | Act 3 | Normal | Elite | Boss |
  |---|---|---|---|---|---|---|---|---|
  | Spear of Mars (daemon) | 40 | +2.75 ± 0.21 | +4.30 ± 0.48 | +2.98 ± 0.36 | +0.96 ± 0.18 | +1.03 ± 0.09 | +4.05 ± 0.56 | +8.80 ± 0.88 |
  | Leech Jar (daemon) | 40 | +1.43 ± 0.10 | +1.83 ± 0.18 | +1.49 ± 0.19 | +0.97 ± 0.15 | +1.03 ± 0.06 | +2.42 ± 0.41 | +2.32 ± 0.45 |
  | Aegis of Minerva (daemon) | 35 | +1.35 ± 0.10 | +1.78 ± 0.20 | +1.63 ± 0.20 | +0.66 ± 0.13 | +0.59 ± 0.06 | +1.73 ± 0.37 | +4.22 ± 0.43 |
  | Quiver of Diana (daemon) | 40 | +1.05 ± 0.10 | +1.76 ± 0.19 | +0.82 ± 0.18 | +0.57 ± 0.16 | +0.46 ± 0.06 | +1.88 ± 0.44 | +2.85 ± 0.44 |
  | Mask of Janus (daemon) | 40 | +0.64 ± 0.16 | +0.42 ± 0.29 | +0.48 ± 0.28 | +1.00 ± 0.26 | +0.21 ± 0.13 | +1.69 ± 0.68 | +1.56 ± 0.59 |
  | Coin of Mercury (daemon) | 30 | +0.45 ± 0.14 | +0.57 ± 0.27 | +0.70 ± 0.26 | +0.07 ± 0.19 | +0.16 ± 0.10 | +0.29 ± 0.53 | +1.64 ± 0.64 |
  | Wheel of Fortuna (daemon) | 25 | +0.25 ± 0.05 | +0.25 ± 0.11 | +0.32 ± 0.09 | +0.18 ± 0.07 | +0.05 ± 0.03 | +0.64 ± 0.24 | +0.82 ± 0.20 |
  | Torch of Hecate (daemon) | 40 | −0.05 ± 0.12 | −0.72 ± 0.26 | +0.30 ± 0.22 | +0.26 ± 0.14 | −0.19 ± 0.06 | −0.61 ± 0.51 | +1.00 ± 0.54 |
  | Leech (packet) | 15 | +3.42 ± 0.13 | +3.96 ± 0.15 | +3.94 ± 0.19 | +2.35 ± 0.29 | +1.48 ± 0.07 | +4.29 ± 0.28 | +4.48 ± 0.25 |
  | Venom (packet) | 15 | +3.16 ± 0.13 | +3.93 ± 0.15 | +3.81 ± 0.20 | +1.75 ± 0.30 | +0.87 ± 0.06 | +3.31 ± 0.30 | +5.30 ± 0.24 |
  | Surge (packet) | 12 | +1.17 ± 0.17 | +1.06 ± 0.19 | +1.66 ± 0.27 | +0.79 ± 0.38 | +0.30 ± 0.10 | +1.63 ± 0.38 | +1.58 ± 0.32 |
  | Hype (packet) | 9 | +0.70 ± 0.06 | +0.93 ± 0.11 | +0.67 ± 0.11 | +0.49 ± 0.11 | +0.21 ± 0.04 | +0.87 ± 0.13 | +1.00 ± 0.14 |
  | Shield (packet) | 6 | +0.68 ± 0.06 | +0.74 ± 0.08 | +0.79 ± 0.11 | +0.51 ± 0.12 | +0.21 ± 0.03 | +0.84 ± 0.13 | +0.99 ± 0.12 |
  | Overclock (packet) | 9 | +0.59 ± 0.06 | +0.83 ± 0.09 | +0.68 ± 0.12 | +0.27 ± 0.12 | +0.20 ± 0.04 | +0.65 ± 0.14 | +0.93 ± 0.13 |
  | Reroute (packet) | 9 | +0.42 ± 0.17 | +0.39 ± 0.20 | +0.73 ± 0.28 | +0.15 ± 0.37 | +0.11 ± 0.11 | +0.43 ± 0.35 | +0.73 ± 0.34 |
  | Cull (packet) | 5 | −0.05 ± 0.12 | −0.28 ± 0.16 | −0.26 ± 0.20 | +0.39 ± 0.25 | −0.14 ± 0.08 | +0.20 ± 0.24 | −0.20 ± 0.25 |
- **2026-12-30, the chooser that goes by worth (191c).** `npm run lab -- play
  --from=3001 --count=440`: 41.6 % ± 2.3 of runs won, the plain bot 20.5 %
  ± 1.9, 59-regen 1.6 % ± 0.6; won only by the new one 113, only by the plain
  one 20. The table is in WORKLOG 191c. No orders in a fight in any of them.
- **2026-12-30, what bits and the paying daemons are worth (191d).** `npm run
  lab -- payoffs --count=440 --n=200`: morale the rest of the run pays less for
  having it from the start of the act, 200 runs an act of the valued chooser,
  in a deep pool, no orders.

  | | Act 1 | Act 2 | Act 3 |
  |---|---|---|---|
  | 50 bits | +9.6 ± 1.9 | +1.5 ± 1.2 | −0.8 ± 0.6 |
  | moneta | +4.1 ± 1.7 | +0.5 ± 0.9 | +0.4 ± 0.5 |
  | laverna | +2.1 ± 1.2 | +1.6 ± 0.8 | +1.0 ± 0.3 |
  | cornucopia | +2.8 ± 1.9 | +1.1 ± 1.5 | −0.4 ± 0.7 |
  | patricians-seal | +5.1 ± 1.8 | +5.5 ± 1.8 | +2.2 ± 0.8 |
  | portunus | +4.2 ± 1.4 | +1.3 ± 1.0 | +0.0 ± 0.4 |
  | dis-pater | +12.4 ± 1.8 | +2.5 ± 1.4 | +0.0 ± 0.6 |
  | leech-jar | +18.9 ± 1.9 | +9.6 ± 1.4 | +4.4 ± 0.6 |
  | mars | +32.6 ± 2.6 | +19.7 ± 1.8 | +4.2 ± 0.7 |
- **2026-12-30, every way through every event (191d).** `npm run lab -- events
  --count=440`: up to 150 saves an event, those where every way can be taken.
  *Leaves* prices what the run holds on its next step on the map against what
  it held; *over* is that less the mean of the other ways; *by the runs* is the
  same by the morale the rest of the run pays. Held together, 1.02 ± 0.10 of
  the second in the third.

  | Event (saves) | Way | Leaves | Over | By the runs |
  |---|---|---|---|---|
  | corrupted-shrine (127) | Take the bits. → We can take them! | +0.7 ± 0.1 | −0.3 ± 0.2 | −1.6 ± 1.0 |
  | corrupted-shrine (127) | Take the bits. → This is bad news. | −0.5 ± 0.1 | −1.9 ± 0.2 | −2.7 ± 0.9 |
  | corrupted-shrine (127) | Make your own offering. | +3.5 ± 0.2 | +3.5 ± 0.2 | +4.0 ± 0.9 |
  | corrupted-shrine (127) | Keep walking. | −0.0 ± 0.0 | −1.2 ± 0.1 | +0.3 ± 0.9 |
  | whispering-terminal (150) | Try to input your name. | +0.7 ± 0.0 | +0.7 ± 0.0 | −0.1 ± 1.2 |
  | whispering-terminal (150) | Shut it down. | −0.1 ± 0.0 | −0.7 ± 0.0 | +0.1 ± 1.2 |
  | whispering-terminal-collects (49) | Take the bits. | +0.0 ± 0.1 | +0.1 ± 0.1 | +0.2 ± 0.9 |
  | whispering-terminal-collects (49) | Surely it must be a trap! | −0.1 ± 0.0 | −0.1 ± 0.1 | −0.2 ± 0.9 |
  | silent-mage (150) | Try to recruit him | −1.8 ± 0.1 | −3.6 ± 0.1 | −1.7 ± 1.7 |
  | silent-mage (150) | Join in meditation | +1.8 ± 0.1 | +3.6 ± 0.1 | +1.7 ± 1.7 |
  | prodigy (94) | Hey, kid! → Perhaps some bits will cheer him up | −6.8 ± 0.5 | −6.7 ± 0.5 | −7.1 ± 2.1 |
  | prodigy (94) | Hey, kid! → On second thought... | −0.1 ± 0.0 | +3.4 ± 0.3 | +3.3 ± 1.8 |
  | prodigy (94) | That's interesting.  Anyway... | −0.1 ± 0.0 | +3.4 ± 0.3 | +3.8 ± 1.9 |
  | mines (150) | We can do that! → Keep digging → Keep digging → Keep digging | −3.3 ± 0.3 | −2.3 ± 0.3 | −5.1 ± 1.2 |
  | mines (150) | We can do that! → Keep digging → Keep digging → Quit | −3.0 ± 0.0 | −1.9 ± 0.1 | −0.9 ± 1.2 |
  | mines (150) | We can do that! → Keep digging → Quit | −1.0 ± 0.0 | +0.6 ± 0.1 | +0.8 ± 1.4 |
  | mines (150) | We can do that! → Quit | −0.0 ± 0.0 | +1.8 ± 0.1 | +3.3 ± 1.6 |
  | mines (150) | How about no? | −0.0 ± 0.0 | +1.8 ± 0.1 | +1.9 ± 1.6 |
  | cheese-tax (118) | Did that dog just talk!? | −0.0 ± 0.0 | −1.4 ± 0.1 | −1.8 ± 0.8 |
  | cheese-tax (118) | Will bits do instead? | +1.3 ± 0.1 | +1.4 ± 0.1 | +1.8 ± 0.8 |
  | cadre-1 (150) | Best put a stop to this now | +0.1 ± 0.0 | +0.2 ± 0.0 | +0.4 ± 1.1 |
  | cadre-1 (150) | Take one of her flyers | −0.0 ± 0.0 | −0.2 ± 0.0 | −0.4 ± 1.1 |
  | cadre-2 (65) | Help the guerillas | +1.8 ± 0.5 | +1.8 ± 0.4 | −3.8 ± 2.1 |
  | cadre-2 (65) | Defend the priest | −0.0 ± 0.0 | −1.8 ± 0.4 | +3.8 ± 2.1 |
  | cadre-3 (14) | Help with requisitioning supplies | −0.1 ± 0.1 | +5.1 ± 0.8 | +2.6 ± 3.4 |
  | cadre-3 (14) | Evacuate the civilians → Evacuate the city center | −0.5 ± 0.1 | +4.4 ± 0.8 | +3.6 ± 3.2 |
  | cadre-3 (14) | Evacuate the civilians → Evacuate the outskirts | −9.8 ± 1.6 | −9.5 ± 1.6 | −6.2 ± 4.6 |
  | orange-mob (150) | Best not get involved | +2.9 ± 0.1 | −3.4 ± 0.1 | −2.8 ± 0.8 |
  | orange-mob (150) | Save the boy | +6.2 ± 0.0 | +3.4 ± 0.1 | +2.8 ± 0.8 |
  | sector-1-start (150) | A pile of bits | +4.4 ± 0.0 | −0.8 ± 0.1 | +0.7 ± 2.0 |
  | sector-1-start (150) | A few packets | +7.2 ± 0.0 | +3.4 ± 0.1 | +2.9 ± 1.8 |
  | sector-1-start (150) | A daemon | +3.2 ± 0.1 | −2.7 ± 0.1 | −3.6 ± 2.1 |
  | hostage-trio (150) | Rescue them! | +0.3 ± 0.3 | +0.3 ± 0.3 | −8.2 ± 1.9 |
  | hostage-trio (150) | Turn the other way | −0.1 ± 0.0 | −0.3 ± 0.3 | +8.2 ± 1.9 |
  | burning-tree (104) | What's that glimmer inside the trunk? → Save the bits, everyone! | −5.3 ± 0.2 | −7.6 ± 0.3 | −9.6 ± 2.0 |
  | burning-tree (104) | What's that glimmer inside the trunk? → Let's see what's left after the fire burns down. | +0.9 ± 0.0 | +1.7 ± 0.3 | +1.7 ± 2.0 |
  | burning-tree (104) | The flames are going against the wind! | +3.8 ± 0.5 | +6.0 ± 0.5 | +7.9 ± 3.0 |
  | quiet (77) | The Quiet Glade?  That sounds mysterious! → What? | +1.2 ± 0.1 | +0.4 ± 0.2 | +1.1 ± 2.7 |
  | quiet (77) | The Quiet Glade?  That sounds mysterious! → Silently nod | +1.7 ± 0.1 | +1.1 ± 0.1 | +1.4 ± 2.5 |
  | quiet (77) | No need for another detour. | −0.0 ± 0.0 | −1.5 ± 0.1 | −2.5 ± 3.4 |
  | pitcher-plant (109) | Cut him out. | +3.9 ± 0.0 | +2.7 ± 0.0 | +2.4 ± 2.2 |
  | pitcher-plant (109) | Rummage through his pockets! | +1.3 ± 0.1 | −2.7 ± 0.0 | −2.4 ± 2.2 |
  | fox-hunt (77) | Take the deal. → Leave a donation. | +1.8 ± 0.2 | +2.6 ± 0.3 | +3.8 ± 3.0 |
  | fox-hunt (77) | Take the deal. → Get back to your travels. | −0.5 ± 0.0 | −0.8 ± 0.2 | +5.5 ± 3.3 |
  | fox-hunt (77) | March through the fight. | −1.1 ± 0.4 | −1.8 ± 0.5 | −9.3 ± 3.7 |
- **2026-12-31, what a level is worth (after 191e).**
  `scratch/191/levelworth.ts`: every unit of the deck k levels up or down,
  stats rebuilt, against the level budget the deck as saved would have met
  (`levelBudgetMultiplier` at M / (M + k), M the deck's mean level to the
  nearest half). Morale saved a fight, 200 fights an act, plain bot; today's
  fights cost 9.31, 8.76 and 7.00 by act.

  | Deck | Act 1 | Act 2 | Act 3 | All |
  |---|---|---|---|---|
  | −1 | −1.57 ± 0.31 | −2.23 ± 0.38 | −0.59 ± 0.31 | −1.46 ± 0.19 |
  | +1 | +1.54 ± 0.32 | +1.37 ± 0.29 | +0.91 ± 0.27 | +1.28 ± 0.17 |
  | +3 | +3.42 ± 0.43 | +3.27 ± 0.40 | +2.25 ± 0.27 | +2.98 ± 0.22 |

  The plain supply's mean deck level (660 runs, `levelspread.ts`):
  5.0 as act 1 opens and 7.7 at its boss, 8.2 to 10.2 in act 2, 10.6 to 11.8
  in act 3; standard deviation at one hop 0.55 to 0.81 past act 1's first
  few.
- **2026-12-31, doses of every flagged thing's numbers (192a).** `npm run lab
  -- ladders`, on the supply `now` (seeds 1 to 660 at `c74d5561`). Each cell is
  a dose and what the thing reads under it, in its flag's own measure: morale
  a fight for an encounter, morale a fight from its rarity's middle for a
  unit, times what its kind saves for the price for an item, and morale
  between the two best ways for an event. An encounter's doses are ranked by
  the plain bot, in brackets or alone, and the best of each number is fought
  by the searching bot, 125 fights each; the rest are the plain bot's, up to
  375 fights an act. Bold is surely inside the bar. The way back is the dose
  picked by rule (`wayBack`), for the check in 192b, and is no proposal.

  | Flag | Number, and what it is today | Dose: what it reads |
  |---|---|---|
  | wolfpack | *as it is* | 1.58 ± 0.18 [2.84 ± 0.30] |
  | wolfpack | the enemy's morale, 20 | 23: 2.84 ± 0.30 · 27: 2.96 ± 0.34 · 32: 3.76 ± 0.38 · 40: **2.61 ± 0.24 [4.75 ± 0.45]** |
  | wolfpack | bodies in a wave, their levels held, 9 | 10: 2.40 ± 0.26 · 11: 3.02 ± 0.26 · 12: 3.64 ± 0.29 · 13: **2.85 ± 0.25 [4.07 ± 0.30]** |
  | wolfpack | levels in a wave, against the squad's, 1.42 | 1.63: 3.66 ± 0.29 · 1.92: **4.11 ± 0.32 [6.11 ± 0.38]** · 2.27: 8.26 ± 0.48 · 2.84: 9.82 ± 0.48 |
  | wolfpack | **way back** | levels in a wave, against the squad's, 1.42 → 1.92 |
  | cats | *as it is* | 15.25 ± 0.73 [24.08 ± 0.97] |
  | cats | the enemy's morale, 30 | 26: 21.68 ± 0.88 · 21: 18.18 ± 0.81 · 17: 15.81 ± 0.68 · 12: **7.50 ± 0.45 [11.45 ± 0.53]** |
  | cats | bodies in a wave, their levels held, 8 | 7: 21.52 ± 0.90 · 6: 18.67 ± 0.89 · 5: 16.29 ± 0.78 · 4: **8.62 ± 0.40 [13.52 ± 0.65]** |
  | cats | levels in a wave, against the squad's, 0.79 | 0.67: 22.59 ± 0.99 · 0.55: 21.57 ± 0.97 · 0.43: 17.83 ± 0.86 · 0.32: **10.05 ± 0.58 [12.34 ± 0.60]** |
  | cats | how many of a wave's 8 are tiger, 2 | 1: 22.74 ± 1.07 · 3: 27.06 ± 1.13 · 0: 21.62 ± 1.07 · 4: 28.73 ± 1.06 |
  | cats | **way back** | the enemy's morale, 30 → 12 |
  | highwaymen | *as it is* | 0.83 ± 0.11 [0.97 ± 0.12] |
  | highwaymen | the enemy's morale, 29 | 33: 0.97 ± 0.12 · 39: 1.22 ± 0.14 · 46: 1.22 ± 0.14 · 58: 1.41 ± 0.16 |
  | highwaymen | bodies in a wave, their levels held, 12 | 13: 1.16 ± 0.14 · 14: 1.45 ± 0.16 · 15: 1.31 ± 0.16 · 16: 1.46 ± 0.16 |
  | highwaymen | levels in a wave, against the squad's, 0.89 | 1.02: 1.33 ± 0.14 · 1.2: 2.42 ± 0.22 · 1.42: 3.54 ± 0.31 · 1.78: **3.91 ± 0.36 [4.37 ± 0.36]** |
  | highwaymen | **way back** | levels in a wave, against the squad's, 0.89 → 1.78 |
  | deserters | *as it is* | 1.48 ± 0.19 [1.91 ± 0.25] |
  | deserters | the enemy's morale, 29 | 33: 1.91 ± 0.25 · 39: 2.42 ± 0.32 · 46: 2.45 ± 0.32 · 58: 2.84 ± 0.37 |
  | deserters | bodies in a wave, their levels held, 12 | 13: 2.22 ± 0.29 · 14: 2.41 ± 0.27 · 15: 1.91 ± 0.25 · 16: 2.00 ± 0.25 |
  | deserters | levels in a wave, against the squad's, 0.86 | 0.99: 2.17 ± 0.26 · 1.16: 3.65 ± 0.35 · 1.38: **4.24 ± 0.42 [5.28 ± 0.45]** · 1.72: 7.90 ± 0.60 |
  | deserters | how many of a wave's 12 are healer, 1 | 0: 1.37 ± 0.18 · 2: 2.14 ± 0.31 · 3: 2.79 ± 0.40 |
  | deserters | **way back** | levels in a wave, against the squad's, 0.86 → 1.38 |
  | ronin-vs-mages | *as it is* | 12.86 ± 0.93 [16.12 ± 1.19] |
  | ronin-vs-mages | the enemy's morale, 13 | 11: 13.79 ± 1.04 · 9: 11.93 ± 0.94 · 7: 9.11 ± 0.82 · 5: **5.50 ± 0.49 [6.73 ± 0.63]** |
  | ronin-vs-mages | bodies in the mage wave, their levels held, 8 | 7: 14.55 ± 1.17 · 6: 11.66 ± 0.87 · 5: 8.75 ± 0.71 · 4: **4.52 ± 0.46 [6.39 ± 0.63]** |
  | ronin-vs-mages | levels in the mage wave, against the squad's, 0.94 | 0.8: 14.12 ± 1.04 · 0.66: 13.30 ± 1.03 · 0.52: 10.98 ± 0.81 · 0.38: 7.58 ± 0.60 [9.77 ± 0.69] |
  | ronin-vs-mages | levels in the ronin wave, against the squad's, 7.5 | 6.38: 16.12 ± 1.19 · 5.25: 16.12 ± 1.19 · 4.13: 16.12 ± 1.19 · 3: 16.12 ± 1.19 |
  | ronin-vs-mages | the cap on levels in the ronin wave, over the squad's highest, 2 | 1: 15.96 ± 1.20 · 0: 15.81 ± 1.20 |
  | ronin-vs-mages | the ronin's power, 3 | 4: 14.82 ± 1.04 · 5: 10.58 ± 0.81 [13.15 ± 1.03] |
  | ronin-vs-mages | how often the mage wave comes, against 1 other, 2.5 | 1.25: 13.22 ± 0.87 · 5: 19.52 ± 1.54 · 0.625: 8.89 ± 0.63 [10.16 ± 0.63] · 10: 21.83 ± 1.90 |
  | ronin-vs-mages | **way back** | bodies in the mage wave, their levels held, 8 → 4 |
  | plagueVictims | *as it is* | 0.33 ± 0.11 [0.38 ± 0.12] |
  | plagueVictims | the enemy's morale, 30 | 35: 0.38 ± 0.12 · 41: 0.44 ± 0.12 · 48: 0.44 ± 0.12 · 60: 0.58 ± 0.16 |
  | plagueVictims | bodies in a wave, their levels held, 12 | 13: 0.47 ± 0.14 · 14: 0.57 ± 0.13 · 15: 0.56 ± 0.16 · 16: 0.50 ± 0.15 |
  | plagueVictims | levels in a wave, against the squad's, 0.63 | 0.72: 0.31 ± 0.09 · 0.85: 0.40 ± 0.12 · 1.01: 0.73 ± 0.18 · 1.26: 0.65 ± 0.13 |
  | plagueVictims | the healer's weight in the mix, 1 | 0.5: 0.33 ± 0.10 · 2: 0.54 ± 0.14 · 0.25: 0.33 ± 0.10 · 4: 0.56 ± 0.17 |
  | plagueVictims | **way back** | none |
  | healer | *as it is* | 0.60 ± 0.07 |
  | healer | magic, 4 | 3: 0.42 ± 0.08 · 2: 0.24 ± 0.09 |
  | healer | power, 1 | 2: 0.32 ± 0.08 · 3: **0.01 ± 0.09** |
  | healer | heal_ally: cooldownSeconds, 2 | 2.5: 0.40 ± 0.08 · 3: **0.14 ± 0.10** |
  | healer | heal_ally: rangeCells, 3 | 2: 0.23 ± 0.12 · 1: -0.15 ± 0.11 |
  | healer | constitution, 16 | 8: 0.30 ± 0.10 |
  | healer | luck, 3 | 1: 0.60 ± 0.07 |
  | healer | speed, 6 | 2: 0.28 ± 0.12 |
  | healer | mobility, 2 | 1: 0.62 ± 0.12 |
  | healer | **way back** | heal_ally: cooldownSeconds, 2 → 3 |
  | catapult | *as it is* | -0.52 ± 0.08 |
  | catapult | power, 2 | 1: **-0.15 ± 0.08** |
  | catapult | catapult_shot: cooldownSeconds, 3 | 2.25: -0.35 ± 0.10 · 1.5: **-0.00 ± 0.12** |
  | catapult | catapult_shot: rangeCells, 6 | 8: -0.14 ± 0.11 · 10: **0.03 ± 0.12** |
  | catapult | catapult_shot: minRangeCells, 4 | 3: -0.41 ± 0.10 · 2: -0.31 ± 0.11 |
  | catapult | constitution, 20 | 30: -0.41 ± 0.11 |
  | catapult | ranged, 10 | 16: -0.39 ± 0.09 |
  | catapult | luck, 2 | 4: -0.49 ± 0.08 |
  | catapult | defense, 2 | 4: -0.46 ± 0.10 |
  | catapult | speed, 4 | 6: -0.41 ± 0.16 |
  | catapult | mobility, -14 | -6: -0.22 ± 0.20 |
  | catapult | catapult_shot: windup seconds, 2 | 1: -0.35 ± 0.14 |
  | catapult | catapult_shot: travel seconds, 0.6 | 0.3: -0.51 ± 0.10 |
  | catapult | **way back** | power, 2 → 1 |
  | telekinetic | *as it is* | -1.50 ± 0.09 |
  | telekinetic | defense, 0 | 1: -1.32 ± 0.10 · 2: -1.08 ± 0.11 |
  | telekinetic | power, 2 | 1: -0.77 ± 0.10 |
  | telekinetic | punch: rangeCells, 1 | 2: -1.23 ± 0.13 · 3: -0.92 ± 0.13 |
  | telekinetic | repulse: radius, 1 | 2: -0.73 ± 0.14 · 3: 0.06 ± 0.15 |
  | telekinetic | constitution, 20 | 30: -1.13 ± 0.17 |
  | telekinetic | magic, 6 | 10: -1.30 ± 0.12 |
  | telekinetic | luck, 3 | 5: -1.49 ± 0.09 |
  | telekinetic | speed, 4 | 6: -1.36 ± 0.12 |
  | telekinetic | mobility, 2 | 4: -1.75 ± 0.20 |
  | telekinetic | punch: cooldownSeconds, 1.5 | 0.75: -1.32 ± 0.15 |
  | telekinetic | punch: might, 1 | 3: -1.48 ± 0.10 |
  | telekinetic | repulse: cooldownSeconds, 3 | 1.5: -1.39 ± 0.12 |
  | telekinetic | repulse: windup seconds, 0.4 | 0.2: -1.34 ± 0.16 |
  | telekinetic | repulse: recovery seconds, 0.3 | 0.15: -1.42 ± 0.14 |
  | telekinetic | repulse: cells, 2 | 4: -1.36 ± 0.12 |
  | telekinetic | **way back** | repulse: radius, 1 → 3 |
  | cavalier | *as it is* | -0.57 ± 0.09 |
  | cavalier | constitution, 22 | 28: -0.18 ± 0.11 · 34: **0.09 ± 0.11** |
  | cavalier | power, 2 | 1: **0.15 ± 0.09** |
  | cavalier | sabre: cooldownSeconds, 1.5 | 1.125: -0.15 ± 0.11 · 0.75: 0.39 ± 0.12 |
  | cavalier | sabre: rangeCells, 1 | 2: 0.20 ± 0.13 · 3: 0.64 ± 0.13 |
  | cavalier | strength, 4 | 6: -0.28 ± 0.13 |
  | cavalier | luck, 4 | 6: -0.56 ± 0.09 |
  | cavalier | defense, 2 | 4: 0.13 ± 0.15 |
  | cavalier | speed, 6 | 10: 0.08 ± 0.16 |
  | cavalier | mobility, 7 | 11: -0.60 ± 0.14 |
  | cavalier | sabre: might, 2 | 4: -0.22 ± 0.13 |
  | cavalier | sabre: critBase, 0.1 | 0.15: -0.57 ± 0.10 |
  | cavalier | charge: cooldownSeconds, 10 | 5: -0.56 ± 0.09 |
  | cavalier | charge: rangeCells, 5 | 7: -0.58 ± 0.11 |
  | cavalier | charge: minRangeCells, 3 | 1: -0.57 ± 0.09 |
  | cavalier | charge: recovery seconds, 0.3 | 0.15: -0.62 ± 0.13 |
  | cavalier | charge: might, 2 | 4: -0.58 ± 0.09 |
  | cavalier | charge: mightPerCell, 1 | 3: -0.48 ± 0.11 |
  | cavalier | charge: critBase, 0.05 | 0.075: -0.55 ± 0.09 |
  | cavalier | charge: cells, 1 | 3: -0.58 ± 0.10 |
  | cavalier | **way back** | power, 2 → 1 |
  | mars | *as it is* | 4.15 ± 0.32 |
  | mars | buff mods strength add, 4 | 3: 3.47 ± 0.30 · 2: 2.60 ± 0.27 · 1: 1.60 ± 0.23 |
  | mars | price, 40 | 86: 1.93 ± 0.15 · 172: **0.97 ± 0.07** |
  | mars | **way back** | price, 40 → 172 |
  | hecate | *as it is* | -0.00 ± 0.20 |
  | hecate | empowersPerTurn, 1 | 2: 0.64 ± 0.20 · 3: 0.89 ± 0.22 · 4: **1.13 ± 0.23** |
  | hecate | buff mods magic add, 4 | 5: 0.07 ± 0.19 · 6: 0.14 ± 0.19 · 7: 0.41 ± 0.20 |
  | hecate | **way back** | empowersPerTurn, 1 → 4 |
  | minerva | *as it is* | 2.41 ± 0.19 |
  | minerva | buff mods defense add, 2 | 1: **1.21 ± 0.14** |
  | minerva | price, 35 | 43: 1.97 ± 0.15 · 86: **0.98 ± 0.08** |
  | minerva | **way back** | buff mods defense add, 2 → 1 |
  | venom | *as it is* | 2.63 ± 0.12 |
  | venom | poison: durationSeconds, 6 (shared with all poison) | 4.5: 2.50 ± 0.12 · 3: 2.35 ± 0.11 · 1.5: 1.85 ± 0.11 |
  | venom | price, 15 | 20: 1.97 ± 0.09 · 40: **0.98 ± 0.05** |
  | venom | **way back** | price, 15 → 40 |
  | patch | *as it is* | 4.92 ± 0.00 |
  | patch | amount, 6 | 4: 3.28 ± 0.00 · 2: **1.64 ± 0.00** |
  | patch | price, 9 | 23: **1.92 ± 0.00** · 45: **0.98 ± 0.00** |
  | patch | **way back** | amount, 6 → 2 |
  | silent-mage | *as it is* | 3.56 ± 0.09 |
  | silent-mage | damagePool, page "angered", "Ouch", 2 | 1: 2.68 ± 0.09 · 3: 4.44 ± 0.09 · 4: 5.32 ± 0.09 · 6: 7.08 ± 0.09 |
  | silent-mage | healPool, page "quiet", "Well, that was peaceful", 1 | 2: 3.88 ± 0.08 · 3: 4.18 ± 0.09 |
  | silent-mage | **way back** | damagePool, page "angered", "Ouch", 2 → 1 |
  | prodigy | *as it is* | 6.71 ± 0.03 |
  | prodigy | spendBits, page "payment", "Perhaps some bits will cheer him up", 25 | 13: 6.45 ± 0.03 · 38: 6.91 ± 0.03 · 6: 6.29 ± 0.03 · 50: 6.95 ± 0.03 · 75: 6.94 ± 0.03 |
  | prodigy | the prodigy's constitution, 20 | 30: 3.90 ± 0.41 |
  | prodigy | the prodigy's strength, 2 | 4: 5.09 ± 0.39 |
  | prodigy | the prodigy's luck, 4 | 6: 6.47 ± 0.11 |
  | prodigy | the prodigy's defense, 1 | 3: 4.09 ± 0.33 |
  | prodigy | the prodigy's speed, 5 | 7: 6.02 ± 0.31 |
  | prodigy | the prodigy's mobility, 4 | 6: 7.86 ± 0.47 |
  | prodigy | the prodigy's power, 3 | 1: 0.71 ± 0.39 |
  | prodigy | the prodigy's sword: cooldownSeconds, 1.5 (shared with mercenary, soldier, draftee) | 0.75: 4.14 ± 1.17 |
  | prodigy | the prodigy's sword: rangeCells, 1 (shared with mercenary, soldier, draftee) | 3: 0.95 ± 0.95 |
  | prodigy | the prodigy's sword: might, 3 (shared with mercenary, soldier, draftee) | 5: 6.80 ± 0.92 |
  | prodigy | the prodigy's sword: critBase, 0.05 (shared with mercenary, soldier, draftee) | 0.075: 5.80 ± 0.46 |
  | prodigy | **way back** | the prodigy's power, 3 → 1 |
  | orange-mob | *as it is* | 3.36 ± 0.04 |
  | orange-mob | healPool, page "nope", "Delicious!", 4 | 2: 4.67 ± 0.04 · 6: 2.25 ± 0.04 · 1: 5.43 ± 0.04 · 8: **1.29 ± 0.04** · 12: 0.37 ± 0.40 |
  | orange-mob | gainBits, page "help", "Happy to help, lad", 7 | 4: 3.24 ± 0.03 · 11: 3.51 ± 0.05 · 2: 3.16 ± 0.02 · 14: 3.63 ± 0.07 · 21: 3.90 ± 0.10 |
  | orange-mob | **way back** | healPool, page "nope", "Delicious!", 4 → 8 |
  | sector-1-start | *as it is* | 2.80 ± 0.00 |
  | sector-1-start | gainBits, page "start", "A pile of bits", 25 | 13: 4.05 ± 0.00 · 38: **0.50 ± 0.00** · 6: 4.05 ± 0.00 · 50: **1.62 ± 0.00** · 75: 6.04 ± 0.00 |
  | sector-1-start | **way back** | gainBits, page "start", "A pile of bits", 25 → 38 |
  | pitcher-plant | *as it is* | 2.66 ± 0.01 |
  | pitcher-plant | gainBits, page "start", "Rummage through his pockets!", 15 | 8: 3.27 ± 0.01 · 23: **1.97 ± 0.01** · 4: 3.62 ± 0.01 · 30: **1.36 ± 0.01** · 45: **0.06 ± 0.01** |
  | pitcher-plant | **way back** | gainBits, page "start", "Rummage through his pockets!", 15 → 23 |
- **2026-12-31, the five cases from play (193a).** `npm run lab -- cases` at
  `523d1624`, supply `now`; the bars are in `tests/lab/cases.ts`. The
  encounters by the searching bot, 125 fights; Mars by the plain bot, 400
  decks an act; Dis Pater over whole runs of the valued chooser from act 1's
  start, seeds 1 to 440, morale saved a run.

  | Old setting | Must read | Reads | Today's, the same way | |
  |---|---|---|---|---|
  | Mars at +4 strength, +4 range, +8 magic | surely over 2 times its price's worth | 4.39 ± 0.32 | 4.30 ± 0.32 | agrees |
  | Cats at 1.4 and 1.75 | surely over act 1's bosses, 13.54 ± 0.52 | 19.50 ± 0.99 | 15.25 ± 0.73 | agrees |
  | Rats' Nest at 1.65 and 2 | surely under 2 | 0.13 ± 0.03 | 4.32 ± 0.35 | agrees |
  | Infernal Column at 1.25 and 1.5, a full weight of reavers, any hop of act 3 | surely over 7.2, and over today's | 10.10 ± 0.56, 1.78 ± 0.47 over | 8.33 ± 0.45 | agrees |
  | Dis Pater on Escalation 3 | at least 2 times what 40 bits save, and surely more | 19.62 ± 1.82 against 10.85 ± 1.45: 1.8 times, 8.76 ± 1.63 more | without Escalation 10.35 ± 1.24 against 6.72 ± 1.20: 1.5 times | **misses** |
- **2026-12-31, every way back on fights held back (192b).** `npm run lab --
  list` at `319d09aa`, supply `held` (seeds 661 to 1100): 125 fights for an
  encounter, by the searching bot, and up to 375 an act for the rest, by the
  plain one. The measures are 192a's. Bold is inside the band, surely or not.

  | thing | change | now | alone | with the whole list |
  |---|---|---|---|---|
  | Wolfpack, act 1 | levels in a wave, against the squad's: 1.42 → 1.92 | 1.83 ± 0.19 | **4.10 ± 0.31** | **4.19 ± 0.31** |
  | Cats!, act 1 | the enemy's morale: 30 → 12 | 16.70 ± 0.85 | **8.32 ± 0.48** | **8.30 ± 0.48** |
  | Highwaymen, act 2 | levels in a wave, against the squad's: 0.89 → 1.78 | 0.86 ± 0.10 | **3.99 ± 0.32** | **4.00 ± 0.34** |
  | Deserters, act 2 | levels in a wave, against the squad's: 0.86 → 1.38 | 1.37 ± 0.23 | **5.30 ± 0.53** | **4.61 ± 0.45** |
  | The Ronin and the Mages, act 2 | bodies in the mage wave, their levels held: 8 → 4 | 14.59 ± 1.09 | **4.98 ± 0.57** | **4.94 ± 0.55** |
  | Healer | heal_ally: cooldownSeconds: 2 → 3 | 0.60 ± 0.07 | **0.32 ± 0.10** | **0.25 ± 0.17** |
  | Catapult | power: 2 → 1 | -0.52 ± 0.08 | **-0.19 ± 0.08** | -0.48 ± 0.18 |
  | Telekinetic | repulse: radius: 1 → 3 | -1.50 ± 0.09 | **0.01 ± 0.15** | **0.05 ± 0.19** |
  | Cavalier | power: 2 → 1 | -0.57 ± 0.09 | **0.17 ± 0.09** | **-0.07 ± 0.18** |
  | Spear of Mars | price: 40 → 172 | 4.44 ± 0.36 | **1.03 ± 0.08** | **0.99 ± 0.08** |
  | Torch of Hecate | empowersPerTurn: 1 → 4 | 0.03 ± 0.18 | **1.56 ± 0.23** | 2.04 ± 0.24 |
  | Aegis of Minerva | buff mods defense add: 2 → 1 | 2.84 ± 0.24 | **1.54 ± 0.16** | **1.64 ± 0.17** |
  | Venom | price: 15 → 40 | 2.52 ± 0.13 | **0.95 ± 0.05** | **1.08 ± 0.05** |
  | Patch | amount: 6 → 2 | 4.92 ± 0.00 | **1.64 ± 0.00** | **1.64 ± 0.00** |
  | The Silent Mage | damagePool, page "angered", "Ouch": 2 → 1 | 3.19 ± 0.09 | 2.36 ± 0.09 | 2.33 ± 0.09 |
  | Talented Farmhand | the prodigy's power: 3 → 1 | 7.23 ± 0.02 | **0.90 ± 0.28** | **1.77 ± 0.90** |
  | Orange Mob | healPool, page "nope", "Delicious!": 4 → 8 | 3.33 ± 0.04 | **1.40 ± 0.04** | **0.68 ± 0.26** |
  | The Beginning | gainBits, page "start", "A pile of bits": 25 → 38 | 2.80 ± 0.00 | **0.50 ± 0.00** | 3.34 ± 0.00 |
  | Pitcher Plant | gainBits, page "start", "Rummage through his pockets!": 15 → 23 | 2.60 ± 0.02 | **1.87 ± 0.02** | **1.87 ± 0.02** |

  Other encounters that surely moved with the whole list, by the plain bot, of
  25: act 1 Brigands 7.1, −0.25 ± 0.12; the Vermin Lords 6.9, −2.15 ± 0.35; act
  2 Warband Vanguard 16.1, +3.18 ± 0.40; the Generalissimo 24.4, +2.36 ± 0.75;
  the Witch Hunt 22.4, +3.01 ± 1.05; act 3 Dark Magic Posse 8.3, +4.81 ± 1.07.
  Whole runs of the valued chooser, 440 (seeds 5001 to 5440): won 43.6 % →
  30.5 %, 49 only after and 107 only before (p < 0.001); a run's morale paid
  +15.92 ± 1.47.
- **2026-12-31, Ronin vs Mages as a practice list (192c).** The same fights
  and runs, by the searching bot, aim 4.4, band 2.2 to 6.6. Now 14.59 ± 1.09;
  5 mages for 8 with 8 enemy morale for 13, **4.27 ± 0.49**; only the morale,
  13 → 5, 6.47 ± 0.45; only the mages, 8 → 4, 4.98 ± 0.57; the mage at 8 magic
  for 10 everywhere, 10.46 ± 0.82. Whole runs with the first: won 43.6 % →
  51.4 %, 44 only after and 10 only before (p < 0.001); morale paid −7.89 ±
  0.82.
- **2026-12-31, the unchanged game against itself (193b's control).** `npm run
  lab -- moved --name=held`, 72 things on seeds 661 to 1100 against today's on
  1 to 660: none more than 3 standard errors off, the furthest 2.3 (the
  reaver).
- **2026-12-31, the blind copy against today (193b).** `npm run lab -- supply
  --count=660`, then `moved`, in the copy at `319d09aa`; written before its
  seal was opened. An encounter's cost, a unit over the average draftable, an
  item's saving for ten bits of its price: today, in the copy, and the
  difference in standard errors.

  *Encounters.* **poachers@1** 4.91 ± 0.22 → 7.95 ± 0.32 (+7.9) · **miscreants@3** 6.11 ± 0.46 → 12.67 ± 0.86 (+6.7) · **brigand-champions@2** 13.74 ± 0.79 → 17.74 ± 0.89 (+3.4) · elementalTrio@3 3.01 ± 0.24 → 3.90 ± 0.24 (+2.6) · vermin-lords@1 5.65 ± 0.57 → 4.46 ± 0.44 (-1.6) · witch-hunt@2 15.33 ± 0.89 → 16.80 ± 0.76 (+1.3) · adventurer-with-guards@3 3.62 ± 0.26 → 4.09 ± 0.27 (+1.3) · deserters@2 1.48 ± 0.19 → 1.20 ± 0.15 (-1.2) · banditQueen@3 10.91 ± 0.44 → 11.58 ± 0.47 (+1.0) · cats@1 15.25 ± 0.73 → 16.34 ± 0.77 (+1.0) · plagueDoctors@3 4.48 ± 0.37 → 4.98 ± 0.41 (+0.9) · elementalTrio@1 4.11 ± 0.29 → 3.75 ± 0.30 (-0.8) · warband-vanguard@2 11.34 ± 0.73 → 12.13 ± 0.76 (+0.7) · artillery@2 5.50 ± 0.37 → 5.15 ± 0.30 (-0.7) · darkMagicPosse@3 6.70 ± 0.61 → 6.13 ± 0.52 (-0.7) · brigands@1 4.94 ± 0.29 → 5.21 ± 0.28 (+0.7) · bandit-king@1 14.31 ± 0.74 → 14.94 ± 0.68 (+0.6) · rat-hunt@1 2.50 ± 0.22 → 2.68 ± 0.22 (+0.6) · plagueVictims@3 0.33 ± 0.11 → 0.45 ± 0.19 (+0.6) · elementalTrio@2 3.41 ± 0.39 → 3.71 ± 0.38 (+0.6) · artillery@3 5.10 ± 0.29 → 4.87 ± 0.34 (-0.5) · generalissimo@2 14.55 ± 0.69 → 15.11 ± 0.85 (+0.5) · bear@1 12.71 ± 0.73 → 12.29 ± 0.58 (-0.5) · ronin-vs-mages@2 12.86 ± 0.93 → 13.43 ± 1.12 (+0.4) · infernalColumn@3 6.92 ± 0.46 → 7.16 ± 0.45 (+0.4) · brigands@2 4.78 ± 0.31 → 4.62 ± 0.33 (-0.4) · adventurer-with-guards@2 3.92 ± 0.26 → 4.05 ± 0.28 (+0.3) · rats-nest@1 4.32 ± 0.35 → 4.45 ± 0.35 (+0.3) · canids@1 2.52 ± 0.25 → 2.46 ± 0.20 (-0.2) · plagueSpreaders@3 9.67 ± 0.64 → 9.82 ± 0.72 (+0.2) · wolfpack@1 1.58 ± 0.18 → 1.60 ± 0.15 (+0.1) · highwaymen@2 0.83 ± 0.11 → 0.82 ± 0.10 (-0.1)

  *Units.* **reaver** -0.18 ± 0.07 → 0.43 ± 0.09 (+5.5) · **healer** 0.49 ± 0.07 → -0.02 ± 0.10 (-4.2) · **ronin** 0.30 ± 0.07 → 0.69 ± 0.08 (+3.6) · rioter -0.12 ± 0.07 → 0.12 ± 0.08 (+2.3) · commissar 0.20 ± 0.07 → 0.05 ± 0.08 (-1.5) · vampire 0.26 ± 0.08 → 0.08 ± 0.10 (-1.4) · cavalier -0.74 ± 0.09 → -0.58 ± 0.10 (+1.2) · stormcaller -0.03 ± 0.08 → 0.11 ± 0.10 (+1.1) · shaman 0.09 ± 0.10 → 0.23 ± 0.11 (+1.0) · officer 0.22 ± 0.08 → 0.33 ± 0.08 (+0.9) · adventurer -0.04 ± 0.07 → 0.04 ± 0.08 (+0.7) · druid 0.28 ± 0.07 → 0.20 ± 0.10 (-0.7) · catapult -0.70 ± 0.08 → -0.78 ± 0.10 (-0.6) · telekinetic -1.67 ± 0.09 → -1.76 ± 0.11 (-0.6) · grenadier 0.11 ± 0.07 → 0.18 ± 0.08 (+0.6) · mercenary -0.13 ± 0.06 → -0.18 ± 0.07 (-0.5) · ninja 0.17 ± 0.09 → 0.10 ± 0.09 (-0.5) · rogue -0.11 ± 0.07 → -0.17 ± 0.08 (-0.5) · archer -0.05 ± 0.07 → 0.00 ± 0.08 (+0.5) · halberdier -0.08 ± 0.08 → -0.10 ± 0.08 (-0.2) · corrupter -0.28 ± 0.08 → -0.26 ± 0.08 (+0.2) · gunslinger 0.23 ± 0.06 → 0.21 ± 0.08 (-0.2) · mage 0.23 ± 0.07 → 0.25 ± 0.08 (+0.1)

  *Items.* **venom** 3.54 ± 0.16 → 2.17 ± 0.10 (-7.2) · **leech-jar** 4.39 ± 0.32 → 5.85 ± 0.33 (+3.2) · diana 3.16 ± 0.32 → 4.00 ± 0.34 (+1.8) · janus 2.03 ± 0.50 → 3.18 ± 0.56 (+1.5) · reroute 0.81 ± 0.38 → 0.26 ± 0.12 (-1.4) · minerva 4.74 ± 0.36 → 5.45 ± 0.40 (+1.3) · discard-one 0.39 ± 0.48 → -0.18 ± 0.50 (-0.8) · surge 1.36 ± 0.31 → 1.05 ± 0.30 (-0.7) · hecate -0.05 ± 0.38 → -0.33 ± 0.33 (-0.6) · mercury 1.83 ± 0.57 → 2.26 ± 0.64 (+0.5) · mars 8.31 ± 0.62 → 8.73 ± 0.66 (+0.5) · fortuna 1.24 ± 0.25 → 1.05 ± 0.34 (-0.5) · shield 1.65 ± 0.20 → 1.58 ± 0.21 (-0.2) · leech 2.99 ± 0.17 → 2.94 ± 0.15 (-0.2) · overclock 1.03 ± 0.14 → 1.00 ± 0.15 (-0.2) · hype 1.12 ± 0.15 → 1.14 ± 0.15 (+0.1) · patch 6.67 ± 0.00 → 6.67 ± 0.00 (+0.0)

- **2026-12-31, the ladders of the copy's seven new flags (193b).** `npm run
  lab -- ladders`, in the copy at `319d09aa`, 125 fights an encounter's rung;
  written before its seal was opened. An encounter's rung is read by the plain
  bot, and the one after the slash by the searching bot, which is the one held
  to the band.

  *Poachers, act 1.* now 9.89 ± 0.32 / 7.95 ± 0.32 · the enemy's morale: 32 → 27 7.62 ± 0.36 · the enemy's morale: 32 → 22 6.35 ± 0.25 · the enemy's morale: 32 → 18 5.34 ± 0.22 · the enemy's morale: 32 → 13 5.10 ± 0.20 / 4.17 ± 0.19 · bodies in the fox wave, their levels held: 9 → 8 9.50 ± 0.34 · bodies in the fox wave, their levels held: 9 → 7 9.56 ± 0.36 · bodies in the fox wave, their levels held: 9 → 6 10.00 ± 0.43 · bodies in the fox wave, their levels held: 9 → 5 10.39 ± 0.47 · levels in the fox wave, against the squad's: 0.46 → 0.39 9.48 ± 0.31 · levels in the fox wave, against the squad's: 0.46 → 0.32 9.42 ± 0.31 · levels in the fox wave, against the squad's: 0.46 → 0.25 9.03 ± 0.30 · levels in the fox wave, against the squad's: 0.46 → 0.18 8.98 ± 0.32 · bodies in the bandit and archer wave, their levels held: 9 → 8 7.82 ± 0.33 · bodies in the bandit and archer wave, their levels held: 9 → 7 7.18 ± 0.32 · bodies in the bandit and archer wave, their levels held: 9 → 6 6.18 ± 0.31 · bodies in the bandit and archer wave, their levels held: 9 → 5 4.87 ± 0.26 / 3.88 ± 0.23 · levels in the bandit and archer wave, against the squad's: 0.46 → 0.39 9.42 ± 0.34 · levels in the bandit and archer wave, against the squad's: 0.46 → 0.32 9.10 ± 0.34 · levels in the bandit and archer wave, against the squad's: 0.46 → 0.25 8.79 ± 0.33 · levels in the bandit and archer wave, against the squad's: 0.46 → 0.18 8.46 ± 0.35 / 7.00 ± 0.32 · the bandit's weight in the mix: 1 → 0.5 10.73 ± 0.34 · the bandit's weight in the mix: 1 → 2 7.28 ± 0.32 · the bandit's weight in the mix: 1 → 0.25 11.97 ± 0.36 · the bandit's weight in the mix: 1 → 4 6.11 ± 0.29 / 5.00 ± 0.28

  *Brigand Champions, act 2.* now 25.49 ± 1.21 / 17.74 ± 0.89 · the enemy's morale: 29 → 25 23.15 ± 1.07 · the enemy's morale: 29 → 20 18.90 ± 0.93 · the enemy's morale: 29 → 16 15.50 ± 0.86 · the enemy's morale: 29 → 12 12.72 ± 0.62 / 9.22 ± 0.55 · bodies in a wave, their levels held: 8 → 7 17.53 ± 0.91 · bodies in a wave, their levels held: 8 → 6 17.42 ± 0.90 · bodies in a wave, their levels held: 8 → 5 18.98 ± 0.92 · bodies in a wave, their levels held: 8 → 4 8.40 ± 0.35 / 6.59 ± 0.30 · levels in a wave, against the squad's: 1.13 → 0.96 20.02 ± 0.98 · levels in a wave, against the squad's: 1.13 → 0.79 16.11 ± 0.86 · levels in a wave, against the squad's: 1.13 → 0.62 11.75 ± 0.64 / 9.91 ± 0.59 · levels in a wave, against the squad's: 1.13 → 0.45 10.65 ± 0.58 · the bandit's weight in the mix: 2 → 1 36.61 ± 1.74 · the bandit's weight in the mix: 2 → 4 16.81 ± 0.94 / 12.10 ± 0.70 · the bandit's weight in the mix: 2 → 0.5 44.24 ± 1.88 · the bandit's weight in the mix: 2 → 8 8.44 ± 0.58

  *Miscreants, act 3.* now 17.54 ± 0.94 / 12.67 ± 0.86 · the enemy's morale: 22 → 19 15.94 ± 0.80 · the enemy's morale: 22 → 15 13.10 ± 0.77 · the enemy's morale: 22 → 12 11.56 ± 0.66 · the enemy's morale: 22 → 9 7.84 ± 0.62 / 5.68 ± 0.59 · bodies in a wave, their levels held: 8 → 7 15.74 ± 0.92 · bodies in a wave, their levels held: 8 → 6 14.52 ± 0.83 · bodies in a wave, their levels held: 8 → 5 8.90 ± 0.51 · bodies in a wave, their levels held: 8 → 4 7.77 ± 0.44 / 5.19 ± 0.37 · levels in a wave, against the squad's: 1.13 → 0.96 13.77 ± 0.84 · levels in a wave, against the squad's: 1.13 → 0.79 10.20 ± 0.68 · levels in a wave, against the squad's: 1.13 → 0.62 6.50 ± 0.40 / 5.02 ± 0.40 · levels in a wave, against the squad's: 1.13 → 0.45 4.78 ± 0.35 · the rogue's weight in the mix: 1 → 0.5 21.47 ± 1.21 · the rogue's weight in the mix: 1 → 2 14.28 ± 0.83 / 9.93 ± 0.72 · the rogue's weight in the mix: 1 → 0.25 31.70 ± 1.68 · the rogue's weight in the mix: 1 → 4 14.28 ± 0.83 · how many of a wave's 8 are warlock: 1 → 0 20.00 ± 1.22 · how many of a wave's 8 are warlock: 1 → 2 18.41 ± 1.12 · how many of a wave's 8 are warlock: 1 → 3 17.18 ± 1.31 · the warlock's power: 2 → 3 16.73 ± 0.92 · the warlock's power: 2 → 4 14.99 ± 0.95

  *Reaver.* now 0.53 ± 0.09 · constitution: 36 → 27 0.10 ± 0.10 · constitution: 36 → 18 -0.24 ± 0.12 · speed: 6 → 4 0.35 ± 0.10 · speed: 6 → 2 0.13 ± 0.11 · power: 2 → 3 0.15 ± 0.09 · power: 2 → 4 -0.23 ± 0.10 · cleaver: cooldownSeconds: 1.5 → 1.875 0.29 ± 0.11 · cleaver: cooldownSeconds: 1.5 → 2.25 0.02 ± 0.11 · strength: 5 → 3 0.43 ± 0.11 · luck: 4 → 2 0.53 ± 0.09 · defense: 2 → 1 0.24 ± 0.11 · mobility: 4 → 2 0.54 ± 0.18 · cleaver: might: 2 → 1 0.44 ± 0.12 · cleaver: critBase: 0.05 → 0.025 0.53 ± 0.09

  *Leech Jar.* now 2.63 ± 0.15 · fraction: 0.18 → 0.135 2.06 ± 0.14 · fraction: 0.18 → 0.09 1.31 ± 0.12 · fraction: 0.18 → 0.045 0.43 ± 0.08 · price: 40 → 54 1.95 ± 0.11 · price: 40 → 108 0.97 ± 0.06

  *Reroute.* now 0.24 ± 0.11 · redrawsPerTurn: 1 → 2 0.75 ± 0.37 · redrawsPerTurn: 1 → 3 0.39 ± 0.11 · redrawsPerTurn: 1 → 4 0.90 ± 0.34 · maxCardsPerTurn: 4 → 5 0.24 ± 0.11 · maxCardsPerTurn: 4 → 6 0.24 ± 0.11 · maxCardsPerTurn: 4 → 7 0.24 ± 0.11 · price: 9 → 4 0.53 ± 0.24 · price: 9 → 2 1.06 ± 0.48

  *Leech.* now 2.59 ± 0.13 · rule fraction: 0.25 → 0.188 2.10 ± 0.13 · rule fraction: 0.25 → 0.125 1.46 ± 0.11 · rule fraction: 0.25 → 0.063 0.74 ± 0.10 · price: 15 → 20 1.94 ± 0.10 · price: 15 → 39 0.99 ± 0.05

  *Highwaymen, climbed after the opening (`5033ca10`), flagged there and
  today.* now 1.14 ± 0.16 / 0.82 ± 0.10 · the enemy's morale: 29 → 33 1.14 ± 0.16 · 29 → 39 1.50 ± 0.21 · 29 → 46 1.50 ± 0.21 · 29 → 58 1.73 ± 0.24 · bodies in a wave, their levels held: 12 → 13 1.28 ± 0.16 · 12 → 14 1.54 ± 0.18 · 12 → 15 1.12 ± 0.16 · 12 → 16 1.23 ± 0.17 · levels in a wave, against the squad's: 0.75 → 0.86 1.06 ± 0.13 · 0.75 → 1.01 1.43 ± 0.15 · 0.75 → 1.2 2.93 ± 0.25 · 0.75 → 1.5 3.98 ± 0.34 / 3.54 ± 0.33
- **2027-01-01, the same fights by what the map has (193c).** The searching
  bot's kept fights on the supplies `now` and `held`, 5,253 that weren't opened
  by an event, each at the map its save draws (`scratch/193/maps.ts`). Maps with
  an abyss or deep water (junctionAmbush, spiralFireLife, isthmus, icebergs,
  fountain, ravine) against the other authored ones, procedural maps left out,
  an encounter counted with 15 fights on each side. Not paired: the maps differ
  in more than that. Encounters with a unit that pushes: Artillery act 2 +0.9 ±
  0.6, act 3 +1.2 ± 0.6; Adventurer with Guards act 2 −0.2 ± 0.4, act 3 −1.3 ±
  0.5; Bandit King −1.7 ± 1.0; Warband Vanguard −1.4 ± 1.2; Dark Magic Posse
  −1.4 ± 1.1; together −0.20 ± 0.23. The other 21: −0.43 ± 0.11.
