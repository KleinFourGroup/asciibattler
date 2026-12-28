/**
 * The roster: the units of the run, and beside each what an encounter does
 * to it, its deployments and the effects put on it. Every list is indexed by
 * the unit's slot, and a slot joins and leaves all of them at once
 * (gotcha #118). XP lands here too. `Run` makes one, at construction and on
 * a load, and saves it.
 */

import type { GameEvents, PromotionInfo } from '../core/events';
import { glyphForArchetype, growthRatesForArchetype, type Archetype } from '../sim/archetypes';
import type { RNG } from '../core/RNG';
import type { UnitTemplate } from '../sim/Unit';
import { cloneEffect, mergeEffectInto, type StatusEffect } from '../sim/statusEffects';
import { isIndex } from './Command';
import type { Deck } from './Deck';
import { LEVELING } from '../config/leveling';
import { xpToNext } from '../sim/xp';
import { simulateLevelUps } from '../sim/leveling';
import type { RunPhase, RunSnapshot } from './RunSnapshot';
import type { Uses } from '../core/Uses';

/** What the roster needs from the run. `Run.rosterHost` answers it. */
export interface RosterHost {
  /** Read alone: a unit leaves only where nothing else holds its slot. */
  readonly phase: RunPhase;
  /** The `'levelup'` stream for one banking of XP, keyed by the node and the
   *  turn. */
  levelupRng(): RNG;
  /** The deck holds slots too, and forgets one that leaves. */
  readonly deck: Uses<Deck, 'forget'>;
}

/** The roster's half of a save. */
type SavedRoster = Pick<
  RunSnapshot,
  'team' | 'deploymentCounts' | 'encounterEffects' | 'pendingEncounterEffects'
>;

export class Roster {
  team: UnitTemplate[];
  /**
   * Each roster slot's deployment count in the current encounter, parallel
   * to `team`: cleared at an encounter's start (`resetDeploymentCounts`),
   * raised for each turn a unit is dealt (`recordDeployment`). The fatigue
   * debuff reads it at deploy (`fatigueEffect`). A recruit adds a `0`.
   */
  deploymentCounts: number[];
  /**
   * Each roster slot's encounter-scoped status effects (`RunSnapshot`),
   * parallel to `team`: added by `addEncounterEffect`, put on the fielded
   * unit at each turn's deploy as `endOfTurn` effects, cleared at an
   * encounter's start. A recruit adds an empty list.
   */
  encounterEffects: StatusEffect[][];
  /**
   * Out-of-battle `applyBuff` fires (overclock), per roster slot like
   * `encounterEffects`. Such a buff can't go into `encounterEffects`
   * directly, since the next encounter's start clears that store, so it
   * waits here and `beginEncounter` moves it in right after the clear. A
   * pre-turn `applyBuff` goes straight onto the live encounter. A recruit
   * adds an empty list.
   */
  pendingEncounterEffects: StatusEffect[][];

  /** A new run passes its units, a load its save. */
  constructor(
    private readonly run: RosterHost,
    start: { readonly team: UnitTemplate[] } | { readonly saved: SavedRoster },
  ) {
    if ('saved' in start) {
      const { saved } = start;
      this.team = saved.team.slice();
      this.deploymentCounts = saved.deploymentCounts.slice();
      // Deep copies: a merge changes an effect in place, so the roster must
      // share nothing with the save.
      this.encounterEffects = saved.encounterEffects.map((slot) => slot.map(cloneEffect));
      this.pendingEncounterEffects = saved.pendingEncounterEffects.map((slot) =>
        slot.map(cloneEffect),
      );
    } else {
      this.team = start.team;
      this.deploymentCounts = new Array(this.team.length).fill(0);
      this.encounterEffects = this.team.map(() => []);
      this.pendingEncounterEffects = this.team.map(() => []);
    }
  }

  /** Hold an effect for a slot until the next encounter starts
   *  (`pendingEncounterEffects`), merged by key per its policy. */
  addPendingEffect(rosterIndex: number, effect: StatusEffect): void {
    mergeEffectInto(this.pendingEncounterEffects[rosterIndex]!, effect);
  }

  /**
   * Bank a batch of XP awards into `team` and return the promotions for the
   * promotion screen. Each award's XP is added to its slot's template, which levels while the XP reaches `xpToNext` below the cap,
   * each level's stats rolled (`simulateLevelUps`); at the cap the XP left
   * is dropped, so it never piles up. An award without a roster slot (only
   * a test's fake sends one) is skipped.
   *
   * One call is one occurrence of the `'levelup'` stream, keyed
   * (sectorIndex, nodeId, turnIndex), drawn in the awards' order (a
   * battle's is the World's spawn order, `computeXpAwards`). The batch runs
   * at once, so no save lands inside it.
   */
  bankXpAwards(awards: GameEvents['battle:ended']['xpAwards']): PromotionInfo[] {
    const levelupRng = this.run.levelupRng();
    const promotions: PromotionInfo[] = [];
    for (const award of awards) {
      if (award.rosterIndex === null) continue;
      const idx = award.rosterIndex;
      const template = this.team[idx];
      if (!template) continue;
      const oldLevel = template.level;
      const oldStats = template.stats;
      let xp = template.xp + award.xpGained;
      let level = template.level;
      let stats = template.stats;
      // `xpToNext` is Infinity at the cap, so the loop stops there; the drop
      // below takes the XP left over.
      while (level < LEVELING.levelCap && xp >= xpToNext(level)) {
        xp -= xpToNext(level);
        level += 1;
        stats = simulateLevelUps(
          stats,
          growthRatesForArchetype(template.archetype as Archetype),
          1,
          levelupRng,
        );
      }
      if (level >= LEVELING.levelCap) xp = 0;
      this.team[idx] = { ...template, xp, level, stats };
      if (level > oldLevel) {
        promotions.push({
          rosterIndex: idx,
          archetype: template.archetype,
          glyph: glyphForArchetype(template.archetype),
          oldLevel,
          newLevel: level,
          oldStats,
          newStats: stats,
        });
      }
    }
    return promotions;
  }

  /**
   * Every way a unit joins the roster (a recruit, a port buy, a reward, an
   * event's `grantUnit`, a construction grant) comes through here, which adds
   * its slot to each list kept parallel to `team`; `removeRosterUnit` is
   * the inverse (gotcha #118). A new unit has no deployments and no
   * effects.
   */
  appendRosterUnit(unitTemplate: UnitTemplate): void {
    this.team.push(unitTemplate);
    this.deploymentCounts.push(0);
    this.encounterEffects.push([]);
    this.pendingEncounterEffects.push([]);
  }

  /**
   * The only removal of a roster unit (the port's paid removal, an event's
   * `removeUnit`), `appendRosterUnit`'s inverse (gotcha #118). Six lists
   * hold roster indices, so a removal:
   *
   * - splices `deploymentCounts`, `encounterEffects` and
   *   `pendingEncounterEffects` with `team`;
   * - has the deck forget the slot, which renumbers its three piles
   *   (`Deck.forget`).
   *
   * Only at the map, a port or an event: anywhere else roster indices live
   * where a splice cannot reach them (a battle's `playerRosterIds`, XP not
   * yet banked, `pendingPromotions`), and a throw beats a silent desync. An
   * event is as safe as the map: no encounter state exists during one, and
   * its effects run before a `start-encounter` routes. `pendingPromotions`
   * is null in all three, since a promotion is dismissed before any is
   * entered. The roster cannot be emptied, since a run with no units has no
   * deck to draw. Emits nothing itself.
   */
  removeRosterUnit(index: number): void {
    if (this.run.phase !== 'map' && this.run.phase !== 'port' && this.run.phase !== 'event') {
      throw new Error(
        `removeRosterUnit: only legal at the map, a port or an event (phase '${this.run.phase}')`,
      );
    }
    if (!isIndex(index, this.team.length)) {
      throw new Error(
        `removeRosterUnit: index ${index} out of range (roster size ${this.team.length})`,
      );
    }
    if (this.team.length <= 1) {
      throw new Error('removeRosterUnit: cannot remove the last roster unit');
    }
    this.team.splice(index, 1);
    this.deploymentCounts.splice(index, 1);
    this.encounterEffects.splice(index, 1);
    this.pendingEncounterEffects.splice(index, 1);
    this.run.deck.forget(index);
  }

  /** Zero every deployment count, at an encounter's start
   *  (`beginEncounter`). Public for the tests. */
  resetDeploymentCounts(): void {
    this.deploymentCounts.fill(0);
  }

  /** Clear every slot's encounter effects, at an encounter's start beside
   *  `resetDeploymentCounts`, so none outlasts its encounter. A new `[]` a
   *  slot keeps the list as long as `team`. Public for the tests. */
  resetEncounterEffects(): void {
    for (let i = 0; i < this.encounterEffects.length; i++) this.encounterEffects[i] = [];
  }

  /**
   * Move the buffs packets put on units at the map into the encounter's
   * store, and empty the pending slots. `beginEncounter` calls it right
   * after `resetEncounterEffects`, so the buffs survive the reset. The
   * instances move, merging by key, so no copy is needed: the pending slot
   * is emptied in the same pass.
   */
  drainPendingEncounterEffects(): void {
    for (let i = 0; i < this.pendingEncounterEffects.length; i++) {
      for (const effect of this.pendingEncounterEffects[i]!) {
        this.addEncounterEffect(i, effect);
      }
      this.pendingEncounterEffects[i] = [];
    }
  }

  /** Count a deployment for each slot fielded, once a turn with the hand
   *  (`beginTurn`). An index out of range is ignored, so a stale hand
   *  cannot write past the list. Public for the tests. */
  recordDeployment(rosterIndices: readonly number[]): void {
    for (const idx of rosterIndices) {
      if (idx >= 0 && idx < this.deploymentCounts.length) {
        this.deploymentCounts[idx]! += 1;
      }
    }
  }

  /**
   * Add a status effect to a roster slot's encounter store (the
   * `endOfEncounter` lifetime): it lasts the encounter, put on the fielded
   * unit at each turn's deploy, merged by key per its policy. Pass an
   * `endOfTurn` effect, since the store puts it on afresh each turn. A slot
   * out of range is ignored. An empower, a packet's buff and the pending
   * store's drain add here; `resetEncounterEffects` clears it at an
   * encounter's start.
   */
  addEncounterEffect(rosterIndex: number, effect: StatusEffect): void {
    const list = this.encounterEffects[rosterIndex];
    if (list === undefined) return;
    mergeEffectInto(list, effect);
  }
}
