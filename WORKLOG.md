# WORKLOG — Round 14 (Neutrals)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 13's phases are
[archive/worklog-phase-165.md](archive/worklog-phase-165.md) (the
kickoff, §164, and the design, §165) to
[archive/worklog-phase-172.md](archive/worklog-phase-172.md) (the close,
with Round 13's exit read and Round 14's charter against the code at
172a).

## Phase 173 — the kickoff

The kickoff's inputs, by pointer: the charter, META-ROADMAP §"Round 14 —
Neutrals", standing as written at Round 13's close; its premises at HEAD,
with the five sites Round 13 added for the split and the new readers of
`affects`, `archive/worklog-phase-172.md`, 172a; TODO's Round 14
section, the derive ceiling with its closing board and the compactions'
read at its close; `process/planning.md` "Phase kickoff" and "The
artifacts" (the spec first).

### The context meter's mod, checked in a fresh session (2026-12-04)

172e's edit (`38086fbf`: `hooks/handoff.ts` deleted, `register.ts` without
`withHandOff`, `head` and the PowerShell handler) was type-checked there
but not seen to load, since a mod loads in the next fresh session. This
session is that session. Read and run here:

- *The tree.* `git status` clean at `26f3a2d0`; the mod's files are
  `README.md`, `.claude-plugin/plugin.json`, and under `hooks/`
  `hooks.json`, `register.ts`, `backticks.ts`, `halving.ts` and `stdin.ts`;
  `register.ts` imports only those three models. A search of the repo
  outside `archive/` for `handoff.ts`, `withHandOff`, `HAND_OFF_AT`,
  `pastTrigger`, `commitIn` and `context-meter.test` finds none; the
  "500k" lines left are history (the Cursor's last phase, META-ROADMAP's
  closed rounds, TODO's ticked row, `planning.md`'s "There is no hand-off
  trigger").
- *Loaded.* `mcp__context-meter__read` answered (102,035 of 1,000,000,
  10 %), so the mod's `session.start` handler ran.
- *The guards, live, each with a planted command it must refuse:* a
  backtick substitution in double quotes (the backticks guard refused
  it), a halved backslash run in single quotes (the backslash guard
  refused it, naming 2.1.335), and `timeout 5 cat > /dev/null` (the
  stdin guard refused it). A first stdin control, `wc -l`, ran and
  printed 0: the guard models `cat` and `python` alone, and the tool gave
  the command `/dev/null` (slip filed). Commands outside the guards ran
  throughout.
- *The models' tests:* `tests/shell-halving.test.ts`,
  `tests/shell-stdin.test.ts` and `tests/shell-backticks.test.ts`, 67 of
  67.
- *Not checked here:* that no hand-off line prints past 500k, since this
  session is far below it; the code that printed it is gone, by the diff.
