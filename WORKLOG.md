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
