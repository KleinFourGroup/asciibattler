/**
 * How a unit joins the battle: placed at setup, summoned, seated from its
 * team's queue as a spawn tile empties, or put down as scenery. Every one is
 * built and numbered in `addUnit`. `World` makes one part and saves it;
 * the grid's units themselves are the World's.
 */

import type { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';
import type { GridCoord } from '../../core/types';
import {
  Unit,
  type Archetype,
  type Behavior,
  type Team,
  type UnitArchetype,
  type UnitDerived,
  type UnitStats,
  type UnitTemplate,
} from '../Unit';
import {
  abilityIdsForArchetype,
  rangeForArchetype,
  glyphForArchetype,
  targetingForArchetype,
  scaledUnit,
} from '../archetypes';
import type { StatusEffect } from '../statusEffects';
import type { TriggerContextMap } from '../triggers';
import { createMovementBehavior } from '../behaviors/registry';
import { createAbility } from '../abilities/registry';
import { SIM } from '../../config/sim';
import { AbilityBehavior } from '../behaviors/AbilityBehavior';
import { CampWanderBehavior } from '../behaviors/CampWanderBehavior';
import { SpawnAction } from '../actions/SpawnAction';
import type { SpawnRegion } from '../layouts';
import { ZERO_STATS, deriveStats, inertDerived } from '../stats';
import type { Ledger } from './Ledger';
import type { Claims } from './Claims';
import type { ActionRunner } from './ActionRunner';
import type { WorldSnapshot } from './WorldSnapshot';
import { NEUTRAL_DEFS } from '../../config/units';
import type { Uses } from '../../core/Uses';
import { OBJECTIVE_TEAMS } from '../objective';

/** The maxHp of a neutral whose def has no `hp` (indestructible), so its unit
 *  is alive and blocks pathing and line of sight. Never a damage target:
 *  `isCombatTargetable` asks whether the def has `hp`, not this value. */
const NOMINAL_NEUTRAL_MAXHP = 1;

/** What spawning needs from the battle. `World.spawnsHost` answers it. */
export interface SpawnsHost {
  readonly bus: EventBus<GameEvents>;
  readonly units: readonly Unit[];
  findUnit(id: number): Unit | undefined;
  placeUnits(...units: Unit[]): void;
  fireTrigger(name: 'spawn', ctx: TriggerContextMap['spawn']): void;
  /** The unit that claims `cell`, if any (`occupancy.ts`). */
  claimantOf(cell: GridCoord): number | undefined;
  readonly claims: Uses<Claims, 'isOccupied'>;
  readonly actions: Uses<ActionRunner, 'seatAction'>;
  readonly ledger: Uses<Ledger, 'enrol'>;
}

export class Spawns {
  nextUnitId = 1;
  /**
   * Each team's units waiting for a spawn tile: battle setup queues the
   * ones its region has no tile for, and `runOverflowScan` seats them at the
   * tick's end as tiles empty. First in, first out, so the roster's order
   * holds.
   */
  private readonly spawnQueues: Map<Team, UnitTemplate[]> = new Map();
  /**
   * Each team's spawn region. `runOverflowScan` takes the first free cell
   * in `region.tiles`' stored order, so where a queued unit lands is fixed
   * by the queue's order and the tiles'.
   */
  private readonly spawnRegions: Map<Team, SpawnRegion> = new Map();

  constructor(private readonly world: SpawnsHost) {}

  /** The units still queued and where each team's are seated. A later push
   *  or seat doesn't reach the copy. */
  save(): Pick<WorldSnapshot, 'spawnQueues' | 'spawnRegions'> {
    return {
      spawnQueues: Array.from(this.spawnQueues, ([team, templates]) => ({
        team,
        // `rosterIndex` and `boss` only when set, for
        // `exactOptionalPropertyTypes`.
        templates: templates.map((t) => ({
          archetype: t.archetype,
          level: t.level,
          stats: { ...t.stats },
          xp: t.xp,
          ...(t.rosterIndex !== undefined && t.rosterIndex !== null
            ? { rosterIndex: t.rosterIndex }
            : {}),
          ...(t.boss === true ? { boss: true } : {}),
        })),
      })),
      spawnRegions: Array.from(this.spawnRegions, ([team, region]) => ({
        team,
        region: { tiles: region.tiles.map((t) => ({ ...t })), availability: region.availability },
      })),
    };
  }

  restore(saved: Pick<WorldSnapshot, 'nextUnitId' | 'spawnQueues' | 'spawnRegions'>): void {
    this.nextUnitId = saved.nextUnitId;
    for (const q of saved.spawnQueues) this.spawnQueues.set(q.team, q.templates.slice());
    for (const r of saved.spawnRegions) this.spawnRegions.set(r.team, r.region);
  }

  /** Gives a team its spawn region, for `runOverflowScan` to seat its queue
   *  in. Battle setup calls it once a team; a second call replaces it. */
  setTeamSpawnRegion(team: Team, region: SpawnRegion): void {
    this.spawnRegions.set(team, region);
  }

  /** Queues a unit its team's region has no tile for at battle setup. */
  queueUnit(team: Team, template: UnitTemplate): void {
    let q = this.spawnQueues.get(team);
    if (!q) {
      q = [];
      this.spawnQueues.set(team, q);
    }
    q.push(template);
  }

  /** How many of a team's units still wait for a tile. */
  queueLength(team: Team): number {
    return this.spawnQueues.get(team)?.length ?? 0;
  }

  /**
   * Seats queued units: for each team with a queue, walks its region's
   * tiles in stored order and spawns the next template on each free,
   * unclaimed one. A spawn emits `unit:spawned` with `instant: false`, so the
   * renderer fades it in, and is seated with a `SpawnAction`, which keeps it
   * busy for `SIM.spawnDurationTicks`. The order is the player's queue, then
   * the enemy's, each in its tiles' order.
   */
  runOverflowScan(): void {
    for (const team of OBJECTIVE_TEAMS) {
      const queue = this.spawnQueues.get(team);
      if (!queue || queue.length === 0) continue;
      const region = this.spawnRegions.get(team);
      if (!region) continue;

      for (const tile of region.tiles) {
        if (queue.length === 0) break;
        // A unit seated on a moving unit's claimed destination would collide
        // with it at its flip.
        if (this.world.claims.isOccupied(tile) || this.world.claimantOf(tile) !== undefined)
          continue;
        const template = queue.shift()!;
        this.spawnFromQueue(template, team, tile);
      }
    }
  }

  /** Spawns a queued unit where the scan found it room, wired as a unit
   *  placed at setup is, but locked out and faded in. */
  private spawnFromQueue(template: UnitTemplate, team: Team, position: GridCoord): Unit {
    const attackRange = rangeForArchetype(template.archetype);
    const derived = deriveStats(template.stats, attackRange);
    const unit = this.addUnit(
      {
        team,
        archetype: template.archetype,
        glyph: glyphForArchetype(template.archetype),
        stats: template.stats,
        derived,
        position,
        level: template.level,
        xp: template.xp,
        // A player's queued template keeps its roster slot; an enemy's is
        // null.
        rosterIndex: template.rosterIndex ?? null,
        // The statuses the run stamps on the template (`Run.beginTurn`), as
        // an initial spawn carries them.
        ...(template.effects ? { effects: template.effects } : {}),
      },
      false,
    );
    return this.wireSpawned(unit, createMovementBehavior(template.archetype), false);
  }

  /**
   * Places a unit from a template, instantly, as battle setup does. The
   * glyph comes from the archetype, the colour from the team in the
   * renderer. The template carries base stats only; the battle's derived
   * numbers (maxHp, the move cooldown) are computed here (`deriveStats`), so
   * no template carries a stale one. The caller wires it (`wireSpawned`).
   */
  spawnUnit(
    template: UnitTemplate,
    team: Team,
    position: GridCoord,
    rosterIndex: number | null = null,
  ): Unit {
    const attackRange = rangeForArchetype(template.archetype);
    const derived = deriveStats(template.stats, attackRange);
    return this.addUnit(
      {
        team,
        archetype: template.archetype,
        glyph: glyphForArchetype(template.archetype),
        stats: template.stats,
        derived,
        position,
        level: template.level,
        xp: template.xp,
        rosterIndex,
        // The statuses the run stamps on the template (`Run.beginTurn`).
        ...(template.effects ? { effects: template.effects } : {}),
        ...(template.boss === true ? { boss: true } : {}),
      },
      true,
    );
  }

  /**
   * Spawns a summon for the `summon` op: one `archetype` unit at `level`, on
   * `team`, at `position`, stamped with `summonerId` so `liveSummonCount`
   * holds the caster to its `maxLive`. Its stats are `scaledUnit`'s, which
   * draw nothing, so a summon moves no stream; `wireSpawned` gives it the
   * lockout and the fade, so it joins as a queued spawn does.
   *
   * A camp member's summon joins the camp: it takes the summoner's team and
   * `campId`, and the camp's movement (`CampWanderBehavior`) in place of the
   * catalog's. As a member it counts toward clearing the camp
   * (`Camps.campCleared`). A team's summon has no `campId` and the catalog's
   * movement.
   */
  spawnSummon(
    archetype: Archetype,
    level: number,
    team: Team,
    position: GridCoord,
    summonerId: number,
  ): Unit {
    const template = scaledUnit(archetype, level);
    const attackRange = rangeForArchetype(archetype);
    const derived = deriveStats(template.stats, attackRange);
    const campId = this.world.findUnit(summonerId)?.campId ?? null;
    const unit = this.addUnit(
      {
        team,
        archetype,
        glyph: glyphForArchetype(archetype),
        stats: template.stats,
        derived,
        position,
        level: template.level,
        xp: 0,
        rosterIndex: null,
        summonedBy: summonerId,
        campId,
      },
      false,
    );
    return this.wireSpawned(
      unit,
      team === 'camp' ? new CampWanderBehavior() : createMovementBehavior(archetype),
      false,
    );
  }

  /**
   * How many of `summonerId`'s summons are alive. The `summon` op's
   * `maxLive` reads it, at propose to abstain at the ceiling and at fire to
   * clamp, so a summoner holds at most `maxLive` and summons again only as
   * they die. Counted from `units`, so there is no ledger to keep.
   */
  liveSummonCount(summonerId: number): number {
    let n = 0;
    for (const u of this.world.units) {
      if (u.summonedBy === summonerId && u.currentHp > 0) n++;
    }
    return n;
  }

  /**
   * Spawns scenery: a wall, half-cover, rubble, a totem, anything on the grid
   * as a unit that is not a combatant. Its team is `scenery`, which
   * `World.checkBattleEnd` doesn't count, and it has no behaviours, so the
   * selector never runs for it. `archetype` names a neutral def
   * (`NEUTRAL_DEFS`), which gives the glyph, the HP, whether it blocks line of
   * sight and a totem's auras, which the aura pass runs
   * (`Statuses.applyAuraStatuses`); `maxHp` overrides the def's HP, as a layout
   * coord's `hp` does (`environment.ts`). Whether it can be hit is the def's
   * (`isCombatTargetable`).
   */
  spawnEnvironment(opts: { archetype: string; position: GridCoord; maxHp?: number }): Unit {
    const def = NEUTRAL_DEFS[opts.archetype];
    if (!def) {
      throw new Error(
        `spawnEnvironment: '${opts.archetype}' is not a neutral UnitDef (config/units.json)`,
      );
    }
    const unit = this.addUnit(
      {
        team: 'scenery',
        archetype: opts.archetype,
        glyph: def.glyph,
        stats: ZERO_STATS,
        derived: inertDerived(opts.maxHp ?? def.hp ?? NOMINAL_NEUTRAL_MAXHP),
        position: opts.position,
        blocksLineOfSight: def.blocksLineOfSight,
      },
      true,
    );
    for (const id of def.abilities ?? []) unit.abilities.push(createAbility(id));
    return unit;
  }

  /**
   * Wires a unit that has just taken the field: its movement behaviour, then
   * `AbilityBehavior`, then its archetype's abilities, and, unless the spawn
   * is instant, the spawn lockout, a `SpawnAction` whose one `impact` phase
   * only times the busy window. The first deployment, an overflow spawn, a
   * camp member and a summon all come through here. The movement behaviour's
   * `kind` is snapshotted and rehydrated by `createBehavior`, so it
   * round-trips.
   */
  wireSpawned(unit: Unit, movement: Behavior, instant: boolean): Unit {
    unit.behaviors.push(movement, new AbilityBehavior());
    for (const id of abilityIdsForArchetype(unit.archetype)) {
      unit.abilities.push(createAbility(id));
    }
    if (!instant) {
      this.world.actions.seatAction(unit, new SpawnAction(), [
        { phase: 'impact', ticks: SIM.spawnDurationTicks },
      ]);
    }
    return unit;
  }

  /**
   * Adds a unit to `units` and the index, books a player unit's roster
   * slot, emits `unit:spawned` and fires `spawn`. `instant` tells a setup
   * spawn (the layout, a camp's first member), which the renderer shows at
   * once, from a unit joining a battle under way (a queued spawn, a drip, a
   * summon), which it fades in over the `SpawnAction` lockout. It rides
   * `unit:spawned`, so a subscriber need not ask the world.
   */
  addUnit(
    init: {
      team: Team;
      archetype: UnitArchetype;
      glyph: string;
      stats: UnitStats;
      derived: UnitDerived;
      position: GridCoord;
      blocksLineOfSight?: boolean;
      level?: number;
      xp?: number;
      rosterIndex?: number | null;
      summonedBy?: number | null;
      campId?: number | null;
      effects?: readonly StatusEffect[];
      boss?: boolean;
    },
    instant: boolean,
  ): Unit {
    const unit = new Unit({
      id: this.nextUnitId++,
      team: init.team,
      archetype: init.archetype,
      glyph: init.glyph,
      stats: init.stats,
      derived: init.derived,
      position: init.position,
      blocksLineOfSight: init.blocksLineOfSight ?? true,
      targeting: targetingForArchetype(init.archetype),
      level: init.level ?? 1,
      xp: init.xp ?? 0,
      rosterIndex: init.rosterIndex ?? null,
      summonedBy: init.summonedBy ?? null,
      campId: init.campId ?? null,
      boss: init.boss ?? false,
      ...(init.effects && init.effects.length > 0 ? { effects: init.effects } : {}),
    });
    this.world.placeUnits(unit);
    // Booked before any death can reap it.
    this.world.ledger.enrol(unit);
    this.world.bus.emit('unit:spawned', { unitId: unit.id, instant });
    // For every unit entering the grid, scenery included; a handler filters
    // by team.
    this.world.fireTrigger('spawn', { unit });
    return unit;
  }
}
