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
