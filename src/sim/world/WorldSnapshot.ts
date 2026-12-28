/**
 * The battle as it is saved, and the camp's and the press-on's state that it
 * holds. No battle here and no rules: `World.toJSON` writes a
 * `WorldSnapshot`, and `World.fromJSON` checks and restores one. A unit's
 * half is whole in this file but for its action, which may name another unit
 * and so waits until they all exist.
 */

import { cloneEffect, type StatusEffect } from '../statusEffects';
import { createAbility } from '../abilities/registry';
import { createBehavior } from '../behaviors/registry';
import { targetingForArchetype } from '../archetypes';
import {
  Unit,
  type Team,
  type UnitArchetype,
  type UnitDerived,
  type UnitStats,
  type UnitTemplate,
} from '../Unit';
import type { ActionPhase } from '../Action';
import type { WorldCommand } from '../Command';
import type { ObjectiveTeam, TeamObjective } from '../objective';
import type { BattleRule } from '../battleRules';
import type { PendingChainHop } from '../effects/interpreter';
import type { Claim } from '../occupancy';
import type { SpawnRegion } from '../layouts';
import type { TileGridSnapshot } from '../TileGrid';
import type { RNGSnapshot } from '../../core/RNG';
import type { GridCoord } from '../../core/types';

/**
 * The wire format's version. `World.fromJSON` refuses a snapshot of any other
 * version: there is no migration, because a missing field defaulted on load
 * would change the restored battle silently (a status dropped, a claim lost,
 * a side's fallen power under-charged). Bump it with any change to
 * `WorldSnapshot`'s shape or to what one of its fields means.
 */
export const WORLD_SCHEMA_VERSION = 46;

interface ActiveActionSnapshot {
  actionId: string;
  actionData: unknown;
  startTick: number;
  finishTick: number;
  /**
   * The in-flight action's phase timeline. Every phase boundary, the impact
   * tick among them, is derived from it on resume. Stored, because the
   * cadence-scaled tick counts can't be rebuilt from the action's `toData()`.
   */
  phases: readonly ActionPhase[];
}

/** A unit's wire form. A field named as one of `Unit`'s is that field,
 *  documented there. */
export interface UnitSnapshot {
  id: number;
  team: Team;
  archetype: UnitArchetype;
  glyph: string;
  level: number;
  xp: number;
  rosterIndex: number | null;
  summonedBy: number | null;
  campId: number | null;
  boss: boolean;
  stats: UnitStats;
  derived: UnitDerived;
  position: GridCoord;
  currentHp: number;
  blocksLineOfSight: boolean;
  targetId: number | null;
  outOfLosTicks: number;
  dodgeMeter: number;
  behaviors: string[];
  /** The registry ids of `Unit.abilities`, in its order, since
   *  `AbilityBehavior` breaks a score tie by it. Empty for walls and
   *  half-cover. */
  abilities: string[];
  actionCooldowns: [string, number][];
  activeAction: ActiveActionSnapshot | null;
  /** Every active status, `endOfTurn` ones included, so the effective stats
   *  and the lifetimes left resume as they were. */
  effects: StatusEffect[];
}

/** One camp member not yet dripped in: one of its roster entry's `count`.
 *  Its stats are derived from the catalog when it spawns (gotcha #114). */
export interface CampPendingUnit {
  archetype: UnitArchetype;
  level: number;
}

/**
 * One camp-spawn tile's camp for this battle.
 *
 * - `id` — the battle's key for the instance; `Unit.campId` points here.
 * - `defId` — the `config/camps.json` entry; its leash and rewards are read
 *   from the catalog when needed, never copied.
 * - `hostileTo` — the teams the whole camp fights: a team joins when it
 *   strikes a member (`World.markCampHostile`).
 * - `pending` — the members not yet dripped in, drained a tick at a time.
 * - `killedBy` — the team credited with clearing the camp, stamped when
 *   nothing is pending and no member lives (`World.campCleared`).
 */
export interface CampInstance {
  readonly id: number;
  readonly defId: string;
  readonly anchor: GridCoord;
  readonly hostileTo: Set<ObjectiveTeam>;
  readonly pending: CampPendingUnit[];
  killedBy: ObjectiveTeam | null;
}

/**
 * Where a turn stands once its last enemy has fallen with a camp standing:
 *
 * - `offered`: the choice to press on is put, and the clock stands still.
 * - `pressed`: the squad is fighting on. `uncleared` is how many camps stood
 *   when it chose to, so one fewer is a camp cleared, and `actedTick` the
 *   last tick somebody in it stepped or struck.
 */
export type PressOn =
  | { readonly state: 'offered' }
  | { readonly state: 'pressed'; readonly uncleared: number; readonly actedTick: number };

/** The wire form of `CampInstance`; `hostileTo` flattens to a fixed-order
 *  array so the image is deterministic. */
interface CampInstanceSnapshot {
  id: number;
  defId: string;
  anchor: GridCoord;
  hostileTo: ObjectiveTeam[];
  pending: CampPendingUnit[];
  killedBy: ObjectiveTeam | null;
}

export interface SpawnQueueSnapshot {
  team: Team;
  templates: UnitTemplate[];
}

export interface SpawnRegionAssignment {
  team: Team;
  region: SpawnRegion;
}

/** The world's wire form. A field named as one of `World`'s is that field,
 *  documented there; a map travels as `[key, value]` pairs and a set as an
 *  array, so the image is plain JSON. */
export interface WorldSnapshot {
  schemaVersion: typeof WORLD_SCHEMA_VERSION;
  gridW: number;
  gridH: number;
  tickCount: number;
  ended: boolean;
  nextUnitId: number;
  rng: RNGSnapshot;
  combatRng: RNGSnapshot;
  units: UnitSnapshot[];
  pendingCommands: WorldCommand[];
  tileGrid: TileGridSnapshot;
  spawnQueues: SpawnQueueSnapshot[];
  spawnRegions: SpawnRegionAssignment[];
  damageDealt: [number, number][];
  playerRosterIds: [number, number][];
  utilityDone: [number, number][];
  objectives: { player: TeamObjective; enemy: TeamObjective };
  pendingChainHops: PendingChainHop[];
  claims: Claim[];
  battleRules: BattleRule[];
  tallies: { bits: number };
  fallenPower: { player: number; enemy: number };
  /** In ascending instance id, so the image doesn't depend on the map's
   *  insertion order. */
  camps: CampInstanceSnapshot[];
  campRng: RNGSnapshot | null;
  pressOn: PressOn | null;
}

/** A unit as it is saved. */
export function snapshotUnit(unit: Unit): UnitSnapshot {
  return {
    id: unit.id,
    team: unit.team,
    archetype: unit.archetype,
    glyph: unit.glyph,
    level: unit.level,
    xp: unit.xp,
    rosterIndex: unit.rosterIndex,
    summonedBy: unit.summonedBy,
    campId: unit.campId,
    boss: unit.boss,
    stats: unit.stats,
    derived: unit.derived,
    position: unit.position,
    currentHp: unit.currentHp,
    blocksLineOfSight: unit.blocksLineOfSight,
    targetId: unit.targetId,
    outOfLosTicks: unit.outOfLosTicks,
    dodgeMeter: unit.dodgeMeter,
    behaviors: unit.behaviors.map((b) => b.kind),
    abilities: unit.abilities.map((a) => a.id),
    actionCooldowns: Array.from(unit.actionCooldowns.entries()),
    activeAction: unit.activeAction
      ? {
          actionId: unit.activeAction.action.id,
          actionData: unit.activeAction.action.toData(),
          startTick: unit.activeAction.startTick,
          finishTick: unit.activeAction.finishTick,
          phases: unit.activeAction.phases.map((p) => ({ ...p })),
        }
      : null,
    // Copies, since a merge changes a live unit's effects in place.
    effects: unit.effects.map(cloneEffect),
  };
}

/** A saved unit made again, without its action. */
export function savedUnit(us: UnitSnapshot): Unit {
  const unit = new Unit({
    id: us.id,
    team: us.team,
    archetype: us.archetype,
    glyph: us.glyph,
    stats: us.stats,
    derived: us.derived,
    position: us.position,
    blocksLineOfSight: us.blocksLineOfSight,
    // Re-derived from archetype (static per archetype, not snapshotted).
    targeting: targetingForArchetype(us.archetype),
    level: us.level,
    xp: us.xp,
    rosterIndex: us.rosterIndex,
    summonedBy: us.summonedBy,
    campId: us.campId,
    boss: us.boss,
    // The constructor folds `effectiveStats` and `refreshDerived` from
    // them again, and the restored `derived` is the same under that.
    effects: us.effects,
  });
  unit.currentHp = us.currentHp;
  unit.targetId = us.targetId;
  unit.outOfLosTicks = us.outOfLosTicks;
  unit.dodgeMeter = us.dodgeMeter;
  for (const [actionId, cd] of us.actionCooldowns) {
    unit.actionCooldowns.set(actionId, cd);
  }
  for (const kind of us.behaviors) unit.behaviors.push(createBehavior(kind));
  for (const id of us.abilities) unit.abilities.push(createAbility(id));
  return unit;
}
