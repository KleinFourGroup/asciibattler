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
