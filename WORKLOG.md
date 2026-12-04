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
and global reach),
[archive/worklog-phase-170.md](archive/worklog-phase-170.md) (the kits by
taste) and
[archive/worklog-phase-171.md](archive/worklog-phase-171.md) (the closing
board).
Round 12's are
[archive/worklog-phase-158.md](archive/worklog-phase-158.md) to
[archive/worklog-phase-163.md](archive/worklog-phase-163.md).

## Phase 172 — the close

The phase's inputs, by pointer: [ROADMAP.md](ROADMAP.md) §172;
`process/planning.md`, "Round close"; META-ROADMAP §"Round 13 — The unit
kit" for the round's exit clauses; TODO "Round 13" for the rows still
open; §171's close for what the board hands on
([archive/worklog-phase-171.md](archive/worklog-phase-171.md)).

### The kickoff's audit, and the cut put to the user (2026-12-03)

Read at `d7f67b80`:

- *What the close holds.* ROADMAP §172's five items (`0.6.0` and its
  upload, the exit by clause, Round 14's charter against the code, the
  process read, the archive), and the round close by `planning.md`: the
  archive, the scratchpad sweep, META-ROADMAP's status, the Cursor, the
  upload, the keep test over the round's rule lines (the user signs the
  list), a playtest proposed. The exit to read (META-ROADMAP §"Round
  13"): "as round 12's", so each seam with a headless test and its
  planted failure, the consumers in play, the board; the release (four
  units, the vampire, the soldier, the conscript and the commissar; a
  global special; an idol and a packet); the save (a Run bump and a
  World bump); the four decision points (the dodge's shape and whether a
  daemon can grant it; the idol's and the packet's names and numbers;
  the conscript's appeal; who carries the global special). The entry
  writes no scope guard. The spec's "Signed before the kickoff": each
  round ends in an upload; each seam ships with a headless test, its
  planted failure and a consumer in play; the board as paired same-seed
  deltas against §162's; TODO's Round 13 rows, each with its signature;
  what Round 12 hands on (a `description` on every new ability, a
  prior-table row or a PENDING for a new draftable, snipers slow and
  heavy). ROUND-RULES holds no rule. No trial is read at this close:
  TODO's Round 13 section has no "At the round's close" row.
- *The upload.* `package.json` reads `0.5.0`, the uploaded build
  (`f0a0438a`, tag `v0.5.0`), 109 commits behind HEAD, 82 files changed
  under `src` and `config`. Since it, by id: units 43 → 48 (the soldier,
  the draftee, the Generalissimo, the commissar, the vampire); abilities
  42 → 49 (`mending_rite`, `sidearm`, `drive`, `call_up`, `dodge`,
  `sidestep`, `bite`); the packet `leech`, the idol `leech-jar` (in
  `config/daemons.json`) and the status `driven`; encounters 27 at both
  ends; no id removed from the units, abilities, encounters or packets.
  World v42 → v44 (`src/sim/World.ts:93`), `RUN_SCHEMA_VERSION` 51 → 52
  (`src/run/Run.ts:305`). The slot refuses a save stamped with another
  format as `rejected: stale` before `Run.fromJSON` sees it, keeping its
  text (`src/store/runSlot.ts:5-12`), so a `0.5.0` run should be
  refused, a prediction 172b checks in the built game. By the version
  rule (META-ROADMAP §Round 8, "The version") a change in play and a
  rejected save each move the middle number: `0.6.0`. 163b left a
  `0.5.0` run in the `itch-preview` origin's slot (format 51, stamped
  `0.5.0+f0a0438`); `output/itch/asciibattler-0.5.0_f0a0438` is on disk
  if it is gone.
- *The keep test's range.* Round 12's close to now,
  `a95f12e2..d7f67b80` (102 commits): AGENTS.md, CLAUDE.md,
  ROUND-RULES.md, the hook and the context meter's mod unchanged, so no
  guard was added. Two `process/` files from two commits. By 140d's
  definition, 3 rows: `measurement.md`, resume a dead box driver with
  `--resume=<abox-name>`, `--plan` first (`b0b46975`, 171a, from the
  TODO row 163d placed); the same commit's sentence in the crash bullet,
  "resume the driver (above)", a pointer to that row; `oracles.md`, put
  a plants worktree outside the repo (`d8874b02`, signed 2026-12-01 from
  168a's and 169c's slips).
- *The friction log.* 33 lines tagged §164 to §171 from 14 sessions: 25
  `slip`, 6 `papercut`, 2 `distress` (§164 2, §166 5, §167 7, §168 4,
  §169 7, §170 4, §171 4). None was filed for §163 after 163d's read
  (482 lines at `951445d0` and at `a95f12e2`). Traps met more than once,
  by the lines' text (172d counts them from the transcripts):
  - a line, a figure or an arm ahead of its source: 164 (two audit lines
    from memory), 167 (table cells by eye, quartiles not computed), 167e
    (a count pooled over two rosters), 169's kickoff (a cooldown set
    where the unit has no abilities yet), 169d (two assertions that could
    not fail), 170's kickoff (stand-in ids that enemies carry), 170c (the
    child read on the parent's old body). §170's close put it to the user
    as "an arm that did not run what it claimed", and the user agreed to
    no rule (2026-12-02). Each phase summary in `retro/sessions.md` names
    the same pull.
  - the shell's quoting, met at the backslash and stdin guards or at
    bash's parse: 164, 166 (two sessions), 166c, 167, 168, 169b, 170's
    kickoff; a resend each, listed and left at each close.
  - a `cd` into a plants worktree keeping the session there: 168a and
    169c, with 169c's `distress`; the `oracles.md` row above. No line
    filed after 169c is about one.
  - a commit through a temporary index failing the hook's build-id test:
    169 (`git commit -am`) and §170's close (`git commit -- <path>`);
    TODO "Not yet placed".
  - the two `distress` lines, 167 (`03420f7a`, a brief's "stop at"
    against `planning.md`'s "run to") and 169c (`d4a610a9`, two harness
    texts at odds over a folder), each quoted to the user in full at its
    phase's close.
- *The session reports.* 14 reports from 14 sessions, with the phase
  summaries of §164 and §165 (one) and §166 to §171.
- *The scratchpad.* No Round 13 entry.
- *The open TODO rows.* In Round 13, one: the units' lines (151f), the
  user's to write; 6 of 48 units carry a `description`. In "Not yet
  placed", three: the board's derive ceiling read like with like (171f);
  a commit through a temporary index failing the hook (169, 170); the
  specials' self arm, carried to its first consumer (signed at 165a).
- *Round 14's premises, first read.* `isActiveNeutral` and
  `affectsMatch` are each in 4 files under `src`; an aura's `radius:
  'board'` is built (169d) and the renderer skips it
  (`src/render/BattleRenderer.ts:503`), so its look is open, as the
  charter says; `sustainStatus` is in 1 file and
  `clearResolvedObjectives` in 8. 172a re-takes the split's sites against
  122f's counts.
- *HANDOFF.* Closed rounds at 6,595 of 8,000 characters (Round 12's line
  550), the Cursor at 1,736 of 3,900; a Round 13 line of about 600 fits
  with no fold (predicted).

**The cut, put to the user.**

- **172a — the round's exit by clause, and Round 14's charter against
  the code** (`stop`). Round 13's exit, release line, save clause, the
  spec's rules and its four decision points, each with the record or the
  probe that shows it, and what ran against the charter (the conscript
  benched as the draftee, a summon; the self arm carried; the
  Generalissimo's own record); Round 14's in-scope bullets and its TODO
  rows re-read at HEAD (the neutral split's sites against 122f's 26, 10,
  18 and 17 and `affectsMatch`; `affects`'s readers and N3's flag; a
  totem's target scan; the board aura's look; the aura healer on
  `sustainStatus`; the camp level fork; the camp-anchor revert; the
  forest's half cover). WORKLOG and TODO, no smoke. A decision point:
  Round 14's charter stands or is amended.
- **172b — `0.6.0`, the tag and the zip** (`none`). As at 163b: `npm
  version 0.6.0 --no-git-tag-version`, the commit by `git add` and `git
  commit` (not `-am`, given the hook row above), an annotated tag
  `v0.6.0`, neither pushed; `itch-zip.mjs` on the clean tree and its
  `--check`, with `0.5.0`'s zip as the failing control; in the pane: the
  build ID, the fonts, the dev handles undefined, and the run `0.5.0`
  saved refused with the menu's message, no Continue and the slot's text
  kept; the control that passes, a new `0.6.0` run saved and continued.
  If the `0.5.0` run continues, that changes the release's save line and
  goes to the user before the tag. An itch changelog drafted
  (`scratch/172b/changelog.md`), with where each newcomer is likeliest
  met.
- **172c — the smoke, the upload and the playtest** (`stop`, the
  user's). Firefox and Edge: the build ID; a `0.5.0` run refused if one
  is on itch; a new run with a battle and sound, and where the run
  offers them a dodge, a steal, the Mending Rite, the commissar's call
  and a 0.3 s release seen (172b writes where each is likeliest met);
  `main` and the tag pushed at their word. The round's playtest is
  offered on the uploaded build.
- **172d — the process read** (`stop`, in two tranches). First: the
  keep test over the 3 rows, each with its record and a keep or a
  delete (from the round's transcripts, as 163d's replay read them); the
  33 friction lines, slips counted by trap; the candidates with their
  instances. Then: the units' lines and the three unplaced rows, each
  with a round; the papercuts still open; the scratchpad, empty.
- **172e — the list built as signed** (`none`). The deletions and
  promotions, a guard if one is signed (its planted failure, a control
  that passes), the TODO rows; the oracle is the rule docs' diff against
  the signed list, with the docs tests green. No smoke.
- **172f — the archive and the round's close** (`stop`). ROADMAP to
  `archive/post-163-roadmap.md` and a fresh one opened at §173 with
  Round 14's charter; the spec, the session reports (as
  `archive/sessions-round-13.md`), the rules
  (`archive/round-13-rules.md`) and the scratchpad
  (`archive/retro-scratchpad-round-13.md`) archived, this file to
  `archive/worklog-phase-172.md`; META-ROADMAP's CLOSED paragraph;
  HANDOFF's closed-rounds line and `archive/closed-rounds.md`; the
  Cursor at Round 14's kickoff by the hand-off pass; TODO's Round 13
  marked closed; pushed.

No snapshot bump, no RNG stream, no number moved, no box. No step
stages a path the hook's smoke watches (`.githooks/pre-commit:110`), so
the smoke fires on none: 172b stages `package.json` and its lock; 172e
stages docs and TODO, and a guard signed at 172d lives in its own tool
and test.

The leans put with it: `0.6.0`, with a `0.5.0` run refused; the upload
(172b, 172c) after 172a and before the process read, as at §140, §147,
§156 and §163; the keep test over the rule docs only, 3 rows, the
resume mode's two read as one directive; the claim-ahead pattern listed
at 172d with its instances and not put again as a candidate, since
§170's close put it and no rule was signed; the derive ceiling's row
placed with Round 14's board, the next closing board, and the self arm
left as signed, with its first consumer; 151f lands in §172 if the user
writes the lines before 172f, and otherwise its row carries to Round
14's TODO as it stands; 172c's smoke is the round's playtest, and no
audit round, since META-ROADMAP v2's rounds close no cluster.

### The amendment: the context trigger at the round's process read (2026-12-03)

Before signing, the user raised a change in the harness: Claude Code's
autocompact now fires at about 400k by default, under the hand-off
trigger's 500k, so the trigger never fires, and the user had seen no
loss of quality in sessions that ran through compactions. Put to the
user first: retire the trigger, with four changes in its place.

The record read for it, from the four Round 13 transcripts holding a
compaction (`scratch/172/compactions.mjs`, off git): 7 compactions, all
`trigger=auto`, at 530k and 456k (12-01), 368k three times (12-02), 215k
and 201k (12-03, `dafa596e`), so the point where one fires is not one
number; 5 of the 7 came 57 to 414 assistant records after the user last
typed, mid-stretch. One fell 0.4 s after a signature (169f, `d4a610a9`):
the summary, written before the message arrived, reads "Matthew has not
spoken in this session, so nothing at 169f is approved"; the message
itself reached the session, which answered "Signed on all five" and
built on it. `a063d10d`'s report counts one compaction where its
transcript holds two, the second 20 minutes before the report's commit.
No friction line in Round 13 names a compaction.

The second change, the records over the summary after a compaction,
was dropped: a session cannot know a compaction is near, so the records
are current only by happenstance (the user), and its fallback, asking
again for a call held only by the summary, would stop an unattended
stretch (the user). With no cost recorded, no rule now; the compaction
count is built to decide one at the next round close.

### The cut signed (2026-12-03)

Signed: "Signed, with the amendment! 😁", over the cut as put, its seven
leans, and the amendment: 172d's first tranche also puts the retirement
of the 500k hand-off trigger, the session report written at each phase
close a session runs, and a compaction column in `friction-scan` (per
compaction its tokens, its depth into a stretch, the user's typed
messages before it and the next WORKLOG commit, checked first against
the four transcripts' known counts) with a TODO row in Round 14's "At
the round's close" to read it against the friction lines and reports
and decide whether a rule is warranted; 172e builds what is signed. The
stretch it opens runs to 172a's stop.
