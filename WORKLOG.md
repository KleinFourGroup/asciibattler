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
  of today's code. Each of the four carries a part of it. BALANCE's entry of
  2026-12-24 has their cost a tick.
- *What the four explain:* about 37 of the 55 seconds since October, nearly
  all of the smoke's 30 among them. The rest is mostly the suite's own
  growth, 3,766 tests to 4,635. (The last row's suite failed 13 tests that
  name those boards, so its 86 is near, not exact.)
- *What would take it back:* the smoke's harness tests check the bots'
  plumbing, not boards. With a procedural board forced in ten test files the
  smoke took 138 s, since it then waits on `mergeStages.test.ts`; with that
  and `parallelRun.test.ts` too, 115 s, one run each, all 592 passing
  (`scratch/hook/pin.patch`, 12 lines). What it gives up: those tests no
  longer play the authored boards. Put to the user with §188's cut.
