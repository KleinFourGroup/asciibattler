/**
 * What the units are doing: how a free unit starts an action, how one in
 * flight walks its phases to its end, and which units a swap has reserved.
 * The action itself is on its unit (`Unit.activeAction`), changed only
 * here. `World` makes one; a load seats the saved actions through it.
 */

import type { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';
import type { Unit } from '../Unit';
import {
  totalTicks,
  phasesBeginningAt,
  type Action,
  type ActionProposal,
  type ActionPhase,
  type ActionPhaseName,
  type ActiveAction,
} from '../Action';
import { claimantOf } from '../occupancy';
import { preFlipSwap } from '../actions/SwapAction';
import type { Claims } from './Claims';
import type { World } from '../World';
import type { Uses } from '../../core/Uses';

/** What the actions need from the battle. `World.actionsHost` answers it. */
export interface ActionsHost {
  /** The World itself: a behaviour proposes from one, and an action's
   *  effects change one. */
  readonly whole: World;
  readonly bus: EventBus<GameEvents>;
  readonly clock: { readonly tick: number };
  readonly claims: Uses<Claims, 'destinationBlocked' | 'releaseClaim'>;
}

export class ActionRunner {
  /**
   * partnerId → actorId for every action in flight that names a reserved
   * partner (`Action.reservedPartnerId`, which `SwapAction` implements), so
   * `isReservedSwapPartner` answers by lookup rather than by scanning every
   * unit's action each call. Kept only by `seatActiveAction`,
   * `clearActiveAction` and `unitLeaves`; a load rebuilds it by seating
   * through the same calls, so it is not serialized. A removed partner's
   * entry stays while the actor's swap is in flight, and the flip degrades
   * or aborts on its own. A test recomputes it by scanning
   * (`scanReservedSwapPartners`) and compares.
   */
  private readonly swapReservedPartners: Map<number, number> = new Map();

  constructor(private readonly world: ActionsHost) {}

  /**
   * A unit leaves the grid with an action in flight, or none. A swap before
   * its flip will never land, but both sprites began their slides at
   * `start`, so the abort is told to the renderer and the pathing metrics as
   * the two-body fact it is; otherwise the partner's sprite finishes a slide
   * the sim never made and rests on the wrong tile until it next moves.
   * `SwapAction.applyEffect`'s abort is the other site. A partner removed
   * before the flip needs nothing here, since the actor's flip degrades or
   * aborts when it fires; after the flip the exchange has landed.
   */
  unitLeaves(unit: Unit): void {
    const swap = preFlipSwap(unit.activeAction, this.world.clock.tick);
    if (swap !== null) {
      const d = swap.toData();
      this.world.bus.emit('unit:swapAborted', {
        unitA: unit.id,
        unitB: d.otherId,
        cellA: d.from,
        cellB: d.to,
      });
    }
    // An actor takes its reservation with it. A removed partner's entry
    // stays: the actor's swap is still seated.
    this.unindexReservation(unit);
  }

  /**
   * An action in flight walks its phase timeline: each phase that begins at
   * this offset emits `action:phase`, in declared order (zero-length phases
   * share a boundary, so several can emit on one tick), and `applyEffect`
   * fires at `impact`. Returns whether the unit is still busy: false on the
   * tick its action ends, when it may start another.
   */
  walkAction(unit: Unit, aa: ActiveAction): boolean {
    const offset = this.world.clock.tick - aa.startTick;

    // An action seated this tick by another unit's effect (a forced move,
    // `World.forceMove`) emitted its offset-0 phases where it was seated; the
    // unit is busy and walks nothing until its next boundary. A unit's own
    // action is never seen here at offset 0, since `startBest` seats it
    // after this walk.
    if (offset === 0) return true;

    // A move holds its destination's claim until its flip
    // (`MoveAction.applyEffect`, at `impact`), so a held claim marks a unit
    // still on `from`. If the destination has become occupied or
    // untraversable since the move began, the move aborts here, before the
    // phase walk, rather than flip onto a bad cell: the unit stays on
    // `from`, the claim is released, the move's cooldown resets so it
    // retries next tick, and `unit:moveAborted` drives the renderer's
    // settle-back. A peer's move can't cause it, since the claim blocks
    // convergence; a knockback or a changed tile could.
    // `destinationBlocked` ignores the mover's own claim and body.
    // `moveAbortInflight.test.ts` exercises it.
    const dest = aa.action.destinationCell?.();
    if (
      dest !== undefined &&
      claimantOf(this.world.whole, dest) === unit.id &&
      this.world.claims.destinationBlocked(unit, dest)
    ) {
      this.world.claims.releaseClaim(dest);
      unit.actionCooldowns.set(aa.action.id, 0);
      this.clearActiveAction(unit);
      this.world.bus.emit('unit:moveAborted', { unitId: unit.id, from: unit.position, to: dest });
      return true;
    }

    // Before a phase boundary emits, the action may hold fire
    // (`holdCheck`: a def with a `releaseGate` whose target left the firing
    // band during the windup). The action then clears with nothing fired
    // (no phase event, no effect, no draw), and its cooldown is set to the
    // re-aim ticks returned rather than to 0: the crew shifts its aim, it
    // doesn't re-crank. `unit:actionHeld` drives the renderer's re-aim bar.
    for (const phase of phasesBeginningAt(aa.phases, offset)) {
      const reaimTicks = aa.action.holdCheck?.(phase, unit, this.world.whole) ?? null;
      if (reaimTicks !== null) {
        unit.actionCooldowns.set(aa.action.id, reaimTicks);
        this.clearActiveAction(unit);
        this.world.bus.emit('unit:actionHeld', {
          unitId: unit.id,
          actionId: aa.action.id,
          reaimTicks,
        });
        return true;
      }
      this.emitActionPhase(unit, aa.action, phase);
      if (phase === 'impact' && aa.action.applyEffect) {
        aa.action.applyEffect(unit, this.world.whole, offset, 'impact');
      }
    }
    if (this.world.clock.tick < aa.finishTick) return true;
    this.clearActiveAction(unit);
    return false;
  }

  /**
   * A free unit polls its behaviours and starts the best proposal whose
   * cooldown is up, the first of the highest score, or idles.
   */
  startBest(unit: Unit): void {
    let best: ActionProposal | null = null;
    for (const behavior of unit.behaviors) {
      const proposal = behavior.proposeAction(unit, this.world.whole);
      if (proposal === null) continue;
      // An ability keys its cooldown by its own id, so two abilities that
      // build the same action keep separate cooldowns; without a key it is
      // the action's id.
      const cdKey = proposal.cooldownKey ?? proposal.action.id;
      const remainingCd = unit.actionCooldowns.get(cdKey) ?? 0;
      if (remainingCd > 0) continue;
      if (best === null || proposal.score > best.score) best = proposal;
    }
    if (best === null) return;

    // A move whose destination is occupied, claimed by another unit or
    // untraversable as it would start is dropped: it spends no cooldown, so
    // the unit retries next tick from where it stands, and `unit:moveAborted`
    // tells the renderer.
    const dest = best.action.destinationCell?.();
    if (dest !== undefined && this.world.claims.destinationBlocked(unit, dest)) {
      this.world.bus.emit('unit:moveAborted', { unitId: unit.id, from: unit.position, to: dest });
      return;
    }

    const cdKey = best.cooldownKey ?? best.action.id;

    // An action with a zero-length timeline and no `applyEffect` resolves
    // within this tick: `start()` runs and the action is never seated.
    // `activeAction` is serialized, and a zero-length action seated here
    // would sit on the unit until the next tick's sweep, across the boundary
    // where snapshots are taken. A cooldown of 0 is not set either, since
    // `actionCooldowns` serializes 0 entries: a wait leaves the world's bytes
    // as an idle unit would. Only `WaitAction` matches (a move's cooldown is
    // at least 1, and moves and effects have `applyEffect`); its tests pin
    // that it leaves no state.
    if (totalTicks(best.phases) === 0 && !best.action.applyEffect) {
      if (best.cooldown > 0) unit.actionCooldowns.set(cdKey, best.cooldown);
      best.action.start(unit, this.world.whole);
      for (const phase of phasesBeginningAt(best.phases, 0)) {
        this.emitActionPhase(unit, best.action, phase);
      }
      return;
    }

    unit.actionCooldowns.set(cdKey, best.cooldown);
    const activeAction = this.seatAction(unit, best.action, best.phases);
    best.action.start(unit, this.world.whole);
    // The offset-0 phases emit on the start tick, after `start()`, so the
    // renderer hears the first phase the tick the action begins, as an
    // action already in flight is handled above. An offset-0 `impact` with
    // an `applyEffect` fires it here: a one-tick move's or swap's flip lands
    // on its start tick.
    for (const phase of phasesBeginningAt(activeAction.phases, 0)) {
      this.emitActionPhase(unit, activeAction.action, phase);
      if (phase === 'impact' && activeAction.action.applyEffect) {
        activeAction.action.applyEffect(unit, this.world.whole, 0, 'impact');
      }
    }
  }

  /**
   * Emits one `action:phase`, with the target the action reports through
   * `phaseTarget()` (a unit for a homing action, a cell for a ground target).
   * For the renderer; it changes no sim state.
   */
  emitActionPhase(unit: Unit, action: Action, phase: ActionPhaseName): void {
    const { targetId, targetCell } = action.phaseTarget?.() ?? {};
    this.world.bus.emit('action:phase', {
      unitId: unit.id,
      actionId: action.id,
      phase,
      targetId,
      targetCell,
    });
  }

  /**
   * Seats `action` starting now, its `finishTick` now plus its phases'
   * ticks, as the selector, the spawn lockouts and most test fixtures do,
   * and keeps the reserved-partner index. Returns the seated action, whose
   * offset-0 phases the tick then fires.
   */
  seatAction(unit: Unit, action: Action, phases: readonly ActionPhase[]): ActiveAction {
    const aa: ActiveAction = {
      action,
      startTick: this.world.clock.tick,
      finishTick: this.world.clock.tick + totalTicks(phases),
      phases,
    };
    this.seatActiveAction(unit, aa);
    return aa;
  }

  /**
   * Seats a built `ActiveAction` with its own ticks (`World.fromJSON`'s
   * rehydrate, a test's backdated action); every seat goes through here, which
   * keeps `swapReservedPartners`. Seating over an action is legal (a fixture
   * re-seats a copy with another `startTick`): the old reservation is
   * unindexed first, so nothing counts twice. Throws if the action reserves a
   * partner another actor has reserved: every proposer's `isSwappablePartner`
   * gate rules that out, so reaching it means a gate was bypassed.
   */
  seatActiveAction(unit: Unit, aa: ActiveAction): void {
    this.unindexReservation(unit);
    const pid = aa.action.reservedPartnerId?.();
    if (pid !== undefined) {
      const holder = this.swapReservedPartners.get(pid);
      if (holder !== undefined && holder !== unit.id) {
        throw new Error(
          `seatActiveAction: unit ${pid} is already the reserved partner of ${holder}; ` +
            `unit ${unit.id} may not reserve it too (the isSwappablePartner gate was bypassed)`,
        );
      }
      this.swapReservedPartners.set(pid, unit.id);
    }
    unit._setActiveAction(aa);
  }

  /**
   * Clears the unit's action in flight (at `finishTick`, an abort, a test
   * shedding a spawn lockout) and drops its partner reservation, if any.
   * Nothing on an idle unit.
   */
  clearActiveAction(unit: Unit): void {
    this.unindexReservation(unit);
    unit._setActiveAction(null);
  }

  /** Drops the partner reservation `unit`'s action holds, if any. */
  private unindexReservation(unit: Unit): void {
    const pid = unit.activeAction?.action.reservedPartnerId?.();
    if (pid === undefined) return;
    const holder = this.swapReservedPartners.get(pid);
    if (holder !== unit.id) {
      throw new Error(
        `swapReservedPartners desync: clearing unit ${unit.id}'s reservation of ${pid} ` +
          `but the index holds ${holder === undefined ? 'no entry' : `actor ${holder}`}`,
      );
    }
    this.swapReservedPartners.delete(pid);
  }

  /** Whether `unitId` is a swap's reserved partner. The sim asks through
   *  `isReservedSwapPartner` (`SwapAction.ts`), which reads this. */
  isSwapReservedPartner(unitId: number): boolean {
    return this.swapReservedPartners.has(unitId);
  }

  /** The whole index, for the test that recomputes it by scanning
   *  (`scanReservedSwapPartners`) and compares. */
  get swapReservedPartnerIndex(): ReadonlyMap<number, number> {
    return this.swapReservedPartners;
  }
}
