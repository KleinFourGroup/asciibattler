# WORKLOG — Round 14 (Neutrals)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 14's phases before this one:
[archive/worklog-phase-174.md](archive/worklog-phase-174.md) (the
kickoff, §173, and the design, §174, with every fork's arms and the
user's signs),
[archive/worklog-phase-175.md](archive/worklog-phase-175.md) (the split,
a trial: the sites before and after, the mapped replay and its blind
pair, the verdict kept),
[archive/worklog-phase-176.md](archive/worklog-phase-176.md) (`affects`
as flags: the audit of every reader, the exhaustive equivalence and the
plant battery, the camp-anchor revert cut),
[archive/worklog-phase-177.md](archive/worklog-phase-177.md) (the aura
healer: the druid and its Bloom, the probes that set its heal, the
readout and the hand-over a scaled status needed, the carriers without
`self`),
[archive/worklog-phase-178.md](archive/worklog-phase-178.md) (totems:
the seam, the look, the user's four layouts and their trees, the
Wellspring's own status, the probes that set the numbers, the bots'
rule built and unwired),
[archive/worklog-phase-179.md](archive/worklog-phase-179.md) (camps as a
wager: what a raid costs and why, a camp once a fight, press on and its
screen, the sizes and prizes, the level budget left out) and
[archive/worklog-phase-180.md](archive/worklog-phase-180.md) (the
closing board: `fights.csv`, the prior and roster tables with the druid,
the board and its pair against §171's, the sheet's two re-pins, Rats'
Nest's lever probed and its verify board, the slowdown split on one
machine). Round 13's are `archive/worklog-phase-165.md` to
`archive/worklog-phase-172.md`.

## Phase 181 — the close

The phase's inputs, by pointer: [ROADMAP.md](ROADMAP.md) §181;
`process/planning.md`, "Round close" and "The scratchpad sweep";
META-ROADMAP §"Round 14 — Neutrals" and §"Round 15 — The split";
`round-14-spec.md`; TODO's Round 14 rows, Round 15's, and "Not yet
placed"; §172, the last round close (`archive/worklog-phase-172.md`).

### The kickoff's audit, and the cut put to the user (2026-12-17)

Read at `1d1c093e`:

- *What the close holds.* ROADMAP §181's five items (`0.7.0` and its
  upload, the round's exit by clause, Round 15's charter against the code
  with the balance audit placed in it, the process read with the
  compactions' read, the archive), and the round close by `planning.md`:
  the archive, the scratchpad sweep, META-ROADMAP's status, the Cursor,
  the upload, the keep test over the round's rule lines (the user signs
  the list), a playtest proposed. The exit to read (META-ROADMAP §"Round
  14"): the split kept over its bar or reverted; totems and the aura
  healer in play; the board. The release: totems on layouts, the aura
  healer, camps as a wager. The save: a World bump (`team` on every
  unit), then a Run bump and a World bump (§179). Its three decision
  points are each marked decided. The spec's "Signed before the kickoff":
  each round ends in an upload; each seam ships with a headless test, its
  planted failure and a consumer in play; the board as paired same-seed
  deltas against §171's; TODO's Round 14 rows, each with its signature;
  what Round 13 hands on (the board aura's look, the camp shaman's reach,
  a `description` on every new ability, a prior-table row or a PENDING
  for a new draftable, snipers slow and heavy for a new ranged unit).
  ROUND-RULES holds no rule.
- *The upload.* `package.json` reads `0.6.0`, the uploaded build
  (`0eb9e15f`, tag `v0.6.0`), 140 commits behind HEAD, 149 files changed
  under `src` and `config`. Since it, by id (`scratch/181/ids-since.mjs`,
  which first reproduced §172's record of `0.5.0` to `0.6.0` exactly):
  units 48 → 53 (the druid, the shrub, and the healing, Wellspring and
  frailty totems); abilities 49 → 53 (`bloom`, `totem_mend`,
  `totem_wellspring`, `totem_wither`); statuses 12 → 15 (`wellwater`,
  `blooming`, `frailty`); layouts 11 → 15 (`tavern`, `fountain`,
  `ravine`, `forestShrine`); the encounters, packets, idols, camps,
  events and characters unchanged by id; no id removed. World v44 → v46
  (`src/sim/World.ts:95`), `RUN_SCHEMA_VERSION` 52 → 53
  (`src/run/Run.ts:309`), so a `0.6.0` run should be refused as stale, a
  prediction 181b checks in the built game. By the version rule
  (META-ROADMAP §Round 8, "The version") a change in play and a rejected
  save each move the middle number: `0.7.0`.
  `output/itch/asciibattler-0.6.0_0eb9e15.zip` is on disk, the zip
  check's failing control. Played by no one yet: §180's Rats' Nest rats
  and Bloom's reach.
- *The keep test's range.* Round 13's close to now,
  `26f3a2d0..1d1c093e` (123 commits): AGENTS.md, CLAUDE.md,
  ROUND-RULES.md, the hook and the context meter's mod unchanged, so no
  guard was added. Three `process/` files from six commits. By 140d's
  definition (a directive at the range's end absent from every rule doc
  at its start; facts and pointers don't count), 3 rows:
  `measurement.md`, a local batch on 12 worker processes at most
  (`f8b71701`, marked signed at `d30e0f1f`, 179h); `oracles.md`,
  estimate before naming remedies (`2dbec594`, signed at §177) and quote
  a bar's reference from its home (`884667d2`, signed at §178's close).
  Not rows: `browser-pane.md`'s line that `drive` withdraws at a press-on
  offer (`e4037b79`, a tool's behaviour) and `measurement.md`'s two-box
  limit (`324b6b9e`, a fact).
- *The friction log.* 48 lines tagged §173 to §180 from five sessions:
  38 `slip`, 10 `papercut`, no `distress` (§173 1, §174 1, §175 3, §176
  3, §177 5, §178 7, §179 16, §180 12). Each phase close gave its own
  lines a disposition. Four lines tagged 172e were filed after §172's
  read. The patterns the closes listed: §179's, a number said to show more
  than it did (six slips; its line dropped by the user, with "if it comes
  back, a guard"); §180's three (a box's pace, signed as a revisit after
  the rework; the board report writing into its board, a TODO row; the
  last run-log entry holding the answer, listed).
- *The compactions* (`npm run friction-scan -- --since=2026-12-04
  --compactions`, saved as `scratch/181/friction-scan-kickoff.txt`): 25
  in Round 14's five sessions, all `auto`, at 244k to 379k tokens; two
  more on 2026-12-04 belong to `4ae55d0a`, Round 13's closing session.
  The counts agree with the two reports that give one (§179's eight,
  §180's six).
- *The session reports.* 7 reports from 5 sessions, and the phase
  summaries of §174 to §180.
- *The scratchpad.* No Round 14 entry.
- *The open TODO rows.* In Round 14, six: the compactions' read (here); a
  proof that sees scenery beside a camp member; `oracle reach` reading
  stale records undated; the units' lines (151f), the user's to write;
  three ways a squad still stands still; a camp that comes back after
  about four turns. In "Not yet placed", seven: bridges, roads and
  floors, and the layout editor's symmetry and brushes (each "placed at
  Round 14's close"); a focus on scenery behind breakable cover; the
  specials' self arm, carried to its first consumer; claiming a totem,
  and a camp's shrine; build-id's timeout; the catalogs left as found.
- *Round 15's premises, first read.* `Run.ts` is 4,317 lines and
  `World.ts` 2,675 at HEAD, against the charter's 4,025 and 2,432 (at
  `943c7cff`). The balance audit sits in TODO's Round 15, signed at §173
  to come with its rework after the split's proof, and "placed in Round
  15's charter at Round 14's close"; META-ROADMAP's entry names the split
  alone, with no release. Round 15's TODO also holds §180's rows: the
  slowdown and its bisect leg, the fire channel, the telekinetic and the
  cavalier, the box's `hcloud` context, `fights.csv`'s outcome, the
  report guard, and a box's pace to revisit after the rework.
- *HANDOFF.* Closed rounds at 7,168 of 8,000 characters, the Cursor at
  1,879 of 3,900; a Round 14 line of about 600 brings the section to
  about 7,770, under the cap with no fold (predicted).

**The cut, put to the user.**

- **181a — the round's exit by clause, and Round 15's charter against
  the code** (`stop`). Round 14's exit, release line, save clause, the
  spec's rules and its decision points, each with the record or the probe
  that shows it; Round 15's charter, its in-scope bullets and its TODO
  rows re-read at HEAD, with the balance audit written into the entry as
  signed at §173 (the audit first, the split, then the rework; a rework
  larger than a phase or two becomes Round 15.5). WORKLOG, META-ROADMAP
  and TODO, no smoke. A decision point: Round 15's charter stands as
  amended, or is amended further.
- **181b — `0.7.0`, the tag and the zip** (`none`). As at 172b: `npm
  version 0.7.0 --no-git-tag-version`, its commit, an annotated tag
  `v0.7.0`, neither pushed; `itch-zip.mjs` on the clean tree and its
  `--check`, with `0.6.0`'s zip as the failing control; in the pane: the
  build ID, the fonts, the dev handles undefined, a `0.6.0` run refused
  with the menu's message and the slot's text kept, and the control that
  passes, a new `0.7.0` run saved and continued. If the `0.6.0` run
  continues, the release's save line goes to the user before the tag. An
  itch changelog drafted (`scratch/181b/changelog.md`), with where each
  new thing is likeliest met.
- **181c — the smoke, the upload and the playtest** (`stop`, the
  user's). Firefox and Edge: the build ID; a `0.6.0` run refused if one
  is on itch; a new run with a battle and sound, and where the run offers
  them, a totem layout, the druid's Bloom, a press on at a camp, Rats'
  Nest (181b writes where each is likeliest met); `main` and the tag
  pushed at the user's word. The round's playtest is offered on the
  uploaded build.
- **181d — the process read** (`stop`, in two tranches). First: the keep
  test over the 3 rows, each with its record and a keep or a delete; the
  48 friction lines, slips counted by trap across the round; the
  compactions' read by its TODO row (each compaction's depth and the
  minutes to the next WORKLOG commit against the friction lines and the
  reports: a slip, a lost call or a report that names one is the cost; no
  cost, no rule); the candidates with their instances. Then: TODO's six
  open Round 14 rows and the seven unplaced ones, each given a round; the
  papercuts still open; the scratchpad, empty.
- **181e — the list built as signed** (`none`). The deletions and
  promotions, a guard if one is signed (its planted failure, a control
  that passes), TODO's moves; the oracle is the rule docs' diff against
  the signed list, with the docs tests green. No smoke.
- **181f — the archive and the round's close** (`stop`). ROADMAP to
  `archive/post-172-roadmap.md` and a fresh one opened at §182 with Round
  15's charter; the spec, the session reports (as
  `archive/sessions-round-14.md`), the rules (`archive/round-14-rules.md`)
  and the scratchpad (`archive/retro-scratchpad-round-14.md`) archived,
  this file to `archive/worklog-phase-181.md`; META-ROADMAP's CLOSED
  paragraph; HANDOFF's closed-rounds line and `archive/closed-rounds.md`;
  the Cursor at Round 15's kickoff by the hand-off pass; TODO's Round 14
  marked closed; pushed.

No snapshot bump, no RNG stream, no number moved, no box. No step stages
a path the hook's smoke watches (`.githooks/pre-commit:120`), so the
smoke fires on none: 181b stages `package.json` and its lock; 181e stages
docs and TODO, and a guard signed at 181d would live in its own tool and
test.

The leans put with it: `0.7.0`, with a `0.6.0` run refused; the upload
(181b, 181c) after 181a and before the process read, as at every round
close since §140; the keep test over the rule docs only, 3 rows; §179's
and §180's patterns listed at 181d with their instances and not put again
as candidates, since each has its answer, unless the round's record
shows an instance after its answer; the compactions read by the TODO
row's measure; 151f lands in §181 if the user writes the lines before
181f, and otherwise its row carries to Round 15 as it stands; 181c's
smoke is the round's playtest, and no audit round, since META-ROADMAP
v2's rounds close no cluster.

### The cut signed (2026-12-17)

Signed: "That looks great, Claude! 😁 Signed!", over the cut as put and
its seven leans. The stretch it opens runs to 181a's stop.

### 181a — the round's exit by clause, and Round 15's charter against the code (2026-12-17)

Read at `ccfbd84a`. The evidence for each seam was gathered from the
six phase worklogs by a read-only agent and checked here against the
lines it cited before any of it was written down. Where §179's record
names no failing run, a probe ran each step's new tests on the code
before it (below).

**Round 14's exit (META-ROADMAP §"Round 14"), by clause:**

| Clause | Holds? | Evidence |
|---|---|---|
| The split kept over its bar or reverted | yes, kept | §175: the four teams byte-identical under the declared mapping, the mapped replay 34 of 34 and the fuzz diff identical on both shapes; its plants caught (a camp member spawned as scenery, the replay 18 of 34 and the fuzz diff 3 of 5 files; camp members dropped from the targetable, 28 of 34), and `sameSide` as `===`, blind to both proofs, caught by its unit test (`archive/worklog-phase-175.md`, 175c and "§175's close") |
| Totems and the aura healer in play | yes | at HEAD: the three totems on three new layouts (Fountain's Wellspring, Ravine's eight frailty, Forest Shrine's four healing), and all four new layouts in every act's pool (`config/sectors.json`); the druid uncommon and draftable, Bloom on its allies and itself since 180h, drafted by all three characters, in 1,479 of the roster table's 28,039 battles (180e); the druid read in play at 177d, the totems at 178o |
| The board | yes | §180: §171's lines line for line at v12, paired on the seeds, 17 rows (BALANCE 2026-12-15: two under 0.05, the forced Queen alone past a Bonferroni line for 17, both up); read and signed at 180f, the sheet re-pinned at 180g and 180i, and the verify board after the content changes (BALANCE 2026-12-17) |

**The spec's rules.** *Each seam with a headless test, its planted
failure and a consumer in play*, phase by phase:

- §175, the split: above. Its consumer is every team reader; the split
  moved no byte, so it had no play read of its own, and §176 to §178
  built on it.
- §176, `affects` as flags: `affects.test.ts`, 576 checks of its
  equivalence; twelve plants, each caught by the tests
  (`scratch/176/plants.txt` holds twelve; the entry's "Thirteen" is a
  miscount); in play in the attack editor (read good at §177's cut). The
  camp-anchor revert's cut: its flipped test fails at `060a99dc`, read
  good on rubbleQuarry.
- §177, the aura healer: Inspire and Drive without `self` (three tests,
  each failing on the old code), the druid's aura (four `affects` plants
  failing), the readout's sources and `blooming`'s hand-over (each with
  its plants); the druid read in play at 177d.
- §178, totems: nine seams with their tests and plants, each caught
  (the neutral auras from the scenery's viewpoint, a totem's colour and
  `onBoard`, defense below 0, the layout's `totems` and the editors, the
  shrub, the totem rule, authored trees, a neutral's colour and wood,
  `wellwater`); in play on the three layouts, read at 178o.
  The totem rule's consumer is the totem probe alone: unwired at 178n,
  signed. `placeTotems`, a dev board's helper, records a control without
  describing it; it ships nothing.
- §179, camps as a wager: 179b's dial, four plants caught; 179d's six
  new tests failed on the old code; 179g-post, eight breaks each caught.
  For 179e, 179f, 179g and 179h the record names the tests but no
  failing run, so the probe below. In play: the user's reads at 179g and
  179h.
- §180: `fights.csv` (a dropped turn fails `fights.test.ts`); Bloom to
  allies only (the old reach put back fails `druid.test.ts` twice); Rats'
  Nest's cap (`ratsNest.test.ts` fails on the old config). In play: read
  on the board only; 181c is their first play.

*§179's probe* (`scratch/181/plant-179.sh` for 179e, then
`plant-179b.sh` and `plant-179-read.mjs` for the rest; a worktree in the
session's scratchpad with a `node_modules` junction, both removed after).
For each step: its parent's code with the step's own test files laid
over it, then the step's commit as the control that must pass. 179e ran
its test files together; the rest ran the step's `src` test files one
at a time under a 120 s limit, since the first form hung on 179f, and
left out the integration and chaos suites, which re-pin journals that
move with any change in play.

| Step | On the code before it | At the step |
|---|---|---|
| 179e, a squad sent at a camp gets there | 7 fail: four ordered-rubble tests, the ranged yield, the healer's two swaps | 44 of 44 |
| 179f, press on in the sim | 10 fail (the cap's draw and the fallen ledger, the tally copied, an un-wiped camp paying nothing), and `pressOn.test.ts` never ends: it waits for an offer the old code never makes | 128 of 128 |
| 179g, press on on the screen | 2 fail (a press's cost, what the offer puts at stake); two files can't load, their modules new | 85 of 85 |
| 179h, the sizes and the prizes | 9 fail (the reward schema's level, the camp dial three times, a captive's level, `levelDelta`, a camp at the squad's level, the spawn's two) | 523 of 523 |

So every §179 step's new tests can fail, and fail on the behaviour the
step added. The record's gap was in what was written down, not in the
tests.

*The board as paired same-seed deltas against §171's:* the table's third
row. *An upload:* 181b and 181c. *TODO's Round 14 rows:* the forest's
half cover (178e, the shrub), the camp-anchor revert (cut at 176b), the
derive ceiling (180d), each ticked; the units' lines (151f) carried; the
compactions' read at 181d. *What Round 13 handed on:* the board aura's
look, motes, signed at 178c; the camp shaman's reach kept as built,
camps one side to each other (174a, B3); a `description` on each of the
four new abilities (`bloom`, `totem_mend`, `totem_wellspring`,
`totem_wither`); the druid's prior-table row at v12 (180b); no new
ranged unit, so "snipers slow and heavy" met nothing (the druid's
`ranged` is 0, Bloom an aura; a totem casts no shot).

**The release line** ("totems on layouts, the aura healer, camps as a
wager"), in config at HEAD: totems on Fountain, Ravine and Forest
Shrine; the druid; a camp paying once a fight and staying dead, press
on, camps level with the squad and three paying a prize. Beyond it: the
shrub and authored trees, Tavern, Rats' Nest's cap, Bloom's reach.
Units 48 → 53, abilities 49 → 53, statuses 12 → 15, layouts 11 → 15, no
id removed (the kickoff's audit).

**The save clause** (a World bump, then a Run bump and a World bump):
World v44 → v45 at 175c (`90e4fa01`, the neutral team split into camp
and scenery), Run v52 → v53 at 179d (`5defec62`) and World v45 → v46 at
179f (`4c9ea55e`), as the charter predicted. 181b checks a `0.6.0` run
in the built game.

**The decision points.** The trial's bar: as written (174a). Camp levels
per act or a budget: no offset (179c), a camp at the squad's level and
no budget (179h). A totem's side: the enemy's (§173's spec, C1).

**The scope guard.** The charter writes none.

**Built otherwise than the charter wrote it**, each signed: the camp
level fork re-cut as camps as a wager (179c); the aura healer's aura on
a status of its own, `blooming`, not `rejuvenate` (177d), and since 180h
on its allies and itself, not neutrals (180f); a third totem, frailty,
and the bots' rule that breaks the enemy's totems first (the spec's C5)
built and unwired, so the bots leave totems (178n); Inspire and Drive
without `self`, their carriers' base stats raised (174a, B5; 177a).
GOTCHAS.md gained no entry; four were brought up to date at 175c for the
split.

**Round 15's charter at HEAD**, written into META-ROADMAP as signed at
§173 (the diff is this step's commit):

- *The balance audit and its rework*, in the charter, its scope, its
  decision points and its exit, in the order signed: the audit, the
  split, the rework after the split's proof; a rework larger than a
  phase or two becomes Round 15.5. A Coverage map row. One change from
  §173's wording: the audit reads Rounds 9 to 14, not 9 to 13, since
  §180 made two content changes from a board read and a probe (Rats'
  Nest's cap, Bloom's reach).
- *The split.* `Run.ts` 4,317 lines and `World.ts` 2,675 at HEAD
  (Round 14 added 20 and 135). The charter's old count for `World.ts`,
  2,432, transposed the 2,423 it had at `943c7cff` (TODO's figure); the
  charter now gives today's. Its first candidates stand: the event
  phase's fields (`eventStep`, `eventFlags`, `Run.ts:566`, `:576`) and
  the deck (`deckShuffleIndex`, `drawTurnHand`).
- *Release and save* unchanged: none, the one round with nothing for a
  player (a retune the audit suggests waits for a round with an upload);
  a Run bump only if the shape moves.
- *TODO's Round 15*, 12 rows: the audit and the split, which the
  charter names; §123's leads and the census's, which it names as U4;
  the seed rescan script; the slowdown and its bisect; the box's
  `hcloud` context, `fights.csv`'s outcome, the report guard and a box's
  pace to revisit; the fire channel; the telekinetic and the cavalier.

**The calls, with the session's leans:**

1. *Round 14's exit* is met by every clause, with the record's gaps
   named above and §179's closed by the probe. Lean: met.
2. *Round 15's charter* stands as amended, with Rounds 9 to 14 for the
   audit. Lean: sign it.

**181a signed (2026-12-23)**, both calls (the user: "Absolutely and
enthusiastically signed! 😁"). Round 14's exit is met. Round 15's charter
stands as amended, its audit over Rounds 9 to 14.

### 181b — `0.7.0`, the tag and the zip (2026-12-23)

**Built.** `npm version 0.7.0 --no-git-tag-version` changed
`package.json` and the lock file; the commit `fff5ce3f`, and after the
refusal below was read, the annotated tag `v0.7.0` (message `0.7.0`).
Neither is pushed. Nothing under `src`, `config` or `public` has changed
since `a4f32dfe`, 180i's commit. The commit's hook ran the full suite:
4510 tests in 314 files, green, typecheck clean, the smoke skipped (no sim
path staged), as the cut predicted.

*Its first try failed on a timeout*, not a finding: the docs test's link
check took 5,180 ms beside the suite against vitest's 5 s default, and
162 ms alone, with no dead link reported. It got 30 s, as its neighbour the
home-folder check has, in a commit of its own ahead of the version
(`c639e556`; a planted 1 ms fails it). Filed as a papercut.

`node scripts/itch-zip.mjs` on the clean tree:
`asciibattler-0.7.0_fff5ce3.zip`, build ID `0.7.0+fff5ce3`, 39 entries,
1,555,956 bytes (`0.6.0`'s: 39 and 1,548,380; the file lists are the same
but for the hashes in the names, and nothing was added under `public/`),
the build's hash `3ef0b016…c7b6200e`. `--check` against the build, run on
its own, exit 0; the control, `0.6.0`'s zip against this build, exit 1
("the extracted tree hashes d132378b…, the build 3ef0b016…").

**In the pane** (Chromium, `itch-preview` over `output/itch/current`,
started fresh): `<html data-build>` and the menu's corner read
`0.7.0+fff5ce3`; JetBrains Mono, DejaVu Sans Mono and ASCIIbattler Glyphs
loaded; `__probe`, `__game` and `__diag` undefined; one inline script and
one module bundle; no console error.

**The run `0.6.0` saved, refused.** The origin's slot held the run 172b
left there: format 52, stamped `0.6.0+0eb9e15`, 8,170 characters, SHA-256
prefix `5f753f79b134b48a`. With `0.7.0` served, the menu read "This run was
saved by an older version of the game and can't be continued. Your settings
and unlocks are kept.", with New run, Settings and Credits and no Continue.
The pane opened the game before the slot was read, so there is no read from
before the first boot; the text still carried `0.6.0`'s stamp after it, and
a second boot left it unchanged to the character.

**The control that passes.** A new run with the Soldier on seed 41, typed
into the menu's seed box, opened The Periphery and saved at format 53
stamped `0.7.0+fff5ce3`; the finished journals grew from 6,732 to 7,688
characters as the refused run's journal moved there. On a reload the menu
offered Continue with no message, and Continue opened that map. After the
opening event (25 bits), the first fight was the Brigands on The Tavern. In
the hidden pane the skirmish ran to the press-on offer, the enemy gone and
the Rat Burrow standing: "Click a camp to press on, or Withdraw (R)",
"Pressing on puts up to 2 morale at risk", two archers left. A click on a
rat pressed on; the archers cleared the burrow and one fell (morale 36 to
35), and the reward screen read "Rat Burrow — 8 bits". Turn 2 opened with
"Skirmish won"; a second reload continued there with the slot unchanged. No
failure plate, no console error. The slot holds this `0.7.0` run, for the
next upload's check.

**The changelog** for the itch page, drafted for the user to post:
`scratch/181b/changelog.md` (off git). Its claims are read from config at
HEAD (the camps' sizes and tables, the totems' and Bloom's lines and
radii, the druid's rarity, the layouts' names and pools), from 179e (stuck
presses 80 to 39 of 1,730) and from 180h and 180i (Rats' Nest under level 6,
0.80 morale a fight to 4.74), and the refused run above.

**Where each is met, for 181c's smoke.** A node's fight and its recruit
offer are drawn on streams keyed to the node, so a scan reads both off the
map without playing (`scratch/181b/seedscan.ts`, seeds 1 to 300 by three
characters). A real walk by the run's own commands (`seedwalk.ts`) gave
the scan's board, encounter and offer at every node of the first two seeds
below, for all three characters, and the pane the first node of seed 41:

- **Seed 41**, the left node and then straight down twice: the Brigands on
  The Tavern (a druid in the draft after it), Rats' Nest on the Forest
  Shrine (four healing totems), the Brigands on the Fountain of Youth (the
  wellspring).
- **Seed 243**, the leftmost node each time: the Rat Hunt on the Forest
  Shrine (a druid in the draft), the Rat Hunt on the Cursed Ravine (eight
  frailty totems; a druid again), then the Cats, an elite, on The Tavern.

- **Seed 40**, the left node: the Rat Hunt on the Fetid Pond, with the
  Ghoul Nest and its captive (`campscan.ts`, the first battle's world
  read for its camps). On seed 20 the left node has the Banshee Barrow and
  the middle one the Frost Coven.

A reward taken at the opening event that changes the draft's size or
weights would change an offer. Elsewhere the three camps that pay a prize
stand on the Labyrinth (the nest), the Fetid Pond (the nest or the barrow),
the Icebergs (the coven) and act 3's procedural boards (the nest or the
barrow).

*DESIGN corrected:* "Who an effect reaches" still gave Bloom neutrals,
which 180h took away; the druid's own paragraph was right.

**Not verified:** Firefox and Edge, the itch frame, sound by ear, a totem
or a druid seen in this build, a prize camp: 181c.

### 181c — the smoke, the upload and the playtest (2026-12-23, the user's)

The user uploaded `asciibattler-0.7.0_fff5ce3.zip` and read the smoke as
the session listed it (in Firefox and Edge: the build ID, a `0.6.0` run
refused if one was on itch, a fight with sound, and the three seeds):
"Smoke went perfectly, Claude! 😁 Everything is up on itch; let's push
it!" Those reads stand on the user's word; the session saw no report of
them. Which seeds were played, whether a `0.6.0` run was on itch to
refuse, and what Rats' Nest's stronger rats and Bloom's reach felt like,
asked with the smoke, are not recorded beyond "perfectly". By the cut's
lean the smoke is the round's playtest. Pushed at that word: `main` at
`54e3606a` and the tag `v0.7.0`, both read back from the remote.

### 181d — the process read, tranche 1: the keep test, the friction read, the compactions and the candidates (2026-12-23)

The instruments, off git: `scratch/181d/seek.mjs` searches the round's
transcripts for what a session wrote or ran, each call once by its id,
and reads a compaction's summary, the user's messages or a result only
when asked. Its control (`seek-control.mjs`) plants a doc quoted in a
result, a call streamed twice and a subagent's text, which it must leave
out, and passes. `near.mjs` puts each friction line beside the last
compaction before it in its session. 172d's `traps.mjs` counts the
guards' refusals, its control passing. The transcripts are the round's
five (`08ed7d00`, `6aa05ff1`, `16f99096`, `a177cb2d`, `fd2c4fdd`); this
session is left out except for its one friction line and one compaction.

**The keep test** (3 rows, `26f3a2d0..HEAD`):

- *Row 1: `measurement.md`, a local batch on 12 worker processes at most,
  counted over everything running at once* (`f8b71701`,
  2026-12-14T17:20Z, user-signed; from 14 + 10 workers at once and then
  22 on the user's PC). Named as the reason for an action the same hour:
  179h's two level probes and its squad-swap batch each ran on 12, "12
  workers in total". In §180, 180a's walk and 180h's first Rats' Nest probe
  ran at 12 and the other local runs found at 8 or fewer, but 180h's
  second probe ran sixteen processes at once, 2026-12-16 16:31Z to 16:52Z. That broke the
  cap. No line was filed and the user was not told it was over; a
  progress note gave the count alone. Filed now, as retrospective. Lean:
  **keep**, and move its number to where a session can't lose it
  (candidate 1).
- *Row 2: `oracles.md`, estimate before naming remedies* (`2dbec594`,
  2026-12-07T14:40Z, from 177d's bar). §178's cut asked for a desk
  estimate before the totem probe, and 178j wrote one before its first
  run; 179a's entry names the row by its title as what would have caught
  its wrong prediction. Probes with a bar came after it at 178j,
  178o, 179a and 180h, and no line files a remedy that the desk would
  have ruled out. Lean: **keep**.
- *Row 3: `oracles.md`, quote a bar's reference from its home*
  (`884667d2`, 2026-12-11T23:43Z, from 178j's remembered band). §180's
  cut gives its bar's reference as BALANCE "Per-kind target bands",
  signed 2026-11-05, which is the doc and the date the row asks for, and
  the section was opened again before the bar was read at 180f. No text
  names the row. The slip has not come back: 179a's 75 % says it is a
  judgement, and 180h's bar uses the same signed band. Lean: **keep**.

**The friction read.** 49 lines (§173 to §181): 38 `slip`, 11
`papercut`, no `distress`. The kickoff's 48 and 181b's one. By trap:

| Trap | Lines | Where |
|---|---|---|
| Acting or claiming before reading or checking | 15 | 173, 174a, 175c, 176, 177b, 177d, 177d-post, 178a, 178e, 178j; 179g twice, 180d three times |
| A number said to show more than it did | 8 | 179a, 179c, 179g-post, 179h three times; 180h's "won", 180i's box hours |
| A reader or a probe that measured something else | 5 | 175c, 177a, 178g, 178o, 179c |
| The shell | 6 | the stdin guard twice, `npx tsx -e` and a bare `&` (`slip`); the backslash guard at 177d-post and 180 (`papercut`) |
| A test's time limit beside the suite | 2 | 179, 181b (`papercut`) |
| `oracle reach` reading stale records | 2 | 175d, 176 (`papercut`; a TODO row) |
| The box | 2 | 180b's `hcloud` context, 180d's slow box (`papercut`; TODO rows) |
| The user's machine or dev server | 2 | 179b's plants in the live tree, 179h's two batches |
| Once each | 7 | 176a's staging, 178o's text under the wrong heading, 180g's report over a board's own, 180h's ceiling set before shipped ran (`slip`); the hand-picked seeds, TODO's stale raid row, 180a's fixture (`papercut`) |

- *Acting before reading.* The first ten are the closes' own count
  (§178's); the five after are this read's. Of those, 179g's two were
  fixed before their commit, and 180d's cost a failed create and about
  ten minutes. The user answered it at §175's close ("Agreed; no need for
  a rule. It's already covered."), and rows 2 and 3 took its two dearest
  forms.
- *A number said to show more.* §179's close dropped the line put for it,
  with a guard to follow if it came back; it came back once at 180h, and
  the guard is the `fights.csv` row (TODO, Round 15).
- *A reader that measured something else.* All five were caught by a
  known answer, a smoke run or a control before a number was used, which
  is what `oracles.md` asks a control for.
- *The shell.* The guards refused 24 calls of 3,148 before they ran
  (backslash 20, stdin 3, backticks 1; three look like 173's checks of
  the mod), against 23 of 2,525 in Round 13. The dear one was not a
  refusal: the ten minutes on `npx tsx -e`, one line in the whole log.

§179's and §180's patterns are listed and not put again, by the signed
lean: no line since 2026-12-17, when the last was answered, repeats one.

**The compactions** (the TODO row's measure). 26: 25 in the five
sessions and one in this one, all automatic, at 244k to 379k tokens. The
next WORKLOG commit came 1 to 448 minutes after, 14 at the median; the
448 was a wait on boxes. 26 of the 49 lines fall within an hour of one.
Six whose cause could have been a summary were traced in the transcripts
(174a, 176, 177b, 177d, 178j, 179g-post) and the rest read by their
text: one came from a summary, 174a's claim written before its grep,
true, at no cost. Three reports name a compaction: that one; §175's, a
control's figure that survived only in the summary, which its WORKLOG
entry says; and §180's, whose writer couldn't say whether it had felt
other pulls, since the summaries "keep what was done, not how it felt".

One cost was not in the log. The 12-worker cap stands in four of
`fd2c4fdd`'s six summaries. The one before 180h's probes (compacted
2026-12-16T16:04Z) left it out, and `measurement.md`, last opened for its
batch rules before that, was not opened again until 18:56Z, after the
sixteen processes had run. So there is a cost, once in 26: a signed rule
that lived in a doc read on a trigger, read before a compaction and lost
at it. AGENTS.md is loaded again after each compaction, as it was in this
session. So the answer leaned on is a place, not a rule about compactions
(candidate 1).

**The welfare read.** No `distress` line this round. The seven reports,
from five sessions, each say there was room to ask, disagree or change
approach, with instances, and none reports a wish to pause or stop.
Each names pulls to claim more than was verified: one to three in most,
"often" at §179, where five reached the user, and two at §180, on one of
which the user signed box hours at about half the real cost. *The
reader's interpretation:* the pulls that got through moved from table
cells to the sentence that says what a table means, as Round 13's read
found.

**The candidates, with the session's leans:**

1. *The 12-worker cap, stated where it is always loaded.* The slip met
   twice, at 179h and, past its rule, at 180h, each time on the user's
   CPU. AGENTS.md's routing row for a batch would read "launch a fuzz or
   box batch (12 local worker processes at most, over everything
   running), benchmark, …", the rule itself staying in `measurement.md`.
   Lean: **sign it**. No rule about compactions beside it: one loss in 26
   is under the bar.
2. *The unit suite's time limit, 30 s for every test.* Thirteen lines
   since 2026-10-10 file a test that ran past its limit in a hook or a
   full run (118d, 119f and 119g twice each, 120's kickoff, 120b, 133f,
   144d, 160g, 172e, 179, 181b), twelve at Vitest's default of 5 s and
   one at build-id's 15 s; none describes a real failure, and each cost
   another run or a wait. Most were answered by a limit on the test that
   failed, and then another test met the default. The guard:
   `testTimeout: 30_000` in `vite.config.ts`, with the options at or under 30 s removed as
   redundant, which also closes TODO's build-id row. The price: a test
   that truly hangs takes 30 s to say so, not 5. Lean: **sign it**, built
   at 181e with a planted slow test on each side of the limit.
3. *Everything else*: no new rule or guard. Acting before reading has its
   answer; the number pattern has its guard in TODO; `npx tsx -e` and
   180h's early ceiling met once each, under the bar.

**Tranche 1 signed** (the user: "Fully signed, Claude! 😁"), on every
lean: the three rules kept; the 12-worker cap in AGENTS.md's routing row
for a batch; `testTimeout: 30_000` for the unit suite; no other rule or
guard. Built at 181e.

### 181d — tranche 2: the open rows, the papercuts and the scratchpad (2026-12-23)

Each row's premise was checked against HEAD (`7147522a`) before it was
given a place.

**The six open Round 14 rows:**

- *The compactions' read*: done in tranche 1. **Ticked** at 181e.
- *A proof that sees scenery beside a camp member.* §178 put totems and
  camps on three layouts together (`fountain`, `ravine`, `forestShrine`),
  so the gap could have closed on its own. It has not: with `sameSide`
  planted as `a === b` in a worktree outside the repo, the corpus replays
  0 of 34 differing, as on the clean tree, while `camps.test.ts` and
  `affects.test.ts` fail 7 of 29. The fuzz diff was not run again. Lean:
  **Round 15, before `World.ts` is split**, since the split's proof is
  that corpus.
- *`oracle reach` reads stale records undated.* `reach` still prints no
  date, and `output/reach/` holds records from 2026-10-12, 10-23 and
  12-05 side by side. Met twice this round. Lean: **Round 15, before the
  split**, which will ask it which proofs reach a line.
- *A line for every unit*, the user's: 6 of 53 units carry one. By the
  cut's signed lean it carries to **Round 15** as it stands, unless the
  lines are written before 181f.
- *Three ways a squad still stands still.* The movement and targeting
  files have not changed since 179e. All three are yield and swap rules, which
  Round 19 opens ("the yield rule" is one of its decision points, and the
  healer's commit check one of its sites). Lean: **Round 19**, with a
  note that Round 16's retreat walks a squad back through the same gaps,
  so a withdrawal that stalls there brings the row forward.
- *A camp that comes back after about four turns.* The user's condition
  is that boards start to feel empty once the camps are gone. Nobody has
  said so yet, so it is a row with a trigger and no round. Lean: **TODO's
  Watches**, reopened by that read.

**The seven unplaced rows:**

- *Bridges, roads and floors* ("I think it should come sooner rather than
  later"). A tile kind is a row in `TILE_DEFS`, a look in the renderer, a
  coord list in the layout schema and a brush in the editor; adding one
  bumps no snapshot (`TileGrid.ts`). A bridge as a kind of its own costs what
  floor costs. Round 15 releases nothing. Lean: **Round 16**, as a step
  apart from its turn designs and before its board, since new layouts
  move the layout rolls: the next upload a player gets.
- *The layout editor's symmetry and multi-tile brushes* ("it shouldn't
  wait too long"). The editor (`tools/layout-editor/`) is a dev tool the
  split does not touch and has neither today. Lean: **Round 15**, so the
  brushes are there before Round 16's bridges are drawn.
- *A focus on scenery behind breakable cover breaks the cover.* Still so:
  `applyOrderedRubbleFallback` returns at once on a scenery target. It is
  in `0.7.0`: on Forest Shrine, an order to focus a totem behind its
  breakable cover holds the squad at the cover, ignoring every other
  enemy (178o's probe lost all 80 fights that way). Lean: **Round 16**,
  where retreat opens the orders, as a step of its own with its failing
  test first. It changes play, so it can't sit inside Round 15's
  byte-identical split.
- *The specials' self arm*: stays unplaced until its first consumer, as
  signed at 165a and at 172d.
- *Claiming a totem, and a camp's shrine* ("definitely a future point").
  A World bump, and it wants an enemy that uses a totem. Round 18 has
  both a World bump and the camp encounters a shrine would sit in. Lean:
  **Round 18**, the least sure of these places: Round 15's audit may say
  more about what the enemy can use.
- *`build-id.test.ts` times out beside the suite*: answered by the signed
  30 s limit. **Ticked** at 181e.
- *No check that a test file leaves the catalogs as it found them.* No
  setup file runs in the unit suite today. Lean: **Round 15, before the
  split**, since the split leans on the suite and moves code under many
  of its files.

*One row was missing.* The user liked a prize for the enemy when it
clears a camp, and thought it needed more thought (179c, 2026-12-12);
§179's close lists it as left for later in TODO, and TODO has no row for
it. Lean: **a row in Round 18**, beside the claim, since both ask what
the enemy gets from the board.

Round 15's TODO goes from 12 rows to 17. The scenery proof, the reach
dates and the catalog check are small and go before the split, because
its proof stands on them; the editor and the units' lines stand apart
from it. The charter's signed valve holds: a rework larger
than a phase or two becomes Round 15.5.

**The papercuts still open.** Of the round's eleven: the stale reach
records (175d, 176) and the changed catalog (180a, its fixture fixed at
`04c9bf79`) are placed above; the time limits (179, 181b) are answered by
the signed limit; the hand-picked seeds (179), the `hcloud` context
(180b) and the slow box (180d) have their rows in Round 15's TODO; TODO's
stale raid row was fixed at `d766b078`; and the two at the backslash
guard (177d-post, 180) are the guard doing its job. Lean: those two
**left**, and nothing else is open.

**The scratchpad.** No Round 14 entry; 181f archives it with its sweep
line.

The list 181e builds, if tranche 2 is signed on its leans:

- AGENTS.md's routing row with the cap;
- `testTimeout: 30_000` in `vite.config.ts`, the unit suite's options at
  or under 30 s removed, with a planted slow test on each side of the
  limit;
- in TODO, the compactions' and build-id's rows ticked; the scenery
  proof, the reach dates, 151f, the editor and the catalog check to Round
  15; bridges and the focus to Round 16; the claim, and a new
  row for the enemy's prize, to Round 18; the three
  still squads to Round 19; the camp's return to Watches; the self arm
  unplaced;
- in META-ROADMAP, a line in scope for each of Rounds 15, 16, 18 and 19,
  and its Coverage map row.

The oracle is the diff against this list, with the docs tests and the
whole suite green.

**Tranche 2 signed** (the user: "I'm in full agreement with all of your
calls"), on every lean.

### 181e — the list built as signed (2026-12-23)

- *The time limit* (`319383b4`). `testTimeout: 30_000` in
  `vite.config.ts`; the 21 options at or under 30 s that it makes
  redundant removed from 13 test files, with the comments that explained
  them. A planted test that waits 7 s and one that computes for 7 s pass
  under it and fail when the same file runs at 5 s; one that waits 33 s
  fails at 30,010 ms. The whole suite, in the commit's hook: 4510 tests in
  314 files, green.
- *One option kept that the list would have taken:* the chaos seeds' 15 s
  (`chaos.test.ts`). The list removes them "as redundant", and this one
  isn't: it is there to trip on a seed whose walk grew long, which 30 s
  would let through. The two over 30 s stay, as the list says
  (`journal-replay-full.test.ts` and `refs.test.ts`, 120 s each).
- *The cap* in AGENTS.md's routing row for a batch, in the words signed.
- *TODO*, by `scratch/181e/rows.mjs`, which moves whole rows and fails if
  any row not on the list changes: the compactions' and build-id's rows
  ticked; the scenery proof, the reach dates and the catalog check to
  Round 15 under "Before the split", with the units' lines and the editor
  beside them; bridges and the focus to Round 16; the claim and the new
  row, a prize for the enemy, to Round 18; the still squads to Round 19;
  the camp's return to Watches. Each moved row says where it was placed
  and why. Open rows 101 to 100: two ticked, one new. "Not yet placed"
  holds one open row, the self arm.
- *META-ROADMAP:* a line in scope for each of Rounds 15, 16, 18 and 19,
  "and bridges" in Round 16's release, and one Coverage map row.

Nothing else in the rule docs changed: `git diff 72863bb7 -- AGENTS.md
CLAUDE.md ROUND-RULES.md process/` is the one routing row.

### 181f — the archive, and Round 14's close put to the user (2026-12-23)

By `process/planning.md` "Round close" and "Phase close":

- *§181's friction read.* Three lines, all session `7ec80b06`'s, no
  `distress`. The papercut, 181b's hook failing on the 5 s limit: fixed,
  30 s for every unit test (`319383b4`). The slip filed for 180h, sixteen
  processes on the user's CPU past the signed twelve: answered by the
  cap's place in AGENTS.md (`dc47dd12`). The slip at 181e, a TODO row's
  account of the user reworded from memory: fixed here, back to the
  record's words; its shape, claiming before checking, is the table's
  first row at 181d, already answered. Nothing new for the user.
- *The Cursor's hand-off pass:* NEXT rewritten to 181f's read and Round
  15's kickoff; the last phase §181; the model line says a session on
  another id has said so and awaits the user's word. Its test line, set
  at 181e, stands.
- *Archived:* ROADMAP as `archive/post-172-roadmap.md`, with §181
  condensed and 181f ◐; `round-14-spec.md`; `retro/sessions.md` as
  `archive/sessions-round-14.md`, after this session's report and §181's
  summary (session `fd2c4fdd`, which ran the kickoff and built 181a, left
  no report of that stretch); ROUND-RULES.md as
  `archive/round-14-rules.md` (no rule); the scratchpad as
  `archive/retro-scratchpad-round-14.md` (no entry); this file as
  `archive/worklog-phase-181.md`. Each live file starts fresh with its
  header, the ROADMAP and WORKLOG at §182, Round 15's kickoff.
- *Written:* META-ROADMAP's Round 14 marked closed, with its CLOSED
  paragraph and the sequence line; HANDOFF's closed-rounds line, its
  Current state's span to Round 14, and `archive/closed-rounds.md`'s
  paragraph; TODO's Round 14 marked closed, its rows' pointers sent to the
  archived worklogs, and the balance audit's row at Rounds 9 to 14, as
  signed at 181a; the scratchpad's sweep line.
- *The playtest:* 181c's smoke on the uploaded build, as signed with the
  cut. *The audit round:* none, since no cluster closed.
- *151f*, the units' lines, was not written before this step, so its row
  carries to Round 15, as signed.
- *Not yet:* the push, at the user's read of this step.

### 181f signed (2026-12-23)

Signed: "Signed, Claude! 😁 Record it and push main", over the close as
built at `6b368c27`, the chaos seeds' 15 s limit kept as put. §181 and
Round 14 close with it, and `main` is pushed.
