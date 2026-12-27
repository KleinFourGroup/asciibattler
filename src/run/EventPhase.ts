/**
 * The run's event phase: what happens at an event node, from the roll that
 * makes it a fight or an event to the outcome that leaves it. It holds the
 * open page, the flags events have set, and the counter its draws are keyed
 * by. `Run` makes one, at construction and on a load, and saves it.
 *
 * Everything it needs from the rest of the run is on one list, `EventHost`;
 * it reaches nothing else of the run's.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents, PoolChangeReason } from '../core/events';
import type { RNG } from '../core/RNG';
import type { UnitTemplate } from '../sim/Unit';
import { ALL_ARCHETYPES, rollUnit, type Archetype } from '../sim/archetypes';
import { HEALTH } from '../config/health';
import type { CharacterConfig } from '../config/characters';
import { daemonById, type DaemonConfig } from '../config/daemons';
import {
  visitedFlagFor,
  type EventCondition,
  type EventDef,
  type EventEffectOp,
  type EventFlagValue,
  type EventNext,
  type EventPage,
} from '../config/events';
import type { EncounterRewardRef } from '../config/rewards';
import { eventPoolAtHop, type SectorDef } from '../config/sectors';
import { isIndex } from './Command';
import type { NodeMap } from './NodeMap';
import type { RunPhase, RunSnapshot } from './RunSnapshot';
import type { RunStatKey } from './runStats';

/** What the event phase needs from the run. `Run.eventHost` answers it. */
export interface EventHost {
  readonly bus: EventBus<GameEvents>;
  /** The one field written here: `event` as a page opens, `map` or
   *  `defeat` as one closes. A fight goes through `startFight`. */
  phase: RunPhase;
  /** The `'event'` stream for the occurrence `step`, the only stream this
   *  phase draws on. */
  eventRng(step: number): RNG;

  // Where the run stands.
  readonly nodeMap: NodeMap;
  readonly currentHop: number;
  currentSector(): SectorDef;
  /** What the run's script says of events at the current hop: the id a dial
   *  forces, whether a numbered hop scripts one, and every event the script
   *  places somewhere. */
  eventScript(): {
    readonly forcedId: string | undefined;
    readonly scripted: boolean;
    readonly placed: ReadonlySet<string>;
  };

  // What the player has.
  readonly bits: number;
  readonly playerHealth: number;
  readonly team: readonly UnitTemplate[];
  readonly cache: readonly string[];
  readonly cacheHasRoom: boolean;
  readonly daemons: readonly DaemonConfig[];
  readonly character: CharacterConfig;
  effectiveRunStats(): Readonly<Record<RunStatKey, number>>;

  // What an outcome does to it.
  gainBits(base: number): void;
  spendBits(amount: number): boolean;
  setPlayerHealth(next: number, reason: PoolChangeReason): void;
  addPacket(packetId: string): void;
  handleDiscardPacket(cacheIndex: number): void;
  addDaemon(daemon: DaemonConfig): void;
  removeDaemon(daemonId: string): void;
  appendRosterUnit(unit: UnitTemplate): void;
  removeRosterUnit(index: number): void;
  /** Turn the node into a fight: the node's own, or the one an outcome
   *  names, with the rewards it gives in place of the encounter's. */
  startFight(named?: {
    readonly encounterId: string;
    readonly rewardOverride: readonly EncounterRewardRef[] | null;
  }): void;
}

export class EventPhase {
  /** The `'event'` stream's occurrence counter (`RunSnapshot`). */
  eventStep = 0;
  /** The open event and page, `null` outside the `event` phase: set in
   *  `enterEventNode`, moved by an outcome's page `next`, cleared by every
   *  outcome that leaves the event and by a defeat inside it. */
  activeEvent: { eventId: string; pageId: string } | null = null;
  /** The event flags (`RunSnapshot.eventFlags`), read through `eventFlag()`;
   *  written by the `setFlag` op and by a page opening (its visited flag). */
  readonly eventFlags: Record<string, EventFlagValue> = {};
  /** The event catalog this run draws from: `RunConfig.eventCatalog`, else
   *  the shipped `EVENTS`. A load takes it from the config it is passed. */
  private readonly eventCatalog: readonly EventDef[];
  /** Whether the root's `event` kind was stamped by the dial
   *  (`firstNodeKind: 'event'`) rather than by the sector's starting events.
   *  A dial-stamped root draws from the regular event pool, so the dial
   *  still isolates the pool's draw when a sector authors starting events
   *  (`enterEventNode`). */
  private readonly rootStampedByDial: boolean;

  /** `saved` is a load's snapshot. Its cursor's ids are checked against the
   *  load's catalog, so a bespoke `eventCatalog` loads only with the config
   *  that names it (a bespoke daemon never loads). */
  constructor(
    private readonly run: EventHost,
    dials: { readonly eventCatalog: readonly EventDef[]; readonly rootStampedByDial: boolean },
    saved?: Pick<RunSnapshot, 'eventStep' | 'activeEvent' | 'eventFlags'>,
  ) {
    this.eventCatalog = dials.eventCatalog;
    this.rootStampedByDial = dials.rootStampedByDial;
    if (saved === undefined) return;
    if (saved.activeEvent !== null) {
      const { eventId, pageId } = saved.activeEvent;
      const eventDef = this.defOf(eventId);
      if (eventDef === undefined) {
        throw new Error(`Run.fromJSON: unknown event id '${eventId}' (not in the catalog)`);
      }
      if (!(pageId in eventDef.pages)) {
        throw new Error(`Run.fromJSON: event '${eventId}' has no page '${pageId}'`);
      }
      this.activeEvent = { eventId, pageId };
    }
    this.eventStep = saved.eventStep;
    this.eventFlags = { ...saved.eventFlags };
  }

  /**
   * Enter an event node. The fight roll comes first, before any event is
   * picked, so event definitions hold no chance, and daemons bend it through
   * the fold (`effectiveEventCombatChance`). The roll is drawn on every
   * entry, whatever the chance, and the pick draws after it on the same
   * stream. A fight, or no eligible event (flag-gated chains can empty the
   * pool), makes the node a normal fight, an event node's encounter kind
   * (`encounters/selection.ts`).
   *
   * On a sector's root with `startingEvents`, the event comes from that list
   * and the fight roll is drawn and ignored, so an authored opening is never
   * lost to it. With no eligible starting event the node still becomes a
   * fight.
   */
  enterEventNode(nodeId: number): void {
    const sector = this.run.currentSector();
    // With the `firstNodeKind` dial at `event`, a root draws from the
    // sector's regular pool, so the dial can test that pool at hop 0. The
    // flag is the run's, so a later sector's root is exempted too.
    const fromStartingPool =
      nodeId === this.run.nodeMap.rootId &&
      sector.startingEvents.length > 0 &&
      !this.rootStampedByDial;
    // One stream for the entry, keyed by the saved `eventStep`, which moves
    // whether or not a page opens.
    const entryRng = this.run.eventRng(this.eventStep++);
    const roll = entryRng.next();
    // A numbered hop's scripted event always opens: the roll is drawn and set
    // aside, as on a starting-events root, so no other draw moves.
    const scripted = this.run.eventScript().scripted;
    const combatResolved =
      roll < this.effectiveEventCombatChance() && !fromStartingPool && !scripted;
    const eventDef = combatResolved ? null : this.rollEventForNode(fromStartingPool, entryRng);
    if (eventDef === null) {
      this.run.startFight();
      return;
    }
    this.activeEvent = { eventId: eventDef.id, pageId: eventDef.entry };
    // The visit is marked when the page opens; an entry that became a fight
    // was never seen. A `repeatable` event is marked too, since the flag is
    // history other events may read; only the pool's filter reads
    // `repeatable`.
    this.eventFlags[visitedFlagFor(eventDef.id)] = true;
    this.run.phase = 'event';
    this.run.bus.emit('event:entered', { nodeId, eventId: eventDef.id });
  }

  /**
   * Pick the node's event from the sector's weighted pool: `events`, or
   * `startingEvents` on its root (`enterEventNode`). The `forcedEventId`
   * dial returns its event first; its id is checked when the run's inputs
   * resolve. Pool entries open at their hop (`minHop`), resolve against the
   * run's catalog (an entry a bespoke `eventCatalog` lacks is skipped; the
   * sector loader checks the shipped one), drop an event already visited
   * unless it is `repeatable` and one a numbered hop of the script places
   * (`placedEvents`), and keep those whose `eligibility` holds.
   * One draw over the survivors, weight 1 when absent and a single survivor
   * included (`pickWeightedOneDraw`); none when forced or when none
   * survives, which returns `null` and the caller makes the node a fight.
   */
  private rollEventForNode(fromStartingPool: boolean, entryRng: RNG): EventDef | null {
    const { forcedId, placed } = this.run.eventScript();
    if (forcedId !== undefined) {
      const forced = this.defOf(forcedId);
      if (forced === undefined) {
        throw new Error(`Run: forced event '${forcedId}' left the catalog mid-run`);
      }
      return forced;
    }
    const sector = this.run.currentSector();
    const pool = fromStartingPool
      ? sector.startingEvents.filter((e) => (e.minHop ?? 0) <= this.run.currentHop)
      : eventPoolAtHop(sector, this.run.currentHop);
    const eligible: Array<{ def: EventDef; weight: number }> = [];
    for (const entry of pool) {
      const def = this.defOf(entry.eventId);
      if (def === undefined) continue;
      // A placed event opens at its hop alone, so a chain the script lays out
      // doesn't also open early, or twice, wherever its flag makes it eligible.
      if (placed.has(def.id)) continue;
      // Once a run: an event whose `visited:` flag is set drops out unless
      // it is `repeatable`, with `flagSet`'s reading of a flag. A forced
      // event, returned above, is never filtered.
      if (def.repeatable !== true) {
        const seen = this.eventFlags[visitedFlagFor(def.id)];
        if (seen !== undefined && seen !== false) continue;
      }
      if (!(def.eligibility ?? []).every((c) => this.evaluateEventCondition(c))) continue;
      eligible.push({ def, weight: entry.weight ?? 1 });
    }
    if (eligible.length === 0) return null;
    return pickWeightedOneDraw(eligible, (e) => e.weight, entryRng).def;
  }

  /**
   * Take one choice on the active page, if it may be taken (a choice that
   * may not is a no-op, `Command.ts`): draw its weighted outcome, one draw
   * with a single outcome included (`pickWeightedOneDraw`), carry out
   * the outcome's effects in authored order, then route its `next`. An
   * effect can end the run (`damagePool`), and routing stops there.
   */
  handleChooseEventOption(choiceIndex: number): void {
    if (this.run.phase !== 'event' || this.activeEvent === null) return;
    const page = this.currentEventPage();
    if (page === null) return;
    if (!isIndex(choiceIndex, page.choices.length)) return;
    const choice = page.choices[choiceIndex]!;
    if (choice.condition !== undefined && !this.evaluateEventCondition(choice.condition)) return;
    // One choice is one occurrence: the outcome and every effect draw on one
    // stream, keyed by the saved `eventStep`, so a save lands between
    // choices and never inside one.
    const choiceRng = this.run.eventRng(this.eventStep++);
    // Weight 1 when absent; the schema makes weights positive, so the sum
    // is above 0.
    const outcome = pickWeightedOneDraw(choice.outcomes, (o) => o.weight ?? 1, choiceRng);
    for (const op of outcome.effects ?? []) {
      this.executeEventOp(op, choiceRng);
      if (this.run.phase !== 'event') return; // damagePool killed the run
    }
    this.resolveEventNext(outcome.next);
  }

  /**
   * Carry out one event effect op. An authored effect is always carried out,
   * cut down rather than dropped where it cannot be in full: a spend floors
   * at the balance, a packet past a full cache overflows it, and removing
   * what is not there does nothing (authors gate with conditions). It throws
   * only on an id outside the catalogs, which only a bespoke `eventCatalog`
   * can hold, since the loader checks the shipped one (`assertEventRefs`).
   */
  private executeEventOp(op: EventEffectOp, choiceRng: RNG): void {
    switch (op.op) {
      case 'gainBits':
        // An earn, as a reward is, so the `bitsGain` and difficulty folds
        // apply (`gainBits`).
        this.run.gainBits(op.amount);
        break;
      case 'spendBits':
        // Floors at the balance: authors gate a real cost with
        // `bitsAtLeast`, and an ungated spend takes what there is.
        this.run.spendBits(Math.min(op.amount, this.run.bits));
        break;
      case 'healPool':
        this.run.setPlayerHealth(
          Math.min(HEALTH.playerHealthMax, this.run.playerHealth + op.amount),
          'heal',
        );
        break;
      case 'damagePool':
        this.run.setPlayerHealth(this.run.playerHealth - op.amount, 'damage');
        if (this.run.playerHealth === 0) {
          // An event can end the run: the defeat as `finishEncounter` makes
          // it, with no encounter state to clear.
          this.activeEvent = null;
          this.run.phase = 'defeat';
          this.run.bus.emit('run:defeated', {});
        }
        break;
      case 'setFlag':
        this.eventFlags[op.flag] = op.value ?? true;
        break;
      case 'addPacket':
        // The grant is kept: a full cache goes over its size, and the
        // overflow (`cacheOverflow`) asks for discards. `addPacket` throws on
        // an unknown id.
        this.run.addPacket(op.packetId);
        break;
      case 'removePacket': {
        // The first slot holding the id, through `handleDiscardPacket`; an
        // absent id does nothing (authors gate with `hasPacket`).
        const cacheIndex = this.run.cache.indexOf(op.packetId);
        if (cacheIndex !== -1) this.run.handleDiscardPacket(cacheIndex);
        break;
      }
      case 'addDaemon': {
        // Skipped when owned: rewards and port stock leave owned daemons out,
        // so a second copy would be the game's only one and would apply its
        // folds twice. Authors gate with `not hasDaemon`.
        if (this.run.daemons.some((d) => d.id === op.daemonId)) break;
        const daemon = daemonById(op.daemonId);
        if (daemon === undefined) {
          throw new Error(`Run: event op addDaemon names unknown daemon id '${op.daemonId}'`);
        }
        this.run.addDaemon(daemon);
        break;
      }
      case 'removeDaemon':
        this.run.removeDaemon(op.daemonId);
        break;
      case 'grantUnit': {
        if (!(ALL_ARCHETYPES as readonly string[]).includes(op.archetype)) {
          // Thrown here, by name, rather than inside `rollUnit` on a missing
          // config.
          throw new Error(`Run: event op grantUnit names unknown archetype '${op.archetype}'`);
        }
        // The level-ups draw on the choice's stream; level 1 draws nothing.
        this.run.appendRosterUnit(rollUnit(op.archetype as Archetype, choiceRng, op.level ?? 1));
        break;
      }
      case 'removeUnit': {
        // The roster cannot be emptied, so on a roster of 1 this does
        // nothing (authors gate with `rosterSizeAtLeast`). `random` draws one
        // index on the choice's stream; `weakest` and `strongest` go by
        // level, a tie to the lowest roster index, and draw nothing.
        if (this.run.team.length <= 1) break;
        const pick = op.pick ?? 'random';
        let index: number;
        if (pick === 'random') {
          index = choiceRng.int(0, this.run.team.length - 1);
        } else {
          index = 0;
          for (let i = 1; i < this.run.team.length; i++) {
            const contender = this.run.team[i]!.level;
            const incumbent = this.run.team[index]!.level;
            if (pick === 'weakest' ? contender < incumbent : contender > incumbent) index = i;
          }
        }
        this.run.removeRosterUnit(index);
        break;
      }
    }
  }

  /** Route a resolved outcome's `next`: a page id moves to that page
   *  (`event:pageChanged`), and a terminal closes the event.
   *  `return-to-map` lands on `map` with no event, so `Game` mounts the map;
   *  `start-encounter` opens the named fight, with its reward refs in place
   *  of the encounter's own when it gives them. */
  private resolveEventNext(next: EventNext): void {
    if (typeof next === 'string') {
      this.activeEvent = { eventId: this.activeEvent!.eventId, pageId: next };
      this.run.bus.emit('event:pageChanged', { eventId: this.activeEvent.eventId, pageId: next });
      return;
    }
    this.activeEvent = null;
    if (next.kind === 'return-to-map') {
      this.run.phase = 'map';
      return;
    }
    this.run.startFight({
      encounterId: next.encounterId,
      rewardOverride: next.rewardOverride ?? null,
    });
  }

  /** One condition against the run as it stands. `flagSet` is a flag set
   *  and not `false`; `flagIs` is strict equality. */
  private evaluateEventCondition(cond: EventCondition): boolean {
    switch (cond.kind) {
      case 'bitsAtLeast':
        return this.run.bits >= cond.amount;
      case 'poolHealthAtLeast':
        return this.run.playerHealth >= cond.amount;
      case 'poolHealthAtMost':
        return this.run.playerHealth <= cond.amount;
      case 'hasDaemon':
        return this.run.daemons.some((d) => d.id === cond.daemonId);
      case 'hasPacket':
        return this.run.cache.includes(cond.packetId);
      case 'cacheHasRoom':
        return this.run.cacheHasRoom;
      case 'rosterSizeAtLeast':
        return this.run.team.length >= cond.count;
      case 'rosterSizeAtMost':
        return this.run.team.length <= cond.count;
      case 'characterIs':
        return this.run.character.id === cond.characterId;
      case 'flagSet':
        return this.eventFlags[cond.flag] !== undefined && this.eventFlags[cond.flag] !== false;
      case 'flagIs':
        return this.eventFlags[cond.flag] === cond.value;
      case 'not':
        // The one combinator; it nests as deep as an author writes it.
        return !this.evaluateEventCondition(cond.condition);
    }
  }

  /** The catalog's definition of an event, by id. */
  private defOf(eventId: string): EventDef | undefined {
    return this.eventCatalog.find((e) => e.id === eventId);
  }

  /** The active event's current page, `null` outside the `event` phase. The
   *  event screen reads it, and the fuzz bot's arbitrated strategy. */
  currentEventPage(): EventPage | null {
    if (this.activeEvent === null) return null;
    return this.defOf(this.activeEvent.eventId)?.pages[this.activeEvent.pageId] ?? null;
  }

  /** Every page of the active event, in authored order, `[]` outside the
   *  phase. For layout only: the event screen sizes its text and choice
   *  slots to the tallest page, so a page turn moves nothing. The objects
   *  are the catalog's own, so the screen finds `currentEventPage` among
   *  them by identity. */
  activeEventPages(): readonly EventPage[] {
    if (this.activeEvent === null) return [];
    const def = this.defOf(this.activeEvent.eventId);
    return def === undefined ? [] : Object.values(def.pages);
  }

  /** The active event's name, `null` outside the phase, for the event
   *  screen's heading, so the catalog itself stays private. */
  get activeEventName(): string | null {
    if (this.activeEvent === null) return null;
    return this.defOf(this.activeEvent.eventId)?.name ?? this.activeEvent.eventId;
  }

  /** Whether the active page's choice at `index` can be taken now. The
   *  event screen shows one that cannot, disabled, with its requirement, so
   *  the player can plan. */
  eventChoiceEnabled(index: number): boolean {
    const choice = this.currentEventPage()?.choices[index];
    if (choice === undefined) return false;
    return choice.condition === undefined || this.evaluateEventCondition(choice.condition);
  }

  /** The indices of the active page's choices that can be taken now, the
   *  fuzz bots' legal moves. Never empty on a live page, since every page
   *  has an unconditioned choice (`assertEventPagesTerminate`). */
  enabledEventChoices(): number[] {
    const page = this.currentEventPage();
    if (page === null) return [];
    return page.choices.map((_, i) => i).filter((i) => this.eventChoiceEnabled(i));
  }

  /** One chain flag, `undefined` when never set. */
  eventFlag(flag: string): EventFlagValue | undefined {
    return this.eventFlags[flag];
  }

  /** The chance an event node's entry becomes a fight, through the run-stat
   *  fold, where a daemon's `modifier` rule on `eventCombatChance` bends it;
   *  read it here, never raw. The fold floors it at 0 and a multiplier can
   *  take it past 1, so this caps it at 1. */
  effectiveEventCombatChance(): number {
    return Math.min(1, this.run.effectiveRunStats().eventCombatChance);
  }
}

/** One cumulative-weight draw over `items`: exactly one `next()`, a list
 *  of one included, and the last item if rounding runs past the sum. The
 *  event's pick and a choice's outcome both use it. `sectorWalk`'s
 *  `pickWeighted` draws nothing for a list of one (gotcha #111), hence the
 *  name. */
function pickWeightedOneDraw<T>(items: readonly T[], weightOf: (item: T) => number, rng: RNG): T {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);
  const draw = rng.next() * total;
  let acc = 0;
  for (const item of items) {
    acc += weightOf(item);
    if (draw < acc) return item;
  }
  return items[items.length - 1]!;
}
