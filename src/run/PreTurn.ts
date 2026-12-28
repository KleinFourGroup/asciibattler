/**
 * What the player may do with a turn before it is fought: the grants it
 * opened with (redraws and empowers) and which one is up, a pass, and the
 * packets, which fire at the map too, with the battle rules they have
 * injected. Each command here checks everything before it changes anything,
 * and each change is told to the screen with the pre-turn state derived
 * again. `Run` makes one, at construction and on a load, and saves it.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import type { UnitTemplate } from '../sim/Unit';
import type { BattleRule } from '../sim/battleRules';
import { redrawRejection } from './redraw';
import { empowerRejection, empowerEffect, type EmpowerStackView } from './empower';
import {
  disabledTurnGrants,
  daemonEmpowerHook,
  activeGrantIndex,
  grantViews,
  type TurnGrant,
  type TurnGrants,
  type TurnGrantView,
} from './daemon';
import { cloneEffect } from '../sim/statusEffects';
import { isIndex } from './Command';
import type { Deck } from './Deck';
import type { Roster } from './Roster';
import type { Holdings } from './Holdings';
import { DECK } from '../config/deck';
import { packetById, PACKETS, type UseContext } from '../config/packets';
import type { RunPhase, InjectedRule, RunSnapshot } from './RunSnapshot';
import type { Uses } from '../core/Uses';

/** A copy of one battle rule, so the injected-rule stores and their saved
 *  images never share an object with the packet catalog or each other. The
 *  rules are flat data, never mutated once made. */
function cloneBattleRule(rule: BattleRule): BattleRule {
  const copy: BattleRule = { on: rule.on, effect: { ...rule.effect } };
  if (rule.chance !== undefined) copy.chance = rule.chance;
  if (rule.filter !== undefined) copy.filter = { ...rule.filter };
  return copy;
}

export function cloneInjectedRule(entry: InjectedRule): InjectedRule {
  return { rule: cloneBattleRule(entry.rule), sourceId: entry.sourceId };
}

/** What the pre-turn gate needs from the run. `Run.preTurnHost` answers it. */
export interface PreTurnHost {
  readonly bus: EventBus<GameEvents>;
  /** Read alone: no command here leaves the phase it came in. */
  readonly phase: RunPhase;
  /** The most the turn can cost the pool, which moves with the hand. */
  previewPoolAtRisk(): number;
  /** The cache the packets fire from, and the pool a heal goes to. */
  readonly holdings: Uses<
    Holdings,
    'cache' | 'daemons' | 'playerHealth' | 'handleDiscardPacket' | 'executeInstantOps'
  >;
  readonly deck: Uses<Deck, 'hand' | 'drawPile' | 'discardPile' | 'swap' | 'drawOne' | 'discard'>;
  readonly roster: Uses<
    Roster,
    'team' | 'encounterEffects' | 'addEncounterEffect' | 'addPendingEffect'
  >;
}

export class PreTurn {
  /** The current turn's grant queue, resolved from the daemons' grant hooks
   *  at each turn's start (`startNextTurn`, where a chance hook flips its
   *  coin), in walk order; a packet's grant goes in at the cursor
   *  (`handleUsePacket`). Each entry carries its own `used` and `passed` and
   *  changes in place as commands land, so a save copies them. The cursor
   *  (the active grant) is derived (`activeGrantIndex`), never stored. */
  turnGrants: TurnGrants = disabledTurnGrants();
  /** The finality toggle: `RunConfig.passIsFinal`, else
   *  `config/deck.json`'s `grantQueue`. On, grants fire strictly in order
   *  (only the active one, and `passGrant` finalizes it); off, any pending
   *  grant fires and `passGrant` does nothing. */
  private readonly passIsFinal: boolean;
  /**
   * Packet-injected battle rules, in fire order: where the `injectRule` op
   * lands. `encounter`-duration rules last through the encounter's end and
   * are dropped at the next encounter's start; `run`-duration rules last the
   * run. Each turn's `battleRules` takes the daemons' rules, then the
   * run-duration ones, then the encounter-duration ones, each in its own
   * order, so the evaluation order is fixed.
   */
  injectedEncounterRules: InjectedRule[] = [];
  injectedRunRules: InjectedRule[] = [];

  /** A new run has no grants and no injected rules; `saved` is a load's
   *  snapshot. */
  constructor(
    private readonly run: PreTurnHost,
    passIsFinal: boolean,
    saved?: Pick<RunSnapshot, 'turnGrants' | 'injectedEncounterRules' | 'injectedRunRules'>,
  ) {
    this.passIsFinal = passIsFinal;
    if (saved === undefined) return;
    // The turn's resolved grants restore as they are, so a save at the gate
    // keeps Mercury's flip; a copy of each, which the live run changes in
    // place.
    this.turnGrants = saved.turnGrants.map((g) => ({ ...g }));
    // Copied as `Run.toJSON` copies them. The rules are plain data, their
    // status ids checked at battle setup (`World.installBattleRules`), never
    // during a tick.
    this.injectedEncounterRules = saved.injectedEncounterRules.map(cloneInjectedRule);
    this.injectedRunRules = saved.injectedRunRules.map(cloneInjectedRule);
  }

  // ── the grants ────────────────────────────────────────────────────────────────

  /**
   * The grant queue as the payloads, the fuzz and the screens read it: one
   * view per entry, whose index is the one a command names, with the budget
   * left and `active` on the first pending grant. Derived at each call.
   */
  grantViews(): TurnGrantView[] {
    // A source may be a packet (Reroute puts in its own grant), so the name
    // falls through to the packet catalog.
    return grantViews(
      this.turnGrants,
      (sourceId) =>
        this.run.holdings.daemons.find((d) => d.id === sourceId)?.name ??
        packetById(sourceId)?.name ??
        sourceId,
    );
  }

  /**
   * The grant a redraw or an empower names, or null when it may not be
   * used: the entry exists, its kind is the command's, it is not passed,
   * and with `passIsFinal` on it is the active grant. With it off any grant
   * not passed may be used, in any order. The budget is the validators'
   * check (`redrawRejection`, `empowerRejection`).
   */
  private targetableGrant(grantIndex: number, kind: TurnGrant['effect']['kind']): TurnGrant | null {
    const grant = this.turnGrants[grantIndex];
    if (grant === undefined || grant.effect.kind !== kind) return null;
    if (grant.passed) return null;
    if (this.passIsFinal && grantIndex !== activeGrantIndex(this.turnGrants)) return null;
    return grant;
  }

  /**
   * Redraw chosen hand cards at the pre-turn gate (the `redrawCards`
   * command): the deck swaps them for new ones (`Deck.swap`), spending one
   * use of the redraw grant `grantIndex` names (`targetableGrant`). A
   * refusal is a no-op that spends nothing (`Command.ts`).
   *
   * A unit redrawn away takes no deployment and no fatigue, with no code
   * here: `beginTurn` records only the hand it fields, and runs after this.
   */
  handleRedrawCards(handIndices: readonly number[], grantIndex: number): void {
    if (this.run.phase !== 'turn-intro') return;
    const grant = this.targetableGrant(grantIndex, 'redraw');
    if (grant === null || grant.effect.kind !== 'redraw') return;
    const rejection = redrawRejection(handIndices, this.run.deck.hand.length, {
      used: grant.used,
      budget: grant.effect.budget,
      maxCards: grant.effect.maxCards,
    });
    if (rejection !== null) return;
    this.run.deck.swap(handIndices);
    grant.used += 1;
    this.emitHandChanged();
  }

  /**
   * Empower one hand card at the pre-turn gate (the `empowerUnit` command),
   * spending one use of the empower grant `grantIndex` names
   * (`targetableGrant`): its roster slot gains the grant's buff in the
   * encounter's store, so the buff lasts the encounter, put on the unit at
   * each turn's deploy, this turn's included, since `beginTurn` runs after
   * the gate. The store merges by key per the buff's policy: at the shipped
   * `merge: "add"`, empowering the unit again on a later turn stacks. The
   * buff is on the slot, not the fielded copy, so it outlasts the card
   * being redrawn away or left out of a later hand. A refusal is a no-op
   * that spends nothing (`Command.ts`).
   */
  handleEmpowerUnit(handIndex: number, grantIndex: number): void {
    if (this.run.phase !== 'turn-intro') return;
    const grant = this.targetableGrant(grantIndex, 'empower');
    if (grant === null || grant.effect.kind !== 'empower') return;
    const rejection = empowerRejection(handIndex, this.run.deck.hand.length, {
      used: grant.used,
      budget: grant.effect.budget,
    });
    if (rejection !== null) return;
    this.run.roster.addEncounterEffect(
      this.run.deck.hand[handIndex]!,
      empowerEffect(grant.effect.buff),
    );
    grant.used += 1;
    this.run.bus.emit('turn:unitEmpowered', {
      handIndex,
      grants: this.grantViews(),
      empowerStacks: this.empowerStacks(),
    });
  }

  /**
   * Close the active grant unspent (the `passGrant` command, the pre-turn
   * strip's Pass). Only under `passIsFinal`: with it off a pass is the
   * screen's navigation, and marking the grant would make it final by the
   * back door. Starting the fight needs no pass of the rest: the queue is
   * built anew each turn, so a grant left unspent lapses.
   */
  handlePassGrant(): void {
    if (this.run.phase !== 'turn-intro') return;
    if (!this.passIsFinal) return;
    const cursor = activeGrantIndex(this.turnGrants);
    if (cursor === null) return;
    this.turnGrants[cursor]!.passed = true;
    this.run.bus.emit('turn:grantPassed', { grants: this.grantViews() });
  }

  // ── the packets ───────────────────────────────────────────────────────────────

  /**
   * Fire one held packet (the `usePacket` command).
   *
   * - The context comes from the phase: `turn-intro` is `preTurn`, `map` is
   *   `outOfBattle`, and any other phase refuses. The packet's `usableIn`
   *   must hold it; which contexts each op allows is checked at parse
   *   (`PACKET_OP_CONTEXTS`).
   * - Every check runs before anything changes, so a refusal is a no-op that
   *   spends nothing (`Command.ts`).
   * - The effect runs, then the slot is spent, with no undo, so packets take
   *   effect in the order they are fired.
   */
  handleUsePacket(cacheIndex: number, handIndex?: number, rosterIndex?: number): void {
    const context: UseContext | null =
      this.run.phase === 'turn-intro' ? 'preTurn' : this.run.phase === 'map' ? 'outOfBattle' : null;
    if (context === null) return;
    if (!isIndex(cacheIndex, this.run.holdings.cache.length)) return;
    // Every write to the cache checks the id against the catalog, as a load
    // does, so a miss here cannot happen; it is guarded anyway.
    const packet = packetById(this.run.holdings.cache[cacheIndex]!);
    if (packet === undefined) return;
    if (!packet.usableIn.includes(context)) return;
    // The unit target, before anything changes: before a turn a hand
    // position (as a redraw or an empower names a card), at the map a roster
    // slot. A packet with no target ignores both.
    let targetSlot: number | null = null;
    // A hand op needs the position as well as the slot, since a discard
    // splices the hand. Set only for a unit target before a turn.
    let targetHandIndex: number | null = null;
    if (packet.target === 'unit') {
      if (context === 'preTurn') {
        if (!isIndex(handIndex, this.run.deck.hand.length)) return;
        targetSlot = this.run.deck.hand[handIndex]!;
        targetHandIndex = handIndex;
      } else {
        if (!isIndex(rosterIndex, this.run.roster.team.length)) return;
        targetSlot = rosterIndex;
      }
    }
    const effect = packet.effect;
    // Discarding the hand's last card would field an empty team, a loss
    // that looks like a misclick, so it is refused as a bad target is.
    if (effect.op === 'discardCards' && this.run.deck.hand.length <= 1) return;
    // A draw at a full hand could deal nothing, so it is refused rather than
    // spent. A draw that reaches the cap partway still deals what fits.
    if (effect.op === 'drawCards' && this.run.deck.hand.length >= DECK.maxHandSize) return;
    let handChanged = false;
    switch (effect.op) {
      case 'applyBuff':
        // The empower's builder (`empowerEffect`). Before a turn the buff
        // goes on the encounter's store; at the map it waits in the pending
        // store until the next encounter starts. Both merge by key, so a
        // second fire on one unit stacks as a second empower does.
        if (context === 'preTurn') {
          this.run.roster.addEncounterEffect(targetSlot!, empowerEffect(effect.buff));
        } else {
          this.run.roster.addPendingEffect(targetSlot!, empowerEffect(effect.buff));
        }
        break;
      case 'grantRedraws': {
        // Put in at the cursor, or at the end of a spent queue, so under
        // strict finality the packet's redraw is the active grant at once
        // and the grant it displaced comes next. Its source id is the
        // packet's (`grantViews` names a source from either catalog).
        const entry: TurnGrant = {
          daemonId: packet.id,
          effect: {
            kind: 'redraw',
            budget: effect.redrawsPerTurn,
            maxCards: effect.maxCardsPerTurn,
          },
          used: 0,
          passed: false,
        };
        const cursor = activeGrantIndex(this.turnGrants);
        this.turnGrants.splice(cursor ?? this.turnGrants.length, 0, entry);
        break;
      }
      case 'injectRule':
        // A copy, so the saved store shares nothing with the catalog. The
        // entry keeps its packet's id, which labels a bits tally the rule
        // earns (`AfterFight.rollSpoils`).
        (effect.duration === 'run' ? this.injectedRunRules : this.injectedEncounterRules).push({
          rule: cloneBattleRule(effect.rule),
          sourceId: packet.id,
        });
        break;
      case 'healPool':
        this.run.holdings.executeInstantOps([effect]);
        break;
      case 'drawCards':
        // This turn's draw: the cards join the hand, and the `drawAmount`
        // fold, and with it the wave's basis, is untouched (`runStats.ts`).
        // It stops at the cap or when the deck is dealt out, and the packet
        // is spent either way, as a heal at a full pool is.
        for (let i = 0; i < effect.count; i++) {
          if (this.run.deck.hand.length >= DECK.maxHandSize) break;
          if (!this.run.deck.drawOne()) break;
        }
        handChanged = true;
        break;
      case 'discardCards':
        this.run.deck.discard(targetHandIndex!);
        handChanged = true;
        break;
    }
    // Spend the slot; `run:packetUsed` carries the pre-turn state derived
    // again.
    this.run.holdings.handleDiscardPacket(cacheIndex);
    this.run.bus.emit('run:packetUsed', {
      packetId: packet.id,
      context,
      playerHealth: this.run.holdings.playerHealth,
      grants: this.grantViews(),
      empowerStacks: this.empowerStacks(),
      // A packet that moved the pool moved the bound's cap. The preview
      // rolls the turn's wave, which exists only inside an encounter, so at
      // the map there is no bound: 0.
      poolAtRisk: this.run.phase === 'turn-intro' ? this.run.previewPoolAtRisk() : 0,
    });
    // The hand's emit goes last: the repaints above rebuild the pre-turn
    // card row without enter animations, and the screen plays its enter set
    // once, so the hand change that carries them must be the dispatch's
    // last rebuild.
    if (handChanged) this.emitHandChanged();
  }

  // ── what the screen is told ───────────────────────────────────────────────────

  /**
   * The one `turn:handRedrawn` emit, for every change to the hand before a
   * turn (a redraw, a packet's draw or discard): the hand, both piles, the
   * grants and the badges derived again, so the pre-turn screen swaps them
   * in place. The piles go again because cards moved between them, and the
   * badges because a refill may seat an empowered card and a discard moves
   * the positions.
   */
  private emitHandChanged(): void {
    this.run.bus.emit('turn:handRedrawn', {
      hand: this.run.deck.hand.map((idx) => this.run.roster.team[idx]!),
      drawPile: this.resolvePileForDisplay(this.run.deck.drawPile),
      discardPile: this.resolvePileForDisplay(this.run.deck.discardPile),
      grants: this.grantViews(),
      empowerStacks: this.empowerStacks(),
      // The risk bound moves with the hand. Every hand change happens at the
      // gate, where the preview has its wave; elsewhere 0.
      poolAtRisk: this.run.phase === 'turn-intro' ? this.run.previewPoolAtRisk() : 0,
    });
  }

  /**
   * The badge column, parallel to `hand`, whose shape `turn:starting`'s
   * doc gives. Derived at each call, so it stays right across redraws and
   * an empowered card drawn again. A daemon's buff key comes from its
   * authored empower hook, not the turn's resolution, so a turn whose coin
   * denied the grant still badges the stacks it has.
   */
  empowerStacks(): EmpowerStackView[][] {
    // Every owned empower daemon's key; each daemon authors its own.
    const buffKeys = new Set<string>();
    for (const d of this.run.holdings.daemons) {
      const hook = daemonEmpowerHook(d);
      if (hook !== undefined) buffKeys.add(hook.buff.key);
    }
    // A packet's `applyBuff` key badges too. The whole catalog's, which is
    // safe: a key the store does not hold adds nothing.
    for (const p of PACKETS) {
      if (p.effect.op === 'applyBuff') buffKeys.add(p.effect.buff.key);
    }
    // In store order, which is the order gained. Copies: the store merges in
    // place, so an entry shared with a payload someone keeps would drift.
    return this.run.deck.hand.map((idx) =>
      (this.run.roster.encounterEffects[idx] ?? [])
        .filter((effect) => buffKeys.has(effect.key))
        .map((effect) => {
          const { key, magnitude, mods } = cloneEffect(effect);
          return { key, magnitude, mods };
        }),
    );
  }

  /**
   * A deck pile's roster indices as templates for the pre-turn pile views,
   * in recruitment order (ascending index) rather than draw order, so a
   * view shows what the pile holds without revealing the next draw.
   */
  resolvePileForDisplay(pile: readonly number[]): UnitTemplate[] {
    return [...pile].sort((a, b) => a - b).map((idx) => this.run.roster.team[idx]!);
  }
}
