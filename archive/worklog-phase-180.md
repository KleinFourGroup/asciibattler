# WORKLOG — Round 14 (Neutrals)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 14's phases before this one:
[archive/worklog-phase-174.md](archive/worklog-phase-174.md) (the
kickoff, §173, and the design, §174, with every fork's arms and the
user's signs),
[archive/worklog-phase-175.md](archive/worklog-phase-175.md) (the split,
a trial: the sites before and after, the mapped replay and its blind
pair, the verdict kept),
[archive/worklog-phase-176.md](archive/worklog-phase-176.md) (`affects`
as flags: the audit of every reader, the exhaustive equivalence and the
plant battery, the camp-anchor revert cut),
[archive/worklog-phase-177.md](archive/worklog-phase-177.md) (the aura
healer: the druid and its Bloom, the probes that set its heal, the
readout and the hand-over a scaled status needed, the carriers without
`self`),
[archive/worklog-phase-178.md](archive/worklog-phase-178.md) (totems:
the seam, the look, the user's four layouts and their trees, the
Wellspring's own status, the probes that set the numbers, the bots'
rule built and unwired) and
[archive/worklog-phase-179.md](archive/worklog-phase-179.md) (camps as a
wager: what a raid costs and why, a camp once a fight, press on and its
screen, the sizes and prizes, the level budget left out). Round 13's are
`archive/worklog-phase-165.md` to `archive/worklog-phase-172.md`.

## Phase 180 — the closing board

The phase's inputs, by pointer: [ROADMAP.md](ROADMAP.md) §180; TODO
"Round 14", the derive ceiling, and "Watches", the two rows that reopen at
the next prior table; §171's board, the one this is read against line for
line (BALANCE 2026-12-02 and 2026-12-03; `archive/worklog-phase-171.md`);
the rarity verification protocol (BALANCE) for the druid; what §178 and
§179 hand on (Tavern's act 1, Rats' Nest).

### The kickoff: the audit and the cut, put to the user (2026-12-14)

**The audit**, read at `96bd1773`. Nothing was launched or timed.

- *The plan holds.* `balance:board -- --plan` prints 17 rows, the same
  command lines as §171's but for the output folder. No box is up, no
  worktree is left, Node is v26.12.1 here and in `box-setup.sh`, and
  §171's readers and pooled board are on this machine. A `cpx42` is still
  $0.1314 an hour.
- *The prior table.* 46 acquirable items (14 idols, 9 packets, 23
  draftable units); v11 has rows for 44, all still in the catalog. The two
  without are Mars, structural, and the druid, PENDING in both coverage
  tests. So v12 predicts 45 items. An uncommon's free row held 188 to 219
  at v11, so the druid's should clear the floor of 80.
- *Two of the ROADMAP's named reads can't come off the board.* No file a
  batch writes names a fight's layout, and none ties an encounter to the
  squad's level: `pacing.csv` is a mean an encounter, `rosters.csv` has
  levels and no encounter. So neither Tavern's weight nor Rats' Nest from
  level 5 to 8 can be read. The harness holds both a battle
  (`BattleResult.layoutId`, `encounterId`, `playerLevels`) and drops them.
- *The search can take the board's flags.* `--search` already drives
  `--redraw` and `--empower` (`tests/fuzz/commands/search.ts`); the
  registry's line leaves them out. So today it looks for the best weights
  for a bot that never redraws or empowers, and the board then plays them
  on one that does.
- *What the board can't see of this round.* Every bot withdraws, so no
  press on is in it. The ARM does weigh a raid, at each battle on a board
  that can hold a camp (`campRaid`), and took 35 of 12,384 at §171. And
  the bots leave totems (178n), so a totem layout reads as played by
  someone who ignores them. Camps do fall in passing, 481 to the player and 590 to
  the enemy on §171's two ARM walk rows, so their new sizes and prizes
  reach the board that way.
- *The board plays some fights twice.* The soldier's two act 1 rows
  (`arb-regen`, `arb-deploy`) are the first act of the two ARM walk rows:
  the same rosters entering every battle, and the same winner on 120 of 120
  seeds on each (the control, the priest's row, differs). The two cost 5.9
  of the board's 37.8 CPU-hours. So eight ARM rows are six for anything
  read in act 1, and a share over their 960 runs counts the soldier's act
  1 twice, §171's among them.
- *What the round moved,* by config since `8eac10f5`: the druid (uncommon,
  32); Inspire and Drive off their carriers, whose base stats rose; the
  user's four layouts in every act's pool, 4 of 17 by weight; the camps'
  sizes, levels and prizes. No encounter and no price but the druid's.
  Camps can stand on 10 of 17 boards by weight, from 6 of 13.

**The cut** (signed, below):

- **180a — a row a fight** (`none`).
  - *The change:* every batch writes `fights.csv`, a row a turn: the seed,
    the act and hop, the encounter, the layout, the squad's mean level, the
    winner, the pool the turn cost, the camps standing and who cleared
    them. It passes through `--jobs` and `--merge-stages`.
  - *Exit:* on a walk batch the cost an encounter from it equals
    `pacing.csv`'s; `--jobs` writes the bytes a serial run does; the other
    files are unchanged against `96bd1773`; a planted dropped turn fails
    the first.
  - *Commit:* `feat(180a)`; the smoke and the `--jobs` parity fire.
- **180b — the prior table v12** (`none`).
  - *Step zero:* the recipe's first line at four seeds, locally, naming
    the druid as a candidate at the `run` horizon, and timed against
    §171's 19 minutes.
  - *The change:* the recipe's three lines on one `cpx42`, then v12, the
    druid's PENDING line out.
  - *Exit:* 45 items; the coverage test failing first on that line.
  - *Commit:* `feat(180b)`; the smoke fires.
- **180c — the desk read and the census** (`none`, dispositions at 180f).
  - *The change:* v12's rows: the druid against the uncommons, free and
    bought; the Watches' three (the telekinetic, the cavalier, the Leech
    Jar). §171's fire census extended to the round: Bloom, the totems'
    heals and frailty by side, the camps cleared and what they paid.
  - *Exit:* each row with its n and error; each new count on a second
    surface with a planted control.
  - *Commit:* `docs(180c)`.
- **180d — the board on the box** (`none`). At v12's HEAD, pushed.
  - *The change:* §171's 27 lines on one box; the derive on a second; the
    anchors locally; then the derived vector and the deployed one on the
    walk-deploy row's line, seeds 1 to 120 each, on a short third.
  - *Exit:* every batch fetched with exit 0 at one HEAD; `--report`
    integrity PASS.
- **180e — the roster table v11** (`none`). From the board's eight ARM
  rows, the druid's PENDING line out. *Exit:* the coverage guard green; a
  sampled draw loads and plays. *Commit:* `feat(180e)`; the smoke fires.
- **180f — the board read** (`stop`, the decision point). The board against
  §171's, paired on the seeds; act 1 by encounter against its turn targets
  and cost bands; Tavern and Rats' Nest against the bar below; the new
  layouts against the old; the druid; the three watches; the parity gaps;
  the fire channel; the derive's ceiling; acts 2 and 3 recorded. Put: the
  sheet held, re-pinned or its misses tuned, and a disposition for each.
- **180g — the sheet amended** (`stop`), if 180f signs a re-pin.
- **180h — content changes** (`stop`), only if 180f signs any; the corpus
  re-recorded.
- **180i — the verify board** (`none`), only after 180h.

**The bar for the two named reads,** to sign with the cut. The reference is
BALANCE "Per-kind target bands", signed 2026-11-05: a normal fight costs 10 %
of the pool of 40, each within 2 to 6.

1. *Tavern:* its act 1 normal fights, by mean cost, over the six distinct
   ARM rows (about 200 at §171's counts). Over 6 by more than two standard
   errors, a lever goes to the user; otherwise the row closes.
2. *Rats' Nest:* the same cost by the squad's mean level entering, under 6,
   6 to 8 and over 8 (about 640 fights in all). A level outside 2 to 6 by
   more than two standard errors puts a lever; otherwise it closes.

**Predictions.** No snapshot bump (World v46, Run v53) and no RNG stream.
No smoke pin moves, and the corpus re-records at 180h alone. Act 1's
normal fights about 0.3 dearer on average from the four new layouts (178o's
probe: 6.12 a fight at will against 4.91 on the three old ones it read,
times 4 of 17). Fewer raids still, since a raid costs about three times
what it did. The seeds pair less tightly than at §171, since four new
layouts shift the layout rolls.

**Leans put with it:**

1. 180a first. The other arm reads Tavern and Rats' Nest from probes again,
   which is where both numbers came from.
2. The search takes the board's `--redraw=level:2 --empower=level:hi`, which
   amends the registry's line, and both vectors play the same 120 seeds. At
   §171's rate of split seeds, 120 shows a gap of about 12 points, 40 about
   22.
3. The box: §171's three cohorts took 18 h 42 min, $2.46; the pair adds
   about 25 minutes. Expect more, since camps have more bodies and more
   boards hold one; 180b's step zero measures it. Past 30 box hours in all
   by that measure, the session stops and asks before launching.
4. The ten checked rows and the fire channel's two to n=120, as at §171.
5. A grant pair only if the druid's free row is under 80.
6. 180a to 180e unattended to the stop at 180f. A dead driver is resumed
   once at the same HEAD; a second failure fetches what finished, destroys
   the box and stops. A newcomer with no row stops the chain before 180d.
   Never unattended: a content change, a sheet amendment, a disposition.
7. The doubled act 1 rows stay, since this board is read line for line
   against §171's; they go to Round 15's audit (TODO).
8. Left out: a bot that presses on, raids forced, a bot that breaks totems
   (all Round 15's audit); acts 2 and 3 tuned; a pair at Escalation 3.

*The stretch the cut opens:* 180a to 180e, to the stop at 180f.

### The cut signed (2026-12-14)

**Signed** (the user: "Signed as leaned! 😁"): the cut as put, its reads,
the bar for Tavern and Rats' Nest, and the eight leans, with 180a to 180e
unattended to the stop at 180f, `main` pushed and the boxes rented for
180b and 180d.

### 180a — a row a turn, `fights.csv` (2026-12-14)

Every batch now writes `fights.csv` (`tests/fuzz/fights.ts`): a row a turn
with the encounter, the layout, the squad's size and mean level entering
it, who won and why, the pool it cost, and the camps standing and who
cleared them. The cost is the chip rule's charge off `pools:chipped`,
taken on every batch, since the act 1 board rows run without the
telemetry that held it before. `--jobs` and `--merge-stages` carry the
file.

*Against a known answer.* On sixteen arbitrated walks (seeds 1 to 16, 887
turns, 267 visits), the visits, the wins, the turns and the cost an
encounter summed from `fights.csv` equal `pacing.csv`'s on all 27
encounters (`scratch/180/fights-vs-pacing.mjs`); with one turn of cost 2
left out, the check fails on that encounter. `fights.test.ts` holds the
same on three short runs with its own dropped turn, holds each turn's
charge against the pool the next turn starts from, and holds the file the
same with the telemetry off. The serial, `--jobs` and merged files are
equal byte for byte in the two parity tests.

*Nothing else moved*, against `450fd25d` (the cut's commit; `src/`,
`tests/`, `config/` and `scripts/` as at `96bd1773`): on four arbitrated
walks the summary, decisions, rosters, pacing, encounter and alpha-strike
files are the same bytes, and `perf-oracle.sh` passes on its two shapes.

*A walk costs more than at §171, by being longer.* Seeds 1 to 4 on
`8eac10f5` and on `450fd25d`, run side by side with four workers each:
593 s of play against 1,379. Three of the four died early then and
complete now (14 of the 16 above complete), and the acts they now reach
cost more a tick. Seed 4 completes on both at about one length, at 12.1 ms
a tick against 12.3. So the board will likely run longer than §171's; 180b's
step zero puts the number on it for lean 3's cap.

*Found while writing 180d's queues:* the deployed vector's half of lean 2's
pair is the board's own `arb-walk-deploy` row, seeds 1 to 120 at the same
HEAD. So the third box plays the derived vector alone and reads it against
that row, and the pair's second 120 runs are saved.

*A correction to 180a's commits.* The fixture fix's message said the old
fixture failed "every time"; it was measured once. Rerun, the eight camp
files in one worker failed 3 of 5 times on the old fixture and passed 7 of 7
on the new one. Neither commit was pushed, so the two were rewritten with the
same trees (`04c9bf79`, `0a623929`); the step zero below names `682c3dc4`,
the same tree as `0a623929`.

### 180b's step zero, and lean 3's cap (2026-12-14)

The recipe's first line at four seeds (1001 to 1004, `--jobs=4`), locally
at `682c3dc4` with nothing else running: all four runs complete, **33 min
28 s**, exit 0 (§171: 19 min). Its `decisions.csv` holds 4,715 rows, 749 at
the `run` horizon, and names the druid there: 11 recruit rows and 4 at the
port. So the line runs on today's catalog and the shadow prices the druid
(`scratch/180/step0/`).

*Lean 3's measure.* 33.5 against 19 min is 1.76; §171's cohorts' 18.7 box
hours times 1.76 is 32.9, and the pair adds about 1.9 (below), so **34.8,
past the cap of 30.** The session stops before launching, as the lean says.

*The same line at §171's commit, here, today* (`c00fd459`, in a detached
worktree): 23 min 53 s, not 19. So the machine runs slower today than on
2 December, and the like-for-like ratio is 1.40 (seed by seed 1.41, 1.56,
1.13, 1.51; the same runs, each complete in 50 to 68 battles on both). By
that ratio the cohorts come to 26.2 hours and the pair to 1.5: **27.7.**
The two measures fall on either side of the cap.

*Where the time went.* The four runs play about as many ticks as on §171's
commit (86,407 against 95,470), so the cost is in the shadow rollouts that
play each decision out to the run's end. They end much as before
(completing 0.47 of the time against 0.43, 14.6 hops left on average either
way). The plain walk does not show it: seed 4 completes on both commits at
12.1 ms a tick against 12.3. A CPU profile of seed 1004's whole run on both
commits (`scratch/180/prof/`, read by `scratch/180/prof-top.mjs`), 1,352 s
against 1,875: the bots' choke read doubled (`chokeHold`'s evaluate 200 to
396 s with what it calls; `armyMinCut` 66 to 127 s of its own), pathfinding
grew by a quarter (its three functions 454 to 569 s of their own), and no
other function's own time grew by more than 20 s. The memo on the choke read is keyed on every unit's
position (`chokeKey`), so a camp member's every step is a miss, and 179h
made the camps 5 to 7 bodies on more boards. That link is read from the code
and the config, not measured; the profile shows where the time went, not
why. The refactor between (175c, scenery for inert neutrals) changes no
key.

*The pair, resized.* The kickoff put the pair at about 25 minutes; §171's
`arb-walk-deploy` row took 8.7 CPU-hours for 120 seeds, about 1.1 box hours
at eight workers, a vector. Since 180a found the deployed half is the
board's own row, the pair is one vector: 1.1 hours at §171's speed.

### 180c — the fire census (2026-12-14)

`scratch/180/fire-census.ts`, 171c's extended to Round 14's mechanics
(Bloom and the totems' heals, frailty, totems broken, camps cleared and
what they paid). Seeds 1 to 20 of the deploy vector, full runs, local at
`0a623929`, whose code the board will run (the census reads no prior
table): 58 s, 432 battles, every run a defeat, 16 in act 1 and 4 in act 2.
Every check holds, each on a second surface: the status heals less the
status damage equal the HP moved in `applyPeriodicEffects` (2,641 − 10,843
= −8,202); frailty only on a layout the raw config gives a frailty totem
(31 battles of 31); each camp kill on the bus a camp the world holds
cleared at the battle's end (18 of 18, none uncredited); the camps' sure
prizes, from the raw config, all offered (14 of 14); and 171c's falls,
dodges, the meters, steals and spawns. Each check has a planted control
that fails it and no other: Bloom's ticks read a point high, the frailty
layouts read as none (278 off-layout), an enemy's camp kill dropped, a sure
prize read as two, and 171c's two. The numbers go to BALANCE with v12's
entry, beside the desk read.

### The user's call on the cap (2026-12-14)

Put to them: launch 180b to 180e as cut, past the 30-hour cap (about 28
to 35 box hours, under $5), with the board's 27 lines split over two
boxes, which keeps the box hours and saves about 5 hours of waiting
before 180f. The user: "Yes, fully approved", and the slowdown noted
formally as a TODO. It is filed under Round 15, as engine work before
the balance rework, with the profile and what is not measured.

So 180d runs on four boxes: the board's lines over two, the derive on a
third, and the derived vector's pair on a short fourth once the derive
has written it; the anchors locally.

### 180b — the cohort launched (2026-12-15)

*Launched* at `3f3b7f1a`, pushed, from a detached worktree at
`../asciibattler-180b` with a `node_modules` junction (138 entries on both
sides): the three lines of `scratch/180/180b.queue`, 171b's byte for byte,
on one `cpx42`. The first launch stopped before creating anything: the
active `hcloud` context was another project's, so the launcher found no
ssh key there. The driver runs with `HCLOUD_CONTEXT=asciibattler`, which
selects the project for its own process and leaves the user's global
context alone (friction log). The `--jobs` parity test passed in the
worktree, and batch 1 launched at 02:01Z. At the like-for-like ratio a
batch takes about 2.6 hours (171b's 111 min times 1.40), about 8 in all.
The drive log is `scratch/180/180b-drive.log`.

*180d's split, set while it runs.* `scratch/180/split-board.mjs` splits the
board's 27 lines over two boxes by §171's wall time per line (each batch's
manifest time less its launch time): 14 lines and 2.69 hours on one, 13
and 2.67 on the other, of 5.36 in all. §171's board took 7 h 35 min on its
box for those 5.36 hours, since its 600 s poll left each finished batch
waiting about 5 minutes; 180d's board drivers poll every 120 s. Each
driver runs from its own worktree: `box-batch.sh` names a batch by its
launch second and HEAD, so two drivers in one tree could fetch into one
folder.

### 180b — the prior table v12 (2026-12-15)

The driver drained the queue with exit 0: three batches fetched and
verified, the box destroyed at 08:05Z, 6 h 5 min from creation, no resume
needed; `box-launch.sh list` shows no box. The batches ran 113, 109 and
116 min, about 171b's 111, for 40.1 CPU-hours against v11's 36.5: 1.10
times, where step zero's four seeds read 1.40. So the cap's stop rested
on an estimate from four seeds that spread from 1.13 to 1.56, and the TODO
now gives both figures. The batches were copied from the worktree to the
main tree's `output/box-batches/` and checked identical by `diff -r`.

`npm run prior:table` from the main tree: 45 items, as predicted, 41 over
the floor. The druid's row is n=310, 221 taken free, so lean 5 runs no
grant pair at 180d. Four idols fall under the floor (Diana, Janus, the
Leech Jar, Minerva); the Leech Jar is Round 13's newcomer, not Round 14's,
so lean 5 names none of them and they stay directional. The coverage
test failed on the druid's PENDING line (its control) and passed without
it. The bank's completions, the table's level and the box time are in
BALANCE's v12 entry; the desk read is 180c's.

### 180d — the cohorts launched, and the project's core limit (2026-12-15)

Run before 180c's desk read, since 180d does not depend on it: lean 5's
grant pair was settled at 180b, and the desk read is docs only. Pushed at
`81e38688`, 180b's commit. `balance:board -- --plan` printed the kickoff's
17 rows, the same lines; `scratch/180/make-queue.mjs` wrote the four
queues byte-identical to the kickoff's, and `split-board.mjs` split the
board's 27 lines into 14 and 13 (each line in exactly one). Three
detached worktrees at `81e38688` with junctions (138 entries each):
`../asciibattler-180d-a`, `-b` and `-derive`.

Board A launched at 08:16Z and board B at 08:18Z, each with `--poll=120`.
The derive's box then failed to create: "shared core limit exceeded"
(`resource_limit_exceeded`) in each location. The project allows two
`cpx42`s at once, 16 shared cores, which is what §171 ran side by side.
With two slots, the derive and then the pair are the longest chain,
about 7.3 hours at 1.10 times §171's speed, and board B behind board A is
about 6. So board B's driver was stopped 3 minutes into its first batch,
its box destroyed (nothing fetched), and the derive launched in its slot
at 08:21Z. Board B's queue runs from its worktree when board A drains,
and the pair when the derive does. The box hours are as approved; the
wait to 180f is about 7.3 hours where both boards first would have made
it about 11. The anchors run locally in `-b`'s worktree, at the same HEAD.
Logs: `scratch/180/180d-*-drive.log`, the stopped and the refused ones
kept beside them.

### 180c — the desk read on v12 (2026-12-15)

v12's rows by `scratch/154/item-worth.mjs`, its check 0 mismatches on 23
units, 13 idols and 9 packets; the moves against v11 by
`scratch/154/move-z.mjs` from 171c's reader outputs; the units' table by
`scratch/180/desk-table.mjs`, which reproduces v11's published counts of
rows below the null (19 of 22 bought, mean −26.7; 12 of 22 free, −3.0)
from v11's reader output, its known answer. The numbers are in BALANCE's
v12 entry with the census. What 180f takes from it:

- The druid is the uncommons' second free row (+22.1 ± 13, 221), a fifth
  of an error under the grenadier, and the tier's top row over both
  sites (+17.2 ± 11), third of all 23 units.
- The halberdier moved +41.3 ± 19.1 (z 2.16), the one move past two of
  22; the units' rms is 0.91, the idols' 0.84, the packets' 0.87.
- The telekinetic (−42.2) and the cavalier (−46.5) stay the rares'
  lowest rows; the corrupter is third at −33.9 (moved −36.9, z −1.60).
- The Leech Jar fell from the top idol (+94.3) to the fourth (+39.5 ±
  30.5) and under the floor at 62 rows (z −1.49).
- The bought rows rose: 12 of 23 below the null (mean −2.8) against
  v11's 19 of 22 (−26.7), while the free rows held (12 of 23, −2.7).
  Not isolated; camps that pay bits are one candidate.
- Bloom heals camp members (33 HP in 20 runs), since its aura's
  `affects` takes neutrals.

*Calls made*: no grant pair (the druid's free row is 221); the four idols
under the floor are not Round 14's newcomers, so lean 5 names none of
them and they stay directional; the halberdier's move is put to 180f,
not read as a change, since one past two in 22 is what chance gives.

### 180d — the pair's line, corrected (2026-12-15)

180a's note above ("Found while writing 180d's queues") read the cut's
"walk-deploy row's line" as the `arb-walk-deploy` row, so only the derived
vector would have run, under the ARM. The cut means the board's own
`walk-deploy` row, the searcher without the ARM: it says "seeds 1 to 120
each", which only fits a row the board plays at n=40; 171f ran its derived
vector on that line; and the kickoff's "about 25 minutes" was that run's
time. The ARM reading would have read the ceiling unlike with like, which
is what TODO's derive-ceiling row asks to stop. So the pair is two lines,
both vectors on `walk-deploy`'s line at seeds 1 to 120
(`scratch/180/180d-pair.queue`), the derived one carried to the box; at
§171's speed `walk-deploy` took 4.9 min for 40 seeds, so about half an
hour of box time against the ARM reading's 1.1 hours. The deployed half's
seeds 1 to 40 must equal the board's `walk-deploy` row, a check that comes
free. The anchors ran in `-b`'s worktree at `81e38688`, clean, 2 min 16 s
and 2 min 23 s, exit 0.

### 180d — the board, the derive and the pair (2026-12-15)

Board A drained at 12:04Z and board B's 13 lines ran in its slot from
12:06Z; the derive drained at 16:39Z and the pair ran in its slot, the
derived vector carried (sha256 `8c072804`), its keys checked against the
deployed vector's first. Every batch at `81e38688` with exit 0, no driver
died, and no box is left. The 30 batches and the pooled board are in the
main tree's `output/`, each diffed against its worktree's copy. The
numbers are in BALANCE's "the closing board at v12"; what 180f takes:

- Integrity PASS on all 17 rows, 0 WARN, which is 180d's exit. DRIFT
  reads 0 FAIL and 13 WARN (171d: 12).
- The derive ceiling is a tie: the derived vector completes 83 of 120 on
  `walk-deploy`'s line, the deployed one 82 (21 : 22 on the seeds). The
  deployed vector stays at the ceiling, as at 171f.
- Box B ran every one of its lines at about twice box A's pace, so board
  B took 7 h 23 min where box A's pace gives about 3.4 hours, and 180f
  comes about four hours after the 16:00Z said when board A drained. No
  result moves with a box's speed: the pair's deployed half replays box
  A's `walk-deploy` row on seeds 1 to 40 on a third box, row for row, and
  nothing in the sim, the bots or the run reads the clock. In the friction
  log, with a first measure that would show a slow box in its first
  minutes; a guard on it is a new rule, the user's call.
- The slowdown's TODO has the board's read: about a quarter on a typical
  box, on every line.

*Calls made*: board B's last lines stayed on the slow box, since moving
them saved little once the pair's slot came free and needed a third
driver started mid-queue. The board was pooled by a new
`scratch/180/assemble-board.mjs`, written before finding that
`scratch/146/merge.mjs` does the same for one box; the report's
integrity check reads either's output, and the slip is in the friction
log.

### 180e — the roster table v11 (2026-12-15)

`npm run roster:table`, the eight ARM rows of `output/board-runs/180d/`
named as the registry's recipe says: 28,039 battles in 52 buckets (v10:
27,682 in 52), the raw sidecars' row count the same, its provenance at
measurement HEAD `81e38688`. The druid is drafted by all three
characters, counted in the raw sidecars and again from the table's
compositions with the same result: 1,479 battles (soldier 1,114, priest
226, gambler 139). The coverage test failed on the druid's PENDING line
with the new table (rule 5, naming only `unit:druid`, the control) and
passed, 14 of 14, once it was dropped. The table's and the sampled
flag's tests pass (22, under `vitest.fuzz.config.ts`), and
`--roster=sampled:2:5 --act=3` loads bucket `soldier|2|5` and plays a
seed (exit 0); its control, `--roster=sampled:7:5`, is refused (exit 1,
no rows for `soldier|7|5`).

### 180f — the board read, put to the user (2026-12-15)

The numbers are BALANCE's "the closing board at v12"; 180c's desk read
holds the druid and the watches. What closes on the read alone: Tavern
(5.30 ± 0.35, the bar's row closes); the derive ceiling (a tie, the
deployed vector stays); the halberdier's move (one past two in 22);
the parity gaps (none of four past the Bonferroni line, the priest's
regen gap −10.0 at p 0.043); acts 2 and 3, recorded.

Put, each with the session's lean:

1. *The sheet.* Lean: re-pin the two refs that moved with Round 14, the
   deploy row's transactions (0.692) and the forced Queen (0.400), as
   171g re-pinned at the board's values; hold the regen walk's act 1 wall
   (0.148, a hair under a band signed at 155g) and the nine 171g left.
2. *The fire channel*, +0.042 against the signed +0.10, the ablated row
   up. Lean: hold the signed value, name it a miss and carry it to Round
   15's balance rework; what lifted the ablated row is not read.
3. *Rats' Nest under level 6*, 0.80 ± 0.07: the bar puts a lever. Lean:
   a lever, chosen by a local probe before the change, since the band is
   signed and the other normal fights sit in it at the start; its waves
   scale on the squad's size and level, and over level 8 (4.26) has room
   under 6. The other answer is to keep it as act 1's gentle opener.
4. *The Vermin Lords*, 5.64 under the elite floor on the walk rows, 6.41
   on the act 1 rows. Lean: name the miss and hold, as 171g named the
   canids and the wolfpack.
5. *The druid.* Lean: hold at uncommon, a named watch at the next prior
   table (the uncommons' second free row, inside an error of the
   grenadier, third of 23 over both sites). Bloom heals camp members (33
   HP in 20 runs): lean, restrict its aura to allies if 180h runs anyway,
   else carry it.
6. *The three watches.* The telekinetic and the cavalier, the rares'
   lowest on a third table: lean, carry them into Round 15 as kit
   questions. The Leech Jar, fourth idol and under the floor: lean, close
   its watch, held at 40. The bought-rows watch stays, its rows up.

A content change (3, or 5's aura) means 180h and the board again at
180i: about 7.5 box hours at box A's pace, about 4 hours of waiting on
two boxes, more on a slow one.

### The user's calls at 180f (2026-12-16)

The user: "Signing all of your leans!" So: the two refs re-pin at 180g
and the rest of the sheet holds, the Vermin Lords and the regen walk's
act 1 wall named and held; the fire channel a named miss carried to
Round 15 (TODO); Rats' Nest under level 6 takes a lever at 180h, chosen
by a local probe before the change; the druid held at uncommon with a
named watch at the next prior table (TODO, Watches), and Bloom's aura
restricted to allies at 180h, since 180h runs; the telekinetic and the
cavalier carried into Round 15 as kit questions (TODO); the Leech Jar's
watch closed, held at 40; the bought-rows watch kept, with v12's rows
added.

### 180g — the sheet re-pinned at v12 (2026-12-16)

`scratch/180/amend-sheet.mjs`, 171g's script with 171g's values as the
old ones: the deploy row's transactions 0.817 → 0.692 and the forced
Queen 0.250 → 0.400, the misses named in the sheet's entry, the parity
notes extended; a second run refuses. Under the amended sheet the 180d
board reads 0 FAIL and 11 WARN, both re-pins PASS; the control, 171d's
board, WARNs on both (BALANCE 2026-12-16). Both report runs wrote over
the boards' own `board-report.txt`, a trap 171g met and noted; restored,
and filed as a slip.

### 180h — Rats' Nest's probe: step zero and the bar (2026-12-16)

*Step zero.* Rats' Nest is one looped wave of giant rats: the count 1.4 ×
the hand, the level budget 5.775 × the roster's mean level × the hand,
spread evenly (no cap), so at a hand of 6 it fields 8 rats of level 21 or
22 at a roster of level 5 and 8 of level 39 at level 9. Its pool of 20
lasts three turns at every level. On the board's six act 1 ARM rows its
252 fights under level 6 are the run's first fights (hops 1 to 5, 222 at
hops 1 to 3), at a mean level of 5.20, every one won, 55 % at no cost;
each row reads 0.72 to 0.94. Over level 8 the regen rows read 3.67,
5.65 and 5.10 (n 21, 23, 31) and the deploy rows 0.67 to 1.71 (n 3 to
7). The roster table puts every soldier roster at hop 1 at level 5 and
over level 8 from hop 4 on, most at hops 9 and 10.

*The probe* (`scratch/180/rats-probe.ts`, ignored): the fuzz CLI with
Rats' Nest's wave spec patched in-process, `--jobs=1`. The arbitrator
refuses a forced encounter, so the bot is the board's without it: the
soldier, the regen vector, the searcher, audition, redraw, empower. Two
shapes, seeds 1 to 80 each: *early*, the natural start with
`--hops=3 --encounter=rats-nest`, one Rats' Nest fight at hop 1 at level
5; *late*, the same with `--roster=sampled:10`, the board's act 1
rosters at hop 10 (levels 7.2 to 9.5). The arms: shipped; patched (the
shipped values written back); the level budget at 7.2 and 8.7 (× 1.25,
× 1.5); the count at 1.75 and 2.1 (× 1.25, × 1.5; the same levels over
more rats).

*The bar,* written before the first lever run:

0. Controls: patched replays shipped byte for byte on both shapes
   (fights, rosters, summary); each lever arm differs from shipped on
   both; the wave each arm resolves on two reference rosters matches the
   spec's arithmetic (shipped: 8 rats summing 173 levels at level 5, 312
   at level 9; checked by hand).
1. Calibration: shipped's early cost within 0.5 of the board's 0.80.
   The late shape's cost over level 8 is read beside the board's regen
   rows (3.7 to 5.7), not gated. A miss on the early check means the
   levers are read against the probe's own shipped arm, and the report
   says so.
2. A lever passes when its early cost is at least 2.0 (the normal
   band's floor), its late cost over level 8 and from 6 to 8 at most 6.0,
   and the early fight is won in at least 95 % of runs.
3. The lean among passing levers: the early cost nearest 4, the normal
   target; one knob over two. If none passes, none is put as passing: the
   report gives the read and a shaped lever for a second probe (part of
   the wave at a fixed level, which does not grow with the roster).

*The first read* (`scratch/180/probe-read-1.txt`; the tree before
Bloom's change). The controls hold: patched replays shipped byte for byte
on both shapes, and every lever arm differs; the reader's grouping matches
`pacing.csv` on the board's four walk rows, and a planted drop fails it.
Calibration passes: shipped's early cost 0.74 ± 0.11 (80 of 80 won)
against the board's 0.80. No lever passes (the numbers in BALANCE
2026-12-16, "Rats' Nest's lever, probed locally"). The budget × 1.25
lifts early only to 1.29 and late over level 8 to 15.0; × 1.5 lifts
early to 8.16.

The budget is steep at every level, and more so late. More rats with the
same levels cost less: the pool of 20 drains in 2 turns, not 3. The first
bar's late ceiling was miscalibrated for its shape: shipped itself reads
6.32 over level 8 there, past the absolute 6.0, against 3.7 to 5.7 on
the board's regen rows (why the late shape reads higher is not read; its
rosters come without the run's items and idols, and its bot without the
arbitrator).

*The second probe.* The shaped lever the spec already has is the per-rat
level cap: a budget high enough to reach the cap (9 × the mean × the
hand) puts every rat at the cap, so the fight no longer grows with the
roster as shipped's does. Six arms: a fixed cap at 28, 30 and 32, and a
cap at the roster's highest level + 23, 25 and 27 (the same three at
level 5; 32, 34 and 36 at a uniform level 9, where shipped fields 39).
Shipped and patched run again, since this tree has Bloom restricted.
Seeds and shapes as before (`scratch/180/probe2/`).

*The second bar,* written before its run:

0. Controls as before; the waves at three reference rosters match the
   spec's arithmetic (checked by hand: at level 5, eight rats each at
   its cap).
1. Calibration as before.
2. A lever passes when its early cost is at least 2.0, its early fight
   is won in at least 95 % of runs, and its late cost, from 6 to 8 and
   over 8, is at most shipped's + 1.0 on the same seeds (paired), with
   no more than two more runs lost over level 8.
3. The lean: the early cost nearest 4; between a fixed and a roster cap
   within 0.5 of each other, the roster cap, which keeps the late fight
   nearest today's.

*Bloom, to its allies only* (built; the user's call at 180f). Its aura
reaches `allies` and `self`, no longer `neutrals`; its description reads
"Mends its allies nearby, itself included." in the config and the locale,
and DESIGN's druid line says the same. `src/sim/druid.test.ts` now holds
the neutral camp member unmended; with the old reach put back it fails
twice (the reach, and the neutral blooming), and passes on the new.
Committed alone (`8fe61564`); on it the journal corpus differs on 2 of
34 journals (player-5 in battles 19, 21 and 22; chaos-13 in battle 14),
re-recorded once the lever lands, so one baseline takes both.

*The second and third reads* (BALANCE 2026-12-16, "Rats' Nest's lever,
probed locally"). Under the second bar three arms pass: a fixed cap at
29 (early 4.04 ± 0.36) and at 30 (4.42 ± 0.39), and the roster cap + 23
(2.06 ± 0.26). The fixed caps make the late fight cheaper than shipped's
on the same seeds (−1.5 at levels 6 to 8, about −4 over 8); the roster
cap keeps it nearest (+0.61 and −2.26). The roster cap + 24 reads early
4.14 ± 0.36 and fails one check: +1.21 ± 0.49 at levels 6 to 8 against
the ceiling of +1.0. Caps 29 and roster + 24 were run after the second
read, between the arms beside them. The bar's "won" counts a fight whose
last turn was won; no Rats' Nest fight ended a run in any arm. By the
bar's lean, the early cost nearest 4, the lever is the fixed cap at 29.

*Put to the user.* Three levers, each a budget of 9 × the mean × the
hand with a cap that sets every rat's level:

- **A, a fixed cap at 29** (the bar's lean): early about 4; the late
  fight cheaper than today's, perhaps under the floor of 2 over level 8
  on the board, which reads 4.26 there today against the probe's 6.32
  for shipped. The game's first fixed cap: a Rats' Nest no harder at
  level 9 than at level 5.
- **B, the roster cap + 23**: early 2.06, on the floor with its error
  below it; late nearest today's. Caps at the roster's highest level are
  the game's existing kind (two encounters, at + 2).
- **C, the roster cap + 24** (my preference): early about 4, late in
  between; it misses the bar's late ceiling by 0.21, inside its error.

The same change reaches the event that leads to a Rats' Nest fight.
Whichever is signed, 180i's board reads it with the ARM.

*The user's call at 180h (2026-12-16):* "C sounds good to me; I agree
with your lean!" So C, the roster cap + 24.

*Rats' Nest's lever* (built): the budget 9 × the mean × the hand and a
`roster` level cap of + 24, so every rat stands at the roster's highest
level + 24. `src/run/encounters/ratsNest.test.ts` pins that on five
rosters (the start, a promoted unit, a first hand of 9, mid-act, late),
reading the delta and the count's factor from the spec: it fails on the
old config and passes on the new. The authored config replays the
probe's arm byte for byte on seeds 1 to 20 of both shapes (fights,
rosters, summary); shipped's rows differ.

*The corpus.* On the lever's commit 7 of 34 journals differ: six
diverge at a battle (player-5 now at its fourth, before Bloom's), and
chaos-13 at Bloom's battle 14. Driven again with `--record`, as a
behaviour change; the new corpus replays 0 of 34 differing.

*180i waits on the user.* Lean 3 stops before launching past 30 box
hours in all, and the approval at 180b covered 180b to 180e (about 26.3
box hours). The verify board is about 7.5 more at box A's pace, about
34 in all. The user: "Launch it."

### 180i — the verify board (2026-12-17)

Launched at 18:57Z on two `cpx42`s at `6389d091`, pushed; both drivers
drained and stood their boxes down (B at 01:56Z, A at 02:24Z), every
batch with exit 0. The numbers are BALANCE's "the verify board"; what
they say:

- Rats' Nest closes in every level group: under 6 4.74, 6 to 8 5.34, over
  8 3.37, each inside 2 to 6 (180d 0.80, 3.37, 4.26). Tavern closes
  again at 5.84. Act 1's normal fights cost 3.58, up from 3.19.
- Integrity PASS on 17 rows. DRIFT under 180g's sheet: 0 FAIL, 10 WARN
  (180d's board 11). Three come back in band (the regen walk's act 1 wall
  and derived win, the fire channel on its floor); two are new, each just
  past an edge: the King 0.625 against 0.63 to 0.83, and the regen walk's
  elite turns 3.980 against 4.0 to 5.0.
- Against 180d on the seeds, the King's row alone is under 0.05 (13 : 2,
  p 0.0074, short of the Bonferroni line over 17), its act 1 wall 0.211 →
  0.312. The Queen's act 3 row replays seed for seed.
- The druid, counted: fielded in 170 runs of 1,200 (180d 189), completing
  0.712 with one and 0.704 without. Its watch reads at the next prior
  table.

*The read, upgraded to a stop.* The cut read 180i `none`, but two refs
left their bands, and a re-pin or a hold is the user's signature.

*The box hours.* The board took about 14.4 box hours where the ask said
about 7.5, so §180 came to about 40.7 against the 34 approved. Both boxes
were slow ones: box A at about half 180d's box A's pace, box B at the
pace of 180d's slow box B. The ask priced both boxes at 180d's fast box,
though 180d had drawn one slow box of two; the slip is in the friction
log. Told at about 5.7 hours, the user let them finish.

*The slowdown, split on one machine.* The user read three slow boxes of
four as the code, not the hardware, or the fast box as the odd machine.
To split the two, box A's line dearest against 171d (wall-queen) was timed on
the user's PC at §171's board commit and at HEAD, 20 seeds, in a
worktree. Per tick the code costs 1.51 times as much (the repeats within
1.2 %, every leg replaying its own commit's box rows), and §171's box and
180d's fast box ran within 8 % of each other on it. Both causes are real:
the code, by about half on this line; the box, by about two on a slow
draw, which nothing inside the VM shows. The slowdown's TODO has it, with
the leg as an instrument for a bisect.

*Put to the user*, the two new WARNs, each with the session's lean:

1. *The King*, 0.625 (75 of 120) against 0.63 to 0.83, the ref 0.733.
   The move is real on the seeds and came with the signed change to
   Rats' Nest; how a dearer opener reaches the King is not read. Lean:
   re-pin at 0.625, as 180g re-pinned the refs that moved with Round 14,
   since a ref held a hair past its edge flips with noise at the next
   board. It is 162c's value.
2. *The regen walk's elite turns*, 3.980 against 4.0 to 5.0 (180d 4.038).
   Lean: hold and name it beside the deploy walk's 3.856, held since
   171g; it moved by less than its noise.

Then §180 closes, and §181 opens the round's close.

### 180i signed: the King re-pinned (2026-12-17)

The user: "Signing both of your leans!" The King's ref re-pins at 0.625
and the regen walk's elite turns hold, named in the sheet's entry beside
the deploy walk's. On the 180i board the amended sheet reads 0 FAIL and 9
WARN, the King PASS; on 171d's board, the control, the King WARNs at
0.733 (BALANCE 2026-12-17, "the King re-pinned"). The report's notes
for the Queen and the deploy row's transactions still cited 171d's
values after 180g's re-pin; they cite 180g's now, beside the King's.
This time each board's report was copied out before the proof ran, so
neither record was lost.

### The §180 close (2026-12-17)

**What §180 read and changed:** the closing board, line for line against
§171's: integrity PASS on 17 rows, the derive tying the deployed vector
(83 to 82 of 120), the prior table v12 with the druid's row, and the
roster table v11 (28,039 battles, the druid drafted by all three
characters). Tavern closes. Rats' Nest under level 6 cost 0.80 a fight
and now closes in every level group (4.74, 5.34, 3.37), its rats at the
roster's highest level + 24; Bloom's aura mends allies only. The sheet
re-pinned at 180g (the deploy row's transactions, the Queen) and at 180i
(the King), and ends at 0 FAIL and 9 WARN. Named misses carried: the fire
channel (to Round 15), the Vermin Lords' cost under the elite floor, both
walks' elite turns, and as at 171g the terminal pair, the deploy walk's
derived win and the regen ceilings. The druid and the bought rows stay on
their watches; the telekinetic and the cavalier go to Round 15 as kit
questions. The slowdown is split, the code's share 1.51 times per tick on
one line, and waits in TODO with its instrument. Box hours: about 40.7
against the 34 approved. Not played by anyone: Rats' Nest's new rats and
Bloom's reach, read only on the board.

**The friction read.** §180 filed seven slips and five papercuts, no
`distress`, all from this session (`fd2c4fdd`). Dispositions:

- The kickoff, papercut, TODO's raid row said no arm weighs a raid: fixed
  at the kickoff (`d766b078`).
- The kickoff, papercut, the backslash guard met four times in one step:
  left; it refused each command before it ran, as built.
- 180a, papercut, 179h's fixture left the camp catalog changed: fixed
  (`04c9bf79`); the check that would catch the next one, a TODO row ("Not
  yet placed").
- 180b, papercut, the box scripts ran in another project's `hcloud`
  context: a TODO row (Round 15, before its first box launch).
- 180d, slip, three boxes proposed to a project that holds two: fixed, a
  line in `process/measurement.md`.
- 180d, slip, the walk-deploy row read as the ARM's: left; caught before
  anything ran.
- 180d, slip, a second pooling tool written before reading §171's: left;
  ten minutes.
- 180g, slip, `--report` wrote over two boards' first reads: **a
  candidate**, below.
- 180h, slip, a bar's ceiling set before shipped had run on its shape:
  left; the bar was rewritten before its run.
- 180h, slip, a fight counted lost by its last turn: a TODO row (Round 15,
  `fights.csv` records no fight's outcome), the guard §179's close asked
  for (below).
- 180d, papercut, and 180i, slip, a box's pace: **a candidate**, below.

*The patterns.*

1. *A box's pace.* 180d's box B ran at 2.54 times §171 while box A ran at
   1.25, and nothing showed it until its batches were done; 180f came
   about 3.5 hours later than told. 180i's ask priced both boxes at 180d's
   fast one and both drew slow: about 14.4 box hours against 7.5, about 7
   past what the user signed. The candidate, a guard in
   `scripts/box-drive.sh`: before a new box's queue, it runs a fixed short
   leg and prints its pace against the fast boxes' recorded pace, so a
   slow draw shows in the first minutes and can be swapped for another;
   an ask quotes box hours from the recorded range. Lean: sign it as a
   TODO row placed before Round 15's first box launch, beside the
   slowdown's bisect, which uses the same leg.
2. *The board report writes into the board it reads.* `--report` writes
   `board-report.txt` into its `--dir`, so a proof run on an old board
   overwrites that board's first read: 171g met it and kept a copy, 180g
   overwrote two and restored both, 180i copied both out first. Cost:
   minutes each time, no record lost so far. The candidate, a guard in the
   CLI: `--report` refuses to overwrite an existing `board-report.txt`
   unless given a file to write. Lean: sign it as a TODO row for Round
   15's first board.
3. *The last run-log entry held the answer* (listed, no candidate). The
   project's two-box limit was findable from §171's two-box run (180d);
   §171's pooling tool is named in its BALANCE entry (180d); 180d's entry
   recorded the slow box the 180i ask left out. The costs: a failed create
   and a reschedule, ten minutes, the box hours above. Step zero already
   asks for this check, and §179's answer for its own pattern holds here:
   a rule was not what was missing. The limit is now in
   `process/measurement.md`, and pattern 1's guard answers the third.

*Answered 2026-12-17*: the user signed the second as leaned, a TODO row
before the balance audit, whose work is re-reading old boards. The first
is signed as a revisit after Round 15's balance rework, since the rework
may change what a board runs and how often a box is needed; the TODO row
holds it until then, and meanwhile an ask for box hours quotes the
recorded range.

*§179's pattern, watched.* §179's close said that if a number said to
show more than it did came back on this board, the next step was a guard,
not a line. It came back once in that shape: 180h's reader counted a Rats'
Nest fight lost when its last turn was lost, though the fight had been
won. It was caught before the lever was put, and both readings went to
the user. The guard is the `fights.csv` row above, so a fight's outcome is
recorded, not derived. The 180i estimate sits near it, one figure from a
source that held two paces; pattern 1's guard is its answer.

**Sessions.** One session (`fd2c4fdd`), from the kickoff (2026-12-14) to
the close, through six compactions. Its report and the phase summary are
in retro/sessions.md.
