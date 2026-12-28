/**
 * A push or a pull, from the moment a unit is thrown to its landing. Where it
 * lands is the caller's to find (`push.ts`), and the slide itself is an
 * action on the unit (`ForcedMoveAction`), so this keeps no state.
 */

import type { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';
import type { GridCoord } from '../../core/types';
import { secondsToTicks } from '../../config';
import type { Unit } from '../Unit';
import { phasesBeginningAt } from '../Action';
import type { TriggerContextMap } from '../triggers';
import { SIM } from '../../config/sim';
import { TILE_DEFS, type TileGrid } from '../TileGrid';
import { SPAWN_ACTION_ID } from '../actions/SpawnAction';
import { SWAP_ACTION_ID } from '../actions/SwapAction';
import { MOVE_ACTION_ID } from '../actions/MoveAction';
import {
  FORCED_MOVE_ACTION_ID,
  ForcedMoveAction,
  forcedMovePhases,
} from '../actions/ForcedMoveAction';
import type { Claims } from './Claims';
import type { ActionRunner } from './ActionRunner';
import type { Strikes } from './Strikes';
import type { Statuses } from './Statuses';
import type { Uses } from '../../core/Uses';

/** What a forced move needs from the battle. `World.forcedHost` answers it. */
export interface ForcedMovesHost {
  readonly bus: EventBus<GameEvents>;
  readonly clock: { readonly tick: number };
  readonly tileGrid: TileGrid;
  findUnit(id: number): Unit | undefined;
  fireTrigger(name: 'kill', ctx: TriggerContextMap['kill']): void;
  /** The unit that claims `cell`, if any (`occupancy.ts`). */
  claimantOf(cell: GridCoord): number | undefined;
  readonly claims: Uses<Claims, 'releaseClaimsBy'>;
  readonly actions: Uses<
    ActionRunner,
    'tellSwapAbort' | 'seatAction' | 'clearActiveAction' | 'emitActionPhase'
  >;
  readonly strikes: Uses<Strikes, 'dealDamage'>;
  readonly statuses: Uses<Statuses, 'applyTileEnterEffects'>;
}

export class ForcedMoves {
  constructor(private readonly world: ForcedMovesHost) {}

  /**
   * A forced move's landing, as its slide ends (`ForcedMoveAction`). On a
   * tile that drops (a chasm, deep water) the unit falls: `unit:fell`, then
   * every HP it has is taken through `dealDamage`, defense bypassed, so the
   * pusher is credited as a blow's striker is (the XP ledger, a camp's
   * hostility and kill stamp), and the pusher's `kill` hooks fire; the
   * tick's reap removes it. No `unit:attacked` is emitted, so no hit is
   * drawn, and no `dealHit`, since nothing struck it. A pusher gone by now
   * is credited with nothing, as a status tick whose source died is; a
   * victim a blow killed during its slide has fallen to that blow, and
   * nothing more happens. On any other tile the enter effects run
   * (`applyTileEnterEffects`).
   */
  landForcedMove(unit: Unit, pusherId: number | null): void {
    const into = this.world.tileGrid.kindAt(unit.position);
    if (TILE_DEFS[into].drops !== true) {
      this.world.statuses.applyTileEnterEffects(unit);
      return;
    }
    if (unit.currentHp <= 0) return;
    const pusher = pusherId === null ? undefined : this.world.findUnit(pusherId);
    this.world.bus.emit('unit:fell', { unitId: unit.id, into, pusherId: pusher?.id ?? null });
    this.world.strikes.dealDamage(pusher, unit, unit.currentHp, { bypassDefense: true });
    if (pusher) this.world.fireTrigger('kill', { attacker: pusher, victim: unit });
  }

  /**
   * A forced move, a push or a pull: puts `unit` on `to` at once and holds it
   * there while its glyph slides `cells` cells (`ForcedMoveAction`), at
   * `SIM.pushSecondsPerCell` a cell. The cell changes now, not at a flip, so a
   * victim pushed out of a cluster leaves its cell for the next one pushed
   * into it.
   *
   * What the unit was doing ends first, since a flip still to come would move
   * it again from wherever this leaves it:
   * - a step before its flip: `unit:moveAborted`, as the in-flight abort tells
   *   it; its cooldown reset, so it steps again from the landing;
   * - a swap before its exchange: `unit:swapAborted`, as `World.removeUnit`
   *   tells it, and its partner's reservation dropped; its cooldown reset;
   * - an ability: cleared with nothing more fired, its cooldown spent;
   * - a hold already on it (a spawn's lockout, an earlier push's): kept, the
   *   new hold lasting to whichever ends later.
   * Every claim it holds is released. The unit lands as the slide ends
   * (`landForcedMove`): the tile's enter effects run, or on a tile that
   * drops it falls, credited to `pusherId`. `unit:moved` draws the slide and
   * `unit:shoved` marks it as forced.
   *
   * The caller has found `to` with `pushLanding`: free and unclaimed, and
   * passable unless the landing drops.
   */
  forceMove(unit: Unit, to: GridCoord, cells: number, pusherId: number | null = null): void {
    const slideTicks = Math.max(1, secondsToTicks(cells * SIM.pushSecondsPerCell));
    let holdTicks = slideTicks;
    const aa = unit.activeAction;
    if (aa !== null) {
      const id = aa.action.id;
      if (id === SPAWN_ACTION_ID || id === FORCED_MOVE_ACTION_ID) {
        holdTicks = Math.max(slideTicks, aa.finishTick - this.world.clock.tick);
      } else if (id === MOVE_ACTION_ID) {
        const dest = aa.action.destinationCell?.();
        if (dest !== undefined && this.world.claimantOf(dest) === unit.id) {
          this.world.bus.emit('unit:moveAborted', {
            unitId: unit.id,
            from: unit.position,
            to: dest,
          });
        }
        unit.actionCooldowns.set(id, 0);
      } else if (id === SWAP_ACTION_ID) {
        this.world.actions.tellSwapAbort(unit);
        unit.actionCooldowns.set(id, 0);
      }
      this.world.actions.clearActiveAction(unit);
    }
    this.world.claims.releaseClaimsBy(unit.id);

    const from = unit.position;
    unit.position = { ...to };
    this.world.bus.emit('unit:moved', {
      unitId: unit.id,
      from,
      to: { ...to },
      durationTicks: slideTicks,
    });
    this.world.bus.emit('unit:shoved', {
      unitId: unit.id,
      from,
      to: { ...to },
      durationTicks: slideTicks,
    });
    const held = this.world.actions.seatAction(
      unit,
      new ForcedMoveAction(pusherId),
      forcedMovePhases(slideTicks, holdTicks),
    );
    for (const phase of phasesBeginningAt(held.phases, 0))
      this.world.actions.emitActionPhase(unit, held.action, phase);
  }
}
