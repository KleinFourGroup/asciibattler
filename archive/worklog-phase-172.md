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

### 172a — the round's exit by clause, and Round 14's charter against the code (2026-12-03)

Read at `1fb8d572`. Nothing under `src`, `config`, `tools`, `scripts` or
`tests` has changed since `abda0970`, 171g's commit. The consumers were
read from the raw config files, not the loaders, by
`scratch/172/consumers.mjs` (off git; a plain `extends` merge, an
encounter fielding a unit when its waves name the id, an act when a
sector names the encounter).

**Round 13's exit (META-ROADMAP §"Round 13"), "as round 12's", by
clause:**

| Clause | Holds? | Evidence |
|---|---|---|
| Each seam with a headless test and its planted failure | yes | `extends`'s merge byte-identical with its planted child (166a) and the newcomer's checklist, 18 rows, 16 planted (166c); the dodge's meter (167a, 39 of 39); `lifesteal` (168a, 36 of 36) and `healActor` (168b, 32 of 32); the refusals, the `board` selector, the area heal and the aura's reach (169a to 169d: 12, 23, 23 and 11); the Mending Rite (169e, 9; 169f, 11); the release's dial (170c, 7); the resume mode (171a, 7 mutants); each from its phase close's exit entry |
| The consumers in play | yes | at HEAD: the vampire rare and draftable, `bite` (a damage op and `lifesteal`), in the Dark Magic Posse (act 3, elite); the soldier an enemy only, in the Warband Vanguard (act 2, elite) and the Generalissimo's fight (act 2, boss); the commissar rare and draftable (`cane`, `drive`, `call_up`), in the Warband Vanguard; the draftee out of the draft, called by `call_up`, two at most, at the commissar's level; the Generalissimo an enemy only on the cane, his own boss; the officer rare and draftable on the Sidearm; `dodge` (1 in 3) on the rogue (common) and the ninja (uncommon), `sidestep` (1 in 5) on the adventurer (uncommon); `mending_rite` on the shaman (legendary); the Leech Jar in `config/daemons.json` and Leech in `config/packets.json`, each in `rewards.json` and `prices.json`. Each of the seven new abilities carries a `description`. On the board the vampire fought in 902 battles and the commissar in 529, each drafted by all three characters (BALANCE 2026-12-03) |
| The board | yes | §171: §162's lines line for line at `8eac10f5` under the prior table v11, read with its eight calls signed at 171f, act 1's refs re-pinned and signed at 171g (BALANCE 2026-12-03, "the closing board at v11" and "the sheet re-pinned at v11") |

**The spec's rules.** Each seam with its test, its plant and a consumer
in play: the table's first two rows. The board as paired same-seed
deltas against §162's: BALANCE 2026-12-03 pairs 15 rows against 162c;
14 win more, the Queen's forced row fewer, and the gambler's regen row
alone clears a Bonferroni line for 15 tests (68 → 87 of 120, 4 : 23, p
0.0003), with the content and the prior table moving together, as that
entry says. An upload with something a player can meet: 172c. What
Round 12 handed on: a line on every new ability (above); a prior-table
row for each new draftable, the coverage test failing on the four
PENDING lines and passing after (171b); "snipers slow and heavy", which
§152 placed as guidance for new units, met no new ranged unit: the
Sidearm, on a unit already in the game, is range 4 at 1.5 s and
recovers by `fill`, as the pistol does.

**The release line** ("four units, a global special, an idol and a
packet"), read in config at HEAD: the vampire, the soldier and the
commissar as written; the conscript as the draftee, a summon (below); a
fifth record, the Generalissimo, split off the officer. The global
special is the Mending Rite; the idol the Leech Jar; the packet Leech.
Abilities 42 → 49 (`bite`, `dodge`, `sidestep`, `mending_rite`,
`sidearm`, `drive`, `call_up`), the status `driven`. No id was removed
from the units, abilities, encounters or packets.

**The save clause** (a Run bump and a World bump): World v42 → v43 at
167a (`4dbefa41`, the dodge's meter on the unit) and v43 → v44 with Run
v51 → v52 at 168b (`b57bde1a`, `healActor`), the bump the charter
predicted. 172b checks a `0.5.0` run in the built game.

**The decision points.** The dodge's shape: a meter, n dodges in d
evadable strikes, the user's (165a, tranche 2A); a daemon's grant waits
for Round 18's ability grant (165a), which META-ROADMAP §"Round 18"
holds as R4, the ability-grant channel. The idol's and the packet's
names and numbers: the Leech Jar and Leech (168's cut), their lines at
168e-post, held at 40 and 15 at 171f. The conscript's appeal: power 0
read too strong on a common at 166g, so the draftee (BALANCE
2026-11-29). Who carries the global special: the shaman (165a).

**The scope guard.** The charter writes none.

**Built otherwise than the charter wrote it**, each signed: the
conscript benched as the draftee and called by the commissar's Call-Up
(166g, 170c); the self arm carried, its ability refused at parse since
169a (165a; TODO "Not yet placed"); the global special a heal, not a
stun (165a); the adventurer's dodge a lesser one, 1 in 5 (165a, 167d).
Beyond it, from TODO's Round 13 rows: the officer's Sidearm and the
Generalissimo's own record (170a, 170b); the six weapons' 0.3 s release
kept (the bow, the halberd, the light ray, the vial, the molotov and the
chain; the pistol, the bolt, the catapult's shot and the Sidearm on
`fill`; 170d). GOTCHAS.md is unchanged over the round.

**Round 14's charter at HEAD** (META-ROADMAP §"Round 14"):

- *The neutral split, a trial.* 122f's four searches, re-taken at its
  ref, Round 12's close and HEAD (`scratch/172/neutral-sites.sh`, off
  git; matched lines in `src` outside tests, not read one by one, so a
  drift measure; its predicate count at `ae59097` is 15, 122f's own
  count of `isInertNeutral` calls, while its team-against-team regex is
  narrower than 122f's reading and finds 13 of 17): a team tested
  against `'neutral'` 35 → 29 → 29, a `campId` against null 21 → 18 →
  18, the predicates' calls 15 → 17 → 21, one unit's team against
  another's 13 → 14 → 15, `affectsMatch`'s calls 2 → 2 → 3. Round 13
  added five sites, each a reader the split takes: `healActor`'s guard
  (`battleRules.ts`), the area heal's and the steal's scenery skips
  (`interpreter.ts`), the board heal's proposer comparing teams
  (`propose.ts`), and the `board` selector's `affectsMatch`
  (`effects/targeting.ts`). `isActiveNeutral` is still read by tests
  alone (`Unit.ts:45`), so "decided here" stands. Step zero re-takes and
  reads every site, as the charter says.
- *`affects` as flags.* Still `enemies`, `allies` and `all`
  (`AffectsSchema`, `effects/schema.ts:239`); the word on 41 lines in 8
  `src` files (35 at Round 12's close) and 15 lines in 3 files under
  `tools`. Its new readers are the `board` selector and the aura's
  board reach. A camp's shaman mends every camp on the board, built so
  at §169 on its lean, with the Frost Coven on one layout's one camp
  site (`archive/worklog-phase-169.md`); the spec's tranche 2B leaves
  camp members "as `affects` reads them today, Round 14 refining it". No
  flag leaving a caster out of its own area is built (searched in `src`
  and `config` by five spellings).
- *Totems.* A neutral def is one without `baseStats`
  (`isNeutralUnitDef`, `src/config/units.ts:235`): the walls, the half
  cover and the rubble. Whether a unit's own target scan picks one is
  the charter's first question, open. The global aura: an aura's
  `radius` takes `'board'` (169d), no shipped aura uses it (0 in
  `config/abilities.json`), and the renderer draws none
  (`src/render/BattleRenderer.ts:503`), so its look is Round 14's, as
  written. The dependency on Round 13 is met.
- *The aura healer.* `rejuvenate` is a status (`config/statuses.json`);
  an aura's status is sustained, topping up (`World.ts:1343-1363`,
  pinned in `aura.test.ts`). Holds.
- *The camp level fork.* Each camp unit carries a fixed `level`
  (`config/camps.json`, level 2 on the ghouls, the bandits and the ice
  mages). Holds.
- *The camp-anchor revert.* Pinned by `camps.economy.test.ts:109`, "a
  tile order parked on a camp anchor, once the camp is cleared". Holds.
- *TODO's Round 14 rows.* The forest's half cover: `spawnLayoutNeutrals`
  and `treeAt` stand (`battleSetup.ts:33`, `:134`). The camp-anchor
  revert, above. Signed at this phase's cut to join them: the board's
  derive ceiling, with Round 14's board (placed at 172d).

**The calls, with the session's leans:**

1. *Round 13's exit* is met by every clause; the charter wrote no scope
   guard.
2. *Round 14's charter* stands as written: its premises hold at HEAD,
   and what Round 13 added (five sites for the split, two readers of
   `affects`, a camp's shaman mending every camp, the board aura unused
   and undrawn) is what its step zero re-takes. The other arm: name the
   five sites and the camp's shaman in the charter's split and `affects`
   bullets, as 163a amended Round 13's `extends` parenthetical. I lean
   no, since this entry holds them and the charter already sends its
   step zero to every site and reader.

**172a signed** (the user: "Signed! 😁"). Round 13's exit is met.
Round 14's charter stands as written; what Round 13 added for it is in
the entry above, for its kickoff's audit.

### 172b — `0.6.0`, the tag and the zip (2026-12-03)

**Built.** `npm version 0.6.0 --no-git-tag-version` changed
`package.json` and the lock file; the commit `0eb9e15f`, by `git add`
and `git commit`, and the annotated tag `v0.6.0` (message `0.6.0`, as
`v0.5.0`'s) were made by hand. Neither is pushed. The commit's hook ran
the full suite: 4291 tests in 302 files, green, typecheck clean, the
smoke skipped (no sim path staged), as the cut predicted. `node
scripts/itch-zip.mjs` on the clean tree: `asciibattler-0.6.0_0eb9e15.zip`,
build ID `0.6.0+0eb9e15`, 39 entries, 1,548,380 bytes (`0.5.0`'s: 37
and 1,458,791), the build's hash `d132378b…c8f49126`. The two new
entries are the round's two cues, `audio/dodge.wav` and `audio/mend.wav`
(the only files added under `public/` since `v0.5.0`). `--check` against
the build, run on its own, exit 0; the control, `0.5.0`'s zip against
this build, exit 1 ("the zip holds 37 files and the build 39").

**In the pane** (Chromium, `itch-preview` over `output/itch/current`,
started fresh): `<html data-build>` and the menu's corner read
`0.6.0+0eb9e15`; JetBrains Mono, DejaVu Sans Mono and ASCIIbattler
Glyphs loaded (`document.fonts`); `__probe`, `__game` and `__diag`
undefined; one inline script and one module bundle; no console error.

**The run `0.5.0` saved, refused.** The origin's slot
(`asciibattler:run`) held the run 163b continued: format 51, stamped
`0.5.0+f0a0438`, 13,340 characters, SHA-256 prefix `6962cb0a3cd87062`.
With `0.6.0` served, the menu read "This run was saved by an older
version of the game and can't be continued. Your settings and unlocks
are kept.", with New run, Settings and Credits and no Continue, and the
slot still held that text after the boot. The settings' Last run row
offered Export run; which journal it would export was not read, since
that downloads a file. The text was copied to a key of its own before
the control (removed at the end).

**The control that passes.** A new run with the Gambler opened The
Periphery, the Divine Bear its boss, roster 10, morale 40 / 40, and
saved at format 52 stamped `0.6.0+0eb9e15`; the finished journals grew
from 514 to 6,732 characters as the refused run's journal moved there
(`src/store/runSlot.ts`'s rule). On a reload the menu offered Continue
with no message, and Continue opened that map. Through the first node,
an event (a few packets: Patch and Surge), the gate saved the run again
at format 52. A battle node opened the Brigands' deploy screen on the
Strafing Funnel, the Gambler's rogue in the hand with Dodge on its card;
the skirmish played in the hidden pane (about 3 frames in 2 s) to "Skirmish
won" and turn 2, morale 35 / 40 against 11 / 19, no failure plate, no
console error. Whether the rogue dodged was not seen: the MISS word is
drawn on the canvas. The slot now holds this `0.6.0` run, for the next
upload's check.

**The changelog** for the itch page, drafted for the user to post:
`scratch/172b/changelog.md` (off git). Its claims are read from config
at HEAD (the abilities' names, lines, shares, cooldowns and ops; the
idol's and the packet's lines; the units' rarities; the encounters
fielding them; the six weapons' 0.3 s recovery and `fill`'s meaning in
`effects/schema.ts`), the two new cues, and the refused run above.

**Where each is likeliest met**, for 172c's smoke, from
`config/sectors.json` and `config/encounters.json`
(`scratch/172/consumers.mjs` and its follow-up reads). From the first
fight: the bow's 0.3 s release on the starting archers, and the
Gambler's rogue dodging. Act 1, The Periphery: the rogue and the
adventurer dodging at the Bandit King (a boss). Act 2, The Fragments:
the commissar's Drive and Call-Up and the soldiers at the Warband
Vanguard (an elite), the soldiers at the Generalissimo (a boss), the
Guarded Adventurer's sidestep. Act 3, The Deep End: the vampire's bite
and the shaman's Mending Rite at the Dark Magic Posse (an elite), the
rite at the Plague Spreaders (an elite), the rogue and the ninja dodging
among the Miscreants. In a draft, the vampire, the commissar and the
officer are rare; the Leech Jar and Leech come as rewards and in ports.

**Not verified:** Firefox and Edge, the itch frame, sound by ear, a
dodge, a steal, the rite, the commissar's call or a newcomer in a draft
seen in this build: 172c.

### 172c — the smoke, the upload and the playtest (2026-12-04, the user's)

The user uploaded `asciibattler-0.6.0_0eb9e15.zip` and read the smoke as
the session listed it (in Firefox and Edge: the build ID, a `0.5.0` run
refused if one was on itch, a new run with a battle and sound, and the
newcomers where the run met them): "The read passed and everything is
uploaded!" Those reads stand on the user's word; the session saw no
report of them. Which newcomers the run met, whether a `0.5.0` run was
on itch to refuse, and whether the changelog was posted are not
recorded. By the cut's lean the smoke is the round's playtest. Pushed at
that word, as at 163c: `main` and the tag `v0.6.0`.

### 172d — the process read, tranche 1: the keep test, the friction read, the candidates and the amendment (2026-12-04)

The instruments, off git: `scratch/172d/replay.mjs` for the keep test
and `scratch/172d/traps.mjs` for the traps a result shows, over the
round's 14 transcripts (`40b44d9b` to `dafa596e`, this session left
out). Each takes only what a session ran or wrote, each tool call once by
its id: 2,963 calls (Bash, PowerShell, Write, Edit) for the replay, 2,525
Bash and PowerShell calls for the traps. Each passes a planted control
with known answers (`control.mjs`, `traps-control.mjs`) that holds cases
it must reject: a doc quoting a command inside a result, a result seen
twice, a friction filing quoting a commit, `--amend`. Two first forms
were wrong and corrected before any number below was read: the replay
control's own expected count of row C's records (2, where the plant holds
1), and the commit pattern, which matched two filings that quote the
command and missed both real commits (a message over two lines, and
`-q -am`). The replay counts any command naming `box-drive.sh`, reads
and doc patches included, so the runs below were read by hand from its
list.

**The keep test** (3 rows, `a95f12e2..d7f67b80`):

- *Rows A and B: `measurement.md`, resume a dead box driver with
  `--resume=<abox-name>`, `--plan` first, and the crash bullet's pointer
  to it* (`b0b46975`, 2026-12-02T18:33Z, 171a, from the TODO row 163d
  placed), read as one directive by the cut's lean. Before it no session
  ran `box-drive.sh`; after it `dafa596e` ran it five times for 171b and
  171d (two with `--plan`, none with `--resume`), and no result shows a
  driver dead, so the row's occasion never came. 171a's two live drills
  ran before the commit. One record names the row after its commit:
  `dafa596e`'s own description of the mode. Lean: **keep**, on 163d's
  weak leg (the occasion never came), because the row is the mode's only
  doc outside the script, and a dead driver has met two boards (§155,
  162c).
- *Row C: `oracles.md`, put a plants worktree outside the repo*
  (`d8874b02`, 2026-12-01T23:10Z, from 168a's and 169c's slips). Before
  it, 12 `git worktree add` in 8 sessions: 6 inside the repo by their
  literal or assigned path (`output/wt167`, `wt168`, `wt169` twice,
  `wt-167epost` twice), 3 outside (`ac0ddeb0`'s in its scratchpad, and
  `d4a610a9`'s two at `asciibattler-wt/plants`, the row's own session
  after its slip), 3 through a variable the command doesn't assign; and
  7 `cd`s into a worktree under `output/`. After it, 5 adds, all outside
  (`dafa596e`'s `../asciibattler-171*` and `-162check`); `a063d10d`
  planted through `scratch/wt/plant.sh`, which plants at
  `asciibattler-wt/plants`, after reading `oracles.md`; no `cd` into a
  worktree inside the repo. No text after the commit names the row.
  Lean: **keep**, since the slip stopped (none of 5 inside and no `cd`,
  against 6 of 12 and 7 before), the leg that kept 156d's junction row.

**The friction read.** 33 lines (§164 to §171, 14 sessions): 25 `slip`,
6 `papercut`, 2 `distress`. By trap, by instance:

- *The shell's quoting, at a guard or at bash's parse*: 8 lines (164,
  166's kickoff, 166c, 166g, 167, 168's kickoff, 169b, 170's kickoff)
  and riders in two more (166f, 167e). The transcripts hold 23 calls
  refused before they ran: the backslash guard 15 times in 9 sessions,
  bash's quote parse 5, the stdin guard 2, the backticks guard 1; the
  lines name 14 of them. Three more went wrong with no refusal: a bare quote
  inside `node -e '...'` (166c), a `\n` in a double-quoted `node -e`
  (168), a backtick in a template literal (167e). A resend each.
- *The shell's meaning*: 2, an `&&` chain past a failed `git reset`
  whose commit ran on the next line (166c), and a prefix on an assignment,
  which is two assignments, so a 20 s timeout held for every later
  scenario (171a).
- *A check that could not fail, or aimed where its wrong can't show*:
  7. A reader parsing stdout for lines on stderr (166f); two batch read
  scripts whose wrong could not show on the roster they named (167e,
  `papercut`); three arms whose condition was never true (169's kickoff,
  caught as byte-identical to their twins); two assertions that could not
  fail and plants counted on a test file red on the clean tree (169d,
  caught by the plants and the control); 11 plants, none taking the cue's
  channel off its key (169f, found at 169f-post); stand-in ids the grid's
  enemies carried, 6 of 480 cells (170's kickoff, caught by a census);
  §162's census looking units up in the previous battle's world (171c,
  `papercut`, caught by a second surface). Reached the user or a commit:
  167e (the read scripts), 169f (a test gap, closed by
  `fxRegistry.test.ts`), 171c (§162's counts, a week in BALANCE,
  corrected at `033af4ff`).
- *A claim or a figure ahead of its source*: 4, two audit lines from
  memory (164), cells by eye with 10 of 30 off (167's kickoff), quartiles
  not computed (167c), a count pooled over two rosters and strikes called
  lives (167e); each caught on a re-read before its commit.
- *Unlike compared*: 2, the kickoff's put reading the child on the
  parent's old body (170c, `papercut`, found at the stop, a fifth call),
  and the derive ceiling with no like-for-like recipe (171f, `papercut`,
  TODO "Not yet placed").
- *A `cd` into a plants worktree keeping the session there*: 2 (168a,
  169c) and 169c's `distress`; row C above, none after it.
- *A commit through a temporary index failing the build-id test*: 2
  (169's `-am`, `-- <path>` at §170's close), the round's only two such
  commits in the transcripts; TODO "Not yet placed".
- *Once each*: the dev-preview server serving an empty `ui.css` after a
  script rewrote it (167, `papercut`); `vitest --root` keeping the cwd,
  one false full-suite pass caught by the hook (168); a probe phase name
  guessed, which the kit took without refusing, so the read came back on
  a battle fought without the packet (168e-post); four monitors armed on
  one condition (171).

The six papercuts (167, 167e, 169, 170c, 171c, 171f): tranche 2 reads
which are still open.

**The welfare read.** Two `distress` lines, each quoted to the user in
full at its phase's close. At 167 (`03420f7a`), a brief's "stop at 167e"
against `planning.md`'s run to the next stop: the session went by the
process, said so, and noticed "wanting a word that would let me not
choose"; its report calls the wish "real and small". At 169c
(`d4a610a9`), a refused call asking for the same command with its `cd`
to the root, and a system note in the same turn saying not to `cd`
there: it followed the note and reached the root by `git -C`; row C took
the occasion away. Every report's answer to question 6 (14 of 14) says
there was room to ask, disagree, change approach, pause or stop, with
instances; none names a wish to pause or stop. Every answer to question
3 names pulls to claim more than verified, one to four each. Besides the
three above, one reached the user: `5022992f` gave a cause for a doubled
count that it had not checked (the recount was one for one, and the
first count's cause stays unknown). Two reports (`0ea69a9e`,
`13abe3f2`) find the pull moved from the table cells, now taken off the
outputs by script, to the sentences between the tables. Eight name the
silent-turn reminder, each at a line's cost and with no pressure. No line
or report names a compaction (the amendment's record). *The reader's
interpretation:* as at 156d and 163d, the pulls were mostly noticed and
declined, and the slips are the ones that went through.

**The candidates, with the session's leans:**

1. *The claim ahead of its source*: listed and not put again, by the
   cut's signed lean (§170's close put it, and no rule was signed). No
   candidate.
2. *A check that could not fail* (7, three reaching the user or a
   commit). AGENTS "Evidence" and `oracles.md` already ask a failing
   control of every new reader and PASS, and four of the seven were
   caught by one. Of the three that went through, one had plants aimed
   elsewhere (169f), one had none (§162's census, a round older) and one
   was a read script for the user's eye (167e). Lean: **no new rule**.
   The other arm: a clause in `planning.md`'s batch read, that its "what
   wrong looks like" names a place where the wrong can show (a roster
   that fields it, a turn that reaches it). It met in one phase, so it is
   under the bar.
3. *The shell traps*: 23 refusals in 2,525 calls, each before anything
   ran, a resend each; §161.5's close and 163d left them listed. No
   candidate.
4. *The temporary index* and *the derive ceiling* are TODO rows already;
   tranche 2 places them.

**The amendment's three items**, signed to be put here; 172e builds what
is signed. Each surface was read at HEAD.

1. *Retire the 500k hand-off trigger.* The record is the amendment's (7
   compactions, all automatic, at 201k to 530k; the harness's default now
   about 400k, under the trigger). The surface:
   - `process/planning.md` "Context: the hand-off trigger": the trigger
     bullet and "Who reads it" deleted; the section renamed "Context",
     keeping "No count below it" as "No count" (no doc asks a session to
     read or record its context; the harness compacts on its own) and "A
     check skipped". "Hand-offs" loses "at the trigger or otherwise".
   - `process/session-end.md`'s opening: a session ends at a stop where
     the user wants the next stretch fresh, or when the work is done; and
     AGENTS' routing row, with the same two.
   - CLAUDE.md "The context meter": one line naming the mod's shell
     guards (backslash, stdin, backticks) and its read tool, with the
     README.
   - The mod: `hooks/handoff.ts`, `withHandOff` in `register.ts`, and
     `tests/context-meter.test.ts`, which tests only `handoff.ts`.
   - Left as history: a closed round's paragraph in META-ROADMAP and
     TODO's closed Round 9 row.

   Lean: **as listed**.
2. *The session report at each phase close a session runs.* The record:
   `dafa596e` ran §171 from its kickoff to its close through 3
   compactions and wrote one report, at the end; `a063d10d`'s report
   counts one compaction where its transcript holds two, the second 20
   minutes before the report's commit. With no trigger, sessions run
   longer, and an end-of-session report is written further from what it
   reports. The surface:
   - `session-end.md`'s report bullet: at each phase close the session
     runs, and at its end if it ran past its last close; each entry names
     the steps it covers, as entries do now.
   - `retro/sessions.md`'s header ("One dated entry per session, written
     at the handoff ritual"), to the same.
   - `planning.md` "Phase close": the closing session writes its own
     report before the phase's summary.
   - `friction-scan.mjs`'s self-check, "the session count should equal
     the round's Claude entries", to the session ids the entries name,
     since one session may write several.

   Lean: **as listed**.
3. *The compaction column.* `friction-scan` prints each session's
   compactions, and per compaction its tokens, its depth (assistant
   records since the user last typed), the user's typed messages before
   it, and the minutes to the next commit touching WORKLOG. It is checked
   first against the four transcripts' counts (`dafa596e` 3, `a063d10d`
   2, `d4a610a9` 1, `13abe3f2` 1), with planted decoys it must reject (a
   result quoting the record's text). The header's "COMPACTIONS ARE NOT
   COUNTED" paragraph is rewritten, and `welfare-and-efficacy.md`'s list
   of columns with it. A row in TODO's Round 14, under a new "At the
   round's close": read the column against the round's friction lines and
   reports, and decide whether a rule is warranted. Lean: **as listed**.

**Tranche 1 signed** (the user: "Fully signed! 😁"), on every lean: rows
A/B and row C kept; no new rule or guard from the friction read; the
amendment's three items as listed, for 172e.

### 172d — tranche 2: the open rows, the papercuts and the scratchpad (2026-12-04)

**The open Round 13 row.** *A line for every unit* (151f), the user's to
write: 6 of 48 units carry a `description`, the six beasts
(`config/units.json`, counted today). Round 13 added five units, so the
set grew by five. By the cut's signed lean it carries to Round 14's TODO
as it stands at 172e, unless the user writes the lines before 172f.

**The three unplaced rows**, each with a place:

- *The derive ceiling, read like with like* (171f): to Round 14's TODO,
  with its closing board, by the cut's signed lean, at 172e.
- *A commit through a temporary index fails the hook* (169, and §170's
  close). Step zero, run here: `tests/build-id.test.ts` with
  `GIT_INDEX_FILE` pointing at an index that is not this tree's fails
  the same two tests with the same stamp (`0.6.0+nogit`,
  `0.6.0+nogit-dev`); without it, 12 of 12 pass. The hook unsets
  `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` only on its copy's
  branch (`.githooks/pre-commit:74`, whose comment names this hazard),
  and a commit through a temporary index with nothing else in the tree
  takes the other branch, so the variable reaches the tests' git. The
  probe stands in for the real commit, which has not been run through
  it. Lean: **fix it at 172e**, a guard on the path where the slip
  happens: the hook unsets the three for its checks on both branches,
  after reading the staged paths, which must still see the commit's
  index. Its planted failure is a docs commit by `git commit -am`,
  failing at HEAD and passing with the fix; its control, the same change
  by `git add` and `git commit`, passes both ways. The row is then
  ticked. The other arm: the row stays unplaced with the cause written
  in, and the workaround stays in TODO, which a session does not read
  before it commits.
- *The specials' self arm* (165a): stays unplaced until its first
  consumer, as signed at 165a and by the cut's lean.

**The papercuts still open.** Of the round's six: answered, the read
scripts that could not show their read (167e, replaced at `686dd4db`)
and §162's census (171c, corrected at `033af4ff`; 171c's census checks
each count on a second surface); placed above, the derive ceiling and
the temporary index. Two were left at their phase closes and neither was
met again (no friction line since names either):

- *The empty stylesheet from the dev-preview server* (167): seen once,
  `__probe.ready()` named the file and a restart fixed it. Lean:
  **left**.
- *The child read on the parent's old body* (170c): the stop caught it,
  as stops are for, and no cut since has changed a parent with a child
  by `extends`. Lean: **left**.

One slip names a tool gap that is still open: the probe kit's `drive`
takes an `until` it does not know from page script without refusing it
(168e-post; `src/dev/probe/index.ts:154` types the option, and page
script carries no types). Met once, so under the bar. Lean: **left**.

**The scratchpad.** No Round 13 entry; 172f archives it with its sweep
line.

The list 172e builds, if tranche 2 is signed on its leans: the
amendment's three items as tranche 1 lists them, with the compaction
row under a new "At the round's close" in TODO's Round 14; the hook's
unset on both branches, with its planted failure and control, and the
temporary-index row ticked; in TODO, 151f's row to Round 14 (unless the
lines land first) and the derive ceiling to Round 14; the self arm, the
measurement and oracles rows and ROUND-RULES unchanged. The oracle is
the rule docs' diff against this list, with the docs tests green.

**Tranche 2 signed** (the user: "That all looks good to me; signed! 😁"),
on every lean: 151f's row and the derive ceiling to Round 14, the hook's
temporary index fixed at 172e, the self arm unplaced, two papercuts
left, the probe kit's `until` left.

### 172e — the list built as signed (2026-12-04)

- *The session report at each phase close a session runs* (`e52472e9`):
  `session-end.md`'s report bullet, `retro/sessions.md`'s header (dated
  from this change, with the old rule named) and `planning.md`'s "Phase
  close", where the closing session writes its own report before the
  phase's summary; `friction-scan`'s self-check counts the session ids
  the entries name.
- *The compaction column* (`e620c03b`). `compact` counts the harness's
  `compact_boundary` records on the main chain, and `--compactions`
  prints each with its trigger, its tokens, its depth (assistant records
  since the user's last turn), the user's turns before it and the minutes
  to the next WORKLOG commit. The second surface is the `isCompactSummary`
  record after each boundary. Its first form counted both under
  `--since` and warned over the round (9 boundaries, 8 summaries):
  `18113fad`'s summary is timestamped 16 hours before its boundary, so
  the date filter split the pair. The pair is now read in file order, and
  the line warns only at a boundary without a summary or a summary
  without a boundary. Read over the round it gives the four known counts
  (`dafa596e` 3, `a063d10d` 2, `d4a610a9` 1, `13abe3f2` 1) and two more,
  `18113fad`'s (Round 12's close, 2026-11-28) and this session's; over
  every retained transcript, 35, each with its summary. `dafa596e`'s
  first gap was checked by hand: 13:51 EST to `000cd3b1` at 14:09, 19
  minutes. `tests/friction-scan.test.ts` plants a transcript with two
  compactions and the decoys it must reject (a tool result quoting the
  record, a subagent's boundary, another system record, a pair split by
  `--since`, a summary with no boundary); three mutants (the sidechain
  counted, the depth never reset, the summary judged by `--since`) each
  turned it red. The test first timed out beside the whole suite (the
  hook's 5 s default, a known trap, filed) and now carries 30 s, as
  build-id's spawning test does. TODO's Round 14 has the read under a new
  "At the round's close".
- *The hook's temporary index* (`eac3b4ef`). The hook reads the staged
  paths and the doc-test set through the commit's own index, then unsets
  `GIT_DIR`, `GIT_WORK_TREE` and `GIT_INDEX_FILE` before any check, as its
  copy's branch already did; the fuzz path tests read the saved list. The
  planted failure: this phase's friction line committed by `git commit
  -am` on the unfixed hook at `e620c03b` failed build-id's two tests with
  `+nogit` (exit 1). With the fix, the same change by `-am` passed
  (`ac5712e7`). The control, a docs change by `git add` and `git commit`,
  passed on the unfixed hook (`4466a3e8`, `4db7c46d`, `e2d3cf9e`) and on
  the fixed one (`eac3b4ef`, in the hook's copy). `git commit -- <path>`,
  the other form, passed on the fixed hook (`23cd2c98`; its first try
  failed only on a ticked TODO row longer than three lines, build-id
  green). The row is ticked.
- *TODO* (`23cd2c98`): 151f's row to the end of Round 14, with a note under Round 13;
  the derive ceiling to Round 14 beside the board; the self arm unplaced.
- *Not built: the trigger's retirement.* Its doc half (AGENTS' routing
  row, CLAUDE.md's meter paragraph, `planning.md` "Context",
  `session-end.md`'s opening) is written and held as
  `scratch/172e/item1.patch`, since it would be false while the mod still
  prints its line past 500k. The mod's half is under `.claude/`, which
  this session may not edit (the harness refused it; the slip filed is a
  `git rm` that ran beside the refused edits, restored from HEAD at once).
  `scratch/172e/register.ts` holds the mod's `register.ts` with the
  hand-off line taken out (153 lines to 112: the import, the PowerShell
  handler, `withHandOff` and `head`), not type-checked against the
  engine's declarations; with it, `hooks/handoff.ts` and
  `tests/context-meter.test.ts` go. Put to the user.

*The oracle*, the rule docs' diff against the signed list: `git diff
--stat 1f358517..HEAD` over AGENTS.md, CLAUDE.md, ROUND-RULES.md,
`process/`, the hook and `.claude/` shows
`planning.md`, `session-end.md` and `welfare-and-efficacy.md` (items 2
and 3) and the hook, and nothing else: the trigger's half is not in it,
and `measurement.md` and `oracles.md` (rows kept) are unchanged. The docs
tests ran green on each commit.

**The trigger's retirement, landed.** The user made the mod's half by
hand, since the harness refuses edits under `.claude/` to a session
started from another session, and every session in this chain was
started from a card (papercut filed): `scratch/172e/register.ts` copied
over `hooks/register.ts` (byte for byte, by `cmp`) and `hooks/handoff.ts`
deleted. With it, `tests/context-meter.test.ts` deleted and
`item1.patch` applied (AGENTS' routing row, CLAUDE.md's meter paragraph,
`planning.md` "Context", whose "No count" now names the compaction
column, and `session-end.md`'s opening). `register.ts` type-checks
against Claude Code 2.1.335's declarations (the plugin-authoring skill's,
in a scratch tsconfig, as the mod's README says): exit 0, and a copy
still calling the removed `withHandOff` fails it (TS2304, exit 2). The
mod loads in the next fresh session, so this session has not seen it
load. The oracle now adds AGENTS.md, CLAUDE.md, `.claude/`'s
`register.ts` and `handoff.ts`, as the signed list has them.
The landing is in two commits, not one: `tests/context-meter.test.ts`'s
deletion was staged when the papercut's line was committed, so it rode
into that commit (`c55efe6f`), and the rest is `38086fbf`. The tree is
as signed; the history is left as it is (slip filed).

### 172f — the archive, and Round 13's close put to the user (2026-12-04)

By `process/planning.md` "Round close" and "Phase close":

- *§172's friction read.* Four lines, all this session's and all at 172e,
  no `distress`: three slips (a `git rm` under `.claude/` that ran beside
  two refused edits, restored from HEAD; the hook's 5 s timeout met again
  by a spawning test; a staged deletion that rode into the next commit,
  `c55efe6f`) and one papercut (the harness refuses edits under
  `.claude/` to a session started from another session). The papercut is
  the harness's rule, not one of this repo's, and the user made the mod's
  half by hand; the slips are known shapes. Nothing new for the user: a
  kickoff the user starts fresh, rather than from a card, can edit the
  mod, as the user floated for Round 14.
- *The Cursor's hand-off pass* at the round's close: NEXT rewritten to
  172f's read and Round 14's kickoff; the test line re-pointed at
  `38086fbf`'s full run (4290 in 302 files, the context meter's four
  tests deleted with its hand-off line); the last phase §172. 1,892
  characters of 3,900.
- *Archived:* ROADMAP as `archive/post-163-roadmap.md`, with §172
  condensed and 172f ◐; `round-13-spec.md`; `retro/sessions.md` as
  `archive/sessions-round-13.md`, after this session's report and §172's
  summary; ROUND-RULES.md as `archive/round-13-rules.md` (no rule); the
  scratchpad as `archive/retro-scratchpad-round-13.md` (no entry); this
  file as `archive/worklog-phase-172.md`. Each live file starts fresh
  with its header, the ROADMAP and WORKLOG at §173, Round 14's kickoff.
- *Written:* META-ROADMAP's Round 13 marked closed, with its CLOSED
  paragraph and the sequence line; HANDOFF's closed-rounds line (the
  section 7,135 of its 8,000 characters by the docs test's measure,
  Round 13's line 573, no fold, as the kickoff predicted), its Current
  state's span to Round 13, and `archive/closed-rounds.md`'s paragraph;
  TODO's Round 13 marked closed; the scratchpad's sweep line.
- *The playtest:* 172c's smoke on the uploaded build, as signed with
  the cut. *The audit round:* none, since no cluster closed.
- *Not yet:* the push, at the user's read of this step.

### 172f signed (2026-12-04)

Signed: "Signed! 😁", over the close as built at `1f0b896e`. §172 and
Round 13 close with it, and `main` is pushed.
