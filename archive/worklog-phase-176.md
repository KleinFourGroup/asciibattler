# WORKLOG — Round 14 (Neutrals)

Per-phase narrative log (AGENTS "The planning stack"; `process/planning.md`
"The artifacts"): findings, decision rationale, rejected alternatives,
scope changes, playtest verdicts and the checks run land here under the
matching `## Phase N`; the ROADMAP stays a plan. The file holds the phase
in progress: at each phase close it moves to `archive/worklog-phase-N.md`
and a fresh one starts. Round 14's phases before this one:
[archive/worklog-phase-174.md](archive/worklog-phase-174.md) (the
kickoff, §173, and the design, §174, with every fork's arms and the
user's signs) and
[archive/worklog-phase-175.md](archive/worklog-phase-175.md) (the split,
a trial: the sites before and after, the mapped replay and its blind
pair, the verdict kept). Round 13's are `archive/worklog-phase-165.md` to
`archive/worklog-phase-172.md`.

## Phase 176 — `affects` as flags

The kickoff's inputs, by pointer: the ROADMAP's §176; 174a's signs for
forks 5 to 8 (`archive/worklog-phase-174.md`, tranche B and fork 7); the
spec's B (round-14-spec.md); the `08ed7d00` §175 report's note on the
blind pair (retro/sessions.md); TODO Round 14, "A proof that sees scenery
beside a camp member"; `process/planning.md` "Phase kickoff".

### The kickoff: the audit and the cut, put to the user (2026-12-05)

**The audit**, read at `369f5dc8`.

- *The word.* `AffectsSchema` (`schema.ts:239`), one of `'enemies'`,
  `'allies'` and `'all'`, sits on an `aoe` selector, a `board` selector
  and an aura. A status's `behavior.affects` is a separate
  `z.literal('all')` (`statusSchema.ts:79`), and only confusion carries
  one.
- *The shipped values*, 13: nine areas on `'enemies'` (grenade, repulse,
  whirlwind, magic_bolt, vial, ice_storm, hex, wail, molotov), the
  Mending Rite on `'allies'` (the board), Inspire and Drive on `'allies'`
  (auras, radius 4), and confusion's `'all'` (`config/statuses.json`). No
  ability says `'all'`.
- *The filter.* `affectsMatch(affects, unitTeam, casterTeam)`
  (`targeting.ts:60`) reads `sameSide` alone. It has three callers:
  `resolveAreaVictims` (`targeting.ts:142`), `resolveBoardVictims`
  (`:153`) and `World.applyAuraStatuses` (`World.ts:1365`). Each caller
  already holds the world, the unit and the caster.
- *The other readers.* `engagementReach` (`archetypes.ts:51`): a
  caster-anchored area on `'allies'` sets no reach. `reachesOwnSide`
  (`schema.ts:482`): a heal's area may be anything but `'enemies'`. The
  confusion override (`interpreter.ts:173`, through `behaviorFlags`,
  typed `'all' | null` at `statusBehavior.ts:41`). Two pass-throughs
  change type only (`propose.ts:63`, `:451`). `burstIsFor`,
  `mendsSomeone` and `nearestChainTarget` compare teams with `sameSide`
  and never read `affects`, so they stay as they are. Nothing in
  `src/run`, `src/ui`, `src/render`, `src/bot`, `src/journal` or the
  test helpers reads `affects`. The UI tests hold it in fixtures only.
- *The attack editor.* An `AFFECTS` select at three fields (aoe, board,
  aura: `editor.ts:312`, `:436`, `:439`), defaults at `:98`, `:102` and
  `:266`, previews at `:729`, `:962` and `:966`, the formatter's three
  emitters (`format.ts:68`, `:74`, `:219`, each a `JSON.stringify` of a
  string), and the hint (`index.html:52`). `tsc` covers `tools/`, and
  `tests/tools/attack-editor.test.ts` requires the formatter to
  reproduce `config/abilities.json` byte for byte. So the schema, the
  config, the formatter and the editor's fields can't land in separate
  commits.
- *Tests:* 94 lines in 24 test files hold `affects`. Most are fixtures,
  and the type checker lists them.
- *No save holds one.* A unit's abilities save by id (`World.ts:2528`),
  and a status saves by key, with its behaviour read off the def. So
  there is no snapshot bump (174a's read, read again). The corpus replays
  past the config stamp (`ignoreConfig`, `tests/fuzz/corpus/corpus.ts:187`),
  so new config bytes refuse no journal.

**A finding for the filter's inputs.** For a camp member, `hostiles` or
`neutrals` depends on its camp's hostility (B2, B3; the charter: "a
neutral is a camp member whose camp is not hostile to the caster's
team"). That hostility is held on the World (`campHostileTo`,
`World.ts:565`) and changes mid-fight when a member is struck. So the
filter needs the world as well as the unit and the caster, where 174a's
sign named only those two. All three callers have it. A unit summoned by a
camp member carries its summoner's `campId` (`World.ts:2097`), so it
classifies with its camp.

**The relation, exact by construction.** Under the signed reading, each
unit stands in exactly one relation to a caster:

- *self*: the caster itself;
- *ally*: on its side (`sameSide`), and not the caster;
- *hostile* or *neutral*:
  - for a combatant caster: the other team is hostile. A camp member is
    hostile when its camp fights the caster's team and neutral when it
    doesn't. Destructible scenery is neutral (fork 6).
  - for a camp caster: every camp member and all scenery are allies
    (`sameSide`, B3). A combatant is hostile when the caster's camp
    fights its team and neutral when it doesn't.

The old `'enemies'` (not `sameSide`) is hostiles and neutrals. The old
`'allies'` (`sameSide`) is allies and self, since a caster is on its own
side. `'all'` is all four. A table over every caster team, unit team,
camp hostility and self case can check every pair.

**What the oracles see.** The reach records were dated before 175c moved
`World.ts`'s lines, so I re-recorded them (`npm run oracle --
reach-record corpus fuzz-diff`, at `369f5dc8`):

- the filter: 155,024 calls under the corpus and 6,627 under the fuzz
  diff. `'enemies'` and `'allies'` are reached by both proofs; `'all'`
  (confusion's override) by the corpus alone;
- the area and board calls: both proofs;
- the aura filter (`World.ts:1363-1368`): the corpus alone, since no
  fuzz shape carries an aura;
- `engagementReach`'s area line: both proofs.

Three mistakes are blind by construction. Every shipped list holds both
`hostiles` and `neutrals`, or neither, and every list with `allies`
holds `self`. So neither proof can see a hostile swapped with a neutral,
or the caster read as an ally instead of self. Neither sees scenery
beside a camp member either (TODO; 175b). Unit tests hold all three: a
table of the relation itself, and the new filter checked against the old
one over every case. The old filter is frozen in the test as written at
HEAD, so the test's expectation comes from a surface the new code does
not consult. The TODO line stays open for the yield, swap, heal and
chain sites, which are not §176's.

**The config dump** (`npm run oracle -- config-dump`,
`scratch/176/config-dump-before.json`) holds `affects` on 39 paths: each
of the 13 values in three exports (the prose catalogs, the defs,
`CONFIG_SOURCES`). Derived reach is not in the dump, so an
`engagementReach` mistake shows in the corpus and its unit test, not
here.

**The camp-anchor revert** (`World.clearResolvedObjectives`,
`World.ts:1711-1724`). Both proofs reach the loop and its test, since
tile engages happen on camp boards. Neither reaches the revert itself
(`:1721-1722`), so the cut moves no journal and no fuzz shape. Its one
pin is `camps.economy.test.ts` ("a tile order parked on a camp anchor"),
which flips. Its comments are at `World.ts:746`, `:1688` and `:1712`,
and the TODO Round 14 item closes. In play it is reached by a player's
engage on a camp's centre tile, or by a bot script's tile engage
(attritionStall, chokeHold, terrainEdgeHold, unjam) landing there.

**The cut** (each step's intent, exit, commit and read):

- **176a — the flags** (`batch`, the editor; the sim proven by oracles).
  - *The change:*
    - `affects` becomes a list of `hostiles`, `neutrals`, `allies` and
      `self`, non-empty and without repeats, on the area, the board, the
      aura and the status override.
    - The filter becomes `affectsMatch(affects, unit, caster, world)`,
      by the relation above, at its three callers.
    - `engagementReach` and `reachesOwnSide` are re-read (the leans
      below).
    - The 13 shipped values are migrated: `'enemies'` to hostiles and
      neutrals, `'allies'` to allies and self, confusion's to all four.
    - The formatter changes, and each of the editor's three Affects
      fields becomes four checkboxes.
    - Every fixture, comment, DESIGN line (§76 auras, §169 board) and
      ARCHITECTURE row changes in the same commit.
  - *Exit:*
    - the suite is green, with the relation table and the equivalence
      test;
    - the config dump differs only on its 39 `affects` paths, each its
      mapped list;
    - the corpus shows 0 of 34 differing, with no rebaseline;
    - the fuzz diff is byte-identical;
    - a plant at each changed reader is counted by the instrument that
      catches it, and each plant is restored byte for byte. Three are
      predicted to move the corpus: `'enemies'` without `neutrals`,
      `'allies'` without `self`, and confusion without `allies` and
      `self`. Three are predicted blind to both proofs and caught by a
      unit test alone: scenery beside a camp member, a hostile swapped
      with a neutral, and the caster read as an ally.
  - *Commit:* one, `refactor(176a)`. The smoke fires. No snapshot bump,
    no stream.
  - *Read:* open `/tools/attack-editor/`. The grenade shows hostiles and
    neutrals ticked, the Mending Rite and Inspire show allies and self.
    Unticking all four makes the validation pane refuse, and unticking
    one changes the export pane's list. Wrong looks like a box that
    disagrees with the file, an empty list accepted, or the export
    changing other lines.
- **176b — the camp-anchor revert cut** (`batch`).
  - *The change:* the branch comes out of `clearResolvedObjectives`.
    The test flips to "an engage on a cleared camp's anchor holds, as
    every tile order does". The comments change and TODO's item is
    ticked.
  - *Exit:* the suite is green. The corpus shows 0 of 34 and the fuzz
    diff is byte-identical, as the reach predicts. The flipped test fails
    when the branch is restored (the control).
  - *Commit:* one. The smoke fires. No bump, no stream.
  - *Read:* at `?layout=rubbleQuarry`, order your squad to engage the
    tile at the camp's centre and clear the camp. The squad stays on
    that tile until it gets another order, where before it went back to
    acting on its own. Wrong looks like the squad leaving by itself, or
    the order not landing.

**The leans the cut builds on**, for the sign:

1. The filter takes the world beside the unit and the caster, for the
   camps' hostility (the finding above).
2. The editor lands in 176a's commit, because the type and the
   byte-faithful formatter test force it. So the seam and the editor,
   which the charter foresaw as a `none` step and a `batch` step, are
   one step, read `batch`.
3. Readers re-read exactly, the same for every shipped list:
   - `engagementReach` sets the radius as reach when the list holds
     `hostiles`, and none otherwise;
   - a heal's area must hold `allies` or `self`;
   - the status override takes the same list as everything else (one
     form, no shorthand).
4. The schema accepts the names in any order. The editor and the
   migration write them as hostiles, neutrals, allies, self.
5. A scenery caster doesn't exist until §178's totems. The relation
   follows `sameSide` for one until then, and a landing note at the seam
   hands the totem's reading (as the enemy's) to §178.

*Predicted:* no snapshot bump and no stream at either step. The smoke
fires at both. Neither step moves the corpus, so nothing is rebaselined.
The charter's "moved by the revert's cut only if a journal reaches it"
resolves to unmoved, since no proof reaches the revert. *The stretch
from the sign:* 176a, 176b, §176's close and push, then §177's kickoff,
whose cut is the next stop. 176a's and 176b's `batch` reads are read
there.

### The cut signed (2026-12-05)

"That all looks good to me, Claude! 😁", in answer to "Do you sign 176a
and 176b with their reads and the five leans?". I read it as the sign:
176a and 176b, both read `batch`, and leans 1 to 5. The reply asked for
no stop after 176b, so the stretch stands as written: 176a, 176b, §176's
close and push, then §177's kickoff, whose cut is the next stop, where
both `batch` reads are read. The ROADMAP holds the cut lines.

### The stretch, run in the kickoff's session (2026-12-05)

The kickoff's brief, from the session that started this one, said to
build nothing past the kickoff. The user, on the sign: "that was poor
phrasing from the prior session 😅 You are the successor to that
session; please continue!" So this session runs the stretch.

### 176a — the flags (2026-12-05)

The change is the commit's (`060a99dc`). Step zero held the audit: the
tree under `src`, `tools`, `config` and `tests` was as read at
`369f5dc8`. Hostility for the relation comes from `hostileCandidate`
(`Targeting.ts`), which already says when a camp member and a combatant
are hostiles, with no import cycle from `effects/targeting.ts`. So the
relation has one definition of hostility, shared with targeting.

**The proofs**, on the tree before the commit:

- *The suite*, 4300 in 303 files (4291 in 302 before): `affects.test.ts`
  is new, with ten tests; the old filter's two tests in
  `targeting.test.ts` went with its signature; `schema.test.ts` gained the
  list's shape. Typecheck clean. The hook ran the suite and the smoke
  (588 in 60) green on the commit.
- *The relation table* (`affects.test.ts`): every unit's relation to each
  of five casters (the player, the enemy, and a member of each of three
  camps, one fighting the player, one the enemy, one neither), written by
  hand, so it reads no code it checks; and a camp turning hostile moves
  its member from neutral to hostile for the struck team alone.
- *The equivalence* (`affects.test.ts`): the three-word filter, its side
  test written out with it, against the new filter on the migrated lists,
  for 8 casters, 8 units and 3 words under three hostility settings,
  576 checks in all, scenery and the camps as casters and as units. This
  is the test that holds the pair neither proof sees.
- *The config dump* (`scratch/176/config-dump-*.json`): 39 differences,
  all `affects` paths, and `scratch/176/dump-check.cjs` finds each the
  mapped list of its word and no other path differing. Its control, one
  list shortened and a `SIM` number moved in a copy of the dump, was
  caught as one wrong and one other path.
- *The corpus*: 0 of 34 differing (`scratch/176/corpus-176a.log`).
- *The fuzz diff* (`scripts/perf-oracle.sh` against `d9362ac4`):
  byte-identical on both shapes (`scratch/176/fuzz-176a.log`).

**The plant battery** (`scratch/176/plant.py`, 18 minutes in a worktree
of 176a's tree, each file restored byte for byte and asserted;
`scratch/176/plants.txt`, a log per run in `plant-logs/`). Thirteen
plants, one edit each at a changed reader; "tests" is the 43 files that
read `affects`, and a dash is a proof not run:

| Plant | Tests | Corpus | Fuzz |
|---|---|---|---|
| `'enemies'` mapped to hostiles alone (9 values) | caught, 3 files | 17 of 34 | caught |
| `'allies'` mapped to allies alone (3 values) | caught, 1 | 7 of 34 | missed |
| confusion's override as hostiles and neutrals | caught, 4 | 2 of 34 | — |
| scenery a neutral to a camp caster | caught, 2 | missed | missed |
| hostile and neutral swapped | caught, 1 | missed | missed |
| the caster read as an ally | caught, 1 | missed | missed |
| allies by team equality, not `sameSide` | caught, 2 | missed | missed |
| only the list's first name counted | caught, 9 | 22 of 34 | — |
| the reach read inverted (`archetypes.ts`) | caught, 2 | 1 of 34 | — |
| an own-side heal refused (`schema.ts`) | caught, 32 | — | — |
| confusion's `affects` dropped in the fold | caught, 4 | 2 of 34 | — |
| the formatter's list unspaced | caught, 1 | — | — |

The three predicted to move the corpus moved it, and the three predicted
blind to both proofs missed both and were caught by `affects.test.ts`.
A fourth missed both that I had not predicted: allies by team equality.
`sameSide` differs from `===` only between a camp member and scenery, so
that plant is the blind pair again, from the other side; `affects.test.ts`
and `board.test.ts` caught it. Why the `'allies'` plant missed the fuzz
diff was not checked; the corpus caught it. An own-side heal refused
fails 32 files because the schema then refuses the shipped Mending Rite
as the config loads (its log names `mending_rite`).

**176a-post, a stale message.** That log showed the heal refusal still
saying "an area or the board affecting allies or all"; it now says
"allies or self" (`schema.ts`). A grep of `src`, `tools`, `tests`,
`config` and the reference docs for the old words in text found no other,
its control the old words that `affects.test.ts` and the schema tests
keep on purpose.

**The read**, for §177's stop: open `/tools/attack-editor/`. The grenade
shows hostiles and neutrals ticked, and the Mending Rite and Inspire show
allies and self. Unticking all four makes the validation pane refuse, and
unticking one changes the export pane's list. Wrong looks like a box that
disagrees with the file, an empty list accepted, or the export changing
other lines. Not checked in a browser by me: the editor's page is checked
here only by tsc and the formatter's byte-faithful test.

**One slip, filed.** The first commit attempt staged by a folder list that
left out `tests/`, and the hook, running on the staged copy, refused it
on the editor test's three old expectations. Re-staged, it passed.

### 176b — the camp-anchor revert cut (2026-12-05)

The change is the commit's. The proofs, on the tree before it, against
`060a99dc`:

- *The suite* and typecheck, with `camps.economy.test.ts`'s "reverts an
  engage tile" flipped to "keeps an engage tile".
- *The control*: in a worktree at `060a99dc`, which still holds the
  revert, the flipped test alone fails ("expected { mode: 'atWill' } to
  deeply equal { mode: 'engage', … }"), so the test sees the cut.
- *The corpus*: 0 of 34 differing (`scratch/176/corpus-176b.log`), as the
  reach predicted: no journal reached the revert.
- *The fuzz diff* (`scripts/perf-oracle.sh` against `060a99dc`): byte-identical
  on both shapes (`scratch/176/fuzz-176b.log`).

**The read**, for §177's stop: at `?layout=rubbleQuarry`, order your
squad to engage the tile at the camp's centre and clear the camp. The
squad stays on that tile until it gets another order, where before it
went back to acting on its own. Wrong looks like the squad leaving by
itself, or the order not landing. Not watched in play by me.

### §176's close (2026-12-05)

**Outcome.** `affects` is a list of four names, exact for every caster
under the camps-as-one-side reading: the corpus 0 of 34 and the fuzz diff
identical at both steps, and the pairs neither proof sees held by
`affects.test.ts`'s equivalence over 576 checks. The camp-anchor revert is
gone. Two `batch` reads, 176a's editor and 176b's anchor, are read at
§177's cut. *To §177:* the aura healer's list, allies, neutrals and self,
is the first that no shipped ability held, so its split between hostiles
and neutrals is the first the corpus will see; Inspire and Drive drop
`self` with their carriers' base stats raised, a play change. *To §178:*
`relationToCaster` takes hostility from `hostileCandidate`, which has no
clause for a scenery caster; the landing note at the seam names it.

**The friction read.** Three lines filed in §176:

- papercut, the kickoff: `output/reach/` records from before 175c moved
  `World.ts`'s lines, re-recorded (cost: about four and a half minutes).
  A known trap met again. Disposition: the TODO line already there,
  Round 14, "`oracle reach` reads stale records undated".
- slip, 176a: staged by a folder list written from memory that left out
  `tests/`; the hook, on the staged copy, refused the commit (cost: one
  hook run, about two minutes).
- slip, 176: the session report written while the plant battery ran,
  with two of its numbers ahead of their results and a reason drafted
  for a fuzz miss that was not checked; all three corrected before the
  commit (cost: a few edits).

The staging slip is one of a run of staging mistakes in the log (2026-09-27,
10-14, 11-28 and 12-04 among them). The guard on its path, the hook's run
on a copy of the staged files, caught this one before it landed, which is
what the guard is for, so it is listed and left. The second slip is the
fourth instance of "acting before reading" (§173 to §176). The user
answered that pattern at §175's close ("Agreed; no need for a rule. It's
already covered."), and this instance doesn't change the reasoning: it
is one session's again, it cost a few edits, and reading the results
caught it. So it is listed, not put to the user again. No `distress`.

**Sessions.** One session (`6aa05ff1`) ran §176 whole, from the kickoff,
through one compaction, and runs on into §177's kickoff; its report is in
retro/sessions.md.
