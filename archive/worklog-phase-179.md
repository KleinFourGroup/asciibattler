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
`self`) and
[archive/worklog-phase-178.md](archive/worklog-phase-178.md) (totems:
the seam, the look, the user's four layouts and their trees, the
Wellspring's own status, the probes that set the numbers, the bots'
rule built and unwired). Round 13's are `archive/worklog-phase-165.md` to
`archive/worklog-phase-172.md`.

## Phase 179 — camps as a wager (cut as "camps by level")

### The kickoff: the audit and the cut, put to the user (2026-12-12)

**The audit**, read at `884667d2`. Nothing was timed: the probe's bar is
below, unsigned, and the probe is not written.

- *The squads.* From the roster table (v10, §171's board at `8eac10f5`),
  the soldier's buckets (`scratch/179/rosters.cjs`); the priest and the
  gambler have none past act 1:

  | | battles | roster, median | level, mean (q10 to q90) |
  |---|---|---|---|
  | act 1, hop 1 | 1,440 | 6 | 5.0 (5 to 5) |
  | act 1, hop 10 | 2,468 | 6 | 8.3 (7 to 10) |
  | act 2, hop 0 | 596 | 6 | 8.8 (7 to 11) |
  | act 2, hop 10 | 743 | 6 | 10.9 (9 to 13) |
  | act 3, hop 0 | 340 | 6 | 11.2 (9 to 14) |
  | act 3, hop 10 | 612 | 6 | 12.6 (10 to 16) |

- *The camps.* Every member of the eight is level 1 or 2
  (`config/camps.json`), whatever the act.
- *The mix.* By the layout pools' weights, with no encounter's fit-filter
  applied (`scratch/179/mix.cjs`), 55 % of boards carry a camp in every
  act, 1.04 camps a board, 0.94 of it on authored layouts, which all three
  acts share. So the acts meet nearly the same camps: the Toll Post and the
  Bandit Squatters are 58 % of act 1's, 66 % of act 2's and 56 % of act
  3's; the Ghoul Nest and the Banshee Barrow 9 %, 9 % and 18 %.
- *The enemy tracks the squad, not the act.* All 46 wave budgets in
  `config/encounters.json` are `mean`: a factor on the roster's mean level
  and the hand (`resolveLevelBudget`, `src/run/encounters/wave.ts`). A camp
  is the one opponent that stands still while the squad levels. It also
  makes seconds a fair unit across acts, since the enemy that is free
  while a squad raids is always near the squad's level.
- *The seam.* `spawnCamps` (`src/sim/battleSetup.ts`) writes each
  member's `level` into the camp's pending list, and `spawnCampUnit`
  scales it through `scaledUnit`, with no draw. The pending list and a
  unit's level are on the World's wire already.
- *A prediction that fails: "no bump".* §173 and the ROADMAP predict none.
  Battle setup knows no sector: an authored layout keeps its own theme, so
  the theme does not name the act, and a per-sector number needs a new
  field on `BattleEncounter`. The run's save holds that type
  (`currentEncounter`, `tests/run-snapshot-shape.txt`), so the field
  changes the pinned shape and the fingerprint test asks for Run v53.
  `0.6.0` is at v52, so `0.7.0` would reject a run saved by `0.6.0`,
  which nothing else in the round does so far.
- *The probe's end.* With no enemy on the board a battle ends at once
  (`checkBattleEnd`, the winner with no hostile camp open), so the probe
  turns that check off in its own process and stops its clock at the
  camp's clear. `orderCampRaid` (`tests/fuzz/campRaid.ts`) is the order a
  player's click gives.
- *A floor under the clock.* A camp seats its first member at setup and
  drips the rest in through its anchor, so part of a three-member camp's
  time to clear is the drip, which no level moves. The planted control
  (below) is there to show the clock sees a level over that floor.
- *The corpus.* Of the 34 journals, 28 have a battle with a camp: 206 of
  399 battles in act 1, 35 of 62 in act 2, 0 of 10 in act 3 (each board
  rebuilt from its recorded encounter, `scratch/179/reach.ts`). So a
  change from act 2 on moves at most 5 journals, and the corpus sees no
  act 3 camp.

**What the audit does to the signed lean** (fork 11, a level offset per
sector). A squad gains 3.3 levels inside act 1 and 3.8 from act 1's start
to act 2's, so one number an act steps where the squad climbs: an act 1
camp at hop 10 stays as stale as an act 2 one. And it costs the save bump.
An arm not among the three put at 174a: (d) a camp's offset follows the
squad, the fielded team's mean level less the level act 1 starts at (5),
never under 0, read off the encounter's own `playerTeam`, which battle
setup already holds. No new field, so no bump; no draw; one rule for the
game, the one the waves use. Its costs: act 1's later camps rise too, so
up to 28 journals move; a squad never outgrows a camp by levelling, only
by its kit; and an act has no number of its own to tune. **Lean: (d), if a
deficit shows**, decided at 179c with the numbers, not now.

**The cut:**

- **179a — the probe** (`none`).
  - *The change:* a local probe, `scratch/179/camp-probe.ts`: a squad
    drawn from the roster table, its first six, alone on an open board
    against one camp, ordered onto it. Four squads: act 1's start, its
    last hop, act 2's start, act 3's start. All eight camps, 200 seeds a
    cell. Read: first blow to clear (the tie-up), the walk before it, the
    squad's HP lost as a share, its fallen; then the same squads against
    camps raised by 2, 4 and 6.
  - *Exit:* the bar's controls pass and the table is in BALANCE.
  - *Commit:* `docs(179a)`; the smoke does not fire.
- **179b — the dial** (`none`).
  - *The change:* `SIM.campLevelOffset`, a measurement switch as
    `campsStartHostile` is, shipped 0, added to each member's level at
    `spawnCamps` and held between 1 and the level cap; a dev-only URL
    parameter sets it for the play at 179c.
  - *Exit:* a headless pin with its planted failure; the corpus 0 of 34
    in play, its config stamp alone moved by the new key.
  - *Commit:* `feat(179b)`; the smoke fires.
- **179c — the deficit read** (`stop`). The probe's table, and the user's
  play on act 2 and act 3 boards with the dial at 0 and at the offset the
  probe names. Decides whether there is a mechanism, and which arm.
- **179d — the mechanism, only if signed** (`batch`).
  - *Predicted:* no draw. Arm (a): Run v53, at most 5 journals move. Arm
    (d): no bump, at most 28 move.
  - *Commit:* `feat(179d)`, the corpus in `test(179d)`; the smoke fires.
  - *Read:* `act=3` on `fetidPond`: the camp in the middle holds a raid
    about as long as act 1's does. Wrong is a camp that falls in a blow or
    two, or an act 1 camp at the run's start that feels changed.
- **179e — its numbers and the play** (`stop`), if 179d is built.

**The bar for 179a**, to sign with the cut, before the probe is written:

0. *The instrument.* A second run of every cell is identical; and act 3's
   squads tie up longer against camps raised by 6 (near their own 6.2
   gain) than against the shipped ones, by more than two standard errors.
   If the second fails, the clock can't see a level and gives no verdict.
1. *The deficit.* Act 2 or act 3 has one if its mean tie-up, over its own
   camp mix, is under 75 % of act 1's start, by more than two standard
   errors. 75 % is a judgement, not a measured threshold.
2. *Beside it, not gating:* the share of HP lost and the fallen, since the
   user's point is that a camp costs attention more than damage; act 1's
   last hop, which tests (a) against (d); and the offset that brings each
   squad back to act 1's time.

*Not covered by the probe:* the enemy on the board. The enemy is ordered
onto a camp on a quarter of turns, so a raised camp also holds the enemy
longer and denies the player its reward less often. The play at 179c and
§180's board see that; this does not.

*Predicted, before any run:* act 3 under the bar, and act 1's last hop
close to act 2's start. The stretch the cut opens: 179a and 179b, then
179c's stop.

### The cut signed (2026-12-12)

The user: "75% seems reasonable! 😁 Fully signed!" Signed: 179a to 179e
with their reads, and the probe's bar with its 75 %. The fourth arm, an
offset that follows the squad, was named to the user with its lean and is
decided at 179c, not here.

### 179a — the probe: no deficit (2026-12-12)

The numbers are in BALANCE (2026-12-12, "how long a camp ties a squad
up"). Act 2's squads take 94 % of act 1's time and act 3's 85 %, against a
bar of 75 %: no deficit in either, both controls passed.

**Both predictions, checked.** "Act 3 under the bar" was wrong. "Act 1's
last hop close to act 2's start" held (2.76 s and 2.73 s). The wrong one
read the level gap (1 or 2 against 11) as a strength gap, and a level is
small: the stat sheet would have said so at the desk before the cut
(`process/oracles.md`, "Estimate before naming remedies").

**What it does to the arms.** Both level arms, (a) a number an act and
(d) the squad's own level, would move the thing the user named by about a
third of a second in act 3. So if the play at 179c says late camps are too
easy, a level is the wrong lever, and headcount the likely one: one more
body is worth about twice six levels. That is arm (b)'s family (a camp
that differs by act), not signed, and not designed here.

**Where the verdict is soft.** The bar gates on time. The HP a raid costs
does fall by half, from 6.1 % to 2.8 %, which the bar set beside the
verdict by the user's own reading of what a camp costs. And the idol
companion brings act 3 to 78 %, close to the line, with a kit that is
generous and not a ceiling.

*For the next reader:* the probe, its two companions and their readers are
in `scratch/179/` (`camp-probe.ts`, `read-probe.cjs`, `read-kits.cjs`,
`read-more.cjs`, the rows in `*.csv`).

### 179b — the dial, re-scoped to dev code (2026-12-12)

The cut named a `SIM` key, shipped 0, because it would also have been the
mechanism's seam. 179a found no deficit, so the key would likely have
stayed in the shipped sim with nothing to read it, and it could not show
the lever 179a found stronger, a body. Built in its place:
`src/dev/campDial.ts`, which edits the page's loaded camp catalog before
the boot: `?campLevel=<n>` and, added here, `?campExtra=<n>`. The intent
signed, a dial for the user's play at 179c, is kept; its form and the
second parameter are the session's. The cost: `--set` cannot reach it, so
a fuzz batch by camp level would need a key of its own.

**Checked.** `campDial.test.ts` reads the seated members of all eight
camps against the raw `camps.json`, and catches four plants (the level
ignored, only the first member raised, the extra ignored, no cap). No
file under `src/sim`, `src/run` or `config` changed, so the corpus and
the fuzz diff were not run. A production build names neither query
(`dev-scan`, and a search of `dist`). In the Browser pane, six of the
stop's links read off the World: act 3's Rubble Quarry as shipped, at +6
and with one more; act 1's; act 3's Fetid Pond as shipped and with one
more. The enemy and the squad were the same across the three Rubble
Quarry pages.

### 179c — the deficit read, put to the user (2026-12-12)

**The call:** whether there is a mechanism. The session's lean is none:
179d and 179e cut, and the release line "camps by level" back to the user,
as the spec's E1 has it when neither instrument shows a deficit. The
probe is one instrument; the user's play is the other, and it outranks the
probe where they disagree, since the probe has no enemy on the board.

**The play,** on the user's dev server (`http://localhost:5173/?`), the
Toll Post (a bandit and two archers) on Rubble Quarry, first fight, the
enemy not pulled onto the camp that turn:

- act 1, the reference: `layout=rubbleQuarry&encounter=brigands&character=soldier&seed=10&roster=mercenary:5,mercenary:5,mercenary:5,mercenary:5,archer:5,archer:5`
- act 3 as shipped: `act=3&layout=rubbleQuarry&encounter=miscreants&character=soldier&seed=10&roster=mercenary:11,mercenary:11,archer:11,archer:11,healer:11,ronin:11`
- act 3, one more bandit: the same with `&campExtra=1`
- act 3, six levels up: the same with `&campLevel=6`
- a second camp, the Ghoul Nest on Fetid Pond: `act=3&layout=fetidPond&encounter=miscreants&character=soldier&seed=2&roster=mercenary:11,mercenary:11,archer:11,archer:11,healer:11,ronin:11`

*What to look for:* order the squad onto the camp at the fight's start.
Does act 3's raid leave the enemy about as long a free hand as act 1's?

**If the play says late camps are too easy,** the lever to design is
headcount by act, not a level, and it needs a cut of its own: 0.94 of the
1.04 camps a board stand on authored layouts all three acts share, so a
camp that differs by act needs battle setup to know the act, which is the
save field the audit named.

#### The user's read: the wager is missing (2026-12-12)

The user agrees no level change is needed as camps stand, and puts the
question one level up. Camps were meant as a risk for a reward (fight
more, meet the main fight weakened, take more loot) and as a reason to
cross the map. They read as a "DPS check" that a static loot chest could
replace. They asked for the cause and for fixes, narrow or radical, other
systems included.

**The correction to 179a.** Its bar was the time a camp holds the squad,
taken as the raid's price without checking that. Measured in whole fights
(BALANCE 2026-12-12, "what a camp raid costs in a whole fight"), that time
costs nothing: a camp that never strikes adds −0.04 ± 0.26 morale. By
morale a raid costs 1.74 in act 1 and 0.28 in act 3, so there is a deficit
by act, and "no deficit" answered the wrong question.

**The causes, in the session's read:**

1. *Wounds don't outlast the turn.* Every unit starts each turn at full
   HP and only the fallen charge morale, so a camp that takes 6 % of the
   squad's HP seldom costs anything.
2. *Being slow is free.* The turn stays open until a camp in combat is
   cleared (signed at 75j), so the loot can't be lost to the clock. That
   this is why time costs nothing is inferred, not isolated.
3. *The pay dwarfs the price.* Six of eight camps pay a normal fight's own
   tables, and a camp stands again every turn.

The user's two guesses: the board's size doesn't order the cost, but
whether the two fights overlap does; and the enemy does take a camp as an
objective, on about a quarter of turns, which costs it more than it gains.

**The fixes put to the user,** none signed: bigger camps that pay once a
fight, which would free them from the continuous-value rule, since that
rule rests on camps standing again each turn (the session's lean); a
"press on" choice after the enemy falls, the survivors against the camp
with the wounds they have; wounds that carry between turns, which is
Round 16's question; a prize for the enemy when it clears a camp. Split
orders alone are not the fix: a split raid costs more than a whole one.

#### The user's calls on the fixes (2026-12-12)

- **Bigger camps that pay once a fight, and "press on": both liked.** A
  camp that dies is gone for the fight. A respawn after about four turns,
  if boards feel empty, is later, not the first draft (TODO).
- Wounds that carry: a later investigation, as Round 16 has it. A prize
  for the enemy: liked, and needs more thought.
- **Asked, and answered with a lean, unsigned:** press on is offered each
  turn, when the last enemy falls and a camp still stands, not once at the
  encounter's end; and camps are visible and can be raided during the
  fight, as now.

**What the probe adds** (BALANCE 2026-12-12, "pressing on after the enemy
falls"). The worry was that a raid in the fight would always be cheaper,
so nobody would press on. It is the other way on most boards, and a raid is
cheaper where the camp can fall before the enemy arrives, so each has its
place. A press costs little with a healthy squad and most of a hurt one,
which the health bars show before the choice.

**The seams.** `hasUnclearedHostileCamp` already holds a turn open for a
camp, and a camp's number on the board is stable within a fight, so "gone
for the fight" is a list on the Run that `spawnCamps` skips. Press on
needs a paused state at the turn's end, a battle command with its journal,
bot and chaos rows, and the two buttons. Both are expected to move the save
format, so they would land before one upload.

### The re-cut: camps as a wager, put to the user (2026-12-12)

The user, on the rules for "pays once" and "press on": "I like how this
looks, Claude! Let's write it up!" The cut below is unsigned; the ROADMAP
takes it at the sign, with the spec's E1 and the charter's release line
amended to it.

**The audit,** read at `bc5724e7`.

- *A camp is told apart within a fight already.* A board's camps are
  numbered by site and rolled on `terrainSeed`, which is per encounter, so
  site 2 is the same camp every turn. "Gone for the fight" is a list of
  sites on the Run, carried on `BattleEncounter`, which `spawnCamps` skips
  after its selection draws. `battle:ended.campKills` names the camp's
  kind and not its site, so it gains the site. The encounter is inside the
  Run's save: **Run v53, predicted**, and `0.7.0` rejects `0.6.0` saves.
- *The player can't see what a camp pays, or its name.* No surface shows
  either: camp members get no card, by a signed decision, and no UI file
  reads the camp's catalog entry. A wager needs both.
- *The turn's end is one function.* `checkBattleEnd` holds the turn open
  for a hostile camp already. Press on is a state there: the clock stands
  still, only commands drain, and the answer's tick is the next one, so a
  journal's order entry holds it as it is. **World v46, predicted.**
- *The time limit pays for a stall.* A turn capped after the enemy has
  fallen charges the enemy the squad's standing power. It is so today for
  a half-fought camp; press on would make it a line worth playing.
- *A squad can stick before a passive camp,* with no enemy about. Two
  causes traced (`scratch/179/stall.ts`), neither the probe's doing: in the
  labyrinth's one-wide corridor the healer stands in front and nobody
  proposes a move; behind the quarry's rubble one archer is inside its
  bow's minimum range and the rest have no line of sight, and none moves.
  About 1 press in 20. A turn's end hides it today. Not checked: how often
  it happens with the enemy alive.
- *Both pools at zero is a defeat* (`turnResult`). So pressing on with the
  fight just won, at low morale, can lose the run.
- *A unit won mid-fight* joins the roster at once and is first drawn in
  the next fight, since the draw pile is built at a fight's start. An idol
  already owned is left out of the roll.
- *One size doesn't fit the camps.* With two more bodies each, the icebergs
  wiped the pressing squad in 63 of 175 presses and the tavern in 4 of 210.

**The cut.**

- **179d — a dead camp stays dead** (`batch`). Cleared by either side, it
  is gone for the fight, its loot paid once or lost. Run v53; no new
  stream, the camps' own draws move; the fuzz smoke fires; of the 34
  journals, at most the 28 that meet a camp move, re-recorded.
  *Read:* clear a camp, then look at its spot next turn. Wrong: it is back,
  another camp has changed kind, or a camp you only hurt is missing.
- **179e — the stuck squad** (`batch`). The two causes above fixed in
  movement, by PATHING's protocol, with a failing test first. Bar: the 80
  stuck presses of the same 1,730 down to 8 or fewer. If a cause needs a
  movement rework, it stops there and 179f's give-up rule carries it.
  *Read:* order the squad onto a labyrinth camp. Wrong: it stands still.
- **179f — press on, the sim** (`none`). The offer, when the last enemy is
  down with none queued, a player unit standing and a camp uncleared, a
  half-fought one included; press on (onto the nearest camp, reorderable)
  or withdraw; offered again after each camp; World v46. Once pressed, the
  turn runs until the camp or the squad is gone, or 10 s pass in which
  nobody in the squad steps or strikes, which withdraws, as the turn's own
  limit does. A turn whose enemies have all fallen
  never takes the time limit's charge. Both answers get their journal,
  chaos and probe-kit rows; the bots withdraw. Proof: headless tests, and
  a run that always withdraws equal to 179e's build except where a
  half-fought camp held the turn open.
- **179g — press on, the screen** (`stop`). The board holds with two
  buttons and their keys, the squad's HP in view, and the line that says
  what it can cost, the run included. Each standing camp shows its name
  and its prize, there and on hover in the fight. *The user plays it,* with
  179d and 179e read at the same stop.
- **179h — the sizes and the prizes** (`stop`). Each camp's size set by the
  probe, both ways of taking it, then by play; the prizes, units and idols
  allowed, replacing the continuous-value rule; whether members follow the
  squad's level as the enemy's waves do. Config, so the smoke fires.
  *Lean on the last:* yes. An act 3 raid costs under half of act 1's at
  every size tried, and following the squad needs no draw and no save
  change, so the release line "camps by level" would hold.

**The stretch the sign opens:** 179d, 179e, 179f and 179g's build, then
179g's stop.

**Where it differs from what was said in conversation:** the sizes come
last, not first, since press on is the cheaper way to take a camp and sizes
set before it would be set twice; "committed" gains the 10 s give-up; the
stuck squad and the camp's sign are new.

**The calls inside it, each with its lean:** pressing on can end the run
(lean: yes, and the screen says so); the bots withdraw, so §180's board
reads a player who leaves camps alone (lean: accept, and Round 15's
balance audit takes up a bot that presses).

**Not in it:** the respawn timer (TODO), a prize for the enemy, wounds that
carry, split orders, cards for camp members. **Risk:** medium: a change to
movement, two save formats, and a new pause in the battle.

**Signed by the user (2026-12-12),** "reads and all", with pressing on able
to end a run and the bots always withdrawing.

### 179d — a dead camp stays dead (2026-12-12)

**Checked.** The new tests failed on the old code (6, with the two that pin
the payload) and pass on the new. Over 20 seeds, leaving out any one of
three camps leaves the others their number, kind and tile. The 34 journals,
before against after: 22 end the same but for the new field, 12 move, each
in or after its first board with a dead camp, and no journal without such a
board moves (`scratch/179/corpus-why.ts`, 382 battles read). The cut
predicted at most 28. Re-recorded; 0 of 34 differ on the new corpus.

A camp the player only hurt is not recorded, so it stands whole next turn.
A run the fight loses records nothing that matters, since it ends.

*The read,* at 179g's stop: clear a camp, then look at its spot next turn.

Three tests moved with it: two walk a seed that has to finish a run, and
seed 40's now ends in a defeat, so both take seed 27, the quickest of the
four of 80 that finish; the v50 save's control gains the new field.

### 179e — the stuck squad (2026-12-12)

**Step zero changed the list of causes.** The cut named two from four
traces; all 80 recorded give seven kinds, four of them movement. Three had
been read as one ("an archer and others without sight of the mark"). The
four are fixed, tests first, and the measurements are in PATHING, "179e".

**The bar is missed: 39 unfinished against 8 or fewer.** Every press held up
by rubble now goes through (41 → 0). The 39 left are 18 pinned archers, 11
lone healers and 10 fights that ran out of time. The archers need a movement
rework, so by the cut 179f's give-up rule takes them. A lone healer can't
take a camp at all, so 179f offers the press only to a squad with somebody
who can strike (the cut says "a player unit standing"; for the stop).

10 of 34 journals move, re-recorded. Ordinary fights cost the same (PATHING).

**Seen and left** (TODO, §179): a healer whose ally is hurt never yields,
since its heal fills its cadence and outranks the yield at every poll; and a
`focus` on one peaceful camp member still waits behind another.

*The read,* at 179g's stop: `?layout=labyrinth`, order the squad onto a
camp. Wrong: it stands still.

### 179f — press on, the sim (2026-12-12)

**Built as signed, with two changes inside its intent.**

- **Who is asked is the driver's setting** (`World.offersPressOn`, off), as
  the turn gates are. Every bot, rollout and harness leaves it off and so
  takes its win the tick the last enemy falls. The journal's replay reads it
  from the journal: a battle that holds an answer was asked.
- **The offer stops the clock.** `tick()` changes nothing while it stands,
  so a withdrawal ends the turn on the tick the last enemy fell on, with the
  same `battle:ended` a bot gets (pinned in `pressOn.test.ts`).
- **Change 1: a squad of healers only isn't asked.** The cut says "a player
  unit standing". Neither the healer nor the druid can strike, so they would
  stand by the camp until the limit (179e's 11 of 39).
- **Change 2: while the squad presses, a camp that falls to a blow whose
  striker is gone is the player's kill.** A burn or an arrow whose owner has
  died credits nobody, so the camp pays nobody; one press in 650 cleared its
  camp that way. In the fight itself the old rule stands.

**How presses end** (the seeded player pressing at every offer, 120 runs, no
orders given, 650 presses in 111 of them): 590 cleared (90.8 %), 50 lost the
squad (7.7 %), 5 gave up, 4 hit the turn's limit, 1 was the uncredited clear
above. A press that clears takes 12 s at the median, 26 s at the 90th
percentile and 50 s at most, and costs 0.35 of a unit; one that loses the
squad costs 2.0. A swap counts as a step, so a squad could shuffle without
ever giving up; at most the 4 at the limit did (not traced). These are runs
on easy boards and hard ones together, so they are no guide to the prize's
size; 179h's probe is.

**The proof a withdrawal changes nothing else:** 33 of the 34 stored journals
replay event for event. The one that moved ended its battle at tick 373 with
no enemy left and one ghoul of a half-fought nest alive, the signed
exception. Then re-recorded; 16 of the 34 now hold an answer. The chaos
driver answers at random and sends answers nobody asked for: 330 runs of
scanning, none failing, each replayed from its journal. Two of its five
pinned seeds were re-picked (`chaos.test.ts`).

**Left for 179g:** the battle scene doesn't ask yet, so until then the game
withdraws. The pane kit's row for the answers comes with the buttons.

### 179g — press on, the screen (2026-12-12)

The offer is a panel under the enemy's gauge, where its fallen cards were:
a line per standing camp with its prize, Press on (P) and Withdraw (R), the
morale at risk, and a red line when losing the squad would end the run.
Each standing camp wears its name and prize on the board.

**Built on a lean, for the stop:**

- The labels also show through the countdown and a pause. The cut says
  hover, and DESIGN's rule is that hover is never the only route.
- The panel first stood mid-board, as the countdown does, and covered the
  squad and the ground the choice is about.
- The panel names the camps as well as the board does: on tavern at 720p
  the camp stands behind it.
- The two answers look alike, since neither is the advised one. An answer
  also ends a pause. The buttons take no click for the first 0.4 s.

**Found in the page and fixed:**

- The empty gaps of the enemy's and the player's card panes took the
  pointer, so on tavern a camp there could be neither ordered nor hovered.
- The countdown's rule that lets clicks through matched nothing: it was
  scoped to `#ui >`, and the screens have sat in a wrapper since. Orders
  under that panel work again.
- A label under the pointer opened behind the enemy's cards, so that one
  paints over the HUD.

**Checked** in Chromium, hidden pane: both answers by key and by mouse, an
order at a camp during the offer, a withdrawal from a pause; 1280 × 720,
1920 × 1080, 800 × 600 and 150 % text. In portrait at 375 px wide the HUD's
top row overlaps itself, the offer's title under it. A whole run driven in
the page with each answer (9 withdrawals, 11 presses) replays under Node to
the page's hash. Not checked: Firefox, sound, feel.

**Seen and left** (TODO, §179): an order on a unit draws its small X above the
glyph, and at 720p the unit's HP bar covers it; a tile's X is clear.

With the panes letting the pointer through, the scrollbar of an enemy card
row too tall for its box can't be dragged; a wheel over a card should still
scroll it, not tried.

The recorder's single battles turn the offer off, since nobody is there to
answer: labyrinth, seed 2 ends at its next screen (45 s), and without the
line runs to the time limit. A commit from before the offer still records.
`__probe.drive` withdraws, or presses with `press: 'pressOn'`.

### 179g-post — pick a camp to press on (2026-12-14)

**The user's read:** the loop is "mostly good", which closes 179d and 179e.
Three changes: no prizes, since no encounter shows its own and a player
should work them out; being asked again after every camp is tedious, if
perhaps unavoidable before retreating is looked at; and the camp a press
picks is often not the one they would, which on a close board is too late to
change.

**Measured** (the seeded player, 120 runs, 648 presses, no orders): the
first blow lands within 1 s in 26 % and within 2 s in 35 %, the same on
boards under 300 cells and over, so it is how near the squad stands when the
last enemy falls, not the board. Of the 373 turns asked, 175 asked again. The
player could already point the squad before pressing, but nothing said so, and
the mark that shows an order on a unit was hidden by its HP bar.

**Built, signed the same day:**

- A click on a camp's unit while the offer stands is the order and the press
  together; a right click, or Focus armed, presses on with a focus. Anywhere
  else it does nothing. The Press on button and its key are gone. A repeat
  costs the click the player would make anyway.
- The panel is a strip, under the enemy's gauge or, where a camp stands
  behind that (tavern), over the player's cards.
- A camp shows its name alone, and the reward screen names the camp on its
  rewards (`RewardPortion.camp`, an optional field, so no version moves).
- The mark of an order on a unit is in the unit's overlay, over its bars, on
  a plate. Enemies get it too.

**Rejected: asking once, with the clock running and Withdraw standing.** With
one healer in the squad and an order to hold, 4 of 5 hurt squads were back to
full when the press gave up, 10 to 24 s on. Retreating will meet the same
thing.

**Found in the page and fixed:** the dead enemies' cards came back as the
press began, over the camp just clicked, with a tooltip. They stay gone to
the turn's end.

**The sim's rules are unchanged.** A `pressOn` with no order on a camp still
goes for the nearest, which only the harnesses send now. Eleven of the 34
journals moved, the ones with a camp's loot in them; with the new field mapped
off the reward events, none did (`scratch/179/corpus-camp.ts`). Baseline retaken. A
save from before the field loads and settles the same: the journals' 24 offers
with a camp's loot, loaded with the field taken off.

**The new tests' control:** eight breaks planted in a worktree (the order or
the press left out, a click on the ground pressing, the strip in the worse
place, loot without its camp, and the like), each caught by a test of its own.

**Checked** in Chromium, hidden pane: a press by glyph with each button, one
from a pause, clicks on the ground and on the strip's words, tavern and
labyrinth at 1280 × 720, labyrinth at 800 × 600 and at 150 % text, both
reward rows, the next turn's cards, the mark of an order on a tile and on an
enemy, the settings' keys. Not checked: Firefox, touch, feel.

### 179h — the sizes and the prizes (2026-12-14)

**The premise held, and more than it said.** With press on built, the camps
as they stood cost 0.39 morale a camp in act 1 and nothing in act 3 (BALANCE
2026-12-14). A path meets about six camps an act, from 1.05 to 1.12 a fight
over 5.4 fights, so pressing on at every one was the answer to every offer.

**Built, each on its lean:**

- **A camp follows the squad's level** (the signed lean). `levelDelta` in
  `camps.json` is over the squad's rounded mean, held between 1 and the cap.
- **Sizes** in the BALANCE table. The aim was a press in act 1 at about 1
  for a small camp, 1.5 for a middle one and 4 for a large one, against a
  pool of 40.
- **Prizes by danger.** Rats, wolves and bandits pay a normal fight's bits
  (8 to 15) and its packet at 30 %; pumas, the bits and a large packet; the
  toll post, 16 to 26 bits. The ghoul nest pays a captive (healer, mage,
  ronin, druid, or at half the odds a corrupter) who joins at the squad's
  level, which a `unit` reward can now say; the frost coven, an elite's bits
  and packet, both certain; the banshee barrow, an idol. A path meets about
  one of the last three an act.

**Found on the way and fixed:** a turn that cleared two camps, or a camp and
an elite, could offer the same idol twice, since each roll left out only the
idols owned. No camp paid one until now.

**Act 3 stays cheap to press in** (0.21 a camp), and levels are not the
lever. Bringing act 3's camps from level 1 or 2 up to the squad's 11 took a
press there from −0.14 ± 0.07 to 0.18 ± 0.08; three more bodies on top took
it to 0.82 ± 0.12 (the same seeds). So it would take more members in act 3,
as 179c had it. Left for the user.

**A camp's size shows late.** Members come in through one tile, so the
countdown shows one of them; the rats, the slowest, are all in after 4.4 s.
A raid ordered at the countdown is ordered blind, a press never is. Left
as it is; filling a camp before the countdown is the fix if it plays badly.

**Rejected:** eight rats, five wolves and five bandits two levels over the
squad (no dearer to press than one over); three pumas three levels over
(5.03 in act 1, 71 of 188 presses wiped); three archers at the toll post (5.68 in act 1, 191 of
648 wiped); three ice mages (7.31). Camp-only units as captives (a wolf, a
puma): they have no recruit card, rarity or price, so that is a piece of
work of its own.

**Tests:** the tests of a camp's drip, wake, death and pay used the shipped
bandit squatters as a camp of two; they have a fixture now
(`tests/camps.fixture.ts`). Five tests' seeds moved with the play and were
scanned again. The corpus is recorded anew, 34 journals reaching all 21
command kinds.

**Checked** in Chromium, hidden pane, 1280 × 720: the ghoul nest's captive
on the reward screen at the squad's level 5, and in the roster once taken;
the tavern's two camps full by 5.5 s at their levels. Not checked: Firefox,
the idol's row from a camp, feel.

**The user's read (2026-12-14):** "feeling pretty good, actually!", and one
member at the countdown is fine. Open: they remembered camps scaling by a
level budget, as encounters do.

**What was signed on that.** A camp-side level budget was a session's
recorded lean at 75j (2026-08-09), deferred until a deficit was measured,
and an arm of the spec's E2. It was never signed. 174a signed a level offset
by act if a deficit showed, 179c dropped it, and the re-cut signed "whether
members follow the squad's level as the enemy's waves do", lean yes, which
is what was built.

**What a budget would change.** A wave spends a factor times the roster's
mean level times the hand, times Escalation's level multiplier (1.1 to 1.2),
and Escalation raises its headcount too. A camp adds a fixed 0 or 1 to the
squad's mean and sees no Escalation. In the base game the two are close: five
bandits are 30 levels against 30 for a level 5 squad, and 60 against 66 for
a level 11 one, at a factor of 1.2 a member. On the ladder a camp falls
behind the enemy beside it. The fielded team carries no Escalation number
into battle setup, so it needs a field on `BattleEncounter`; v53 is not yet
in a public build, so the field costs no second break if it lands before the
upload. Put to the user with the lean to build it; the lean turned the same
day (next).

**"Why is act 3 easier?" (the user, 2026-12-14): the squad, not the
budget.** The size probe's act 3 squad always had a healer and its act 1
squad never did. With the squads swapped, the gap between the acts goes with
the squad (a press 0.33 in act 1 with the healer's squad, 0.98 in act 3
without it). Levels do their job: the same squad loses about the same HP to
a camp at level 5 as at 14, and encounters hold on average too (BALANCE
2026-12-14, the second entry). Among squads the bots draft, camps get about a
third easier from the start of act 1 to act 3, where about 4 in 10 have a
healer, so the probe's 0.21 for act 3 overstates it. Healers are between a
third and a half of that fall; the rest is the other units drafted. My first guess, that bandits
and rats grow slower a level than mercenaries and so fall behind, was wrong
for camps as a whole.

Encounters have the same healer effect and hide it: each act has its own
list, and act 3's is harder at any level. The 8 camps serve all three acts.

**So a level budget would not change act 3**; what it adds over the build is
Escalation's extra levels and bodies. The lean is now to leave it out: a
better squad finding camps cheaper is a payoff for drafting well. If act 3's camps
read as too easy in play, the lever is more bodies there. With the user.

**Signed (2026-12-14): no level budget for camps; 179h closes as built.**
Rats' Nest, whose rats stand about four times the squad's level, goes to
§180's board to be read.

### The §179 close (2026-12-14)

**What shipped:** a camp is a wager. One cleared by either side is gone for
the fight and pays once (Run v53). When the last enemy falls with a camp
standing the clock stops, and the player clicks a camp to press on with the
squad as it stands, or withdraws (World v46); the bots withdraw. Every camp
is bigger and level with the squad, and the three worst pay an idol, a
captive or an elite's purse, named nowhere before the reward. A squad sent
at a camp gets there: 39 presses of 1,730 stick, from 80. Left for later: a
respawn timer, a prize for the enemy, three ways a squad still stands still
(TODO); wounds that carry (Round 16). Not read by anyone: Firefox, an idol
from a camp on the reward screen.

**The friction read.** §179 filed fourteen slips, two papercuts and no
`distress`, all from this session (`a177cb2d`). Dispositions:

- *Papercut*, `tests/build-id.test.ts` timed out beside the suite at 15.8 s
  against 15: a TODO row ("Not yet placed"); it timed out at 133f too.
- *Papercut*, five test files' hand-picked seeds rescanned after the camps'
  sizes moved play, the second time in the phase: a TODO row (Round 15,
  whose balance rework will move every one of them).
- The two leftover stdin lines at the kickoff: left; the guard refused both
  before they ran. The leftover `npx tsx -e` that hung ten minutes: left;
  `process/shell-and-windows.md` names that hang, and the guard doesn't
  cover it. Three of one habit, a line with no use left in a command.
- 179b, failures planted in the live tree beside the user's dev server:
  left; `process/oracles.md` says to plant in a worktree, and every plant
  since was.
- 179c, the raid probe's two reading faults: left; the smoke and the
  results caught them.
- 179g, the recorder's page script and a `ui.css` rule scoped to the wrong
  parent: fixed before their commit (`e4037b79`).
- 179h, two batches at once on the user's machine: fixed, the 12-worker cap
  (`f8b71701`, signed).
- 179a, 179c, 179g-post and three at 179h, a number said to show more than
  it did: **a candidate**, below.

*The pattern.* 179a priced a raid by its time, which costs nothing. 179c's
table had rows that didn't add up. 179g-post read a column of press lengths
as healing times. 179h called a press "a real wager" before its control was
in, said levels would close act 3's gap against its own batch, and laid the
gap on the act when the squads differed too. Five of the six reached the
user, and 179a's was a verdict they agreed to before it was reversed. In
four of them (179a, 179g-post, the wager, the gap) one sentence would have
shown the fault: what the number counts, and everything that differs between
the two sides. The candidate, one line in `process/oracles.md`, "Probes and
instruments": **Name what a comparison varies.** Before a probe's number
goes to the user or a doc, write beside it what it counts, in what a player
would feel, and everything that differs between its two sides; when two
things differ, it shows neither's effect alone. The lean: sign it.

*Answered 2026-12-14*: dropped. The user asked whether the evidence rules
don't already cover it, and they do: AGENTS "Evidence" was loaded at all six
slips, so a rule was not what was missing, and `process/oracles.md` is read
before a probe is built, not when its numbers are told. The habit instead: a
probe's own table names who fights (the squad and its level), not only the
act. If the pattern comes back on §180's board, the next step is a guard, not
a line.

**Sessions.** One session, from the kickoff (2026-12-12) to the close,
through eight compactions. Its report and the phase summary are in
retro/sessions.md.
