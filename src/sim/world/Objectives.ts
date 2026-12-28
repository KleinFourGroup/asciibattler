/**
 * What each team is ordered to do. An order steers its units' targeting and
 * movement until another replaces it or its target is gone. `World` makes
 * one and saves it.
 */

import type { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';
import { type Unit, isCombatant, type Team } from '../Unit';
import { AT_WILL, type ObjectiveTeam, type TeamObjective } from '../objective';
import type { WorldSnapshot } from './WorldSnapshot';

/** The teams that carry an objective (neutrals never do), for the per-team
 *  scan that reverts an objective whose target died. Typed as a tuple so it
 *  indexes the `objectives` record directly. */
const OBJECTIVE_TEAMS = ['player', 'enemy'] as const;

/** What the objectives need from the battle. `World.objectivesHost` answers it. */
export interface ObjectivesHost {
  readonly bus: EventBus<GameEvents>;
  readonly tickCount: number;
  findUnit(id: number): Unit | undefined;
  /** `validNeutralObjectiveTarget` (`Targeting.ts`): the id while an order on
   *  that rubble or camp member still stands, else null. */
  validNeutralTarget(unitId: number): number | null;
}

export class Objectives {
  /**
   * Each team's steering objective, always present. Changed mid-battle only
   * through the command channel (`World.applyCommand`), so a change lands at
   * the drain at the tick's top; read through `objectiveFor(team)` by
   * `updateTarget` and `MovementBehavior`, each steering by the acting unit's
   * team. In the game only the camp pull sets the enemy's (`battleSetup.ts`).
   * An objective whose target is gone reverts to `atWill`
   * (`clearResolvedObjectives`); a `tile` holds until replaced. The record is
   * fixed and only its slots are reassigned, so it is `readonly`.
   */
  readonly byTeam: { player: TeamObjective; enemy: TeamObjective } = {
    player: AT_WILL,
    enemy: AT_WILL,
  };

  constructor(private readonly world: ObjectivesHost) {}

  /** The orders as a save has them; an objective is never changed in place,
   *  so they are shared. */
  restore(saved: Pick<WorldSnapshot, 'objectives'>): void {
    this.byTeam.player = saved.objectives.player;
    this.byTeam.enemy = saved.objectives.enemy;
  }

  /** Orders a team, and tells the screens. The target isn't checked: one
   *  already gone is reverted at the tick's top (`clearResolvedObjectives`). */
  setObjective(team: ObjectiveTeam, objective: TeamObjective): void {
    this.byTeam[team] = objective;
    this.world.bus.emit('objective:set', { team, objective });
  }

  /** The team's objective. A camp member or scenery carries none and reads
   *  `atWill`. */
  objectiveFor(team: Team): TeamObjective {
    return isCombatant(team) ? this.byTeam[team] : AT_WILL;
  }

  /**
   * Sets a team's objective before the first tick, as a harness's battle
   * plan does (`tests/fuzz/campRaid.ts`). A direct write, as the rest of
   * spawn-time setup is (`World.spawnUnit`, `World.installCamps`,
   * `World.primeCampSpawns`): an order enqueued at setup drains after tick 0's
   * driver has decided under `atWill`, and the driver's own command replaces
   * the plan in that drain. Mid-battle, an objective changes only through the
   * command channel, and the throw holds that boundary.
   */
  setInitialObjective(team: ObjectiveTeam, objective: TeamObjective): void {
    if (this.world.tickCount > 0) {
      throw new Error(
        'setInitialObjective: setup-phase only (before the first tick) — mid-battle objectives go through the command channel',
      );
    }
    this.setObjective(team, objective);
  }

  /**
   * Reverts to `atWill` each team's `engage` or `focus` whose target is
   * resolved:
   *
   * - an `enemy` target that is no longer a living enemy of the team (it
   *   died, was removed, or the id was never valid);
   * - a `neutral` target Targeting no longer admits
   *   (`validNeutralObjectiveTarget`): destroyed, or no longer destructible
   *   or a camp's.
   *
   * A tile target holds until replaced, a cleared camp's anchor tile among
   * them. Both teams are scanned, and the test is relative to the
   * objective's team. `setObjectiveAtWill` keeps a second revert silent.
   */
  clearResolvedObjectives(): void {
    for (const team of OBJECTIVE_TEAMS) {
      const obj = this.byTeam[team];
      // Only the targeted modes can resolve; atWill/hold carry no target.
      if (obj.mode !== 'engage' && obj.mode !== 'focus') continue;
      if (obj.target.kind === 'enemy') {
        const target = this.world.findUnit(obj.target.unitId);
        const alive =
          target !== undefined &&
          target.team !== team &&
          isCombatant(target.team) &&
          target.currentHp > 0;
        if (!alive) this.setObjectiveAtWill(team);
      } else if (obj.target.kind === 'neutral') {
        if (this.world.validNeutralTarget(obj.target.unitId) === null) {
          this.setObjectiveAtWill(team);
        }
      }
    }
  }

  /** Reverts a team to `atWill` and emits `objective:cleared`, only when the
   *  objective was something else; a redundant clear is silent. */
  setObjectiveAtWill(team: ObjectiveTeam): void {
    if (this.byTeam[team].mode === 'atWill') return;
    this.byTeam[team] = AT_WILL;
    this.world.bus.emit('objective:cleared', { team });
  }
}
