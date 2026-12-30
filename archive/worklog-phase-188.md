# WORKLOG — Round 15 (The split)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. This round's phases before this one:
[archive/worklog-phase-183.md](archive/worklog-phase-183.md) (the Opus 5.6
review, the kickoff, §182, and §183, before the split),
[archive/worklog-phase-185.md](archive/worklog-phase-185.md) (§184, the
layout editor, and §185, the trial),
[archive/worklog-phase-186.md](archive/worklog-phase-186.md) (§186,
`Run.ts` taken apart) and
[archive/worklog-phase-187.md](archive/worklog-phase-187.md) (§187,
`World.ts` taken apart).

## Phase 188 — the close

### Before the cut: the hook's two changes (2026-12-29)

The candidate from §187's close, signed whole ("yeah, let's do 1 & 2"): the
hook always checks a copy of the staged files, and refuses the commit if
what is staged changed while it ran.

The controls (`scratch/hook/controls.sh`: a throwaway repo, stub checks that
wait two seconds, a clean tree at the start):

| while the checks run | the old hook | the new hook |
|---|---|---|
| a sound commit, the tree broken | refused | committed |
| a broken commit, the tree fixed | committed, broken | refused |
| a move staged | committed with the move | refused, both paths named |
| the same on a commit of docs | committed with the move | refused |

A plain commit, `-am`, `-- <path>` beside a staged file and docs alone all
commit what they should on both, and no copy or list is left behind. My first
run of them kept its log inside the repo, so the tree was never clean and the
old hook made its copy each time; these are from the second, with the log's
name in the file git's `core.excludesFile` points at (`scratch/hook/ignore`).

### Before the cut: the hook's time (2026-12-29)

The user asked when the hook's time crept back up. `scratch/hook/times.sh`
ran its three parts at older commits, one at a time, on this PC today, in
seconds:

| commit | typecheck | suite | smoke | sum |
|---|---|---|---|---|
| `58ae0aa9`, 28 October | 16 | 70 | 114 | 199 |
| `f0a0438a`, Round 12's upload | 16 | 65 | 106 | 187 |
| `0eb9e15f`, Round 13's upload | 13 | 64 | 113 | 191 |
| `fff5ce3f`, Round 14's upload | 18 | 98 | 150 | 265 |
| `5b79b6f8`, today | 18 | 92 | 144 | 254 |
| today without 178k's four boards | 19 | 86 | 112 | 217 |

- *When:* Round 14. In two of the smoke's files the step is at one commit,
  178k (`8bf2870e`, 11 December), which put the tavern, the fountain, the
  ravine and the forest shrine in every pool: `harnessSearcher.test.ts` goes
  from 10.6 to 53.6 s there, and from 69 back to 10.7 with the four taken out
  of today's code.
- *Why,* counted by board (`scratch/hook/count.mjs`, a logger in the
  harness) over the twelve files below, the commit before 178k against today:
  147 s of battle became 404. The ravine is 115 s of it and the tavern 59;
  the fountain and the shrine are 6 together. The labyrinth, in the pool all
  along, went from 9 s to 116, 18 turns of battle to 299: a longer pool deals
  the same seeds other boards, and these tests play a few seeds many times
  (seed 2 once for each of 14 daemons). So it is partly the big boards and
  partly the luck of the deal, which the next layout will turn again.
- *What the commit explains:* about 37 of the 55 seconds since October,
  nearly all of the smoke's 30 among them. The rest is mostly the suite's own
  growth, 3,766 tests to 4,635. (The last row's suite failed 13 tests that
  name those boards, so its 86 is near, not exact.)
- *What would take it back:* those files check the bots' plumbing, not
  boards. With a procedural board forced in ten test files the smoke took
  138 s, since it then waits on `mergeStages.test.ts`; with that and
  `parallelRun.test.ts` too, 115 s. Two of the tests are the only ones that
  hold the searcher and the standard traffic scripts to one result a seed,
  and those bots read terrain, so they stay on an authored board by choice,
  the ravine: 116 s (`scratch/hook/pin.patch`, 15 lines). One run each, all
  592 passing. What it gives up: the rest no longer play the authored
  boards, which they do now by luck. `layout-deadlock.test.ts` plays every
  layout to its end on every code commit.

**Built, at the user's word** ("Absolutely!"). The runs are in one file,
`tests/fuzz/shortRun.ts`, with the reason for them: `SHORT` on procedural
boards and `RAVINE` for the searcher and the traffic scripts. One test the
trial had pinned is left on the open pools: `parallelRun.test.ts`'s
aggregates group by layout, and with one kind of board they would merge a
single row and still pass. The smoke run back to back on the tree before and
after: 115 s and 93 s, the PC quicker than in the table above, and a fifth
off as there. Checked for hollow passes (`scratch/hook/acts.ts`): both bots
change seed 3's run on the ravine, seed 3 still buys at a port, and twelve
seeds leave 20 failure traces to compare, where they left 10.

### The kickoff's audit, and the cut put to the user (2026-12-29)

Read at `cf5c9a8e`. Nothing under `src`, `config`, `public` or `tools` has
changed since 187i, so its proofs stand for this tree.

**The exit, by clause** (META-ROADMAP §"Round 15 — The split"), for 188a to
put with its records:

- *Both files divided, by the guide.* `Run.ts` 4,317 → 1,701 lines (about
  2,000), `World.ts` 2,675 → 1,019 (about 1,300). Of the 22 files taken out
  of them one is over about 600, `RunMap.ts` at 633, left whole with the
  read of 186i. Whether a person can walk through any one part was the
  user's read, at 186i and 187i.
- *The proofs byte-identical with their controls*, and *`World` no slower*:
  186i, 187i and the closes of both.
- *The scope guards.* `git diff 816ff865..HEAD`: `config/` untouched,
  `Run.test.ts` and `World.test.ts` untouched, both save versions as they
  were (53 and 46). Of the harness and the bots outside their tests, three
  files changed in comments only, and the corpus has 183a's journal.
- *§123's leads* in the files the split opened: 185a's lookup, two headers
  put right at 186i, three that change behaviour in TODO's Watches. The rest
  were made a watch at §182, so the row can close.

**Round 15.5's charter against the code.**

- *The pilot still runs, and its fights are the same after the split*
  (`scratch/182/`): 40 of 40 lab fights match the 23 December file in every
  column but the milliseconds, and 11 of 11 replayed walk fights match, with
  one planted difference caught. Its recorder of real decks has lost one
  field, the act, which moved off `Run` in the split; a day's tool, and the
  lab's own will read the parts.
- *Two dials the lab needs don't exist,* a starting morale and a way to
  carry on past a defeat. The spec names the second. The pilot did without
  the first by replaying whole decks at full morale.
- *The user's own runs are easier to get than the charter assumes.* It asks
  whether the bot plays like a person, from exported runs, and none is in
  the repo. The game keeps the newest finished runs, up to about 1 MB of
  them (26 of 40 battles), and the backup in the settings carries them all
  in one file, in `0.7.0` as here. A run replays only on the commit that
  recorded it, so each upload's need a checkout of its tag; the tags are all
  here.
- *Order:* its first step changes play (the panicking camp member), so what
  the lab compares with an old run has to be read off that run at its tag.

**The process read's inputs.** Three lines added to the rule docs since the
last close, the rest being corrections and the backslash rule's removal: the
hook's staging line (AGENTS), the slow-command reminder (CLAUDE.md), and the
pane's stale scratch script (`browser-pane.md`). No round rule was signed.
Thirteen friction lines, ten `slip` and three `papercut`, no `distress`; no
scratchpad entry. The Opus 5.6 review left a list of five habits for this
close to look for (`archive/worklog-phase-183.md`).

**HANDOFF.** Closed rounds stands at 7,669 characters of 8,000, so Round
15's line needs the oldest, Round 6's, folded into the last (predicted).

**The cut, put to the user.**

- **188a — the round read** (`stop`), in one message: the exit by clause,
  each with its record; Round 15.5's charter with what the audit found
  written in; the keep test over the three lines; the friction lines by
  trap, with the five habits, and any candidate; TODO's open rows, each
  closed or given a place.
- **188b — the list built as signed** (`none`): the rule docs, TODO and
  META-ROADMAP; a guard, if one is signed, with its planted failure.
- **188c — the archive and the close** (`stop`): the roadmap, spec, session
  reports, rules, scratchpad and this file archived, fresh ones opened at
  §189 with Round 15.5's charter; HANDOFF's line and Cursor; pushed.

No bump, no stream, no number moved, no box, no upload. The smoke fires on
none, unless 188b builds a guard under a path it watches.

The leans put with it: no playtest of the round, since nothing in play
changed and an eye is no test of that, and the user's backup file asked for
in its place, for the lab; the units' lines, carried from four closes, to
Round 24 (onboarding), sooner if they are written.

### The cut signed (2026-12-29)

Signed: "That looks great!", to the one question of the message, whether the
cut, its reads and both leans were signed. The stretch it opens runs to
188a's stop.

### 188a — the round read (2026-12-29)

**The exit, by clause** (META-ROADMAP §"Round 15 — The split").

| Clause | Holds? | Evidence |
|---|---|---|
| Both files divided until a person can walk through any one part | yes | the user's reads at 186i and 187i. `Run.ts` 4,317 → 1,701 lines (guide 2,000), `World.ts` 2,675 → 1,019 (guide 1,300) |
| No new part over about 600 lines | one is, signed | 22 new files; `RunMap.ts` is 633, left whole at §187's cut. The next is `EventPhase.ts`, 478 |
| The proofs byte-identical, with their controls | yes | each step's, in its entry; and the round end to end, below |
| `World` no slower | yes | 187i: the split costs nothing that can be read, and the searching bot's rollouts end about 14 % faster (187a) |

*End to end* (`scratch/188/`). Each step was proven against the one before
it, so I ran the two ends against each other: Round 14's last commit
(`816ff865`) and this tree, on the same seeds. 36 runs of 11 hops give the
same six files, and a run of the searching bot with its look-ahead the same
four. The control, a blow of exactly 9 made to land as 10 in the old tree,
changes six of six. 0 of 35 journals differ, 34 of them recorded before the
round.

*The scope guards.* `config/` untouched; the harness and the bots changed in
comments only, outside their tests and 183a's added journal; `Run.test.ts` and `World.test.ts`
untouched. *The save:* Run 53 and World 46, as they were. *The decision
points:* the trial kept (185a), the boundaries signed with each cut. *Beside
the split:* the three checks before it (183a, 183c, 183d), the layout
editor's symmetry and brushes, read by the user (§184), and the slowdown
explained (183e).

*What the split left as it found it:* `NodeMap.ts` (903 lines) and
`RunConfig.ts` (666) are older than the round and over its guide.

**Round 15.5's charter**, with four changes put to the user, written into
META-ROADMAP at 188b if signed:

1. *First, before anything is measured, the panicking camp member's fix.*
   Agreed at 185a and in TODO; the charter doesn't say it.
2. *Two things a run can't do today, in scope:* start at a chosen morale, and
   carry on past a defeat. Without the second few of the cheap runs reach act
   3.
3. *The user's own finished runs, in scope,* from a backup file, each
   replayed at the tag that recorded it. The file stays out of the repo.
4. *A guard in the lab's own report:* beside each number, which fights it
   counts and by which bot, how many were paired, and what differed between
   the two sides besides the change.
   The reason is the first friction pattern below.

The rest stands: what it is for, its order before Rounds 16 to 23, its
decision points, its exit.

**The keep test**, three lines since `816ff865`:

- *AGENTS, don't stage until the hook ends* (`93df4bd1`). Against 187c's
  slip, which hasn't come back in the four commits since. It has had one real
  chance: the 3.5 minutes of `cf5c9a8e`'s hook, which I spent on the audit
  with nothing staged. The hook now refuses such a commit, and the line
  says why. Lean: keep.
- *CLAUDE.md, slow work split inside the 12-process cap* (`33589699`). The
  reminder came more than 160 times this round. The widest batch I find ran 11
  processes, 185a's proofs were planned "within the 12-process cap", and
  187e's plants waited "because of the process cap". Round 14 broke the cap
  twice; I find no batch over it here. Lean: keep.
- *`browser-pane.md`, change a scratch script's query after an edit*
  (`c921b02d`). No script has been loaded that way since it was written, so
  it has done nothing yet. It is a fact about the dev server with its
  workaround, a kind 181d's count left out, in a file read only for pane
  work. Lean: keep.

**The friction read.** 13 lines, all this session's: 10 `slip`, 3
`papercut`, no `distress`.

| Trap | Lines | Where |
|---|---|---|
| A reader or a probe that measured something else | 5 | 182 (a hand read as a deck), 183e (a crashed batch), 184 (a stale script), 185a (a filter that matched nothing), 188 (the hook's controls) |
| A number said to show more than it did | 3 | 187 (one bot's battles called "a rollout"), 188 twice (the hook's growth, before its timing ended; each new layout's cost) |
| A caller the type checker can't see | 1 | 186, with half of 185a's line |
| Staged work swept into a commit | 1 | 187c |
| Once each | 3 | the planter without a time limit, "V8" read as a step code, auto mode's refusal of a doc edit |

- *The first* was caught each time by a known answer or a failing control,
  at one to five minutes each, except 182's, which the user's question found
  and which moved its number by almost nothing. `oracles.md` asks for those
  controls. No rule.
- *The second is Round 14's pattern back.* §179 dropped a line for it, "if
  the pattern comes back … the next step is a guard, not a line". It came
  back at 180h and three times here. One reached the user in a stop's message
  and was put right in the next, one was in a progress note, one in a commit
  not yet pushed. Two of them left out what a table can carry: whose battles
  were counted (187), and what else changed with the thing taken out (188).
  No test can read a message, but the lab's report is where most such
  numbers will come from next round, so the guard goes there (the charter's
  change 4).
- *The third* is answered by searching every folder before a move, as §187
  did with no miss. *The fourth* has its guard, `93df4bd1`.
- *The three papercuts:* 184's has its line, 187's and 188's are left, one
  hook run and one turn.

**The five habits** the vendor names for this model (`archive/worklog-phase-183.md`,
"For Round 15's close"), read off the round's one transcript:

| Habit | Seen? |
|---|---|
| Stopping to check in over minor side effects | no. 15 stops: four on the spec, four cuts, three reads, three on the hook, and one to edit two docs after auto mode refused it |
| Taking another agent's warning as a rule | nothing to see: no subagent ran, and the one message from a session was the task |
| Starting before saying the plan | no. Every phase's cut was signed before its first step |
| Reading more than the task needs | can't tell. 17 compactions in one session, over a round that took 7,000 lines apart |
| Writing too tersely | yes, twice in the last day: the user had to ask why the hook's first change was still needed after the second, and what "the bots' plumbing" was |

The last cost the user a turn each time, so it is a candidate: widen the line
`planning.md` has for a stop's report, "It tells each call by what a player
would see", with "or, for the tools, by what the thing does and what goes
wrong without it". Lean: sign it.

**The compactions and the reports.** 17 in this session, at 230k to 378k
tokens, the next WORKLOG commit 1 to 50 minutes after. No friction line
traces to one. The four session reports name room to ask and disagree and no
wish to pause or stop, and each names a pull to claim more than was
verified, as the table has it.

**TODO's open rows.**

- *§123's leads:* closed. What lay in the split's files is done (185a, 186i)
  or a watch, and the rest was made a watch at §182.
- *The units' lines (151f):* to Round 24, signed with the cut.
- *The specials' self arm,* the one row not placed: to Watches, since its
  trigger is the first unit or event that wants a self-buff.
- *The watch on the feedback sent to the Claude Code team:* its fourth
  message is answered (the backslash halving is gone, §182's review) and it
  names a CLAUDE.md heading and a mod constant that no longer exist. Put
  right.
- *Round 15.5's nine* stay, each with its trigger.

**The calls, with the leans.** (1) The exit is met. (2) The charter's four
changes. (3) The three lines kept. (4) `planning.md`'s line widened. (5)
TODO's rows as above. No other rule or guard.

### 188a signed, and 188b — the list built (2026-12-29)

Signed: "Signing all five as leaned, Claude! 😁" Built as listed: the
charter's four changes in META-ROADMAP; `planning.md`'s line on a stop's
report widened; in TODO, §123's leads closed, the units' lines moved to
Round 24, the self arm to Watches and the feedback watch put right. The
three rule lines stay, so no line of a rule doc is deleted. No guard was
signed for this round's tools, so no planted failure is due here; the lab's
report carries its own when it is built.

### 188c — the archive, and Round 15's close put to the user (2026-12-29)

By `process/planning.md` "Round close" and "Phase close":

- *§188's friction read.* Five lines, four of them read at 188a: the hook's
  controls and two claims about its time (`slip`), and auto mode's refusal
  (`papercut`), left with its reason there. The fifth is a papercut of this
  step: `tests/build-id.test.ts`'s friction-log test ran past the suite's 30 s
  in the hook, at 34 s, where alone it takes 1 s. It is that test's fourth
  time over a limit (120b and 133f at 5 s, 179 at 15 s), a hook run each. It
  has a limit of its own now, 120 s, as the suite's other slow tests have;
  why git stalls there is not known. No `distress`.
- *Archived:* ROADMAP as `archive/post-181-roadmap.md`, with §188 condensed
  and 188c ◐; `round-15-spec.md`; `retro/sessions.md` as
  `archive/sessions-round-15.md`, after §188's report and summary;
  ROUND-RULES.md as `archive/round-15-rules.md` (no rule); the scratchpad as
  `archive/retro-scratchpad-round-15.md` (no entry); this file as
  `archive/worklog-phase-188.md`. Each live file starts fresh, the ROADMAP
  and WORKLOG at §189, Round 15.5's kickoff.
- *Written:* META-ROADMAP's Round 15 marked closed, with its decision points
  and its CLOSED paragraph; HANDOFF's closed-rounds line, with Round 6's
  folded into the last as predicted, its Current state's span and its Cursor;
  `archive/closed-rounds.md`'s paragraph; TODO's Round 15 marked closed.
- *Found on the way:* `Run.ts`'s header still said the shipped map has two
  sectors, false since act 1 went in at Round 10. It is older than the split,
  and 186i's pass over the comments missed it. Put right in a commit of its
  own, a comment only.
- *No upload and no playtest*, as signed with the cut. *The audit round:*
  none, since no cluster closed.
- *Asked of the user,* when convenient and before the lab is judged: the
  backup file from the browser where they play the itch build (Settings,
  Export everything), kept out of the repo.
- *Not yet:* the push, at the user's read of this step.

### 188c signed (2026-12-29)

Signed: "Signed, Claude! 😁", over the close as built at `14178bfb`, with the
two small fixes put beside it (`1c8ee8dc`, `c9d54db5`). §188 and Round 15
close with it, and `main` is pushed.
