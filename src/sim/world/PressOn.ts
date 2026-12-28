/**
 * The squad's choice when its last enemy falls and a camp still stands: to
 * press on against the camp, or to withdraw. The offer stops the clock
 * (`World.tick`), and the player's answer comes as a command. `World` makes
 * one part and saves it.
 */

import type { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';
import { distanceBetween } from '../../core/grid';
import type { Unit } from '../Unit';
import { SIM } from '../../config/sim';
import type { Objectives } from './Objectives';
import type { Camps } from './Camps';
import type { Uses } from '../../core/Uses';

/**
 * Where a turn stands once its last enemy has fallen with a camp standing:
 *
 * - `offered`: the choice to press on is put, and the clock stands still.
 * - `pressed`: the squad is fighting on. `uncleared` is how many camps stood
 *   when it chose to, so one fewer is a camp cleared, and `actedTick` the
 *   last tick somebody in it stepped or struck.
 */
export type PressState =
  | { readonly state: 'offered' }
  | { readonly state: 'pressed'; readonly uncleared: number; readonly actedTick: number };

/** What pressing on needs from the battle. `World.pressHost` answers it. */
export interface PressOnHost {
  readonly bus: EventBus<GameEvents>;
  readonly clock: { readonly tick: number };
  readonly units: readonly Unit[];
  findUnit(id: number): Unit | undefined;
  readonly camps: Uses<Camps, 'unclearedCamps'>;
  readonly objectives: Uses<Objectives, 'byTeam' | 'setObjective'>;
}

export class PressOn {
  /**
   * Whether this World's driver is asked to press on (`press:offered`) when
   * the last enemy falls with a camp standing. Off, the squad withdraws at
   * once, which is every bot's answer. The driver's setting, not the
   * battle's state, so it isn't in the snapshot: a restored copy withdraws
   * unless its driver asks.
   */
  asks = false;
  /** Null until an offer is made, and again once the battle is over. */
  state: PressState | null = null;

  constructor(private readonly world: PressOnHost) {}

  /** Whether the press-on offer stands, unanswered: the clock doesn't move. */
  get pressOffered(): boolean {
    return this.state?.state === 'offered';
  }

  /** Books a step or a strike by the squad while it presses on
   *  (`PressState.actedTick`). Every one comes through `emit`; a unit pushed
   *  along didn't step, and its slide doesn't. */
  notePressAct(event: keyof GameEvents, payload: GameEvents[keyof GameEvents]): void {
    if (this.state?.state !== 'pressed') return;
    let actor: number;
    if (event === 'unit:moved') actor = (payload as GameEvents['unit:moved']).unitId;
    else if (event === 'unit:swapped') actor = (payload as GameEvents['unit:swapped']).unitA;
    else if (event === 'unit:attacked' || event === 'unit:missed')
      actor = (payload as GameEvents['unit:missed']).attackerId;
    else return;
    if (this.world.findUnit(actor)?.team !== 'player') return;
    this.state = { ...this.state, actedTick: this.world.clock.tick };
  }

  /**
   * The squad presses on: the clock runs again, and it is sent at the camp
   * member nearest its centre, unless the player's order is already on a
   * standing camp. An order given later holds as any does.
   */
  beginPress(): void {
    this.state = {
      state: 'pressed',
      uncleared: this.world.camps.unclearedCamps().length,
      actedTick: this.world.clock.tick,
    };
    const order = this.world.objectives.byTeam.player;
    if ((order.mode === 'engage' || order.mode === 'focus') && order.target.kind === 'neutral') {
      const mark = this.world.findUnit(order.target.unitId);
      if (mark !== undefined && mark.campId !== null && mark.currentHp > 0) return;
    }
    const squad = this.world.units.filter((u) => u.team === 'player' && u.currentHp > 0);
    const centre = {
      x: squad.reduce((sum, u) => sum + u.position.x, 0) / squad.length,
      y: squad.reduce((sum, u) => sum + u.position.y, 0) / squad.length,
    };
    let nearest: Unit | null = null;
    for (const u of this.world.units) {
      if (u.campId === null || u.currentHp <= 0) continue;
      if (
        nearest === null ||
        distanceBetween(u.position, centre) < distanceBetween(nearest.position, centre)
      )
        nearest = u;
    }
    // None on the board: the camp's last members are still to drip in.
    if (nearest === null) return;
    this.world.objectives.setObjective('player', {
      mode: 'engage',
      target: { kind: 'neutral', unitId: nearest.id },
    });
  }

  /**
   * Whether the player's won turn runs on for the camps still standing: an
   * offer is put to the driver, or the squad is pressing on. False ends the
   * turn: no camp stands, the driver isn't asking, nobody is left who can
   * strike (a lone healer), or a press has gone `SIM.pressStallTicks` with
   * nobody in the squad stepping or striking.
   */
  holdsForCamps(): boolean {
    const camps = this.world.camps.unclearedCamps();
    if (camps.length === 0) return false;
    const press = this.state;
    if (press?.state === 'pressed' && camps.length === press.uncleared) {
      return this.world.clock.tick - press.actedTick < SIM.pressStallTicks;
    }
    if (!this.asks) return false;
    const strikers = this.world.units.some(
      (u) =>
        u.team === 'player' &&
        u.currentHp > 0 &&
        !u.behaviors.some((b) => b.kind === 'support_movement'),
    );
    if (!strikers) return false;
    this.state = { state: 'offered' };
    this.world.bus.emit('press:offered', {
      camps: camps.map((c) => ({ campId: c.id, defId: c.defId })),
    });
    return true;
  }
}
