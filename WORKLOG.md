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
