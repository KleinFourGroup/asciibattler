# WORKLOG — Round 15 (The split)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. This round's phases before this one:
[archive/worklog-phase-183.md](worklog-phase-183.md) (the Opus 5.6
review, the kickoff, §182, and §183, before the split),
[archive/worklog-phase-185.md](worklog-phase-185.md) (§184, the
layout editor, and §185, the trial) and
[archive/worklog-phase-186.md](worklog-phase-186.md) (§186,
`Run.ts` taken apart).

## Phase 187 — `World.ts`

### The kickoff: the bench (2026-12-28)

`scratch/187/bench.mjs` loads two trees in one process and plays the same
rollouts in both, turn about: copy a battle, roll it 160 ticks, the
searcher's own horizon. The battles are 116 snapshots kept from twelve
searching runs over the three acts (52 with camps, 75 with scenery, 102
with statuses, 23 with daemon rules, 7 with units queued). It throws if the
two trees end in different states.

- *Nothing changed:* six processes read 0.990 to 1.006, a median of 1.001.
- *Its control:* extra work of 1.9 % planted in the tick reads 1.018 to
  1.032, a median of 1.026.
- A rollout tick is about 215 µs and a copy about 290, so copying is under
  1 % of a rollout and the parts' own copies don't matter.

**What the split costs.** Tried in a worktree since removed, on the four
parts the hot code reaches most (claims, the actions, camps, statuses), by
the shape of §186: 1.005 ± 0.003 over 32 processes, against 0.999 ± 0.005
with nothing changed. So about half a percent of a rollout, spent on calls
between the parts and on the functions in their lists. The file's own code
is only 4 to 8 % of a bot's run; path-finding and the movement code beside
it are the most of the rest.

**What pays for it.** "No slower" was signed, so I looked for the half
percent. Skipping scenery in the tick, 35 of a battle's 47 units, saved
nothing I could read, and is dropped. `distanceField` (`blockedAlly.ts`)
did: it floods the board through maps keyed by text, `"x,y"`, where
`findPath` uses arrays of numbers. Rewritten the same way it takes 13.6 %
off the bench's rollouts, 7 % off whole searching runs (nine, over the
three acts) and 2 % off the arbitrated run timed at 186i, which seldom
calls it. 0 of 35 journals differ, and each run's files are the same.

### The audit (2026-12-28)

At `e596475e`, 2,675 lines, by §186's readers pointed at this file
(`scratch/187/`: `map.mjs`, `parts2.mjs`, `outside.mjs`, `cover.mjs`).
Lines are what would move, before each part's list and half of the save.

| part | lines | names it needs | from |
|---|---|---|---|
| the save's types, and a unit's half of it | about 230 | none, no state | |
| the ledger: damage, healing, the fallen, the bits | 182 | 2 | the world |
| the objectives | 83 | 3 | the world |
| the claims on cells | 55 | 1 | the world |
| the actions: seated, walked through their phases, chosen | 233 | 4, and the world itself | the world, claims |
| spawning, with the queues | 307 | 8 | the world, claims, actions, ledger |
| the camps | 209 | 4 | the world, spawning |
| pressing on | 82 | 6 | the world, objectives, camps |
| strikes: damage, the dodge, the steal | 138 | 7 | the world, ledger, camps, pressing on |
| statuses, auras and tiles | 223 | 7 | the world, strikes, ledger |
| forced moves | 84 | 12 | the world and four parts |

- *No cycle:* each part needs only parts above it, if the commands stay on
  `World` as they did on `Run`.
- *What stays:* the constructor, the units and how one leaves, the
  commands, the tick, the battle's end, the save. With the names others
  call as one-line calls, I expect 1,050 to 1,250 lines.
- *What the proofs run:* of 608 statement lines, 566 by the journals or
  the fuzz diff, 93 % (88 % for what left `Run.ts`), 37 by the tests alone
  and 5 by nothing. Four of the five are throws, which get tests before
  their step; the last is a phase cue for an action of no length, which no
  shipped action has.
- *Who else touches it:* one test reads a private field, the bus, which
  stays, so no test file should change.
- *Names:* `Camps.test.ts` and `PressOn.test.ts` would be the same files as
  `camps.test.ts` and `pressOn.test.ts` on Windows, so the parts go in a
  folder, `src/sim/world/`.

### The cut, signed (2026-12-28)

Each step is one commit, proven as §186's were: the 35 journals, the two
fuzz shapes, a plant in each moved method, `World.test.ts` untouched, and
the bench. No bump, no stream; the smoke fires on every step.

- **187a — the distance field in numbers** (`none`): the rewrite above,
  with a test that floods random boards a second way.
- **187b — the save's types, and the tick in named steps** (`none`).
- **187c — the ledger and the objectives** (`none`).
- **187d — the claims and the actions** (`none`).
- **187e — spawning** (`none`).
- **187f — the camps and pressing on** (`none`).
- **187g — strikes and statuses** (`none`).
- **187h — forced moves** (`none`).
- **187i — the finished file** (`stop`): `World.ts` read top to bottom, the
  sizes before and after, the bench over 16 processes.

**Leans put with it.** (1) The bar: 187a first, then the split at most 1 %
slower than the code after 187a, so the gain can't hide the cost; the phase
as a whole ends faster than it began. (2) The actions' part holds the World
whole, the one part that does, because a behaviour and an action each take
a World by their own interface. (3) The parts in `src/sim/world/`. (4) The
names: `Ledger`, `Objectives`, `Claims`, `ActionRunner`, `Spawns`, `Camps`,
`PressOn`, `Strikes`, `Statuses`, `ForcedMoves`.

**Signed** 2026-12-28, the cut, its reads and the four calls as leaned, and
with them the two left from §186: `RunMap.ts` stays whole at 633 lines, and
`World.ts` takes `Run.ts`'s shape.

### 187a — the distance field in numbers (2026-12-28)

`distanceField` (`blockedAlly.ts`) returns an `Int32Array` over
`cellIndex`, with the scenery as a mask beside it. New tests: 60 random
boards, none square, each against a second flood of the test's own, and the
unit behind a boxed ally, which boxes nobody in.

Proofs: 0 of 35 journals differ, the two fuzz shapes give the same six
files. Of 14 plants 11 are caught, and the other three change nothing: a
cell no route reaches reads -1, and the lines they touch only say so
sooner. The bench, 8 processes: 0.862 (0.858 to 0.875) of the time before.
From here the split's bar is measured against this commit.

### 187b — the save's types, and the tick in named steps (2026-12-28)

`world/WorldSnapshot.ts` (252 lines) holds the save's shape, its version
and a unit's half of it both ways. `tick` keeps the order of a tick; what
each unit does in it is in `expireStatuses`, `walkAction` and `startBest`.
`World.ts` 2,675 → 2,482.

Two tests: a unit with every field away from its default comes back whole,
and a save is not changed by a merge after it.

Proofs: 0 of 35 journals differ, the two shapes the same six files. Of 37
plants 33 are caught by the tests and one by the journals alone (a held
unit stays busy that tick: 11 of 35). One changes nothing (a phase list is
never written). Two pass everything and want tests when their code moves:
the first of two equal proposals wins (187d), and a plain stat effect runs
out silently (187g).

### 187c — the ledger and the objectives (2026-12-28)

`world/Ledger.ts` (243 lines) and `world/Objectives.ts` (126). `World.ts`
2,482 → 2,249. The battle's XP is worked out in the ledger, and the three
places that ordered a team now call one method.

Tests of each part on its own, over a list of two or four names: the first
time the World's books could be tested without a battle.

Proofs: 0 of 35 journals differ, the two shapes the same six files. Of 47
plants 46 are caught, 15 of them by the new tests alone, which no test
caught before. The last changes nothing: the payload's copy of the fallen
is taken as the battle ends. The bench against 187a's commit, 8 processes:
0.993 (0.970 to 1.020).

### 187d — the claims and the actions (2026-12-28)

`world/Claims.ts` (85 lines) and `world/ActionRunner.ts` (305), the one part
that holds the World whole. `World.ts` 2,249 → 1,991. A unit leaving the
grid tells the actions, which settle its swap and its reservation.
`Uses.ts`, the type a part's list names another part with, went from `run/`
to `core/`, since the World's parts use it too.

New tests of the best proposal, the cooldown's own key, an action of no
length, a phase's target, and the reserved partners, the throw on a broken
index among them. 187b's open plant, the first of two equal proposals, is
caught here.

Proofs: 0 of 35 journals differ, the two shapes the same six files. 38 of
39 plants caught; the last drops a claim's plane, of which there is one.
The bench against 187a's commit, 24 processes in two runs: 1.009 (0.965 to
1.044), under the bar of 1.01 with nothing to spare. The two runs alone read
1.013 and 1.005, so it is watched at every step.

Seen and left: a boss that waits in the spawn queue joins without its flag.
Nothing in the shipped game makes a wave long enough; in TODO.

### 187e — spawning (2026-12-28)

`world/Spawns.ts` (395 lines): the unit ids, the queues, the regions, and
every way a unit joins, with their half of the save. `World.ts` 1,991 →
1,675. The two teams in a fixed order had two lists, the World's and the
objectives'; `objective.ts` now holds the one. The battle's end asked twice
whether nobody is left, and asks once.

New tests: the queue seated past a claimed tile, what a queued unit brings
with it, a team with nobody on the board, scenery no def names (a throw
nothing reached), the numbering across a load.

Proofs: 0 of 35 journals differ, the two shapes the same six files, 39 of
39 plants caught, nine of them by the new tests alone. The bench against
187a's commit, 16 processes: 1.004 (0.999 to 1.015).

**187c's commit, as first made, didn't typecheck alone.** The pre-commit hook tests a copy
of the staged files only when the tree holds something the commit doesn't.
At 187a, 187b and 187c the tree was clean, so it read the tree itself while
I went on editing it, and my rename of `Uses.ts` for 187d landed in 187c's
commit. Run again whole, each at its own commit in a worktree: 187a and
187b pass everything; 187c failed its typecheck and one docs test, both on
that rename, and passed its other 4,586 tests and the smoke. 187d, whose
hook ran on a still tree, put it right. The commits were local, and were
rebuilt before the push (the close, below).

### 187f — the camps and pressing on (2026-12-28)

`world/Camps.ts` (323 lines): the camps on the board and their stream,
members dripping in, whom a camp has turned on, who cleared it.
`world/PressOn.ts` (139): the offer to press on, the press, and when a won
turn runs on. `World.ts` 1,675 → 1,414.

New tests take each part alone, on a board of stand-in answers: where a
member may drip in, a save's order and copies, which acts keep a press
going, whom the squad is sent at. No shipped camp member is bigger than a
tile, so the scatter of a bigger body is tested on a bandit grown for the
test.

Proofs: 0 of 35 journals differ, the two shapes the same six files, 59 of
59 plants caught: 38 by a test that was there, 15 by the new ones alone,
and 6 by a battle that never ends (stopped after a minute, where the
control passes on the same files). The bench against 187a's commit, 16
processes: 1.000 (0.994 to 1.009).

### 187g — strikes and statuses (2026-12-28)

`world/Strikes.ts` (182 lines): what a blow does, from the dodge to the one
place HP falls and what it wakes. `world/Statuses.ts` (305): how a status
comes and goes, and what a tile or an aura sustains. Neither keeps state.
`World.ts` 1,414 → 1,066.

New tests: who is credited with a camp and whom it turns on, what a unit's
def keeps off it, the way off for a plain stat effect (187b's open plant),
and the periodic, tile and aura passes leaving the fallen alone.

Proofs: 0 of 35 journals differ, the two shapes the same six files, 55 of
55 plants caught, 12 of them by the new tests. The bench against 187a's
commit, 16 processes: 1.008 (1.001 to 1.018), under the bar, but copying a
World costs 10 % more than it did. Why is the next entry's.

### 187g-post — one clock, shared (2026-12-28)

The World answered each part's list with `tickCount` as a getter written in
an object literal. V8 leaves an object made that way in its slow form, once
a second World makes one: checked with `%HasFastProperties`, false for every
such list and true for one of plain fields. A read cost about 14 ns against
1, and the tick reads it for every unit. The World now holds its tick in an
object, `clock`, and gives the parts that.

Proofs: 0 of 35 journals differ, the two shapes the same six files. The
bench against 187a's commit, 16 processes: 0.998 (0.990 to 1.009), where
187g read 1.008; a World's copy costs 7 % more than at 187a, where it read
10. `Run.ts` answers its parts with such getters too, and no battle's tick
reads them, so it stays as it is.

### 187h — forced moves (2026-12-28)

`world/ForcedMoves.ts` (149 lines): a push or a pull, from the throw to the
landing. A swap cut short was told in two places, by a push and by a unit
leaving the grid; `ActionRunner.tellSwapAbort` tells it for both.
`World.ts` 1,066 → 1,003, and nothing is left in it to move.

New tests: a push tells of a step or a swap only before its flip, and a
fall takes all a unit has whatever its defense, credited to nobody once the
pusher is gone.

Proofs: 0 of 35 journals differ, the two shapes the same six files, 25 of
26 plants caught, 8 of them by the new tests or `SwapAction.test.ts`. The
last drops a clear before a seat that clears by itself, so it changes
nothing. The bench against 187a's commit, 16 processes: 1.004 with a wide
spread (0.983 to 1.028); 187i runs it again.

### 187i — the finished file (2026-12-28, read 2026-12-29)

**The sizes.** `World.ts` 2,675 → 1,019 lines, under the 1,300 to 1,400 the
split was guided by and the 1,050 I expected at least. The battle itself is
the first 702; the last 317 are each part's list and its one-line names.
Beside it in `world/`, by size: `Spawns` 395,
`Camps` 323, `ActionRunner` 309, `Statuses` 305, `Ledger` 243,
`WorldSnapshot` 213, `Strikes` 182, `ForcedMoves` 149, `PressOn` 139,
`Objectives` 121, `Claims` 85. None is near 600.

**The order.** What a battle is made of and its constructor, then the clock
and the bus, the tick, the commands, the units and their deaths, the
triggers and the daemons' rules, the end, the save, and the parts. Comments
that the moves or older changes had left false are put right, here and in
ARCHITECTURE, whose entry for the file kept a history of save versions
instead of what the file does.

**The proofs over the finished file.** 0 of 35 journals differ, the two
shapes the same six files. The bench, 16 processes a run: against 187a's
commit 0.995 (0.989 to 1.002) and 0.999 (0.991 to 1.004), so the split costs
nothing that can be read; against `e596475e`, where the phase began, 0.864
(0.855 to 0.873). `World.test.ts` is untouched, and names nothing that
moved. Over the eight moves and 187a, 316 breaks planted: every one was
caught or shown to change nothing.

**Seen and left:** a boss that waits in the spawn queue joins without its
flag (187d, in TODO).

**The hand-off after 187i.** Open: the read of `World.ts`, and one call,
187c's commit, which doesn't typecheck alone (187e). `scratch/187/` holds
the proofs: `prove.sh`, `bench.sh`, `plants.mjs` with a list per step. The
worktrees they use, `../asciibattler-wt/` (`base`, `cand`, `p0` to `p3`,
`v`), stay until the read is signed; their `node_modules` are junctions, to
be unlinked with `rmdir` before a worktree is removed.

### Read (2026-12-29)

The user: "I like those reads; everything looks good! Since nothing is
pushed, rewriting sounds fine".

### The close of §187 (2026-12-29)

**187c's commit, rebuilt.** The commits from 187c on were made again before
the push, with `Uses.ts` back in `src/run/` at 187c and its move in 187d,
beside the imports that follow it. The other seven hold the same files as
before, the last of them the same as the tree the user read, and every
message, author and date is kept. Each of the eight typechecks at its own
commit, where the old 187c fails with 18 errors; the new 187c passes the
whole suite (4,587), the smoke (592) and the parity test.

**The exit.** `World.ts` is 1,019 lines against a guide of 1,300 to 1,400,
and its largest part is 395 against about 600. The split costs nothing that
can be read, under a bar of 1 %, and the search bot's rollouts end the phase
about 14 % faster than they began it. Predicted and met: no bump, no stream,
the smoke on every step, `World.test.ts` untouched.

**The friction read.** Four lines filed, three slips and a papercut; no
`distress`.

- *The hook reads the tree, not the commit* (the 187c slip). It has met
  this repo four times: 118a and 137c, a commit held up by what was
  unstaged; 121b, a commit that couldn't build and passed; and here. The
  copy it makes since 137d closes it only when something is unstaged or
  untracked at the start. It recurred and it cost something, so it goes to
  the user as a candidate, in two halves: the hook always makes its copy,
  which costs about 4.5 seconds a commit, measured here; and it refuses the
  commit if what is staged changed while it ran, since git reads the staged
  files again after the hook, which is how 187c's stray move got in.
- *A figure from the wrong runs:* the bench's battles come from the
  searching bot alone, and a progress note said "a rollout" of them. Whole
  runs were timed before the cut, and nothing written rested on it. Left.
- *The planter had no time limit:* fixed in the tool (`LIMIT`,
  `scratch/187/plants.mjs`).
- *The step-code guard reads "V8" as a step code* (the papercut): left. A
  name of that shape has met the guard twice (a file's name at 124j-post2),
  a hook run each, and other words cost nothing.
