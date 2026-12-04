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

### The kickoff's audit (2026-12-04)

Read at `26f3a2d0`. `git diff --stat 0c667e4c HEAD -- src config tools
locales` is empty, so 172a's counts stand (`archive/worklog-phase-172.md`,
172a). The spec is [round-14-spec.md](round-14-spec.md), proposed. This
kickoff read the surfaces under it:

- *The team.* `Team` at `src/sim/Unit.ts:22`; `isActiveNeutral` at `:45`,
  read by its test alone; `isInertNeutral` at `:55`. Team or `campId`
  reads by area (`git grep -nE "\.team\b|'neutral'|campId"`, tests
  excluded; matched, not read): `src/sim` 134 lines in 17 files,
  `src/run` 46 in 3, `src/render` 17 in 4, `src/ui` 9 in 4, `src/audio`
  3 in 1, `src/bot` 20 in 4, `src/config` 16 in 4, `tools` 11 in 3. `team`
  is on `UnitSnapshot` (`src/sim/World.ts`, the interface above
  `CampPendingUnit`).
- *`affects`.* `affectsMatch` (`src/sim/effects/targeting.ts:60`):
  `'enemies'` is `unitTeam !== casterTeam`, so a neutral caster's
  `'allies'` is every neutral. `isCombatTargetable` (`:78`) admits a
  combatant, a camp member and a neutral whose def has `hp`. Area and
  board victims pass both (`:134`, `:151`). `git grep -c affects` over
  `src`, tests excluded: 8 files, all in `src/sim`; in `tools`, the attack
  editor alone (17 lines in 3 files). Shipped, by a script over
  `config/abilities.json`: `grenade`, `repulse`, `whirlwind`,
  `magic_bolt`, `vial`, `ice_storm`, `hex`, `wail` and `molotov` on
  `'enemies'` (`repulse`, `whirlwind` and `wail` anchored on the caster);
  `mending_rite` on `'allies'`; the auras `inspire` and `drive` on
  `'allies'`, radius 4.
- *Hostility.* `CampInstance.hostileTo` (`World.ts:181`), joined by
  `markCampHostile` (`:551`) from `dealDamage`; `hasUnclearedHostileCamp`
  (`:756`) holds back a decisive end; `checkBattleEnd` (`:1733`) counts
  `'player'` and `'enemy'` units alone.
- *A unit's own scan.* `hostileCandidate` (`src/sim/Targeting.ts:55`)
  admits no neutral without a `campId`, and a camp member only once its
  camp is hostile to the seeker's team. An order admits a destructible
  neutral (`validNeutralObjectiveTarget`); rubble with `autoTarget`
  (`src/config/units.ts:196`) is chipped only when no hostile is
  reachable (`applyRubbleAutoTarget`). The enemy's one order is the
  setup-time camp pull (`src/sim/battleSetup.ts:236`,
  `SIM.enemyPullChance` 0.25 in `config/sim.json`).
- *Scenery's body.* `World.spawnEnvironment` (`:2142`): team
  `'neutral'`, `ZERO_STATS`, no behaviours, no abilities; the neutral
  def's schema (`src/config/units.ts`, from `:180`) has `glyph`, `hp`,
  `blocksLineOfSight`, `footprint`, `autoTarget` and the two status lists,
  no `abilities`. The aura pass (`World.ts:1351`) runs every living
  carrier's auras and skips scenery only as a receiver.
- *Layouts.* Scenery in `walls`, `halfCovers` and `rubble`
  (`src/config/layouts.ts:167` on); a spawn region's availability is
  `player`, `enemy` or `both` (`:91`). An encounter's `layouts`
  fit-filter (`src/config/encounters.ts:174`) is used by none of the 27
  shipped encounters.
- *The aura's status.* `sustainStatus` (`World.ts:1384`) tops up the
  duration and leaves the periodic cursor, so a tick keeps its cadence;
  `rejuvenate` is 4 s, `refresh`, a heal of might 1 every 1 s, unscaled
  (`config/statuses.json`). `BattleRenderer.ts:503` skips a `'board'`
  aura.
- *Camps.* Eight in `config/camps.json`, member levels 1 or 2. Authored
  layouts with camp sites: `labyrinth`, `icebergs`, `fetidPond` and
  `rubbleQuarry`, 4 of 11; the three sectors pool the same authored
  layouts and differ by theme (`forest`, `barren`, `swamp`), and a
  procedural board draws its camps from the theme's pool
  (`config/terrain.json:57`). The probe's columns are in the fuzz summary
  (`tests/fuzz/harness.test.ts:376`).

The reasons behind the spec's leans:

- *A1, four values.* The charter's save line (`team` on every unit) and
  the sites: a site that today asks `team === 'neutral' && campId ===
  null` asks one comparison after.
- *A3, behaviour out of the trial.* A trial judged byte-identical has a
  clean oracle; the flags are where the meaning should change, and they
  carry their own tests. Mixing them would leave a reverted split holding
  a behaviour change.
- *B2 and B3.* A camp member's allies being every neutral is an accident
  of `affectsMatch` comparing teams; under four kinds it has to be
  written down, and "its own camp" is the reading I expect a player to
  guess (a guess, not measured).
  It narrows the Mending Rite's reach in the Frost Coven to its own camp,
  so it is put as a change, not slipped in.
- *C1, order-only.* The user's fight is "you have to focus down the
  totems first", which is a player's decision; a totem a unit picks on
  its own is a target like any other. The other arm also has the enemy,
  which issues no orders, break a player's totem on its own, which it
  cannot do today.
- *C3, an aura only.* Both of the user's totems are auras, and the aura
  pass already runs a scenery carrier; an active ability would bring
  behaviours to scenery for no named consumer.
- *E2, an offset by sector.* It is the cheapest form that scales a camp
  by act and draws nothing, so it moves no stream; it is only built if
  the read shows act 2's and act 3's camps trivial.

### The user's read of the spec, and two questions answered (2026-12-04)

The user: "that's broadly looking correct". Of the intent, "that's all
what I was imagining! 👍". Of totems, "I was purely imagining totems as
part of a layout. There are no 'totem fights,' per se." and, asked
whether the round's totems are the enemy's, hit by an order alone, "Yes,
purely player-focused." So C1 and C2 are settled (the spec records them),
and the charter's totem bullet and release line are amended at the sign.
Two questions:

**"On 1, why does camp shaman behavior change?"** It needn't, and the
lean is revised. `affectsMatch` compares team labels, and every camp
member wears `'neutral'`, so to a camp caster every camp on the board is
an ally and both armies are enemies, whatever it fights. The first lean
(B3: each camp its own side) would have changed that, and the question
showed it changes more than the shaman:

- The shaman is in one camp, the Frost Coven, which stands only on
  `icebergs` (one camp site) and in the tundra pool, which no sector
  uses (`config/sectors.json`: forest, barren, swamp). So the Mending
  Rite has never met a second camp in shipped play, and narrowing it
  would change nothing seen.
- The camp casters with an area on `'enemies'` are the warlock (hex, in
  the Ghoul Nest), the ice mage (ice storm, the Frost Coven) and the
  banshee (Wail, the Banshee Barrow). Today `'enemies'` from a camp is
  the player and the enemy, never another camp. Under the first lean
  with `'enemies'` mapped to hostiles and neutrals, a hex or a Wail
  would start hitting a second camp: `labyrinth` has two camp sites with
  the Ghoul Nest in its list, and a swamp board can roll two camps
  (`config/terrain.json`, density 2 at 0.2) from the Ghoul Nest and the
  Barrow.

The revised lean: the camps are one side to each other (hostility is
per team and camp against camp is out, `Targeting.ts:55`), so from a
camp caster, allies are every camp member, hostiles the teams its camp
fights, neutrals the teams it doesn't. The old words then map onto the
flags exactly for every caster, so the flags step can be proven by the
corpus like the split. For exactness, scenery stays on the camps' side
for a camp caster (a camp's hex leaves rubble whole today), which is the
seven sites' helper from A3.

**"How are we measuring 'too easy'?"** Proposed, and not yet a bar:

- The probe today: `campsSpawned` and who cleared each camp
  (`campKillsPlayer`, `campKillsEnemy`, `tests/fuzz/harness.ts:704`). It
  records no cost.
- The bots almost never raid: the camp-raid nominator raided at 1.1 %
  of decisions (BALANCE 2026-08-23, §84d), and the searcher's policy is
  never to engage. Camp fights in the fuzz are mostly spillover from the
  enemy's pull. So a camp's difficulty can't be read off ordinary runs.
- The instrument that exists: `SIM.campsStartHostile`, the probe's dial
  that starts every camp hostile to the player. At §83e it read forced
  engagement as decisively net-negative at that time's prices (BALANCE
  2026-08-21), across the whole run and before acts existed as now.
- The proposal: a camp is too easy in an act where a clear costs little
  and raiding pays. Paired on the same seeds, forced hostility against
  the usual play, read per act: the cost of a clear (HP and units lost to
  camp members, ticks) and the run's outcome. Act 1 is the reference; the
  bar is written at the cut. The cost needs a column or two in the
  probe. The user's playtest is the second instrument.

**B3 signed** (the user, 2026-12-04): "signing the new camp
recommendation". **E1, the user's reply** (the measure left open): "I guess
it works, but in most cases in my experience, the cost of camps as things
stand (not necessarily how I want it) is primarily from diverting your
attention away from the enemy rather than from taking any damage from the
camp. While your units are engaged, the enemy has several seconds to
effectively flank and deal damage. The camps being hostile from the start
doesn't really capture that..." With it, the user raised a broader
question, whether the balancing system is due for an overhaul, and asked
for the session's general thoughts first.

### The spec signed, and the phases put to the user (2026-12-04)

**Signed** (the user: "Signing this cut for Round 14"), read as the spec
with E1's measure changed to the one proposed in reply to the user's
point: how long a camp ties a squad up, by act, with the user's playtest.
The spec is marked signed; the charter's totem bullet, its camp bullet's
read and its release line are amended to C1, C2 and E1, as the spec
said they would be at the sign; "a totem's side" leaves the decision
points.

**The user's question:** "Round 15 is just engine work, so it seems like
a good place to audit / overhaul the balance structure. Thoughts?" The
session's answer, in short (the closing message has it whole): yes, with
the order inside the round fixed and the overhaul's size set by the
audit.

- *For it.* Round 15 already has nothing for a player, so the two share
  the one round without an upload. The balance tooling is not load-bearing
  there: the split's proof is the journal corpus and the fuzz diff,
  byte-identical, not the board. And rounds 16 to 18 are design rounds
  judged by a playtest, which a balance system built for a player's
  decisions should be ready for.
- *The order.* The split's proof runs through the fuzz harness, and the
  bots drive `Run.ts`'s API, so a harness or bot reworked in the same
  round as the split would move the oracle under the refactor and be
  rewritten by it. The audit, which only reads, can go first; the split
  next with today's harness frozen as its oracle; the rework after the
  split's proof lands.
- *The size.* The audit (which content changes over Rounds 9 to 13 came
  from a board read and which from the user's play, and what each board
  cost) sizes the rework. If it is more than a phase or two, it is a
  round of its own (15.5) rather than a larger 15. Tooling and doctrine
  only: a retune that follows from the new system changes behaviour, so
  it waits for a round with an upload.
- *Where it is written:* a row in TODO's Round 15, at the user's word,
  scoped at Round 14's close, where Round 15's charter is read against the
  code anyway.

**The phases, and why this order** (tranche 2):

1. *§174, the design.* One step. Risk: low.
   - **174a — the design** (`stop`). The open calls with both arms, cost
     and lean, in two tranches: A, the split (A1 the shape, A2 the bar,
     A3 behaviour kept out), put first; B after A's sign: the flags (B1
     the shape and the migration, B2 where scenery sits for each kind of
     caster, B5 the caster's opt-out, B6 the camp-anchor revert), the
     totems (C3 an aura only, the `both`-region question, whether a bot
     focuses totems for the board), the aura healer's shape (D1) and
     E2's arms. Commit: the WORKLOG entry. Predicts: docs only, so the
     hook runs the docs tests alone; no snapshot, no stream.
2. *§175, the split, a trial.* First because the flags and the totems
   are written against four kinds. Step zero re-takes and reads every
   site (172a's counts: 29, 18, 21, 15 and 3) and writes the cold-read
   probe's questions before the change. Then the four values and the
   helper, proven byte-identical by the corpus and the fuzz diff under
   the declared mapping, each with its planted control. Risk:
   medium-high (every reader of a team, the render, the UI and the audio
   among them). Reads: the oracle `none`; the sites before and after and
   the verdict, kept or reverted under the bar signed at 174a, a `stop`.
   Predicts: World v44 → v45 (the values of `team`), which no player save
   holds; no Run bump (checked at the step); no stream; the smoke fires.
3. *§176, `affects` as flags.* The three flags, every shipped ability
   migrated and the words dropped, exact for every caster by B3 and
   proven by the corpus with a planted control; the attack editor's
   flags; the caster's opt-out only with a consumer; the camp-anchor
   revert as 174a signs. Risk: medium. Reads: the seam `none`; the
   editor `batch` (its URL); the revert, if cut, `batch`. Predicts: no
   snapshot bump unless a saved status holds an `affects` (step zero); the
   smoke fires (`config/`); the corpus unchanged until a new pair ships.
4. *§177, the aura healer.* The flags' first consumer, a plain unit, so
   a flaw in the flags shows before the totems bring scenery with
   abilities and new layouts. Its aura on allies and neutrals, its
   numbers, its rarity by the protocol and a prior-table row (PENDING
   until the board). Risk: low-medium. Reads: the glyph a `stop` (the
   glyph sampler), the kit `batch`, the numbers and the play a `stop`.
   Predicts: config only, no bump, no stream; the corpus moves, since a
   new draftable moves the recruit offers.
5. *§178, totems.* The neutral def takes abilities and the spawn
   attaches them; the layout schema and the layout editor place a totem;
   the healing totem and the global one on the layouts its kickoff names
   (who places them, the user or the session, decided there); the bots'
   totem rule if 174a signs one; the forest's half cover beside them, as
   scenery by a hash of the cell. Risk: medium. Reads: the seam `none`;
   the totems' glyphs and the forest's half cover a `stop` (the glyph
   sampler); the board aura's look a `stop`; each totem layout `batch`;
   the play a `stop`. Predicts: no snapshot bump (a scenery unit's
   abilities save by id; checked); no stream (placed, not drawn; the
   half cover by a hash); the corpus moves on the layouts that gain a
   totem.
6. *§179, camps by level.* Step zero is the read: a squad typical of
   each act's roster, from §171's board rows at each act's start, alone
   against each camp, timed to the clear with its HP lost; a local
   isolation probe, not a searcher batch (`process/measurement.md`), its
   bar written before it runs; and a dev dial for the user's play. Then
   the deficit read, and the mechanism only if signed (E2's lean, a level
   offset per sector). After the aura healer, which keeps camps alive,
   and the totems, which change the layouts camps stand on. Risk:
   low-medium. Reads: the probe `none`, its numbers to the user at the
   deficit read, a `stop`; the mechanism `batch`; its numbers a `stop`.
   Predicts: the mechanism is config and a line at spawn, no draw, no
   bump; the corpus moves on runs with a camp past act 1.
7. *§180, the closing board.* The derive ceiling's like-with-like run
   named as a step (TODO); the prior table rebuilt for the aura healer;
   the rarity protocol's desk read; the board line for line against
   §171's, paired on its seeds, the totem layouts read under whatever
   totem rule 174a signs. If Round 15 takes the balance audit, this board
   is the current system's last full reading and the audit's before
   picture. Risk: medium (§171's board took 7 h 35 min of box time and
   its derive 5 h 33 min; sized at its kickoff). Reads: `stop`.
8. *§181, the close.* `0.7.0` and its upload, the exit by clause, Round
   15's charter against the code (with the balance audit, if placed
   there), the process read with the compactions' read, the archive.
   Reads as §172's.

Eight phases after the kickoff, as Round 13 had. *Not split off:* the
camp-anchor revert rides the flags, the forest's half cover the totems,
the derive ceiling the board. *Predicted:* the release the aura healer,
the two totems on layouts, camps by level if §179 keeps them; World v45
from the split; no Run bump, so a run saved by `0.6.0` would load in
`0.7.0` unless a step bumps it.

### The phases signed (2026-12-04)

**Signed** (the user: "Signing it all, Claude! 😁"): §174 to §181 as
eight phases with their reads, as put above; the balance audit placed in
Round 15 with its order (a row in TODO's Round 15, placed in its charter
at Round 14's close); and the one call named with the phases, read as
signed on its lean: the bots' totem rule, a scripted order onto the
enemy's totems first, built with the totems at §178 (the spec's C5). The
cut is in the ROADMAP. §173 closes with it; this file runs on into §174,
and is archived at §174's close. The stretch: §174's kickoff, 174a's
step zero for tranche A, then its stop.

### §173's close (2026-12-04)

**What §173 hands on.** *To 174a:* tranche A, the split (A1 to A3), with
its premises read at its step zero; tranche B after A's sign (B1, B2,
B5, B6; C3 and the `both`-region question; D1; E2). B3, C1, C2, C5 and
E1 are signed and not re-asked.

**The friction read.** One line filed in §173, a slip (a stdin-guard
control shaped outside the guard's model, `wc -l`; one call), a known
shape: a planted control written before reading what the instrument
covers. No papercut, so no disposition; no `distress`.

**Sessions.** One session ran §173 and runs on into §174; its report, at
its end, covers both.

## Phase 174 — the design

The kickoff: the cut is §173's, signed (one step, 174a, a `stop`), and
the ROADMAP holds it. Tranche A is the split; tranche B follows its sign.

### 174a — the design, tranche A put to the user: the split (2026-12-04)

Step zero, read at `cc546816`:

- *The sites.* 122f's list (`archive/post-118-worklog.md` §122, "B-01's
  list, for B-02") sorts every line by its question: scenery 26, a camp
  member 10 (and 4 that ask which camp), any neutral 18, and one unit's
  team against another's 17 plus `affectsMatch`. Seven of the last are
  where a camp member treats walls and rubble as its own side today: the
  yield probe's adjacent allies and the panic flee's swap partner
  (`MovementBehavior`), `blockedAlly`, the role-order pass
  (`movement.ts`), the nearest victim that skips the caster's team,
  `affectsMatch`, and `lowestWoundedAlly`; whether a run reaches any of
  them was not read then. Round 13 added five readers (172a). At HEAD
  `'neutral'` is on 48 lines in 19 files of `src` and `tools`, tests
  excluded (`git grep -c`).
- *The type checker.* No code branches on every value of `Team` (no
  `switch` on a team, no `Record<Team, …>`); `ObjectiveTeam`
  (`src/sim/objective.ts:52`) is already `'player' | 'enemy'`. With
  `'neutral'` gone from the union, every comparison with it is a type
  error (no overlap), so the checker lists every site the split must
  touch.
- *The oracle.* The journal corpus digests every event of every battle,
  and team strings reach it through event payloads (`unit:died` carries
  `team`, `src/core/events.ts:312`); the digest takes a declared mapping
  (`EventMapping` and `mapValues`, `src/journal/replayDigest.ts`), so
  the new names can be mapped back to `'neutral'` before hashing. The
  fuzz diff is `scripts/perf-oracle.sh`'s per-arm `summary.csv`, which
  carries counts, not team strings. A planted edit at a split site gives
  each its failing control (`npm run oracle -- plant`).
- *The cold-read probe* (`scratch/119-kickoff/cold-read-pilot.md`, run
  at 119f and 131p): an Explore agent with no context answers one
  question from `src` and `config`; its pilot question was this one ("Units on
  team `'neutral'` come in two kinds…"), about 45 to 52 thousand tokens a
  run, two runs, both right. Its wording presumes today's tree, so a
  before-and-after read needs a question worded the same for both.

**The forks** (each with both arms, its cost and the session's lean):

1. *The shape.* (a) `Team` takes four values, `ObjectiveTeam | 'camp' |
   'scenery'`; `campId` stays to say which camp; `isInertNeutral` becomes
   `team === 'scenery'` and `isActiveNeutral`, read by its test alone, is
   deleted (the charter's "decided here"). Cost: the 48 lines rewritten,
   found by the type checker; `CampInstance.hostileTo` narrows to
   `ObjectiveTeam`. (b) `'neutral'` stays and a `kind` field tells camp
   from scenery. Cost: a smaller diff, but each site still asks two
   things, the checker finds nothing, and a reader still has to learn the
   convention. **Lean: (a).**
2. *The helpers.* Under (a), two notions that today hide in the word
   `'neutral'` need a home. The 18 "any neutral" lines ask whether a unit
   is a combatant: (i) a type guard, `isCombatant(team): team is
   ObjectiveTeam`, one call a site; (ii) two comparisons a site, the
   notion spread again. And the seven (with any of Round 13's readers
   that compare teams) where a camp and the scenery stand together: one
   helper that says so, `sameSide(a, b)`, as B-02's bar allowed. B-02's
   bar allowed one helper; this asks for two, the first replacing a word
   that goes. Under B3 (signed) the flags keep camps and scenery on one
   side for a camp caster, so `sameSide` is the rule itself, not a
   stopgap. **Lean: both, (i) and `sameSide`.**
3. *The bar,* written before the change. Kept if all of:
   1. the same behaviour: the 34 journals replay with their digests
      equal under the declared mapping (`'camp'` and `'scenery'` back to
      `'neutral'`) and their end hashes equal, and the fuzz diff
      byte-identical across its arms, each with a planted failing control
      at a split site;
   2. lines free to grow (D2's second, set aside by the user's
      pre-registration);
   3. no parameter that only tells the halves apart (D2's third);
   4. something a reader had to know is gone (D2's fourth): the two
      predicates and the rule "a neutral with a `campId` is a camp
      member", the four questions' sites counted before and after;
   5. every site shown before and after, and the verdict, kept or
      reverted, the user's, which is where "more readable (in the fuzzy,
      hard to define sense)" is judged.
   Beside it, not gating: the cold-read probe on both trees, two runs
   each, with one question worded the same for both ("Some units are
   scenery, some are camp members, and some fight for the player or the
   enemy. What tells a camp member from scenery? Which exported
   functions or types encode it? Name one place in `src/sim` that makes
   the distinction."), its tokens, tool uses and answers recorded. A
   failure of 1, 3 or 4 reverts the trial whatever the read.
   **Lean: this bar.**
4. *Behaviour kept out.* The seven keep today's answer through
   `sameSide`, so the trial changes nothing a run can see and a revert
   takes no behaviour with it. Some of the seven look like latent
   oddities (a wall as a camp member's swap partner in a panic flee);
   §175's step zero asks `npm run oracle -- reach` of each, and one that
   a run reaches is reported as a finding, a fix for after the trial, not
   inside it. **Lean: yes.**

*Predicted for §175:* World v44 → v45 (the values of `team` in a unit's
wire form), which no player save holds; no Run bump, since no `team`
string was found in the run's save (checked at §175's step zero); no
stream; the smoke fires on `src/sim`.

### 174a — tranche A signed (2026-12-04)

The user: "1. Signed! 2. You can use as many as you see fit! Don't feel
constrained by the old B-02 limitations. 3. Signed! 4. Signed!" So: four
values, `ObjectiveTeam | 'camp' | 'scenery'`, both predicates deleted;
helpers as the code wants them (`isCombatant` and `sameSide` the two
foreseen), the one-helper limit lifted; the bar as written, clauses 1, 3
and 4 reverting on failure and the verdict the user's; the seven kept
as they are, a reached oddity a finding for after the trial. Tranche B
next.

### 174a — tranche B put to the user: the flags, the totems, the aura healer, the camp mechanism (2026-12-04)

Step zero, read at `c7e5e904`:

- *`affects`'s readers.* The word is `AffectsSchema`
  (`src/sim/effects/schema.ts:239`) on an area, a `board` selector and an
  aura; `archetypes.ts:51` reads `'allies'` for a buff's reach and
  `schema.ts:482` reads `!== 'enemies'`. A status's `behavior` may say
  `affects: 'all'` (`statusSchema.ts:79`; confusion), which the
  interpreter puts over the ability's own (`interpreter.ts:173`). A saved
  status holds `key`, `magnitude`, `mods`, `lifetime`, `merge`,
  `nextTickAt` and `sourceUnitId`, and its behaviour is read off the def
  by key (`behaviorFlags`), so no save holds an `affects`: the migration
  needs no snapshot bump.
- *Where scenery sits today.* For a combatant caster, `'enemies'` admits
  destructible scenery (rubble breaks) and `'allies'` never does. For a
  camp caster, `'allies'` admits scenery (one team), which the heal and
  the aura then skip, and `'enemies'` does not (a camp's hex leaves
  rubble whole).
- *The camp-anchor revert* (`World.clearResolvedObjectives`): a team's
  `engage` on a tile that is a camp's anchor reverts to `atWill` once the
  camp is cleared. The enemy's pull now orders a camp member, a
  `neutral` target, which reverts by its own rule when that member dies;
  so the revert is reached only by a tile order on the anchor cell, a
  player's click there or a bot script's tile engage that lands on it.
- *Layouts' sides.* Three of the eleven authored layouts fix their spawn
  regions (`river`, `junctionAmbush`, `desertFortress`); eight serve
  `both`.
- *The healers.* The healer carries one ability, `heal_ally` ("Mends the
  hurt ally lowest on health, itself included"), support movement and no
  attack; the officer carries the Sidearm and Inspire, an aura on
  `'allies'` that covers him too. `rejuvenate` is the healing tile's
  status: a periodic heal scaled by the status's magnitude, which an aura
  applies at the def's base, so an aura's heal is flat, 1 HP a second,
  whatever the carrier's level or magic.
- *A camp's level* is `u.level ?? 1` from the catalog at
  `battleSetup.spawnCamps`, with no draw; the sector's theme already
  reaches battle setup for a procedural board.

**The forks:**

5. *The flags' shape (B1).* (a) A list of names, `"affects":
   ["hostiles", "neutrals"]`, non-empty and without repeats, the attack
   editor three checkboxes; `'enemies'` becomes hostiles and neutrals,
   `'allies'` allies, `'all'` and confusion's override all three, every
   reader rewritten, one form and no shorthand. (b) An object of three
   booleans. (c) The three words kept and new words added for new pairs.
   **Lean: (a)**, since it reads as the user's own phrase and a list
   can't hold a false the reader has to skip.
6. *Where scenery sits (B2), exact to today.* For a combatant caster
   (and a totem, as the enemy's), destructible scenery is a neutral, so
   a grenade still breaks rubble; for a camp caster it sits with the
   camps, as allies (`sameSide`), so a camp's hex still leaves it whole.
   The heal and the aura skip scenery by op, as now. The other arm puts
   scenery in no flag and lets any damaging area hit it, which changes
   what a camp's areas do. **Lean: exact.**
7. *The caster's opt-out (B5, the charter's N3).* The user's case was a
   banshee's self-centred area that ignores its caster; since Round 12
   the Wail is anchored on the banshee and on `'enemies'`, which leaves
   her out, so the case is met. The flag matters only for an ally area or
   aura, and the round's one candidate is the aura healer. (a) Close N3
   as met, the opt-out built when a consumer wants it; (b) build it now
   with the aura healer as its consumer. **Lean: (a)**, with the aura
   healer covering itself, as the healer's heal and the officer's
   Inspire do (fork 10).
8. *The camp-anchor revert (B6).* (a) Cut: a tile order on an anchor
   holds like any other tile order, one special case gone; the cost is a
   team that stays on the cleared camp's tile until given another order,
   which is what a tile order does elsewhere. (b) Keep it, at no cost in
   play. **Lean: (a)**, read `batch` (a player who clicked the anchor);
   the corpus says at its step whether any journal reaches it.
9. *Totems: an aura only (C3), and the `both` layouts.* An aura only
   (the healing totem's `rejuvenate` in a radius, the global one at
   `'board'`), the neutral def taking `abilities` and the spawn attaching
   them; an active ability would bring behaviours to scenery with no
   consumer. On a layout whose regions serve `both`, a radius totem
   stands by the enemy in some fights and by the player in others:
   (a) that is the layout's, like a wall, and its author places the
   totem where both read; (b) a layout with a radius totem must fix its
   regions, a schema rule. **Lean: aura only, and (a).**
10. *The aura healer's shape (D1).* (a) As the healer: support movement,
    no attack, its one ability the aura, `rejuvenate` on allies and
    neutrals in a radius, covering itself; flat, as the officer's aura
    and the healing tile are, its numbers (the radius, the stats, the
    rarity) at §177; a player draftable with a prior-table row. (b) The
    same with the heal scaled by the carrier's magic, a small mechanism
    (a sustained status's magnitude from its source), so it keeps up in
    act 3. **Lean: (a)**, scaling only if §180's board or the user's
    play shows it fading by act 3.
11. *The camp mechanism's arms (E2), if §179's read shows a deficit.*
    (a) A level offset per sector, added at `spawnCamps`, passed in as
    the theme is: one number an act, no draw, no stream. (b) Per-act
    variant camps: pairs in the catalog and per-sector camp lists, since
    the authored layouts are shared by all three sectors. (c) A
    camp-side level budget on the wave resolver's vocabulary (the lean
    recorded at §72), which draws on `campSetup` and moves every camp
    spawn after it. **Lean: (a).**

*Predicted:* no snapshot bump from 5 to 11; the corpus unchanged by 5
and 6 (exact), moved by 8 only if a journal reaches the anchor revert.

### 174a — tranche B signed but fork 7 (2026-12-04)

The user: "Signing everything except for 7. Can you refresh my memory on
that? How does the Wail achieve the exclusion?" Signed: 5 (a list of
names), 6 (scenery exact to today), 8 (the anchor revert cut), 9 (an aura
only; a `both` layout's totem is the layout's), 10 (the aura healer as
the healer, flat, covering itself), 11 (a level offset per sector, if
§179 shows a deficit).

**Fork 7, the answer.** The Wail (`config/abilities.json`, `wail`) is a
5 by 5 square (radius 2) anchored on the banshee, on `'enemies'`,
applying panic. `resolveAreaVictims` keeps a unit in the square when
`isCombatTargetable` and `affectsMatch` pass, and `'enemies'` is
`unitTeam !== casterTeam`; the banshee is on her own team, so she drops
out with every ally. Nothing names the caster: the exclusion is the team
filter's, and no explicit skip of the caster was found in the area path
(`areaVictims`, `interpreter.ts:169`). The gap: a confused caster's
areas take `affects: 'all'` (`confusion`'s behaviour,
`config/statuses.json`; applied by the warlock's Hex), which admits
every team, the caster's own included, so a confused banshee's Wail
panics her too (she has no immunity), and a confused whirlwind or
Repulse takes in its user the same way. What a run does then was not
watched. The arms, re-put: (a) close N3 as met, a confused caster
hitting itself read as what confusion means; (b) an opt-out on the area,
set on the three caster-anchored areas (the Wail, the whirlwind,
Repulse), so none ever touches its user: a filter and its test with a
planted failure, play changed only under confusion.

### 174a — fork 7, the officer and the commissar (2026-12-04)

The user named (b)'s consumers: "officer and commissar. It's a bit
annoying having to add their aura's effects in to get their actual
stats." The aura pass counts its carrier when `affects` admits the
carrier's team (`World.ts`, `applyAuraStatuses`), and the unit card shows
base `stats`, never a status, so each carrier's card is off by its own
aura: the officer reads MOB 3 DEF 1 and fights at 5 and 2 (Inspire: +2
MOB, +1 DEF); the commissar reads SPD 6 and fights at 8 (Drive: +2 SPD);
the generalissimo carries Inspire too. Those are the only two auras in
`config/abilities.json`, and both descriptions say "nearby allies".

The base stats: **(ii) signed** ("Signing ii!"). Each carrier's base
rises by its aura's amount (officer and generalissimo MOB 5, DEF 2;
commissar SPD 8, its inherited MOB and DEF held at 3 and 1), so a lone
carrier fights as today and its card is honest; two Inspire carriers
near each other now get the bonus twice where today the second doesn't
stack. What else reads base stats (bots' valuation, encounter budgets)
was not checked; the step's step zero does.

The user on scope: "Implementing it for auras only is a bit convoluted,
no? Surely it should be a general option and we only turn it on for
those two?" Agreed: auras-only was about which abilities use it, not
where it lives, and areas, board abilities and auras all filter through
one function (`affectsMatch`, `targeting.ts`; called at the area, the
board and the aura pass), which takes teams only today. Put back to the
user: the option's shape, a `self` name in fork 5's list (exact
migration adds it to every `allies` and `all`; Inspire and Drive then
drop it) or a separate setting beside `affects`. Built after §176's
proof, with the aura healer's phase.

### 174a — fork 7 signed: `self` as a name (2026-12-04)

"Signing self as a name! 😁" Fork 5's list takes a fourth name: who an
effect reaches is any of `hostiles`, `neutrals`, `allies` and `self`,
non-empty, without repeats, the attack editor four checkboxes. §176
migrates exactly: `'enemies'` is hostiles and neutrals, `'allies'` is
allies and self, and `'all'` and confusion's override are all four, so
a confused caster's area still takes in its caster, as now. The filter
(`affectsMatch`, called at the area, the board and the aura pass) takes
the unit and the caster in place of their two teams, and the two other
readers (`archetypes.ts:51`, `schema.ts:482`) are re-read with it.
§177 then drops `self` from Inspire and Drive and raises their
carriers' base stats by the aura's amount (ii, signed above), a play
change built after §176's proof; the aura healer's aura is allies,
neutrals and self (fork 10). Tranche B is signed whole.

### §174's close (2026-12-04)

**What §174 hands on.** *To §175:* the split, four values
(`ObjectiveTeam | 'camp' | 'scenery'`), both predicates deleted, helpers
as the code wants them; the bar as written, clauses 1, 3 and 4 reverting
on failure and the verdict the user's; the seven behaviours kept as they
are. *To §176:* the four names with `self`; scenery exact to today
(fork 6); the camp-anchor revert cut, read `batch` (fork 8); no snapshot
bump, since no save holds an `affects`. *To §177:* the aura healer as
the healer, flat, on allies, neutrals and self (fork 10); Inspire and
Drive without `self`, with the base stats raised (fork 7). *To §178:* a
totem carries an aura only, and on a `both` layout its place is the
layout's (fork 9). *To §179:* a level offset per sector, if the read
shows a deficit (fork 11).

**The friction read.** One line filed in §174, a slip: a WORKLOG line
naming the three caster-anchored areas, committed from the compaction's
summary before the grep that showed it true (cost none). With §173's
slip (a control planted before reading the guard's model) it makes two
of one loose shape, acting before reading, at a cost of one call in all,
so it is listed and left. No papercut, so no disposition; no
`distress`. The phase's one session report is written at this close
(retro/sessions.md).

**Sessions.** One session (`08ed7d00`) ran §173 and §174, through one
compaction, and runs on into §175's kickoff.
