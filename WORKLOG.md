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
