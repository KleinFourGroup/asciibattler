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
