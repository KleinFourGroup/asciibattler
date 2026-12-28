/**
 * The camps on the board: the members still to come, whom each camp has
 * turned on, and who cleared it. A member is a unit like any other, with its
 * camp's id on it (`Unit.campId`). `World` makes one part and saves it.
 */

import type { GameEvents } from '../../core/events';
import { RNG } from '../../core/RNG';
import type { GridCoord } from '../../core/types';
import type { Unit, UnitArchetype } from '../Unit';
import { rangeForArchetype, glyphForArchetype, scaledUnit } from '../archetypes';
import { OBJECTIVE_TEAMS, type ObjectiveTeam } from '../objective';
import { anchorFootprint } from '../occupancy';
import { SIM } from '../../config/sim';
import type { TileGrid } from '../TileGrid';
import { CampWanderBehavior } from '../behaviors/CampWanderBehavior';
import { deriveStats } from '../stats';
import type { Spawns } from './Spawns';
import type { WorldSnapshot } from './WorldSnapshot';
import { ALL_UNIT_DEFS } from '../../config/units';
import { getCamp } from '../../config/camps';
import type { Uses } from '../../core/Uses';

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
 *   strikes a member (`Camps.markCampHostile`).
 * - `pending` — the members not yet dripped in, drained a tick at a time.
 * - `killedBy` — the team credited with clearing the camp, stamped when
 *   nothing is pending and no member lives (`Camps.campCleared`).
 */
export interface CampInstance {
  readonly id: number;
  readonly defId: string;
  readonly anchor: GridCoord;
  readonly hostileTo: Set<ObjectiveTeam>;
  readonly pending: CampPendingUnit[];
  killedBy: ObjectiveTeam | null;
}

/** What the camps need from the battle. `World.campsHost` answers it. */
export interface CampsHost {
  readonly gridW: number;
  readonly gridH: number;
  readonly tileGrid: TileGrid;
  readonly units: readonly Unit[];
  /** Whether no unit stands on `cell` (`occupancy.ts`). */
  isFree(cell: GridCoord): boolean;
  /** The unit that claims `cell`, if any (`occupancy.ts`). */
  claimantOf(cell: GridCoord): number | undefined;
  readonly spawns: Uses<Spawns, 'addUnit' | 'wireSpawned'>;
}

export class Camps {
  /**
   * The camps, instance id → camp. A camp's facts live here, not on its
   * units: behaviours hold no state (`behaviors/registry.ts`), and a camp's
   * hostility outlives the member that was struck. Empty on a camp-free
   * layout.
   */
  private readonly byId: Map<number, CampInstance> = new Map();
  /**
   * The camps' own stream (a wander's rolls, a drip's placement), never the
   * battle's (`World.rng`, `World.combatRng`). Null until `installCamps`
   * stores one, which it does only when the layout rolled camps, so a
   * camp-free world draws what it would with no camp code at all. The bot's rollout clone re-seeds it
   * (`cloneForRollout`), so a camp's dice are sampled, not foreseen.
   */
  rng: RNG | null = null;

  constructor(private readonly world: CampsHost) {}

  /** The camps as a save has them. A later drip or grudge doesn't reach the
   *  copy, and `hostileTo` is in a fixed order, so the image doesn't depend
   *  on the order the hostility came in. */
  save(): Pick<WorldSnapshot, 'camps' | 'campRng'> {
    return {
      camps: this.campsList().map((c) => ({
        id: c.id,
        defId: c.defId,
        anchor: { ...c.anchor },
        hostileTo: OBJECTIVE_TEAMS.filter((t) => c.hostileTo.has(t)),
        pending: c.pending.map((p) => ({ ...p })),
        killedBy: c.killedBy,
      })),
      campRng: this.rng === null ? null : this.rng.toJSON(),
    };
  }

  /**
   * The camps back from a save, once its units are placed. A camp the catalog
   * doesn't name throws here rather than mid-tick, where its leash or its
   * rewards are next read. So does a member whose camp isn't in the save:
   * its hostility would read as passive (`campHostileTo` answers false for
   * an unknown id), and nobody would know.
   */
  restore(saved: Pick<WorldSnapshot, 'camps' | 'campRng'>): void {
    for (const c of saved.camps) {
      if (getCamp(c.defId) === undefined) {
        throw new Error(`World.fromJSON: unknown camp def "${c.defId}"`);
      }
      this.byId.set(c.id, {
        id: c.id,
        defId: c.defId,
        anchor: { ...c.anchor },
        hostileTo: new Set(c.hostileTo),
        pending: c.pending.map((p) => ({ ...p })),
        killedBy: c.killedBy,
      });
    }
    this.rng = saved.campRng === null ? null : RNG.fromJSON(saved.campRng);
    for (const u of this.world.units) {
      if (u.campId !== null && !this.byId.has(u.campId)) {
        throw new Error(
          `World.fromJSON: unit ${u.id} references unknown camp instance ${u.campId}`,
        );
      }
    }
  }

  /** The camps cleared and by whom, in id order, for `battle:ended`. */
  campKills(): NonNullable<GameEvents['battle:ended']['campKills']> {
    return this.campsList().flatMap(({ id, defId, killedBy }) =>
      killedBy === null ? [] : [{ campId: id, defId, killedBy }],
    );
  }

  /**
   * Installs the battle's camps and their stream (`battleSetup`). Camps are
   * rolled once a battle, so a call after camps are installed throws. An empty list stores nothing, the stream included, so
   * a camp-free world keeps `campRng` null.
   */
  installCamps(camps: readonly CampInstance[], campRng: RNG): void {
    if (this.byId.size > 0 || this.rng !== null) {
      throw new Error('World.installCamps: camps already installed');
    }
    if (camps.length === 0) return;
    for (const camp of camps) {
      if (this.byId.has(camp.id)) {
        throw new Error(`World.installCamps: duplicate camp instance id ${camp.id}`);
      }
      this.byId.set(camp.id, camp);
      // A probe's dial (`SIM.campsStartHostile`, shipped 0): every camp starts
      // hostile to the player.
      if (SIM.campsStartHostile > 0) camp.hostileTo.add('player');
    }
    this.rng = campRng;
  }

  /** The camp with this instance id, or undefined: for a null id (a unit
   *  that is not a camp member's) as for an unknown one. */
  campById(id: number | null): CampInstance | undefined {
    return id === null ? undefined : this.byId.get(id);
  }

  /** Every camp in ascending id, the order the drip and the snapshot walk. */
  campsList(): readonly CampInstance[] {
    return Array.from(this.byId.values()).sort((a, b) => a.id - b.id);
  }

  /**
   * Makes the whole camp hostile to `team` for the rest of the battle;
   * `Strikes.dealDamage` calls it when a team's unit damages a member. An
   * unknown id throws, since a hostility write without its camp is a wiring
   * bug.
   */
  markCampHostile(campId: number, team: ObjectiveTeam): void {
    const camp = this.byId.get(campId);
    if (camp === undefined) {
      throw new Error(`World.markCampHostile: unknown camp instance id ${campId}`);
    }
    camp.hostileTo.add(team);
  }

  /** Whether the camp is hostile to `team`. False for a null or unknown id,
   *  so a reader falls back to the passive default rather than throwing
   *  mid-tick. */
  campHostileTo(campId: number | null, team: ObjectiveTeam): boolean {
    return this.campById(campId)?.hostileTo.has(team) ?? false;
  }

  /**
   * Stamps `killedBy` when a lethal blow leaves the camp cleared
   * (`campCleared`), for `battle:ended.campKills`. The team is
   * `Strikes.dealDamage`'s resolved attacker's, so a strike and a tick with a
   * living source both stamp; a tick whose source is dead has no team, and the
   * stamp stays null unless the squad is pressing on.
   */
  recordCampKill(campId: number, team: ObjectiveTeam): void {
    const camp = this.byId.get(campId);
    if (camp === undefined || !this.campCleared(camp)) return;
    camp.killedBy = team;
  }

  /**
   * A camp is cleared when nothing is pending and no member lives, so there
   * is no credit while members are still dripping in. Read by the kill stamp
   * and the turn-end gate (`hasUnclearedHostileCamp`).
   */
  private campCleared(camp: CampInstance): boolean {
    if (camp.pending.length > 0) return false;
    for (const u of this.world.units) {
      if (u.campId === camp.id && u.currentHp > 0) return false;
    }
    return true;
  }

  /** Whether a camp hostile to `team` is still uncleared, which holds back an
   *  enemy's decisive win (`World.checkBattleEnd`). An OR over the camps, so
   *  their order doesn't matter. */
  hasUnclearedHostileCamp(team: ObjectiveTeam): boolean {
    for (const camp of this.byId.values()) {
      if (camp.hostileTo.has(team) && !this.campCleared(camp)) return true;
    }
    return false;
  }

  /**
   * The camps' drip: each camp with members pending tries to seat the next
   * one on its anchor this tick (`dripCampMember`), in ascending camp id.
   */
  runCampDripScan(): void {
    if (this.byId.size === 0 || this.rng === null) return;
    for (const camp of this.campsList()) {
      this.dripCampMember(camp, false);
    }
  }

  /**
   * Seats each camp's first member at once, at battle setup, so it is
   * present and targetable during the countdown as the two teams are; the
   * rest drip in, since they share the anchor. `spawnCamps` calls it after
   * `installCamps`.
   */
  primeCampSpawns(): void {
    if (this.byId.size === 0 || this.rng === null) return;
    for (const camp of this.campsList()) {
      this.dripCampMember(camp, true);
    }
  }

  /**
   * Seats one camp's next pending member on a footprint that covers its
   * anchor, for the drip and the setup prime. The candidates are scanned in
   * a fixed order (`random-intersect`), drawing on `campRng` only when more
   * than one placement fits (gotcha #111). A blocked anchor waits: a member
   * on the anchor always steps off (`CampWanderBehavior`), which is what
   * keeps the queue moving. `instant` (the prime) skips the `SpawnAction`
   * lockout and the fade; a drip keeps both.
   */
  private dripCampMember(camp: CampInstance, instant: boolean): void {
    const next = camp.pending[0];
    if (next === undefined) return;
    const size = ALL_UNIT_DEFS[next.archetype]?.footprint ?? 1;
    const cells = anchorFootprint(
      camp.anchor,
      size,
      this.world,
      (c) =>
        isFinite(this.world.tileGrid.costAt(c)) &&
        this.world.isFree(c) &&
        this.world.claimantOf(c) === undefined,
      'random-intersect',
      this.rng!,
    );
    if (cells === null) return;
    camp.pending.shift();
    // The minimum corner comes first, and it is the unit's `position`.
    this.spawnCampUnit(camp, next, cells[0]!, instant);
  }

  /**
   * Spawns one camp member, its stats from the catalog through `scaledUnit`
   * (no draw), wired by `wireSpawned`. Unlike `Spawns.spawnFromQueue`, it is
   * on the `camp` team with a `campId`, and its movement is `CampWanderBehavior`: a
   * wander inside the leash while the camp is passive, `MovementBehavior`'s
   * engagement once the camp's hostility admits a target. It is built here,
   * not by `createMovementBehavior`, because a camp bandit shares the enemy
   * bandit's catalog def, so the catalog's `movementBehavior` can't say it is
   * a camp's. `instant` as in `dripCampMember`.
   */
  private spawnCampUnit(
    camp: CampInstance,
    spec: CampPendingUnit,
    position: GridCoord,
    instant: boolean,
  ): Unit {
    const template = scaledUnit(spec.archetype, spec.level);
    const attackRange = rangeForArchetype(spec.archetype);
    const derived = deriveStats(template.stats, attackRange);
    const unit = this.world.spawns.addUnit(
      {
        team: 'camp',
        archetype: spec.archetype,
        glyph: glyphForArchetype(spec.archetype),
        stats: template.stats,
        derived,
        position,
        level: spec.level,
        xp: template.xp,
        campId: camp.id,
      },
      instant,
    );
    return this.world.spawns.wireSpawned(unit, new CampWanderBehavior(), instant);
  }

  /** The camps not cleared, in id order. */
  unclearedCamps(): CampInstance[] {
    return this.campsList().filter((c) => !this.campCleared(c));
  }
}
