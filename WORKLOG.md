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
[archive/worklog-phase-168.md](archive/worklog-phase-168.md) (lifesteal) and
[archive/worklog-phase-169.md](archive/worklog-phase-169.md) (the specials
and global reach).
Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 170 — the kits by taste

The phase's inputs, by pointer: the three pieces in
[ROADMAP.md](ROADMAP.md) §170; the spec's Open list for §170
([round-13-spec.md](round-13-spec.md), "Later, at their phases") and §164's
audit of the officer, the commissar and the release
(`archive/worklog-phase-165.md`); TODO "Round 13", the ranged attacks' release
and the officer, whose study's driver is machine-local
(`scratch/154/officer-study.ts`); the officer who calls draftees, read at a desk
(BALANCE 2026-11-29), and the draftee (`archive/worklog-phase-166.md`);
ARCHITECTURE's "A new archetype" for the commissar; what an aura over the board
does and lacks (`archive/worklog-phase-169.md`, "§169's close").

### Before the kickoff: the plants worktree, outside the repo (2026-12-01)

The user asked about the `cd` pattern of §169's close and had it tested in the
same session, `d4a610a9`, with leave to `cd` back to the root: the app's note
against that is meant for a session started in a worktree.

**What §169's close got wrong.** It says the folder held to the session's end. One
`cd` back to the root ended it, as one had at 124.5i; the session had stayed because it
followed the note. And its cost left out the two results read
off the wrong tree: 86f's benchmark (both legs on the baseline) and 168c's
full-suite pass. `output/wt169` is removed.

**Measured** (Claude Code 2.1.331, auto mode, this machine). A call that ends in a
folder inside the project keeps the session there (the control, `scratch`), unless
the call fails. One that ends in `../asciibattler-wt/plants`
does not: "Shell cwd was reset" after each of the four that did (three in Bash, one
in PowerShell), with no note from the app, and a fifth, which failed, left the
shell at the root too. Calls sent beside one ran on `main` and none was refused. A
worktree there with a `node_modules` junction ran 169f-post's plants (11 of 11, its
control clean), the suite (4285), the typecheck and the corpus (0 of 34, its
control 16 of 34, 169c's count), with no prompt, and was removed at the first
try.

**The scripts** are `scratch/wt/`: `make.sh`, `plant.sh <step>`, `corpus.sh <step>
<control.mjs>` and `remove.sh`, the junction first.

**Not tested:** a permission mode other than auto, the file tools on a path out
there, a fresh session, and where the shell resets to when it was already moved.
A folder inside the project still keeps the session, as the control shows, but
with no note against going back. Where a plants worktree goes is a clause in
`process/oracles.md`, signed 2026-12-01.
