/**
 * What follows a fight, and what a rest gives: the rewards a turn or a won
 * encounter pays, the promotions its XP brings, the recruits offered after a
 * win, and the rest node. Each waits at a gate of its own for the player.
 * `Run` makes one, at construction and on a load, and saves it.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents, PromotionInfo } from '../core/events';
import type { RNG } from '../core/RNG';
import type { UnitTemplate } from '../sim/Unit';
import { avgTeamLevel, rollOffer, recruitLevelBonus, draftPoolsFor } from './Recruitment';
import type { CharacterConfig } from '../config/characters';
import { battleBitsDaemonIds } from './daemon';
import { isIndex } from './Command';
import type { PreTurn } from './PreTurn';
import type { Roster } from './Roster';
import type { RunMap } from './RunMap';
import type { Holdings } from './Holdings';
import { RECRUITMENT } from '../config/recruitment';
import { HEALTH } from '../config/health';
import { daemonById } from '../config/daemons';
import { packetById } from '../config/packets';
import { rewardTableById, type EncounterRewardRef } from '../config/rewards';
import { getCamp } from '../config/camps';
import { rollRewards, type RewardPortion } from './rewards';
import { LEVELING } from '../config/leveling';
import type { RunPhase, RunSnapshot } from './RunSnapshot';
import type { Uses } from '../core/Uses';

/** A copy of pinned reward refs, any of which can be the authored catalog's
 *  own object. */
export function copyRefs(refs: readonly EncounterRewardRef[] | null): EncounterRewardRef[] | null {
  if (refs === null) return null;
  return refs.map((ref) => ({ table: ref.table, trigger: { chance: ref.trigger.chance } }));
}

/** What the gates after a fight need from the run. `Run.afterFightHost`
 *  answers it. */
export interface AfterFightHost {
  readonly bus: EventBus<GameEvents>;
  /** Written here: a gate's own phase as it opens, `map` as the last one
   *  closes with no encounter on. */
  phase: RunPhase;
  /** A turn boundary's two streams, one for what drops and one for its bits,
   *  keyed by the sector, the node and the turn. */
  rewardRng(key: 'reward' | 'rewardBits'): RNG;
  /** The recruit offer's stream, keyed by the sector and the node. */
  offerRng(): RNG;
  /** Whether an encounter is on, so more turns or its end may follow. */
  readonly inEncounter: boolean;
  /** The next turn, or the encounter's end: where the last gate after a
   *  turn leads. */
  continueAfterTurn(): void;
  /** Whose draft pools and weights a recruit is drawn from. */
  readonly character: CharacterConfig;
  readonly map: Uses<RunMap, 'currentNodeId' | 'kindOf'>;
  readonly holdings: Uses<
    Holdings,
    | 'cache'
    | 'cacheHasRoom'
    | 'daemons'
    | 'ownedDaemonIds'
    | 'playerHealth'
    | 'effectiveOfferSize'
    | 'effectiveRarityWeights'
    | 'gainBits'
    | 'setPlayerHealth'
    | 'executeInstantOps'
    | 'addPacket'
    | 'handleDiscardPacket'
    | 'addDaemon'
  >;
  readonly roster: Uses<Roster, 'team' | 'appendRosterUnit' | 'bankXpAwards'>;
  /** The rules its packets injected, any of which may have earned bits. */
  readonly preTurn: Uses<PreTurn, 'injectedRunRules' | 'injectedEncounterRules'>;
}

export class AfterFight {
  /** A start-encounter outcome's reward refs (`RunSnapshot`): read at the
   *  won turn's boundary, cleared in `finishEncounter`. */
  pendingRewardOverride: readonly EncounterRewardRef[] | null = null;
  /** The recruit offer after a won encounter, cleared on a choice or a pass. */
  currentOffer: UnitTemplate[] | null = null;
  /**
   * The promotions waiting to be shown (`RunSnapshot`): set in
   * `handleTurnEnded` when `bankXpAwards` reports level-ups, or by a rest;
   * cleared by `handleDismissPromotion`, which re-enters the encounter loop
   * or, after a rest, returns to the map.
   */
  pendingPromotions: PromotionInfo[] | null = null;
  /**
   * The reward offer not yet resolved (`RunSnapshot`): built once, in
   * `rollSpoils`, at a turn that did not lose the run.
   * `continueFromTurnGate` holds the `reward` phase while it is set; each
   * accept or decline removes its portion, and resolving the last re-enters
   * the gate chain.
   */
  pendingRewards: RewardPortion[] | null = null;

  /**
   * `saved` is a load's snapshot. The pending offer's daemon and packet
   * portions are checked against the catalogs, and each pinned reward ref
   * against the tables, an unknown id rejecting rather than leave a reward
   * that cannot be taken. A unit portion's template passes through as the
   * roster's do; a `poolHealth` portion carries only its amount.
   */
  constructor(
    private readonly run: AfterFightHost,
    saved?: Pick<
      RunSnapshot,
      'pendingRewards' | 'pendingPromotions' | 'pendingRewardOverride' | 'currentOffer'
    >,
  ) {
    if (saved === undefined) return;
    this.currentOffer = saved.currentOffer ? saved.currentOffer.slice() : null;
    this.pendingPromotions = saved.pendingPromotions ? saved.pendingPromotions.slice() : null;
    for (const p of saved.pendingRewards ?? []) {
      if (p.kind === 'daemon' && daemonById(p.daemonId) === undefined) {
        throw new Error(
          `Run.fromJSON: pending reward references unknown daemon id '${p.daemonId}'`,
        );
      }
      if (p.kind === 'packet' && packetById(p.packetId) === undefined) {
        throw new Error(
          `Run.fromJSON: pending reward references unknown packet id '${p.packetId}'`,
        );
      }
    }
    this.pendingRewards = saved.pendingRewards ? saved.pendingRewards.map((p) => ({ ...p })) : null;
    for (const ref of saved.pendingRewardOverride ?? []) {
      if (rewardTableById(ref.table) === undefined) {
        throw new Error(
          `Run.fromJSON: pendingRewardOverride references unknown reward table '${ref.table}'`,
        );
      }
    }
    this.pendingRewardOverride = copyRefs(saved.pendingRewardOverride);
  }

  // ── the gates after a turn ────────────────────────────────────────────────────

  /**
   * Roll what the turn just fought pays, as one offer at the reward gate:
   * the bits the battle earned, each camp the player wiped, and a won
   * encounter's loot. Rolled at the boundary rather than at the gate, so the
   * state saved at the gate holds the offer. An empty offer is null, and the
   * gate chain skips the reward phase.
   */
  rollSpoils(turn: {
    /** The bits the battle earned (the World's tally). */
    readonly bits: number;
    readonly campKills: GameEvents['battle:ended']['campKills'];
    /** The won encounter's own rewards; null for a turn that wins none. */
    readonly won: readonly EncounterRewardRef[] | null;
  }): void {
    const portions: RewardPortion[] = [];
    // The tally is a reward portion the player may decline, so it puts the
    // reward gate between turns. It settles at the accept through
    // `gainBits`, so the `bitsGain` fold applies (Laverna stacks with
    // Moneta). It leads the offer, ahead of the rolled loot.
    if (turn.bits > 0) {
      // The earners are the daemons with battle-bits hooks (Dis Pater,
      // Laverna) and the injected `gainBits` rules' packets (no shipped
      // packet injects one), by id: two copies of a daemon are one earner.
      // With exactly one the portion names it; with more the tally cannot
      // be split, and it names none.
      const earners = new Set(battleBitsDaemonIds(this.run.holdings.daemons));
      const { injectedRunRules, injectedEncounterRules } = this.run.preTurn;
      for (const entry of [...injectedRunRules, ...injectedEncounterRules]) {
        if (entry.rule.effect.op === 'gainBits') earners.add(entry.sourceId);
      }
      portions.push(
        earners.size === 1
          ? { kind: 'bits', base: turn.bits, source: [...earners][0]! }
          : { kind: 'bits', base: turn.bits },
      );
    }
    // A camp's loot: each camp the player wiped this turn pays its rewards
    // whoever won the battle, since withholding it would punish twice the
    // detour that lost the fight. A camp the enemy killed pays nothing,
    // which is the player's loss. Camp loot comes after the tally and
    // before the win's roll. One turn's boundary is one occurrence of the
    // two reward streams, which the camps and the win share.
    const rewardRng = this.run.rewardRng('reward');
    const rewardBitsRng = this.run.rewardRng('rewardBits');
    // One turn's camps and its win are one offer on the screen, so what one
    // of them pays is left out of the next one's roll, as an owned daemon is.
    const ownedOrOffered = (): ReadonlySet<string> =>
      new Set([
        ...this.run.holdings.ownedDaemonIds(),
        ...portions.flatMap((p) => (p.kind === 'daemon' ? [p.daemonId] : [])),
      ]);
    const squadLevel = Math.round(avgTeamLevel(this.run.roster.team));
    const roll = (refs: readonly EncounterRewardRef[]): RewardPortion[] =>
      rollRewards(refs, rewardTableById, ownedOrOffered(), rewardRng, rewardBitsRng, squadLevel);
    for (const kill of turn.campKills ?? []) {
      if (kill.killedBy !== 'player') continue;
      const refs = getCamp(kill.defId)?.rewards;
      if (refs === undefined || refs.length === 0) continue;
      portions.push(...roll(refs).map((portion) => ({ ...portion, camp: kill.defId })));
    }
    // An event's `start-encounter` can name the fight's loot: its refs
    // replace the encounter's, each with its own trigger, as a catalog
    // encounter's are. Cleared as the encounter ends, so it applies only to
    // the fight the event opened.
    if (turn.won !== null) portions.push(...roll(this.pendingRewardOverride ?? turn.won));
    this.pendingRewards = portions.length > 0 ? portions : null;
  }

  /**
   * The gate chain after a turn, in order: the reward (the loot while the
   * win is fresh), the promotion, then `continueAfterTurn` (the next turn,
   * or the encounter's end). Any boundary the encounter does not lose can
   * offer a reward (a tally, a camp's loot), so the reward gate can stand
   * between two turns. The reward's last resolution re-enters here and the
   * promotion's dismissal goes on to `continueAfterTurn`, so the order holds
   * on both paths and whichever gate a load lands on.
   */
  continueFromTurnGate(): void {
    if (this.pendingRewards !== null) {
      this.run.phase = 'reward';
      this.run.bus.emit('reward:offered', { rewards: this.pendingRewards.slice() });
      return;
    }
    if (this.pendingPromotions !== null) {
      this.run.phase = 'promotion';
      this.run.bus.emit('promotion:pending', { promotions: this.pendingPromotions });
      return;
    }
    this.run.continueAfterTurn();
  }

  /** Dismiss the promotion screen (the `dismissPromotion` command): inside
   *  an encounter go on with the gate chain, after a rest return to the
   *  map. A no-op out of phase (`Command.ts`). */
  handleDismissPromotion(): void {
    if (this.run.phase !== 'promotion') return;
    this.pendingPromotions = null;
    // A battle's promotion comes at a turn's boundary, with the encounter
    // still on, which a rest never is.
    if (this.run.inEncounter) {
      this.run.continueAfterTurn();
      return;
    }
    // Only a rest promotes outside an encounter.
    if (this.run.map.kindOf(this.run.map.currentNodeId) !== 'rest') {
      throw new Error(
        'AfterFight.handleDismissPromotion: a promotion outside an encounter, on a node that is not a rest',
      );
    }
    this.run.phase = 'map';
  }

  // ── the rewards ───────────────────────────────────────────────────────────────

  /**
   * Accept one pending reward portion (an index into `pendingRewards`).
   * Bits settle through `gainBits` at the accept, so a daemon taken earlier
   * in the same offer counts. A daemon joins at once, so the won
   * encounter's `encounterEnd` hooks, which run later in `finishEncounter`,
   * include it: the loot works for the fight it dropped from. Out of phase
   * or a bad index is a no-op (`Command.ts`). The last portion's resolution
   * re-enters the gate chain.
   *
   * A packet portion with room in the cache is taken, `swapCacheIndex`
   * ignored. With the cache full it is taken only by naming a held slot to
   * discard first, and anything else is a no-op that leaves the offer
   * whole, so the check comes before the splice. The discard goes through
   * `handleDiscardPacket`, so a swap emits `run:cacheChanged` twice, which
   * the payload makes harmless.
   */
  handleAcceptReward(index: number, swapCacheIndex?: number): void {
    if (this.run.phase !== 'reward' || this.pendingRewards === null) return;
    const peeked = this.pendingRewards[index];
    if (peeked === undefined) return;
    if (peeked.kind === 'packet' && !this.run.holdings.cacheHasRoom) {
      if (!isIndex(swapCacheIndex, this.run.holdings.cache.length)) return;
      this.run.holdings.handleDiscardPacket(swapCacheIndex);
    }
    const portion = this.takePendingReward(index);
    if (portion === null) return; // cannot happen after the peek; guarded anyway
    if (portion.kind === 'bits') {
      this.run.holdings.gainBits(portion.base);
    } else if (portion.kind === 'daemon') {
      const daemon = daemonById(portion.daemonId);
      if (daemon === undefined) {
        // The reward tables' daemon ids are checked at load, so a miss is
        // corruption, and throws rather than lose the reward.
        throw new Error(`AfterFight.handleAcceptReward: unknown daemon id '${portion.daemonId}'`);
      }
      this.run.holdings.addDaemon(daemon);
    } else if (portion.kind === 'unit') {
      // The template was rolled with the offer, as a port's is.
      this.run.roster.appendRosterUnit(portion.template);
    } else if (portion.kind === 'poolHealth') {
      // The instant ops cap the heal at the maximum.
      this.run.holdings.executeInstantOps([{ op: 'healPool', amount: portion.amount }]);
    } else {
      // `addPacket` throws on an unknown id.
      this.run.holdings.addPacket(portion.packetId);
    }
    this.afterRewardResolved();
  }

  /** Decline one pending reward portion; each portion is declined or taken
   *  alone. The same no-op checks as the accept. */
  handleDeclineReward(index: number): void {
    if (this.takePendingReward(index) === null) return;
    this.afterRewardResolved();
  }

  /** Take portion `index` out of the pending offer, or null for a stray
   *  command (out of phase, no offer, a bad index). */
  private takePendingReward(index: number): RewardPortion | null {
    if (this.run.phase !== 'reward' || this.pendingRewards === null) return null;
    const portion = this.pendingRewards[index];
    if (portion === undefined) return null;
    this.pendingRewards.splice(index, 1);
    return portion;
  }

  /** After a portion resolves: wait for the rest, or with the offer empty
   *  clear it and re-enter the gate chain (the promotion, then the next
   *  turn or the encounter's end). */
  private afterRewardResolved(): void {
    if (this.pendingRewards !== null && this.pendingRewards.length > 0) return;
    this.pendingRewards = null;
    this.continueFromTurnGate();
  }

  // ── the recruits ──────────────────────────────────────────────────────────────

  /**
   * Offer the recruits a won battle brings. A recruit's level follows the
   * team, not the hop, so a draft stays useful to a leveled roster: the
   * team's rounded mean level, plus a geometric bonus drawn for each card on
   * its own, so a lucky offer shows one standout rather than lifting every
   * card; each capped at the level cap. The pools and weights are the
   * character's, the slot count and the tier weights the folds'.
   */
  offerRecruits(): void {
    this.run.phase = 'recruit';
    const baseLevel = Math.round(avgTeamLevel(this.run.roster.team));
    this.currentOffer = rollOffer(
      this.run.offerRng(),
      this.run.holdings.effectiveOfferSize,
      (cardRng) =>
        Math.min(
          LEVELING.levelCap,
          baseLevel + recruitLevelBonus(cardRng, RECRUITMENT.recruitBonusChance),
        ),
      draftPoolsFor(this.run.character.blacklist),
      this.run.character.weightOverrides,
      this.run.holdings.effectiveRarityWeights(),
    );
    this.run.bus.emit('recruit:offered', { units: this.currentOffer });
  }

  handleChooseRecruit(unitTemplate: UnitTemplate): void {
    if (this.run.phase !== 'recruit') return;
    // Only a card of the offer joins; anything else is a no-op
    // (`Command.ts`). Compared by value: a journal's replay and a resumed
    // screen send copies of the offer's templates, not the objects.
    const chosen = JSON.stringify(unitTemplate);
    if (!(this.currentOffer ?? []).some((t) => JSON.stringify(t) === chosen)) return;
    this.run.roster.appendRosterUnit(unitTemplate);
    this.currentOffer = null;
    this.run.phase = 'map';
  }

  /** Decline the offer: drop it and return to the map, the roster
   *  untouched. */
  handlePassRecruit(): void {
    if (this.run.phase !== 'recruit') return;
    this.currentOffer = null;
    this.run.phase = 'map';
  }

  // ── a rest ────────────────────────────────────────────────────────────────────

  /**
   * Take one option at the rest gate. A rest has one, index 0, the rest
   * itself (`resolveRest`). Out of phase or any other index is a no-op
   * (`Command.ts`).
   */
  handleChooseRestOption(optionIndex: number): void {
    if (this.run.phase !== 'rest') return;
    if (optionIndex !== 0) return;
    this.resolveRest();
  }

  /** The pool after a rest: healed by `restHealFraction` of its max, capped
   *  at the max. `resolveRest` sets it and `restPreview` reports it. */
  private restedPool(): number {
    return Math.min(
      HEALTH.playerHealthMax,
      this.run.holdings.playerHealth + HEALTH.restHealFraction * HEALTH.playerHealthMax,
    );
  }

  /** What taking the rest would do now, for the rest page's effect line:
   *  how far the pool would rise (0 at a full pool) and the XP each unit
   *  banks. Null outside the `rest` phase. */
  restPreview(): { readonly heal: number; readonly xp: number } | null {
    if (this.run.phase !== 'rest') return null;
    return { heal: this.restedPool() - this.run.holdings.playerHealth, xp: LEVELING.restXp };
  }

  /**
   * Take the rest: heal the pool (`restedPool`), then give every roster
   * slot a flat `LEVELING.restXp` award through `bankXpAwards`, the path a
   * battle's XP takes (it reads only `rosterIndex` and `xpGained`), so a
   * rest can level units with no leveling path of its own. A rest offers no
   * recruit: with a promotion it pauses on `promotion`, whose dismissal
   * returns to the map, and otherwise it goes straight to `map`.
   */
  private resolveRest(): void {
    // The heal comes first and always, so a rest that levels a unit heals
    // too.
    this.run.holdings.setPlayerHealth(this.restedPool(), 'rest');
    const awards = this.run.roster.team.map((_, i) => ({
      unitId: i,
      rosterIndex: i,
      damageDealt: 0,
      xpGained: LEVELING.restXp,
    }));
    const promotions = this.run.roster.bankXpAwards(awards);
    if (promotions.length > 0) {
      this.run.phase = 'promotion';
      this.pendingPromotions = promotions;
      this.run.bus.emit('promotion:pending', { promotions });
    } else {
      this.run.phase = 'map';
    }
  }
}
