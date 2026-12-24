# WORKLOG — Round 15 (The split)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 14's phases are
[archive/worklog-phase-174.md](archive/worklog-phase-174.md) (the
kickoff, §173, and the design, §174) to
[archive/worklog-phase-181.md](archive/worklog-phase-181.md) (the close,
with Round 14's exit read and Round 15's charter against the code at
181a).

## Before the kickoff: the Opus 5.6 review (2026-12-23)

Asked for by the user before Round 15 starts, as the Cursor's model line
provides. Session 7ec80b06 is the first here on `claude-opus-5-6`: every
retained transcript from 2026-09-22 to 2026-12-18 answered on
`claude-opus-5-5` (`scratch/model56/models.mjs`, by the model id on each
message).

**Read against.** The vendor's pages for Opus 5.6 ("Prompting Claude Opus
5.6", "What's new"), the Opus 5.5 prompting page, the general prompting
guide's section list and agentic parts, Claude Code's memory-file page, and
the `claude-api` skill's prompt audit and migration guide. Read here:
AGENTS.md, CLAUDE.md, ROUND-RULES.md, the Cursor, the eight `process/` docs
(the end of the browser recipes left out), the context meter's README and
the 18 memories.

**The answer.** The guidance is to keep the prompts that work on Opus 5.5
and change one only where a described behaviour shows. AGENTS.md needs no
change for the model. The pattern search (capitals for emphasis, "think
step by step", "double-check", blanket style rules, delegation by default,
invented limits) found one line in AGENTS.md, "if practicable", which is
inside the filing text that S4 keeps verbatim.

**Found, and put to the user:**

- **P1, the backslash guard refuses commands for a fault that is gone.**
  On Claude Code 2.1.355 the Bash tool passes a run of backslashes whole:
  runs of 2, 3, 4 and 8 in single quotes counted by `wc -c` at their full
  length, and runs of 2, 3 and 4 in a quoted heredoc read whole by `od`,
  while the mod's own note on the same command said they had been halved.
  The halving was last measured on 2.1.309, so the version that dropped it
  is not known. The guard has refused 67 commands in 33 sessions since
  2026-10-30 (`scratch/model56/guards.mjs`). Put: retire it, with its model,
  its test, the backticks guard's "as halved" branch and the doc text, and
  keep one line on how to measure it again. The stdin guard stays: a
  command holding a heredoc still has a pipe for stdin, where a plain one
  has `/dev/null`. The backticks guard stays, since what it refuses is
  bash's own rule.
- **P2, a reminder that comes with this model.** After a slow command the
  harness now says to split slow work and run the parts at the same time:
  21 in this session by 18:10Z, none in any retained session before it
  (`scratch/model56/reminders.mjs`). It pushes against the 12-process cap,
  which sessions broke twice in Round 14 (179, 180h) without it. It has
  cost nothing yet. Put: merge it into CLAUDE.md's silent-turn line, the
  cap named beside it.
- **P3, memories that undo signed decisions.** An import on 2026-12-23
  saved the notes archived on 2026-09-23 "for reference only" as live
  memories. Three things that review dropped are in them again: raise a
  hand-off earlier than feels necessary (S2), a context check-in after each
  step (dropped at its close-out) and confirm an edit landed before
  stacking (S1). A fourth names the phase driver's docs, which are gone
  from the repo. The rules in the rest have homes here. Put: remove the 14,
  keep the four that hold pointers and machine-local facts.

**Signed and done (2026-12-23).** The user signed all three. P1 and P2 are
`33589699`: the stdin and backticks guards stay, and the edited mod
type-checks against 2.1.355's declarations, a planted error caught as the
control. P3: the 14 memories are removed and the listing read back shows the
four kept. Of the transcripts retained here only this session was shown the
archived ones, from 16:22Z, and it read five of them at its start. No copy
of them was found in the local memory folders.

**Fixed with the record (`27127931`).** `process/session-end.md` said the session id is
the scratchpad directory's name; here that folder has a number of its own.
`$CLAUDE_CODE_SESSION_ID` still holds the id and `$CLAUDE_SESSION_ID` is
still empty. Also read true at 2.1.355: Node 26.12 and npm 11.20, the CLI
off PATH and under `claude-code\<version>\<build>\`, the silent-turn
reminder (7 this session).

**Left, with the reason:**

- The vendor's sample lines for Opus 5.6 (fewer check-ins, the plan first,
  focused research, strict word limits, worked calculations). The page says
  they are for applications that call the API and not for Claude Code, and
  one session is no record of any of those behaviours here.
- AGENTS.md's length: 263 lines against a target of under 200. S6 capped it
  by characters with that target known, and the start-of-session reading is
  19,023 characters of its 25,000.
- The trial history in planning.md's "Reads: the terms". It is dated, and it
  loads only on a trigger.
- Not checked: the subagent facts in `process/shell-and-windows.md` (a check
  costs an agent) and whether a stdin read after a heredoc still hangs.

**For Round 15's close.** The round is the first on this model, so its
friction read can look for what the vendor says differs from Opus 5.5:
stopping to check in over minor side effects, taking another agent's
warning as a rule, starting before saying the plan, reading more than the
task needs, and writing too tersely.

## Phase 182 — the kickoff

The kickoff's inputs, by pointer: the charter, META-ROADMAP §"Round 15 —
The split", signed as amended at 181a; its premises at HEAD,
`archive/worklog-phase-181.md`, 181a; TODO's Round 15 section, with the
three checks placed before the split and the rows due before the round's
first box launch and its first board; `process/planning.md` "Phase
kickoff" and "The artifacts" (the spec first).

### The spec proposed, and its premises at HEAD (2026-12-23)

Read at `3a1f410f`. `git diff --stat ccfbd84a..HEAD -- src config tools
tests scripts` lists 16 files, all under `tests/`, so 181a's read of the
code stands. The spec is [round-15-spec.md](round-15-spec.md), proposed.

**The instruments.** `scratch/182/coupling.ts` is 123n's counter
(`scratch/123n/coupling.ts`) taught to read either class; `mk.mjs`
beside it makes the change. Run as 123n ran it, it refused HEAD's
`Run.ts`, naming five methods added since, which now form a group of
their own (the run's script) but for `stockPort`, the port's. The groups
for `World` are this session's, by reading the member names and the
fields' comments, not every body. Known answers: 123n's fixture and two
`Run` methods, and for `World` `queueLength` and `releaseClaim`. The
control, `PLANT=1`, drops element access and fails on the fixture. A write
through a local alias is not seen, so write counts are floors. The core
and the save are left out as readers and writers, as in 123n's second
view. `lines.mjs` gives the spans and the lines with code.

**`Run`** (class lines in functions, by group): the turn 476, events 319,
the encounter's start 215, packets 184, the port 181, grants 159, the
economy 157, the encounter's end 157, rest 128, the roster 127, the map
112, rewards 103, the deck 76, the script 60: 2,454, with the core and the
save beside them. 61 fields: 18 written by no group, 20 by one, 23 by two
or more.

- *The events* alone reference `eventStep`, `activeEvent`, `eventFlags`,
  `eventCatalog` and `rootStampedByDial`. The charter's sixth,
  `forcedEventId`, left at 142c (`f3f17772`). They reference 13 private
  members that are not theirs (123n counted nine); the four since are
  `script`, `scriptAt`, `startAct` and `sectorIndex`.
- *The deck* has no field of its own. The hand is also written by the
  encounter's start, the packets, the grants and the roster; each pile by
  the encounter's start and the roster; the shuffle's counter by the
  encounter's start.
- *What is left if the rest moves:* 4,317, less the types and the config
  checks (389 and 229) and every group but the loop's three (1,606), is
  2,093. Moved fields would lower it and the calls between the parts raise
  it; neither is counted.

**`World`**: spawning 346, the tick 280, statuses 216, camps 201, damage
134, ledgers 130, movement 130, the end 103, actions 73, commands 64,
objectives 64, press on 44. 32 fields: 10 written by no group, 20 by one,
2 by more (`objectives` and `pressOn`). If spawning, statuses, camps,
damage, the ledgers, movement and actions moved with the snapshot's types,
about 1,250 of 2,675 would be left, by the same arithmetic.

**The save's order.** `snapshotHash` (`src/journal/journal.ts`) is a hash
of `JSON.stringify(snapshot)`, so a key that moved within the object would
change every journal's end hash with nothing in play changed.

**What the user said of the balance system** is quoted in the spec from
the transcripts of 2026-12-04, 12-10 and 12-17 (`scratch/182/said.mjs`).
Two later turns call it "a big overhaul" and "the major balancer
overhaul", where the charter caps the rework at a phase or two, so the
spec puts the size as a call (B3). No turn found says what the overhauled
system should do (B1). The search read the user's messages in Round 14's
five sessions and the one after them, for a list of words about balance;
earlier rounds were not searched.

**Left for the cut's audit**, after the spec's sign: a fresh reach record
on `Run.ts` (the one on disk is from 2026-12-05 and the file has changed
since), every method body of `World` read against its group, and where
each of TODO's 17 rows goes.

**Put to the user:** the spec, with tranche 1's calls (A1 to A5, B1 to
B4) and the session's leans.

### The balance system, from scratch (2026-12-23)

The user signed the spec's A on every lean, and on B asked for "a
balancing scheme (or alternatively a few candidates)" with the present one
forgotten (their words are in the spec's Intent). These are the
measurements behind the proposal, all from `scratch/182/` (git-ignored),
at `d491ebc9`, on the PC, 11 processes at most.

**Where the hours go** (`cost.mjs` on `output/board-runs/180i`): 17 rows,
1,640 runs, 95.4 CPU-hours. The eight rows with `--arbitrate` take 83.5
(87 %). The two anchor rows play at 0.19 ms a tick on the PC, and at that
speed the board's 19.95 million played ticks are about 1.1 CPU-hours; the
rest is almost all rollouts (the anchors ran on the PC and the others on
boxes, so the ratio is rough).

**What the bots differ by**, act 1, the 59-regen vector, seeds 1 to 120:

| battle orders | won | s a run |
|---|---|---|
| none | 31 % | 2.4 (PC) |
| the five scripts | 35 % | 3.3 (PC) |
| the searcher (180i) | 65 % | 63.2 (box) |
| the searcher and arbitrated choices (180i) | 79 % | 255.4 (box) |

Known answer: the searcher run on the PC gives 180i's row on 8 of 8 seeds.
The bots differ in level, not in order: the encounters' mean pool cost
under the plain bot against the arbitrated rows correlates at 0.98 over
act 1's 10 encounters and 0.97 over the walk's 30 (n of 10 or more in
both).

**The pilot lab** (`lab.ts`, `lab-read.mjs`): one encounter against one
squad through `runOne`, stopped after the first node, the plain bot, no
starting daemon. 12,600 fights in 799 s.

- *Units.* 6,600 fights with squads drawn evenly from the 23 draftables;
  the pool cost, capped at 40, regressed on the copies of each unit within
  act and encounter. The planted control, 2 off a fight for each healer,
  reads 1.91 of the 1.91 expected. Two halves of the fights agree at 0.91.
  Lowest, in pool saved a copy against the average draftable, each
  ± 0.12: the telekinetic −1.55, the catapult −0.96, the cavalier −0.61.
  Highest: the shaman 0.84, the stormcaller 0.50, the commissar 0.41. The
  telekinetic and the cavalier are TODO's two kit questions; the catapult
  is on no list. Against the prior table's units the rank correlation is
  0.22 over 23: the two ask different things (a swap for an average unit
  here, an addition to a grown deck there), and which is nearer play is
  open.
- *The searching bot on 2,200 of the same fights* (6.5 s a fight against
  0.62): it loses less pool, 11.8 against 15.5; the 30 encounters with 20
  fights or more correlate at 0.99; the units' worth at 0.92, where the
  plain bot against itself on other fights reads 0.90.
- *Daemons*, 450 paired fights each, pool saved an encounter: Mars 2.30,
  Diana 1.81, Leech Jar 1.54, Hecate 1.20, Minerva 1.10, Fortuna 0.74 (SE
  0.15 to 0.26, against about 0.8 unpaired); Mercury 0.25 ± 0.31 and Janus
  0.05 ± 0.34, no effect seen. The pilot's squads have levels within one
  of each other, and the redraw policy throws back low levels, so a redraw
  has little to improve there; with levels three either way, Janus read
  1.08 on Cats (100 fights an arm, no error taken). So the squads have to
  be a real run's.
- *One change tried, on Cats*, an example and not a finding that Cats is
  off its band. With the pool too deep to run out: levels × 0.8 saves 3.6
  ± 0.8 of 37.3; one cat fewer costs 3.1 ± 1.2 more and two fewer 12.1 ±
  2.0 more (120 paired fights). Checked on 60 fights an arm: every arm
  costs 6.4 to 6.7 pool a turn, and fewer cats means fewer kills a turn, so
  7.2 turns against 5.7. Cats' own pool at 22 for 30 takes the cost from
  36.9 to 28.4.
- *A capped pool hides doses:* with the pool at 40, Cats' levels at × 0.9
  and × 0.8 read alike (saves 1.41 and 1.54, 400 fights each). The lab has
  to run with a deep pool.
- *Its level is not a run's.* On 1,200 squads and encounters drawn from
  180i's arbitrated walks, the lab's order matches the walks' (0.96 over
  27) and its cost is about twice theirs. The lab's squads had no items and
  no orders, and each was one turn's hand of about six units, not the
  walk's deck (`rosters.csv` holds hands). How the gap splits is the next
  entry's.

**Not measured:** anything outside a fight (bits, offers, ports, events),
packets, pairs of units, a drafting policy built on the measured worth,
and the plain bot against a person.

**Put to the user:** the spec's B, with the lean on the fight lab as Round
15.5, after the split.

### Why the lab cost twice the morale (2026-12-24)

The user: "battle lab is roughly what I was thinking", then three
questions: why it costs twice the morale, whether it runs at a variety of
roster levels, and how the cheaper whole runs work. Measured at
`9b7e8bd6` on the PC (`capture.ts`, `replay.ts`, `gap-read.mjs` in
`scratch/182/`): the whole deck, the items and the morale were recorded as
each encounter of a real walk opened, and the same encounter was replayed
in the lab with one ingredient added at a time. Lab cost over the walk's
own, with a bootstrap 95 % range:

| the lab is given | the plain bot's walks (60 seeds, 609 fights) | the arbitrated bot's (16 seeds, 271 fights) |
|---|---|---|
| one hand as the deck, no items | 1.54 | 2.28 |
| the whole deck, no items | 1.51 | 2.25 |
| the deck and its items | 1.11 | 1.43 |
| the same, entered at the walk's morale | 1.04 (0.97 to 1.10) | 1.36 |
| the deck, its items and the searching bot | | 1.00 (0.88 to 1.14) |
| the same, entered at the walk's morale | | 0.97 (0.85 to 1.09) |

- The gap was the items (about two thirds of it) and the battle orders
  (the rest). The hand taken for a deck was a mistake in the pilot, and it
  moved the cost by almost nothing. The arm with items also fires packets
  by the walks' own policy.
- So a lab given a run's real state costs what the run did, and the bands
  need no new anchor. The spec said they did.
- *Checks.* The 16 arbitrated seeds replay 180i's `fights.csv` rows
  exactly; every recorded encounter matches its row by act, hop and id.
- *Levels.* A deck's mean level in the plain walks runs from 5.0 (median,
  act 1's first hops) to 11.8 (act 3's last). Late decks spread widely,
  their lowest unit near 7 and their highest near 17. The pilot's random
  squads sat within one level of 6.5, 9.7 and 11.8 by act.
- *Today's isolation reads* start at level 5 unless given
  `--roster=sampled` (87c), which draws a recorded roster by act and hop.
  87d2 found the level 5 shape understating the Bandit King 3.2 times
  (1.86 against 5.97). The sampled rows are hands, so the deck is about six
  units, and the run has none of the items a walk would have by then.
- *Cheap squads against dear ones* (`squads.mjs`): the plain bot's walks
  reach act 3 with 21.1 units at level 11.3 and 6.1 daemons, the
  arbitrated bot's with 22.4 at 11.5 and 5.4. The lab prices 22 encounters
  alike on both sets of squads (r 0.97; mean cost 9.12 and 8.47).
- *What the cheap walks are:* today's harness with no searching of orders
  and no lookahead. The 92c2 vector picks the path, the drafts and the
  port buys, and event choices are drawn at random. They win 23 % of
  walks, so few reach act 3 (101 of the 609 fights).

### A better player for the final runs (2026-12-24)

The user, on the final whole runs: "do we actually want the order
searching bot + portfolio search for micro, or do you think it'd be
worthwhile to do a research "phase" where you try to hillclimb looking for
better techniques?", so that 500 seeds give "a really accurate win rate";
"I'm inclined to slot that in, but let me know if you have pushback".

One untuned round of variants at `b4688ff0`, on the 271 recorded fights
of the arbitrated bot's 16 walks (`replay2.ts`, `try-read.mjs`), paired by
fight, the pool full at 40:

| the bot | morale a fight | against the shipped searcher (± 1 SE) |
|---|---|---|
| no orders | 8.35 | +2.54 ± 0.31 |
| the shipped searcher (five scripts nominate) | 5.81 | |
| scored by morale lost, not health | 5.90 | +0.08 ± 0.14 |
| the five scripts, hold, and a focus on each enemy (up to ten) | 3.76 | −2.06 ± 0.23 |
| both | 3.96 | −1.86 ± 0.25 |

- *Control:* the copy of the search loop the scoring variant runs on,
  with the shipped scoring, gave the shipped bot's charges turn by turn on
  7 of 7 fights.
- So the searcher has a lot of room, and it comes from more options to
  weigh, as at §57g.4. The scoring guess was wrong.
- *Its price.* 26 s a fight, against 4.5 for the scoring variant, which
  weighs the shipped options. At 17 fights a walk that is about 7 minutes a
  run, so 500 runs take 5 to 6 hours on 11 processes, against about one
  for the shipped searcher.
- *The choices between fights matter as much.* In 180i's searcher walks
  the same battle bot won 25 of 40 on the deploy vector and 3 of 40 on the
  regen vector. Playing the future out before each choice took them to 26
  and 10.
- *500 seeds* put a win rate near 70 % within 4 points (95 %), against 8
  at 120.
- *Not measured:* any variant's win rate over whole runs, and any of them
  against a person. The one comparison on record, a person near 80 % with
  the bot at 60 (§57h), is July's.

### The spec signed whole (2026-12-24)

The user, on B: "Yes, sorry, I was including experimenting on the
run-level strategy too! 😅 I like this; we can slot it all in after the
battle lab.  (We might also investigate non-portfolio/lookahead
mechanisms?)  And to be clear, 500 was just an arbitrary number I picked.
We can refine the scope and details after the battle lab is operational. I
don't know if any of that changes your proposal, but otherwise, signing
it!"

- Round 15.5, the fight lab, is in META-ROADMAP after Round 15, whose
  entry is amended: the rework is out of it, and the audit signed at §173
  is replaced by the lab's own proof (spec B4), so nothing in this round
  reads the old boards.
- The user's additions widen the research phase (its item 7) and leave its
  numbers to its kickoff. Nothing else in B moves.

### The audit finished (2026-12-24)

Read at `2f275632`; no file under `src` has changed since `3a1f410f`. The
scripts are in `scratch/182/`: `reach-groups.mjs`, `facade.mjs`,
`left.mjs`, `fields-out.mjs`.

**What the proofs run.** A fresh reach record of the corpus, the fuzz
diff, the chaos seeds and `npm test`; statement lines inside each class,
by the method groups of the first read. A byte proof is the corpus or the
fuzz diff.

| | lines | a byte proof | the tests alone | nothing |
|---|---|---|---|---|
| `Run` | 1,052 | 83 % | 142 | 34 |
| its save and load | 143 | 68 % | 44 | 2 |
| its events | 133 | 68 % | 26 | 16 |
| its packets | 58 | 72 % | 16 | 0 |
| `World` | 608 | 93 % | 37 | 5 |

- *The events are where the proof is thinnest, and they move first.* Of
  the 42 lines no byte proof runs, 25 belong to three effects
  (`removePacket`, `removeDaemon`, `removeUnit`) and nine conditions no
  shipped event uses, so no journal can reach them. The 16 run by nothing
  are seven conditions, the two readers the event screen calls
  (`activeEventPages`, `activeEventName`) and three throws. So the trial
  gets a step before it that tests them on today's code.
- *Old records mislead.* With the records of October still on disk,
  `oracle reach` gave `Run.ts` 2,914 lines and "any 84 %", summed over
  three versions of the file. That is TODO's row on undated records.

**The save.** `Run.fromJSON` builds with `Object.create(Run.prototype)`, so
the constructor doesn't run and a part has to be made in both places.
`World.toJSON` still drops a queued unit's effects (TODO, Round 18); the
split keeps that as it is.

**What stays on the class.** Files outside `Run.ts` call 29 of the methods
that would move, and outside `World.ts` 43. All 38 of `Run`'s public
fields are read by a test and seven are set by one (`pauseAtTurnGates`
aside), so a field that moves needs a getter and seldom a setter. Tests
reach past `private` in four places: `deploymentCounts` and
`difficultyMultipliers` on `Run` (the second in two files), `bus` on
`World`.

**What a part needs back.** The events own five fields and use 13 of the
run's fields and 16 of its methods, 29 names, though they are the most
separable group. The deck writes four fields that other groups write too.

**`World`'s bodies, read whole.** Three members sit in the wrong group of
the first count: `holdsForCamps` is the press on, not the camps;
`reapUnit` and `removeUnit` are the death path, not spawning. `tick` is
252 lines, the longest method in either file. The bots clone a battle for
every rollout, so a part's own state must copy as cheaply as today's.

**`sameSide` and the split.** One of its uses is in `World.ts`
(`recordDamage`), after a line that has already dropped scenery, so the
scenery proof matters more to the rounds after this one than to the
split. It stays where it was placed.

**The watch on TypeScript 7**, due at a round's first phase:
typescript-eslint 8.77.0 still takes TypeScript below 6.1, so it holds.

**The smoke's record is short of one test.** Under the coverage tool, with
a commit's checks beside it, `harnessDaemonStats.test.ts` ran 300 s
against its limit of 150 and failed; the other 591 passed. Alone and
without the tool it passes in 91 s, so it was time, not behaviour. The
table above doesn't use the smoke. At 91 s it is close enough to its limit
to fail a commit's hook on a busy machine; 183c, which works on the
records, sets it a limit that fits.

### The cut, put to the user (2026-12-24)

- **§183 — before the split.** *183a* (`none`): a journal with scenery
  beside a camp member; the `sameSide` plant, which moves 0 of 34 today,
  must move it. *183b* (`none`): tests of the event lines nothing runs, on
  today's code. *183c* (`none`): `oracle reach` dates its records and
  leaves out one older than the file it is asked about. *183d* (`none`):
  after each test file the catalogs are compared with how it found them;
  179h's fixture is the plant. *183e* (`none`): why the rollouts got
  slower between §171 and §180, by a bisect on the PC; a fix only if no
  byte changes. The smoke fires on 183a, 183b and 183e.
- **§184 — the layout editor.** *184a* (`batch`): symmetry, painting and
  erasing: left-right, top-bottom, both, a half turn, and a quarter turn
  on a square board. *184b* (`batch`): a brush 1 to 5 tiles wide for
  terrain, walls and half cover. No `config/` change.
- **§185 — the trial.** *185a* (`stop`): the event phase in a file and an
  object of its own, holding its five fields, with one list of what it
  needs from the run. Proof: the journals, the fuzz diff, the suite with
  `Run.test.ts` untouched, and a plant in each moved method. No bump, no
  stream; the smoke fires. The same stop shows the deck's shape on paper,
  since the deck is the harder case.
- **§186 — `Run.ts`**, if the trial is kept; cut at its kickoff. Foreseen:
  the types and the config checks (618 lines, no state); the deck and the
  roster; packets, grants, bits and health; the port, rest, rewards and
  the map. Each step `none`, the finished file a `stop`.
- **§187 — `World.ts`**, cut at its kickoff. Foreseen: the paired bench
  and its bar first; then the snapshot's types, the ledgers, the camps
  with the press on, spawning, statuses, damage, claims and forced moves,
  action seating; and `tick` in named steps. Each step `none`, the
  finished file with the bench a `stop`.
- **§188 — the close.** The exit by clause, Round 15.5's charter against
  the code, the process read, the archive. No upload.

**The leans put with it.** (1) The public names stay on `Run` and `World`
as one-line calls, so no test, screen or bot moves with the code it
checks; by the first count's arithmetic that leaves `Run.ts` near 2,200
lines and `World.ts` near 1,400. (2) The census's leads, and those of
§123's outside the files the split opens, become watches, each waiting for
the next change that opens its file. (3) To Round 15.5: the seed rescan,
the `hcloud` guard, `fights.csv`'s outcome, the `--report` guard, a box's
pace, the fire channel, and the telekinetic and the cavalier. (4) In the
editor, a mirrored spawn tile goes to the other side's region. 151f, the
units' lines, lands when the user writes them.

### The cut signed (2026-12-24)

The user: "Fully signed, Claude! 😁" So §183 to §188 are in ROADMAP with
their reads, the four leans above hold, and with them the fifth the
message listed on its own: a fix for the slower rollouts ships in this
round only if it changes no result. TODO's rows are placed by it: a
section for Round 15.5, and two rows made watches. The stretch it opens
runs through §183 and §184 to 185a's stop.

## Phase 183 — before the split

### 183a — scenery beside a camp member (2026-12-24)

- *Why no run saw it.* `sameSide`'s second clause is read at a dozen
  sites, and shipped content can show the answer at one. No camp ships a
  chain or a healer that walks. The warlock's hex reaches only what
  confusion can hold, which scenery isn't. The ice mages stand on boards
  without rubble. A wall has no target, so the yields skip it. What is left
  is the panic flee's swap. So neither the 56 runs on the seven layouts with
  a camp beside scenery nor 56 more on the labyrinth and the icebergs moved
  under the plant.
- *The journal.* With banshees on the roster, 3 of 60 runs moved. The row
  is the chaos driver's seed 3 on the rubble quarry. Its test counts the
  swaps between a camp member and scenery, so a content change that stops
  them says so.
- *Proof.* With `sameSide` as plain equality, 1 of 35 journals differs, the
  new one (battles 2 to 8); on the clean tree 0 of 35, the 34 older
  journals and their baseline lines untouched.
- *A bug, not fixed here.* What the journal records is a wall trading places
  with a rat. 174a listed it as an oddity to report once a run reached it.
  A fix changes play, which this round doesn't; it is in TODO's "Not yet
  placed" for the user to place.
- `scratch/183/`: `survey.ts` and `plant-run.sh` (candidates recorded here,
  replayed under a plant in a pinned worktree), `flee-wall.ts`,
  `add-row.ts` (records the rows with no stored journal and leaves the
  rest alone, which `--record` does not).

### 183b — the event lines nothing runs (2026-12-24)

`src/run/eventReads.test.ts`, 13 tests: each condition kind at the value
where its answer turns, the event screen's two readers, and the three
throws. A file of its own, since `Run.test.ts` is the trial's untouched
proof. Control: 17 plants in `Run.ts`, one a line, each caught, and none
planted passes (`scratch/183/plants-b.mjs`). My first version switched off
the event node's fight roll with a rule in the wrong shape and passed by
seed 1's luck; it is the shape `Run.test.ts` uses now.

### 183c — dated coverage records (2026-12-24)

`oracle reach` shows when each record was taken, dated by its run's start,
and leaves out of it every file written since (`current`,
`tests/oracle/reach.ts`). A folder's share is of the lines a record still
holds, since a dropped file would otherwise count as unreached. Control:
the records of October to 5 December that gave the audit its false "any
84 %" of `Run.ts` are each refused by date, exit 2; today's five answer as
before. It goes by the file's date, so a checkout that rewrites a file with
the same text also drops it, which costs a recording and not an answer.

The slow smoke test (`harnessDaemonStats.test.ts`) plays three runs a
daemon, so it has grown with the catalog. Its limit is 600 s, from 150,
against 91 s alone and 300 at the audit.

### 183d — the catalogs left as found (2026-12-24)

A setup file takes the text of every catalog `src/config` exports before
each test file and compares it after the file's own hooks. Left out: the
schemas, and the prose tables only the i18n scripts read. Plant: 179h's
fixture with its restore taken out fails `camps.test.ts` by name, with the
value's before and after, and the file run after it in the same worker
passes. Clean, every file of the smoke passes with the check on, and so does `npm test` (the commit's hook), so no test leaves a catalog changed today. What it can't see: a value a config module keeps
private, and state outside `src/config`.

### 183e — the slower rollouts (2026-12-24)

The game's content costs more, and the code doesn't: the same fights take
the same time on both commits, and §180's code with §171's camps and boards
back is within chance of §171's cost (BALANCE, 2026-12-24, has the numbers).
So there is nothing to fix here and no row for Round 15.5; that round's
budget takes the new cost as it is. TODO's lead was the choke read and its
memo; both are the same code at the same cost, and a larger board is the
likely reason they rose in the profile, which I didn't profile again.

No bisect over the 150 commits was needed: putting the old content into the
new code answered it in one run of three minutes. My first timing batch
crashed on every seed and my reader made a table of it anyway; the reader
now refuses a run of under 1,000 ticks.

## Phase 184 — the layout editor

Built while §183's last step waited on its measurements; nothing in it
touches the game.

### 184a — symmetry (2026-12-24, unread)

A Symmetry picker beside the layers: left-right, top-bottom, both, a half
turn, and a quarter turn that a board which isn't square greys out. It
repeats painting and erasing on every layer, rubble blocks included.
`tools/layout-editor/stroke.ts` works out the cells, apart from the page, so
it is tested.

- **A mirrored spawn tile** goes to the region nearest it, which is the
  other side's, except where the active region lies across the mirror line
  and is its own mirror (the bottom band under left-right, on most shipped
  layouts). Going always to "the other region" would have pulled that
  layout's top band down. Checked on every shipped layout whose regions
  mirror each other: each tile goes back to the region it is in.
- **A fast drag** left gaps, since the browser reports a few points of it.
  A stroke now fills the cells between.
- **Rubble** that would overlap its own image isn't placed.
- The README said three layers, four terrain kinds, a cap of 8 spawn tiles
  (it is 10) and that rubble grows down from the cell clicked (it grows up).

Checked in the Browser pane by mouse events: 13 kinds of tile, every
symmetry, a square board and one that isn't, painting and then erasing from
an image, 286 strokes against cells worked out in the check. Not judged: how
it feels to use, and Firefox.

### 184b — brushes 1 to 5 tiles wide (2026-12-24, unread)

A square brush for terrain, walls and half cover, greyed out for the tools
that place one thing at a time. An even width reaches one further right and
up, the way a rubble block grows. Symmetry repeats the whole brush.

Checked the same way: 11 kinds, 5 widths, every symmetry, a drag in the
middle and a click in each corner, painted then erased, 3,300 strokes. With
the expected cells shifted by one, all 1,650 painted strokes are reported,
so the check can fail. One drag by the pane's own pointer, a brush of 3
under a quarter turn, painted four unbroken strokes.
