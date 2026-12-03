# WORKLOG — Round 13 (The unit kit)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 13's phases so far:
[archive/worklog-phase-165.md](archive/worklog-phase-165.md) (the
kickoff, §164, and the design, §165),
[archive/worklog-phase-166.md](archive/worklog-phase-166.md) (`extends`,
the checklist and the mercenary's reskins),
[archive/worklog-phase-167.md](archive/worklog-phase-167.md) (the dodge),
[archive/worklog-phase-168.md](archive/worklog-phase-168.md) (lifesteal),
[archive/worklog-phase-169.md](archive/worklog-phase-169.md) (the specials
and global reach) and
[archive/worklog-phase-170.md](archive/worklog-phase-170.md) (the kits by
taste).
Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 171 — the closing board

The phase's inputs, by pointer: [ROADMAP.md](ROADMAP.md) §171; TODO
"Round 13", the resume mode for `box-drive.sh` first, then every named
watch the round carried there (the commissar and the Vanguard's added at
§170's close); §162's board, the one this is read against line for line
(BALANCE 2026-11-26 and 2026-11-27; `archive/worklog-phase-162.md`); the
rarity verification protocol (BALANCE) for each draftable the round
added; [process/measurement.md](process/measurement.md) for the
box; what §170 hands on (`archive/worklog-phase-170.md`, "§170's close").

### 171a — the resume mode for `box-drive.sh` (2026-12-02)

*Built* at the kickoff, ahead of the cut, since the ROADMAP's §171 puts
it first (TODO "Round 13"). `scripts/box-drive.sh <queue> --resume=<abox-name>`
takes the live box a dead driver left, in place of creating one, run
with the same queue, flags and HEAD from the same folder.
`scripts/box-batch.sh <box> list`, one short connection, names the box's
fuzz CLI processes and every batch on it (its id, done or running, exit
code, carry's sha256, and its args as the launch wrote them);
`scripts/box-launch.sh address <name>` gives an `abox-*` server's ssh
address. The driver matches each box batch, in launch order, to the
first queue line with the same args and no batch yet, so a queue may
hold a line twice. A line fetched and verified here already is skipped,
a finished one fetched, a running one waited for before anything
launches, and the rest launched on that box, which is destroyed when the
queue drains. Before acting it holds on a box batch at another HEAD (the
id's suffix), with another carry, failed, or with no exit code on a box
that runs no batch; a box batch that is no line of the queue is named and
left alone. With `--plan` it prints each line's part and acts on
nothing. A resumed batch's elapsed time counts from the launch time in
its id, so `--est-hours` reads true. `process/measurement.md` says how.

*The harness* (`scratch/171/resume/harness.sh`): the three scripts as
written, with only ssh, scp, hcloud, pgrep and ssh-keygen faked; the
box is a folder, and a batch is a node stub that `box-batch.sh`'s own
launch body runs through `npm run fuzz`. Eleven scenarios, all PASS:
s1, a driver killed after its third launch with line 2 done but
unfetched (verified, fetch, wait, launch; 4/4 verified, line 3 waited
for before line 4 launched, one box created and destroyed); s2 to s5,
another HEAD, a failed batch, a batch dead on the box and another carry,
each held with nothing launched or fetched; s6, the plan; s7, a line
twice; s8, a name that is no `abox-*`, refused before any ssh or hcloud;
s9, a stray batch left alone; s10, a running batch after an unlaunched
line, waited for first; s11, the driver without `--resume` and the
offline `--plan`, as before. *The controls* (`controls.sh`): seven
mutants, each with one guard off (args, HEAD, carry, failure, a batch
dead on the box, wait-first, verified-here), each FAILed the scenario
aimed at it on the check aimed at it; the driver before the change
FAILed s1 (no `--resume`) and PASSed s11.

*The live drills* (`scratch/171/drill/`), from a detached worktree at
`b8acdf1a` (origin/main) driven by the working tree's scripts, each on a
fresh `cpx42`. *The first:* four lines, the driver killed after line 3's
launch and line 2's fetched folder dropped. The plan read line 1
verified, line 2 fetch, line 3 fetch (its 24 two-hop seeds had finished
in about 10 s) and line 4 launch, exit 0; the resume fetched 2 and 3,
launched 4, verified 4 of 4 and destroyed the box, exit 0, about 4 min
of box. `box-launch.sh list` then read no box. It met no running batch,
so the real `pgrep` count the dead-batch hold reads went unproven.
*The second:* two lines, the first 40 full greedy runs, the driver
killed once it had launched them. The box's raw `list` read 3 fuzz CLI
processes and the batch running; the plan read line 1 wait and line 2
launch, exit 0; the resume polled line 1 to its DONE, fetched and
verified it, then launched line 2, verified 2 of 2 and destroyed the
box, exit 0, about 4 min of box. `box-launch.sh list` read no box after
either drill, and the drill's worktree is removed.

*A slip on the way* (filed): the harness's s4 set its 20 s timeout with
a prefix on an assignment, which held it for every later scenario, and
the driver read as hanging in s9 to s11 until a trace showed the
timeout; fixed with a `local` before the controls ran.

### The kickoff's audit (2026-12-02)

§162's board is the template; its premises against today's code:

- *The prior table.* The catalog holds 45 acquirable items (14 idols,
  9 packets, 22 draftable units); v10 has rows for 40, and the five
  without are Mars, the soldier's start idol, structural, and Round
  13's four newcomers, each PENDING in
  `tests/prior-table-coverage.test.ts`: the vampire, the commissar, the
  Leech Jar and Leech (`scratch/171/acquirable.ts`). So v11 predicts 44
  items. The roster table's two PENDING lines are the vampire and the
  commissar.
- *The board's plan* (`balance:board -- --plan`) prints §162's 17 rows
  unchanged, and `scratch/162/make-queue.mjs`, which refuses any other
  shape, takes it.
- *The readers.* The fifteen scratch tools §162 used are on this
  machine (the merge, the pair, the act readers, the walls, the item
  worth with its check, the table compare, the moves in their errors,
  the completion pair, the fire census and the sheet amender); the act
  readers label fights from the live config, so the soldier's, the
  commissar's and the vampire's fights need no change. 162c's pooled
  board is here to pair against (`output/board-runs/162c/`). Node
  v26.12.1 here and in `box-setup.sh`.
- *What the round moved,* by config since 162c's HEAD `5f277acc` (16
  commits): the soldier in the Vanguard and the Generalissimo's ranks
  and the Generalissimo his own record; the commissar in the Vanguard's
  wave; the vampire in the Posse's first wave, its pool 18 → 21; the
  Miscreants' count ×1.5 → ×1.34; the rogue's, the ninja's and the
  adventurer's dodge; the Mending Rite; the six weapons' release; the
  officer's Sidearm; the Leech Jar and Leech in the reward pools; the
  newcomers' prices (the vampire 30, the commissar 32, the Leech Jar 40,
  Leech 15). So act 1's refs can move through the King's rogues, the
  release and the player's kits, and 171f reads the sheet.
- *The census can see the round's mechanics* by taps alone: a dodge is
  `unit:missed`, a steal `unit:healed` with `stolenFrom`, the rite
  `unit:healed` with `area`, a draftee `unit:spawned` with its
  summoner's stamp.
- *Box time at §162:* the prior table 4 h 34 min; the board 8 h 1 min
  over two boxes with the restart (5.5 to 6.5 h planned); the derive
  5 h 21 min.

**The cut, put to the user** (unsigned):

- **171a — the resume mode** (`none`). Built and proven above; ☑ at the
  signature.
- **171b — the prior table v11** (`none`). Step zero: the recipe's first
  line at four seeds locally (1001 to 1004, `--jobs=4`; 27 min at 162a),
  its `decisions.csv` naming each newcomer as a candidate at the `run`
  horizon. Then 162a's three lines byte for byte at the cut's HEAD,
  pushed, on one `cpx42` → `npm run prior:table` → v11, the four
  PENDING lines out, BALANCE's registry row and run-log entry. Exit: the
  coverage test green, failing first on the four lines (its control);
  44 items.
- **171c — the newcomers, the kits and the census** (`none`;
  dispositions at 171f). v11's rows by `scratch/154/item-worth.mjs` with
  its check: the vampire and the commissar against the rares, free and
  bought; the Leech Jar against the idols and Leech against the packets;
  the kit watches' rows (the mercenary, the halberdier, the catapult,
  the shaman, the adventurer, the rogue, the rioter, the ninja, the
  officer with the Sidearm, the telekinetic, the cavalier) against
  v10's, each move in its errors. A draftable newcomer's recruit row
  under 80 is named for the grant pair. The fire census extended to the
  round's mechanics (dodges by side and archetype, steals by source and
  HP, the rite's casts and HP, draftees called) at the board's HEAD,
  locally, a check for each new count. Exit: each row with its n; the
  census with its checks.
- **171d — the board on the box** (`none`). At v11's HEAD, pushed. Box
  1: §162's 27 lines by `make-queue.mjs`. Box 2: the fresh derive. A
  grant pair (a control and one `--grant` per thin newcomer, n=80 on
  seeds 8001 to 8080) on a third box only if 171c names one. The anchors
  locally. Exit: every batch fetched with exit 0 at one HEAD;
  `--report` integrity PASS.
- **171e — the roster table v10** (`none`). From the board's eight ARM
  rows, the vampire's and the commissar's PENDING lines out. Exit: the
  coverage guard green; a sampled draw loads and plays; at most 55
  buckets.
- **171f — the board read** (`stop`, the decision point). The board
  against 162c's, paired on seeds 1 to 120; act 1 by encounter against
  its turn targets and cost bands and against the signed sheet; the
  named watches: the telekinetic and the cavalier; the Artillery
  Company's cost; the Miscreants, the Guarded Adventurer and the Bandit
  King; the Dark Magic Posse, the Plague Spreaders and the shaman; the
  commissar and the Warband Vanguard; the vampire, the Leech Jar and
  Leech; the kit watches; the priest's and the gambler's parity; the
  fire channel; the terminal pair; acts 2 and 3 recorded; the derive's
  ceiling. Put: act 1's sheet held, re-pinned with no content moved, or
  its misses tuned (171g, 171h); each newcomer's disposition (hold,
  re-tier, re-price or a named watch); each named watch closed, carried,
  or acted on by its own lever; the priest's cause read (lean 8).
- **171g — the sheet amended** (`stop`; `none` if 171f holds the sheet,
  and the user may make it `none` under a re-pin, as at 162f). The
  values 171f signs; acts 2 and 3 to BALANCE for Rounds 21 and 22.
- **171h — the content changes** (`stop`; only if 171f signs any). As
  signed, the corpus re-recorded.
- **171i — the verify board** (`none`; only after 171h). 171d's board at
  171h's HEAD, the roster table rebuilt from it. Exit: VERDICT PASS, and
  the changed reads in their bands or the miss to the user.

*Predictions.* No snapshot bump (World v44, Run v52) and no RNG stream.
171b, 171e and 171g stage `tests/fuzz/`, so the fuzz smoke and the
`--jobs` parity fire, and no smoke pin is predicted to move (none did at
162a, 162d or 162f); 171a staged `scripts/` and docs; 171c and 171d
write docs alone, the census in `scratch/`; 171h stages `config/`, so
the smoke fires. The corpus re-records at 171h only: the game reads
nothing under `tests/fuzz/`.

*Leans put with it.*

1. The order: the prior table first, the board under it, as at §162.
2. The box: one `cpx42` for 171b (4.5 to 5 h), then two side by side
   for 171d, the board (5.5 to 6.5 h) and the derive (5 to 5.5 h): 15
   to 17 box hours, 2.0 to 2.2 at §162's rate of 0.1314. A grant pair
   adds about 55 min a line on its own box.
3. The fresh derive in, since a re-pin may follow. Without it, about
   0.7 less, and a re-pin's ceiling leg named unmet at 171g.
4. The ten checked rows and the fire channel's two extended to n=120,
   as at §162.
5. The grant pair only for a draftable newcomer's row under 80. The
   Leech Jar and Leech take none, since the protocol is for draftables;
   a row of theirs under the floor of 80 is named at 171f.
6. The fire census extended, local.
7. 171b to 171e unattended to the stop at 171f, as §162's lean 7, with
   the resume mode for a dead driver: one resume at the same HEAD; a
   second failure fetches what finished, destroys the box and stops.
   Pauses: a newcomer with no row in v11, or a failure the step's intent
   cannot fix, stops the chain before 171d's launch. The context meter's
   hand-off at a commit before a launch stops there with hand-off notes.
   Never unattended: a content change, a sheet amendment, a disposition.
   Every call the session makes written here for the read.
8. The priest's cause read (TODO, carried from 156d, "which kit moved
   it"): the parity gaps read at 171f first. At §162 the priest's regen
   row had come back 63 → 76 against the soldier's 85 (−7.5, p 0.078),
   and the kits the question named (§154's) have moved since, at §167 to
   §170. Lean: closed at 171f if the gap stays inside noise; if it
   reopens (p under 0.05), the cause read becomes a step of its own after
   171f, cut then.
9. Left out: a second prior-table pass under v11; acts 2 and 3 tuned
   (Rounds 21 and 22), but for a named watch's own lever pulled at 171f
   (the Miscreants' level budget ×0.95, the Posse's and the Spreaders'
   levels ×0.85, the enemy grenadier's weight); a pair at Escalation 3.

*The stretch the cut opens:* 171b to 171e, to the stop at 171f.

### The cut signed (2026-12-02)

**Signed** (the user: "Fully signed! 😁"): the cut as put, its reads,
and its nine leans, with 171b to 171e unattended to the stop at 171f.

### 171b's step zero (2026-12-02)

The recipe's first line whole at four seeds (1001 to 1004, `--jobs=4`)
locally at `c00fd459`, after the `--jobs` parity test passed: all four
runs complete, 19 min, exit 0. Its `decisions.csv` holds 5,323 rows, 835
at the `run` horizon, and names every newcomer as a candidate there: the
vampire in 4 recruit rows, the commissar in 2, the Leech Jar in 1 at the
port and 3 as a reward, Leech in 32 at the port. So the line runs on
today's catalog and the shadow prices the four. Four seeds' recruit rows
scale to about 120 and 60 in 120 runs, so the commissar's may come in
under 80; 171c reads it, and a row under 80 takes the grant pair at 171d
(lean 5) (`scratch/171/step0/`).

### 171b — the cohort launched (2026-12-02)

*Launched* at `c00fd459`, pushed (origin's tip `033af4ff`, a docs commit
after it), from a detached worktree at `../asciibattler-171b` with a
`node_modules` junction: the three lines of `scratch/171/171b.queue`,
162a's byte for byte, on one `cpx42` from 19:07Z. The driver's `--jobs`
parity test passed in the worktree, and batch 1 launched at 19:08Z. The
drive log is `scratch/171/171b-drive.log`.

### 171b — the prior table v11 (2026-12-03)

The driver drained the queue with exit 0: three batches fetched and
verified, the box destroyed at 00:41Z, 5 h 34 min from creation, no
resume needed; `box-launch.sh list` shows no box. The batches ran about
111 min each, so the cohort came in an hour over lean 2's 4.5 to 5 h
(36.5 CPU-hours against v10's 30.9). `npm run prior:table` from the
main tree: 44 items, as predicted, and every newcomer over the floor of
80, so lean 5 runs no grant pair at 171d: the vampire's free row 83, the
commissar's 96 (step zero's scaling had put it near 60). Four idols
fall under the floor (Diana, Dis Pater, Hecate, Janus; v10 had two); no
newcomer among them, so they stay directional, as Mercury and Minerva
did at v10. The coverage test failed on the four PENDING lines (its
control) and passed without them. The bank's completions, the table's
moves and the box time are in BALANCE's v11 entry; the desk read is
171c's.

### 171c — the fire census, and a flaw it carried (2026-12-02)

The census (`scratch/171/fire-census.ts`, 162b's extended) ran before v11
at `c00fd459`, since it plays the deploy strategy, which reads no prior
table, so its code is the board's (as at 162b). Each new count has a
second surface: dodges on the wrap of `applyDamage`, on `unit:missed`,
and predicted from the spec's meters (floor(k·n/d) per unit per battle,
the meter empty as the unit is built); steals on the wrap of `stealHp`
and on `unit:healed`; each spawn against the unit the world added last.
All agree, and each check has a planted control that fails: the rogue
read at 1 in 4 predicts 158 dodges for 178; the world taken at `tick`
alone mismatches 31,113 spawns of 33,365. The numbers go to BALANCE with
v11's entry.

*The flaw.* The first run reported one draftee whose summoner the world
did not hold. A probe on that battle showed the census reading the
previous battle's world: §162's census took the world at `tick`, and a
battle places its units before its first tick, so every unit placed at
setup was looked up by id in the battle before. Its casts and falls
happen in ticks and were right; its "battles that fielded the unit"
were not. The census now takes the world at `addUnit` too. §162's census
rerun at `5f277acc`, both ways: every cast and fall the same; without
the fix, its published counts come back; with it, the player's grenadier
in 42 battles (22 published), the ninja 35 (7), the cavalier 10 (3), the
telekinetic 5 (1), and an enemy ice mage the record left out. Corrected
in its BALANCE entry (`033af4ff`); the rerun is in
`scratch/171/census-162-recheck/`. 162e's calls read the board's field
shares, not these counts, so they stand.

### 171c — the desk read on v11 (2026-12-03)

v11's rows by `scratch/154/item-worth.mjs`, its check 0 mismatches on
22 units, 13 idols and 9 packets; the moves against v10 by
`scratch/154/move-z.mjs`, v10's packets read for it from v10's sources
(`TABLE=` the v10 copy, `scratch/171/`). The numbers are in BALANCE's v11
entry with the census. What 171f takes from it:

- The commissar is the rares' second free row (+28.9 ± 22, 96), a tenth
  of an error under the officer; the vampire is sixth of nine (−24.9 ±
  26, 83). Bought rows of 20 and 43, too thin to place.
- The Leech Jar is the top idol at +94.3 ± 20.5 (108), 4.6 errors over
  the null and 35.5 over Minerva; Leech is the third packet at +8.8 ±
  8.0 (484).
- The officer's row moved +61.2 ± 25.0 (z 2.45), the one move past two
  of 20; the shaman's +34.9 (1.96). The telekinetic (−67.2) and the
  cavalier (−53.8) are the rares' lowest rows, lower than at v10.
- 19 of 22 bought rows sit below the null (v10 13 of 20).

*Calls made* (lean 7): no grant pair, since both newcomers' free rows
are over 80; the four idols under the floor are not newcomers, so lean
5 names none of them and they stay directional; the officer's move is
put to 171f, not read as the Sidearm's effect, since one move past two
in 20 is what chance gives.

### 171d — the cohorts launched (2026-12-03)

*Launched* at `8eac10f5`, 171c's commit, pushed, from a detached
worktree at `../asciibattler-171d` with a `node_modules` junction (138
entries on both sides; 171b's worktree removed, its three batches first
checked identical in the main tree's `output/box-batches/`).
`balance:board -- --plan` printed §162's 17 rows, the same as the
kickoff's plan, and `scratch/171/make-queue.mjs` wrote the queues: the
board's 27 lines and the derive's line, each equal to 162c's line for
line but for the labels. No grant queue, since 171c named no thin row.
The board on one `cpx42` from 00:54Z, batch 1 at 00:55Z after the
driver's `--jobs` parity test passed; the derive on a second from
00:55Z, launched at 00:56Z. Drive logs: `scratch/171/171d-board-drive.log`
and `171d-derive-drive.log`.

*The anchors* ran locally in the worktree at the same HEAD, clean
manifests: pure-random 11 of 40 complete, greedy 8 of 40 (162c: 4 and
6), in the worktree's `output/171d-anchors/`. The board reads them at
171f.

### 171d — the cohorts fetched and the board merged (2026-12-03)

The derive's driver fetched its batch with exit 0 and a
`best-strategy.json` at 06:28Z and destroyed its box. The board's
driver drained its 27 lines, each fetched with exit 0 and a non-empty
`summary.csv`, and destroyed its box at 08:29Z; `box-launch.sh list`
then read no box. Box time: the board 7 h 35 min on one box (00:54 to
08:29Z, the driver's estimate 7 h), the derive 5 h 33 min (00:55 to
06:28Z). No driver died, so lean 7's resume never came into play.

*The derive*: the best of 96 vectors trains at 50.0 % (13 of 26) and
refinement leaves it there; it wins 1 of 6 held-out seeds (16.7 %).
§162's derive trained at 23.1 %, 26.9 % after refinement, and also won
1 of 6. The batch is `output/box-batches/20261203-005645-8eac10f5`;
171f reads it against the deployed vector.

*The board*: `scratch/146/merge.mjs`, run from the worktree on the
board's log, matched every batch to its plan row by argv: 12 rows pooled
from two stages (1+40, 41+80) and 3 copied, into
`output/board-runs/171d/`, the anchors beside them. `--report` from the
worktree: integrity PASS on all 17 rows, 0 WARN, the measurement HEAD
`8eac10f5` matching the tree; DRIFT 0 FAIL, 12 WARN. The batches and the
board dir are copied to the main tree's `output/`. 171f reads the
numbers.

### 171e — the roster table v10 (2026-12-03)

`npm run roster:table`, the eight ARM rows of `output/board-runs/171d/`
named as the registry's recipe says: 27,682 battles in 52 buckets
(v9: 26,985 in 52), 2.5 MB, the raw sidecars' row count the same. Each
newcomer is drafted by all three characters, counted in the raw
sidecars and again from the table's compositions with the same result:
the vampire in 902 battles (soldier 661, priest 114, gambler 127), the
commissar in 529 (soldier 354, priest 95, gambler 80). The coverage
test failed on the two PENDING lines with the new table (rule 5, the
control) and passed, 14 of 14, once they were dropped. The table's and
the sampled flag's tests pass (22, under `vitest.fuzz.config.ts`), and
`--roster=sampled:2:5 --act=3` loads bucket `soldier|2|5` and plays a
seed (exit 0); its control, `--roster=sampled:7:5`, is refused (exit 1,
no rows for `soldier|7|5`).
