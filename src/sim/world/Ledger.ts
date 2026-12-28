/**
 * What the battle has earned and cost so far: the damage and healing that pay
 * XP, the bits, and each side's fallen power. It outlives the units, whose
 * dead leave the grid, and is read out at the battle's end. `World` makes
 * one and saves it.
 */

import type { GameEvents } from '../../core/events';
import { type Unit, sameSide } from '../Unit';
import type { ObjectiveTeam } from '../objective';
import { computeXpAwards } from '../xp';
import type { WorldSnapshot } from './WorldSnapshot';
import { LEVELING } from '../../config/leveling';

/** What a combatant books when it falls (`recordFallen`): its power, and 0 for
 *  a summon. */
function fallenPowerOf(unit: Unit): number {
  return unit.summonedBy != null ? 0 : unit.effectiveStats.power;
}

/** What the ledger needs from the battle. `World.ledgerHost` answers it. */
export interface LedgerHost {
  readonly units: readonly Unit[];
  findUnit(id: number): Unit | undefined;
}

export class Ledger {
  /**
   * The run resources the battle earns: the battle rules add to it,
   * `battle:ended` carries it, and Run settles it through `gainBits`, where
   * the `bitsGain` fold applies.
   */
  readonly tallies = { bits: 0 };
  /**
   * The damage dealt over the battle, attacker id → total, read once at
   * `battle:ended` for `xpAwards`. What counts is `recordDamage`'s rule.
   */
  readonly damageDealt: Map<number, number> = new Map();
  /**
   * Every player unit spawned this battle with a roster slot, unit id →
   * `rosterIndex`, set in `Spawns.addUnit`. An entry outlives its unit, so a
   * fallen unit is still paid at `battle:ended` (`computeXpAwards` says
   * how).
   */
  readonly playerRosterIds: Map<number, number> = new Map();
  /**
   * The effective HP healed over the battle, healer id → total, read once
   * at `battle:ended` for the healing slice of `xpAwards`. Fed through
   * `recordHealing` by the heal op and by a periodic heal that has a source;
   * a steal feeds it nothing (`World.stealHp`), and a healing tile's
   * `rejuvenate` has no source, so a tile earns nobody XP.
   */
  readonly utilityDone: Map<number, number> = new Map();
  /**
   * Each side's fallen power: the sum of `effectiveStats.power` over its
   * combatants reaped this battle, booked by `recordFallen` in `World.reapUnit`
   * before the splice. It reads the stat `survivorPower` reads, so for
   * every unit on the grid fielded = survivors + fallen. Neutrals, camp
   * members among them, are charged to neither side, and a summon is booked
   * at 0. The casualty chip rule's input, each side paying for its own dead
   * (`run/chipRule.ts`). Serialized, because the dead are gone from `units`.
   */
  readonly fallenPower = { player: 0, enemy: 0 };

  constructor(private readonly world: LedgerHost) {}

  /** The books as a save has them, so `battle:ended` pays what the battle
   *  unrestored would. */
  restore(
    saved: Pick<
      WorldSnapshot,
      'damageDealt' | 'playerRosterIds' | 'utilityDone' | 'tallies' | 'fallenPower'
    >,
  ): void {
    for (const [attackerId, total] of saved.damageDealt) this.damageDealt.set(attackerId, total);
    for (const [unitId, rosterIndex] of saved.playerRosterIds) {
      this.playerRosterIds.set(unitId, rosterIndex);
    }
    for (const [unitId, total] of saved.utilityDone) this.utilityDone.set(unitId, total);
    this.tallies.bits = saved.tallies.bits;
    this.fallenPower.player = saved.fallenPower.player;
    this.fallenPower.enemy = saved.fallenPower.enemy;
  }

  /** Every player unit with a roster slot is owed XP from its spawn on. */
  enrol(unit: Unit): void {
    if (unit.team === 'player' && unit.rosterIndex !== null) {
      this.playerRosterIds.set(unit.id, unit.rosterIndex);
    }
  }

  /** The battle's XP, for survivors and fallen alike, win or lose, since the
   *  roster outlives a battle. */
  xpAwards(): GameEvents['battle:ended']['xpAwards'] {
    const living = new Set<number>();
    for (const u of this.world.units) {
      if (u.team === 'player' && u.currentHp > 0) living.add(u.id);
    }
    return computeXpAwards(this.playerRosterIds, living, this.damageDealt, this.utilityDone);
  }

  /** Adds bits to the battle's tally; a battle rule's `gainBits` calls it. */
  tallyBits(amount: number): void {
    this.tallies.bits += amount;
  }

  /** Test-only read of the bits tally. */
  bitsTallied(): number {
    return this.tallies.bits;
  }

  /**
   * Books damage to the XP ledger; `Strikes.dealDamage` calls it after the HP
   * change. It filters here, so `damageDealt.get(id)` at the battle's end is
   * already the damage that earns XP:
   *
   * - damage to the attacker's own team is not booked (a confused unit's
   *   blast can hit its side);
   * - damage to scenery (a wall, half-cover, rubble) is not booked,
   *   since XP rides on opposed combat; a camp member's is, so camp fights
   *   earn XP;
   * - a summon's damage is booked to its summoner (below).
   *
   * Overkill is booked as dealt, not clamped to the HP the target had.
   */
  recordDamage(attackerId: number, target: Unit, damage: number): void {
    if (damage <= 0) return;
    if (target.team === 'scenery') return;
    const attacker = this.world.findUnit(attackerId);
    if (!attacker) return;
    if (sameSide(attacker.team, target.team)) return;
    // A summon has no roster slot, so an entry of its own would never be paid.
    // Its damage goes to the summoner's, scaled by `summonDamageXpShare`, so a
    // caster that only summons still levels. The credit stands after the
    // summon or the summoner dies (`playerRosterIds` keeps the dead); a share
    // of 0 books summon damage nowhere.
    if (attacker.summonedBy != null) {
      const credited = Math.round(damage * LEVELING.summonDamageXpShare);
      if (credited > 0) {
        this.damageDealt.set(
          attacker.summonedBy,
          (this.damageDealt.get(attacker.summonedBy) ?? 0) + credited,
        );
      }
      return;
    }
    this.damageDealt.set(attackerId, (this.damageDealt.get(attackerId) ?? 0) + damage);
  }

  /** Test-only read of the damage ledger. */
  damageDealtBy(attackerId: number): number {
    return this.damageDealt.get(attackerId) ?? 0;
  }

  /**
   * Books healing to the XP ledger. `amount` is the HP the heal restored,
   * clamped at maxHp, so healing a full ally earns nothing. Called by the
   * interpreter's heal op and by a periodic heal that has a source.
   *
   * It has no team check, unlike `recordDamage`: heals target allies, and
   * `computeXpAwards` pays only ids in `playerRosterIds`, so an enemy
   * healer's entry is never paid.
   */
  recordHealing(healerId: number, amount: number): void {
    if (amount <= 0) return;
    this.utilityDone.set(healerId, (this.utilityDone.get(healerId) ?? 0) + amount);
  }

  /** Test-only read of the healing ledger. */
  utilityDoneBy(unitId: number): number {
    return this.utilityDone.get(unitId) ?? 0;
  }

  /**
   * The sum of `power` over each team's living units on the grid. A queued
   * unit never reached the grid and counts nothing, though
   * `World.checkBattleEnd` counts a queue as alive.
   */
  survivorPower(): { player: number; enemy: number } {
    let player = 0;
    let enemy = 0;
    // Summed off `survivorsByUnit`, so the two can't drift: the live bar's
    // survivor events at the battle's end are one row each of the units this
    // sum counts.
    for (const u of this.survivorsByUnit()) {
      if (u.team === 'player') player += u.power;
      else enemy += u.power;
    }
    return { player, enemy };
  }

  /**
   * The living combatants on the grid, one row each: `survivorPower`'s
   * per-unit form, under the same filter. The live bar reads it at
   * `battle:ended` for its end sequence (`HUD`, through `run/chipRule.ts`'s
   * loss events); the sim never does.
   */
  survivorsByUnit(): { unitId: number; team: 'player' | 'enemy'; power: number }[] {
    const out: { unitId: number; team: 'player' | 'enemy'; power: number }[] = [];
    for (const u of this.world.units) {
      if (u.currentHp <= 0) continue;
      // `effectiveStats.power`, so a status that moves power counts at the
      // turn's end; it equals `stats.power` on a unit with no effects.
      if (u.team === 'player' || u.team === 'enemy') {
        out.push({ unitId: u.id, team: u.team, power: u.effectiveStats.power });
      }
    }
    return out;
  }

  /** A copy of the fallen power booked so far this battle: a reader that
   *  attaches mid-battle (a restore) opens its ghost from it. For display. */
  fallenPowerSoFar(): { player: number; enemy: number } {
    return { ...this.fallenPower };
  }

  /**
   * Books a reaped combatant's power to its side's fallen total.
   * `World.reapUnit` calls it before the splice, while the unit's effects
   * still fold, so the fallen read the `effectiveStats.power` the survivors
   * do. A neutral charges nobody: a camp member's death is no side's loss,
   * while a player unit a camp kills is the player's (the team is booked, not
   * the killer). A summon (`summonedBy`) is booked at 0 whatever its
   * archetype's power: a conjured body is not a loss its side paid for. The
   * catalog can't say it with a power of 0, since encounters and camps field
   * ghouls, and a fielded ghoul is a body like any other.
   */
  recordFallen(unit: Unit): number {
    if (unit.team !== 'player' && unit.team !== 'enemy') return 0;
    const booked = fallenPowerOf(unit);
    this.fallenPower[unit.team] += booked;
    return booked;
  }

  /** The power `team` would book if every unit it has standing fell now:
   *  what the press-on offer puts at risk. For display. */
  powerAtStake(team: ObjectiveTeam): number {
    let sum = 0;
    for (const u of this.world.units)
      if (u.team === team && u.currentHp > 0) sum += fallenPowerOf(u);
    return sum;
  }
}
