/**
 * How a status with a def comes and goes: put on by a blow, a tile or an
 * aura, topped up while its source stands, ticking its damage or healing,
 * and run out or washed off. A unit's statuses are on it (`Unit.effects`),
 * so this keeps no state.
 */

import type { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';
import { secondsToTicks } from '../../config';
import type { Unit } from '../Unit';
import { periodicTickAmount } from '../statusEffects';
import { STATUS_DEFS, statusDef } from '../../config/statuses';
import type { StatusDef } from '../effects/statusSchema';
import { buildStatusEffect } from '../effects/statusRuntime';
import { unitDistance } from '../occupancy';
import type { TileGrid } from '../TileGrid';
import type { Ledger } from './Ledger';
import type { Strikes } from './Strikes';
import { ALL_UNIT_DEFS } from '../../config/units';
import type { Uses } from '../../core/Uses';
import type { Aura } from '../effects/schema';

/**
 * The statuses a tile sustains on the unit standing on it: `fire` sustains
 * `burn`, `healing` sustains `rejuvenate`. Resolved at module load, so a
 * catalog that lacks either fails at boot. The HP change is the status's
 * periodic tick (`applyPeriodicEffects`), so a tile's damage goes through
 * `Strikes.dealDamage` like any other.
 */
const FIRE_STATUS = statusDef('burn');
const HEALING_STATUS = statusDef('rejuvenate');

/** What the statuses need from the battle. `World.statusesHost` answers it. */
export interface StatusesHost {
  readonly bus: EventBus<GameEvents>;
  readonly clock: { readonly tick: number };
  readonly units: readonly Unit[];
  readonly tileGrid: TileGrid;
  findUnit(id: number): Unit | undefined;
  /** Whether `affects` admits `unit`, by how it stands to `carrier`
   *  (`affectsMatch`). */
  admits(affects: Aura['affects'], unit: Unit, carrier: Unit): boolean;
  readonly strikes: Uses<Strikes, 'dealDamage'>;
  readonly ledger: Uses<Ledger, 'recordHealing'>;
}

export class Statuses {
  constructor(private readonly world: StatusesHost) {}

  /**
   * Takes the statuses whose time is up off `unit`, before it acts, so a
   * status just run out can't shape this tick's proposal. An `endOfTurn`
   * effect lasts the battle and is never expired here. A status with a def
   * emits `status:expired`; a plain stat effect expires silently.
   */
  expireStatuses(unit: Unit): void {
    for (const e of unit.expireEffects(this.world.clock.tick)) {
      if (e.key in STATUS_DEFS) {
        this.world.bus.emit('status:expired', {
          unitId: unit.id,
          statusId: e.key,
          sourceUnitId: e.sourceUnitId ?? null,
        });
      }
    }
  }

  /**
   * Applies a status from its def, the one way a status with a def reaches a
   * unit: builds the `StatusEffect` (`buildStatusEffect`), merges it onto the
   * unit under the def's merge policy, and emits `status:applied`. Callers:
   * the `applyStatus` op, a battle rule, the tiles and the auras (through
   * `sustainStatus` and `applyTileEnterEffects`).
   *
   * - `sourceUnitId` — the applier, or null for a tile.
   * - `magnitude` — scales a periodic status's output, and stacks under the
   *   `add` policy.
   * - `durationSecondsOverride` — the op's own duration, in place of the def's.
   *
   * Two gates in the unit's def, read here so they hold for every source.
   * `statusSusceptibility` lists the only statuses the unit can receive (a
   * wall takes burn and frozen alone); absent, it takes all.
   * `statusImmunities` lists those it never receives (the healer's panic), on
   * either team. A gated status is dropped silently: nothing added, no event.
   * The defs are read at call time (gotcha #114).
   */
  applyStatusEffect(
    target: Unit,
    def: StatusDef,
    sourceUnitId: number | null,
    magnitude = 1,
    durationSecondsOverride?: number,
  ): void {
    const allow = ALL_UNIT_DEFS[target.archetype]?.statusSusceptibility;
    if (allow && !allow.includes(def.id)) return;
    const deny = ALL_UNIT_DEFS[target.archetype]?.statusImmunities;
    if (deny?.includes(def.id)) return;
    target.addEffect(
      buildStatusEffect(
        def,
        this.world.clock.tick,
        magnitude,
        sourceUnitId,
        durationSecondsOverride,
      ),
    );
    this.world.bus.emit('status:applied', { unitId: target.id, statusId: def.id, sourceUnitId });
  }

  /**
   * Strips a status from a unit, if it carries it: water putting out a burn
   * (`applyTileEnterEffects`). A status with a def emits `status:expired`, as
   * one that runs out does, so the renderer clears its tint; a plain stat
   * effect is stripped silently.
   */
  removeStatusEffect(target: Unit, statusId: string): void {
    const removed = target.removeEffect(statusId);
    if (removed && statusId in STATUS_DEFS) {
      this.world.bus.emit('status:expired', {
        unitId: target.id,
        statusId,
        sourceUnitId: removed.sourceUnitId ?? null,
      });
    }
  }

  /**
   * A unit's entering a tile, called at a move's or a swap's flip, when the
   * unit is on its new cell: strips the tile's `statusRemovedOnEnter` (water
   * puts out a burn) and applies its `statusOnEnter` (mud poisons, with no
   * source).
   *
   * Once per entry, unlike `applyTileStatuses`, which sustains a status every
   * tick a unit stands on a tile: a step onto mud poisons once, and the
   * cleanse comes only with the move that lands in water. A forced move's
   * entry runs as its slide ends (`ForcedMoveAction`); a spawn or a summon's
   * placement is not an entry.
   */
  applyTileEnterEffects(unit: Unit): void {
    const def = this.world.tileGrid.defAt(unit.position);
    if (def.statusRemovedOnEnter) {
      this.removeStatusEffect(unit, def.statusRemovedOnEnter);
    }
    if (def.statusOnEnter) {
      this.applyStatusEffect(unit, statusDef(def.statusOnEnter), null);
    }
  }

  /**
   * The periodic statuses. For each live unit's effect whose def has a
   * `periodic` block, fire its op when the effect's `nextTickAt` comes due,
   * then move the cursor on by one interval. The cadence is anchored at the
   * first apply, so a top-up extends the duration without shifting the
   * ticks. Damage goes through `Strikes.dealDamage` under the op's
   * `bypassDefense`; a heal clamps at maxHp. Both emit `status:ticked` with
   * the HP change, not `unit:attacked` or `unit:healed`, so nothing is cued
   * twice. A unit a tick kills ticks none of its other effects, and
   * `World.reapDead` takes it.
   *
   * In `units` order, then each unit's effect order.
   */
  applyPeriodicEffects(): void {
    for (const unit of this.world.units) {
      if (unit.currentHp <= 0) continue;
      for (const effect of unit.effects) {
        const def = STATUS_DEFS[effect.key];
        if (!def?.periodic) continue;
        if (effect.nextTickAt === undefined || this.world.clock.tick < effect.nextTickAt) continue;

        const op = def.periodic.op;
        // A scaled op reads its applier's stat live, while the applier is
        // still in `units`.
        const applier =
          op.scaling !== 'none' && effect.sourceUnitId != null
            ? this.world.findUnit(effect.sourceUnitId)
            : undefined;
        const magnitude = periodicTickAmount(op, effect.magnitude, applier?.effectiveStats);
        let amount = 0;
        if (op.kind === 'damage') {
          if (magnitude > 0) {
            const source =
              effect.sourceUnitId != null ? this.world.findUnit(effect.sourceUnitId) : undefined;
            amount = this.world.strikes.dealDamage(source, unit, magnitude, {
              bypassDefense: op.bypassDefense,
            });
          }
        } else {
          // HoT — clamp at maxHp; credit the ledger only for a real source.
          const before = unit.currentHp;
          unit.currentHp = Math.min(unit.derived.maxHp, before + magnitude);
          amount = unit.currentHp - before;
          if (amount > 0 && effect.sourceUnitId != null) {
            this.world.ledger.recordHealing(effect.sourceUnitId, amount);
          }
        }
        this.world.bus.emit('status:ticked', {
          unitId: unit.id,
          statusId: def.id,
          sourceUnitId: effect.sourceUnitId ?? null,
          amount,
        });
        effect.nextTickAt += Math.max(1, secondsToTicks(def.periodic.everySeconds));
        if (unit.currentHp <= 0) break; // dead — don't tick its remaining effects
      }
    }
  }

  /**
   * The tiles' statuses: every live unit on a `fire` tile sustains `burn`,
   * on a `healing` tile `rejuvenate`, with no source. The HP change is the
   * status's periodic tick (`applyPeriodicEffects`).
   *
   * Every tick, so a unit catches fire the tick it steps in; the status's
   * own `everySeconds` paces the damage. In `units` order.
   */
  applyTileStatuses(): void {
    for (const unit of this.world.units) {
      // Scenery stands on no tile (a wall burns only from an `applyStatus`);
      // a camp member is a body on a tile like any combatant.
      if (unit.team === 'scenery') continue;
      if (unit.currentHp <= 0) continue;
      const kind = this.world.tileGrid.kindAt(unit.position);
      if (kind === 'fire') this.sustainStatus(unit, FIRE_STATUS);
      else if (kind === 'healing') this.sustainStatus(unit, HEALING_STATUS);
    }
  }

  /**
   * The auras: every live carrier (`Ability.aura`) sustains its aura's status
   * on every live unit within `aura.radius` by `unitDistance`, or on every
   * live one where the radius is `'board'`, that its `affects` admits
   * (`affectsMatch`, by how the unit stands to the carrier); scenery is
   * skipped. The carrier itself is in range, and covered when `affects` holds
   * `self`. A unit that leaves keeps the status until its
   * own `durationSeconds` runs out, and two auras of one status don't stack,
   * since a sustain only tops up (`sustainStatus`; `aura.test.ts` pins it).
   *
   * In `units` order for both loops. Overlapping auras of one status top up
   * to the same `expiresAtTick`, so the carriers' order changes nothing.
   *
   * A camp member's allies are every camp member on the board, whichever its
   * camp, since the camps stand on one side (`sameSide`). No camp unit
   * carries an aura. A totem is a scenery carrier, and it reads `affects`
   * from the player's side (`relationToCaster`).
   */
  applyAuraStatuses(): void {
    for (const carrier of this.world.units) {
      if (carrier.currentHp <= 0) continue;
      for (const ability of carrier.abilities) {
        const aura = ability.aura;
        if (!aura) continue;
        const def = statusDef(aura.statusId);
        for (const unit of this.world.units) {
          if (unit.currentHp <= 0) continue;
          if (unit.team === 'scenery') continue;
          if (!this.world.admits(aura.affects, unit, carrier)) continue;
          if (aura.radius !== 'board' && unitDistance(carrier, unit) > aura.radius) continue;
          this.sustainStatus(unit, def, carrier.id);
        }
      }
    }
  }

  /**
   * Sustains a status from a standing source, a tile underfoot or an aura in
   * range. While the unit lacks the status it is applied through
   * `applyStatusEffect`, which emits `status:applied` once (the renderer's
   * flash) and records the source (an aura's carrier, or null for a tile).
   * After that each tick tops up the duration directly, with no event, so a
   * sustained unit never flashes again and the status never lapses, and the
   * periodic cursor `nextTickAt` is left as it was, so a damage tick keeps its
   * cadence. When the source goes the top-up stops, and the status runs out
   * its `durationSeconds`.
   *
   * The top-up ignores the merge policy and the def's gates: only the first
   * apply is gated, and a unit gated out never carries the status to top up.
   * So a sustained status never stacks, whatever its `merge`.
   *
   * A periodic status keeps its first applier, whose stat a scaled op reads
   * and who takes the credit. When that applier has died or left the world
   * and a live carrier still sustains the status, the carrier takes it over,
   * so a second carrier's aura keeps healing after the first carrier falls.
   */
  private sustainStatus(unit: Unit, def: StatusDef, sourceUnitId: number | null = null): void {
    const existing = unit.effects.find((e) => e.key === def.id);
    if (existing) {
      existing.lifetime = {
        kind: 'ticks',
        expiresAtTick: this.world.clock.tick + Math.max(1, secondsToTicks(def.durationSeconds)),
      };
      if (
        def.periodic &&
        sourceUnitId !== null &&
        existing.sourceUnitId != null &&
        existing.sourceUnitId !== sourceUnitId
      ) {
        const applier = this.world.findUnit(existing.sourceUnitId);
        if (!applier || applier.currentHp <= 0) existing.sourceUnitId = sourceUnitId;
      }
    } else {
      this.applyStatusEffect(unit, def, sourceUnitId);
    }
  }
}
