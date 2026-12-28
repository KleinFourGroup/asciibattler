/**
 * What a blow does: whether it is dodged, the HP it takes, and what it wakes
 * (the triggers, the XP, the camp whose member it struck). Whether a unit is
 * struck at all, and for how much, is the damage op's
 * (`effects/interpreter.ts`). It keeps no state: the dodge meter is on its
 * unit.
 */

import type { GameEvents } from '../../core/events';
import { type Unit, isCombatant } from '../Unit';
import type { TriggerContextMap, TriggerName } from '../triggers';
import type { Ledger } from './Ledger';
import type { Camps } from './Camps';
import type { PressOn } from './PressOn';
import { STATS } from '../../config/stats';
import type { Uses } from '../../core/Uses';

/** What a strike needs from the battle. `World.strikesHost` answers it. */
export interface StrikesHost {
  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void;
  fireTrigger<K extends TriggerName>(name: K, ctx: TriggerContextMap[K]): void;
  findUnit(id: number): Unit | undefined;
  readonly ledger: Uses<Ledger, 'recordDamage'>;
  readonly camps: Uses<Camps, 'markCampHostile' | 'recordCampKill'>;
  readonly press: Uses<PressOn, 'state'>;
}

export class Strikes {
  constructor(private readonly world: StrikesHost) {}

  /**
   * The one place HP falls: `defense` mitigation, the HP change, the XP
   * ledger, and the camp's hostility and kill credit. Every source of damage
   * comes here, a strike through `applyDamage` and a damage-over-time tick
   * from `Statuses.applyPeriodicEffects`. The events and the combat triggers
   * stay with the callers, since each source has its own (a strike emits
   * `unit:attacked` and fires `dealHit`, `takeHit` and `kill`; a tick emits
   * `status:ticked`).
   *
   * A hit deals `max(STATS.minDamage, rawDamage − defense)`, so a
   * high-defense target can't cancel a hit outright; `bypassDefense` skips
   * the mitigation. Both operands are integers, so the result is too.
   * `attacker` is undefined for a hit whose attacker is gone or a tick with
   * no source, and then nothing is booked. Returns the damage dealt.
   */
  dealDamage(
    attacker: Unit | undefined,
    target: Unit,
    rawDamage: number,
    opts: { bypassDefense: boolean },
  ): number {
    const final = opts.bypassDefense
      ? rawDamage
      : Math.max(STATS.minDamage, rawDamage - target.effectiveStats.defense);
    target.currentHp -= final;
    if (attacker) this.world.ledger.recordDamage(attacker.id, target, final);
    // Here, so a blast's splash and a tick with a living source count too: a
    // team that damages a camp member makes the whole camp hostile to it, and
    // the blow that clears the camp stamps `killedBy`. An attacker that is
    // not a combatant (a confused camp member) marks nothing.
    if (attacker && target.campId !== null && isCombatant(attacker.team)) {
      this.world.camps.markCampHostile(target.campId, attacker.team);
      if (target.currentHp <= 0) this.world.camps.recordCampKill(target.campId, attacker.team);
    }
    // A squad pressing on is the one side left, so the camp is its kill even
    // when the last blow's striker is gone (a burn, an arrow in flight).
    if (
      !attacker &&
      target.campId !== null &&
      target.currentHp <= 0 &&
      this.world.press.state !== null
    ) {
      this.world.camps.recordCampKill(target.campId, 'player');
    }
    return final;
  }

  /**
   * Moves a struck unit's dodge meter by one evadable strike (`Dodge`), and
   * says whether the strike is dodged. A unit with no dodge never dodges. Being
   * held (stunned, frozen, panicked) changes nothing: the meter counts every
   * evadable strike.
   */
  private takeDodge(target: Unit): boolean {
    for (const { dodge } of target.abilities) {
      if (dodge === undefined) continue;
      target.dodgeMeter += dodge.dodges;
      if (target.dodgeMeter < dodge.strikes) return false;
      target.dodgeMeter -= dodge.strikes;
      return true;
    }
    return false;
  }

  /**
   * Applies a strike: the target's dodge, or else `dealDamage`, the event and
   * the combat triggers. Nothing is drawn here. The damage op calls it with
   * `rawDamage` already scaled by the crit and a blast's ring, and decides
   * whether a unit is struck at all.
   *
   * - `crit` — the flag the op rolled, carried to `unit:attacked`.
   * - `evadable` — whether a dodge may stop it, the op's flag; false by
   *   default, and then no meter moves.
   * - `bypassDefense` — passed to `dealDamage`.
   *
   * A dodged strike emits `unit:missed`, fires `dealMiss` (the attacker's
   * side) then `evade` (the dodger's), and does nothing else: no HP, no
   * ledger, no camp angered, no `dealHit`.
   *
   * Returns the HP the strike removed, at most the HP its target had, or null
   * for a dodged strike. The damage op notes both on its boundary's scratch:
   * the null, so a status or a push rides only a strike that lands, and the HP,
   * which a `lifesteal` after it heals by.
   */
  applyDamage(
    attackerId: number,
    target: Unit,
    rawDamage: number,
    opts: { crit: boolean; evadable?: boolean; bypassDefense?: boolean },
  ): number | null {
    // Looked up once, for the triggers; the lookup draws nothing.
    const attacker = this.world.findUnit(attackerId);
    if (opts.evadable === true && this.takeDodge(target)) {
      this.world.emit('unit:missed', { attackerId, targetId: target.id });
      if (attacker) {
        this.world.fireTrigger('dealMiss', { attacker, target });
        this.world.fireTrigger('evade', { target, attacker });
      }
      return null;
    }
    const hpBefore = Math.max(0, target.currentHp);
    const final = this.dealDamage(attacker, target, rawDamage, {
      bypassDefense: opts.bypassDefense ?? false,
    });
    const removed = hpBefore - Math.max(0, target.currentHp);
    this.world.emit('unit:attacked', {
      attackerId,
      targetId: target.id,
      damage: final,
      crit: opts.crit,
    });
    // After the hit resolves, so a handler's change affects the next action,
    // not this one. `kill` fires on a lethal blow, here where the attacker is
    // known, before the reap. None fire with the attacker gone.
    if (attacker) {
      this.world.fireTrigger('dealHit', {
        attacker,
        target,
        damage: final,
        removed,
        crit: opts.crit,
      });
      this.world.fireTrigger('takeHit', { target, attacker, damage: final, crit: opts.crit });
      if (target.currentHp <= 0) this.world.fireTrigger('kill', { attacker, victim: target });
    }
    return removed;
  }

  /**
   * A steal: heals `striker` by `fraction` of the HP its blows removed, rounded,
   * and clamped at its max HP. A striker at 0 takes nothing, since a body about
   * to be reaped is not brought back (a confused caster's blast can take its
   * own last HP). Emits `unit:healed` only when HP moved, with `bled`, the units
   * it came from, as its `stolenFrom`. It books nothing to the healing ledger:
   * the damage it rides on is already the XP.
   */
  stealHp(striker: Unit, fraction: number, removed: number, bled: readonly number[]): void {
    if (striker.currentHp <= 0) return;
    const healed = Math.min(
      Math.round(fraction * removed),
      striker.derived.maxHp - striker.currentHp,
    );
    if (healed <= 0) return;
    striker.currentHp += healed;
    this.world.emit('unit:healed', {
      unitId: striker.id,
      amount: healed,
      healerId: striker.id,
      stolenFrom: [...bled],
    });
  }
}
