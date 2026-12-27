/**
 * What the player holds for the whole run: the bits, the pool, the packet
 * cache and the daemons, with the run stats folded from the daemons. Every
 * change to one goes through a method here, which keeps its bounds and tells
 * the screens. `Run` makes one, at construction and on a load, and saves it.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents, PoolChangeReason } from '../core/events';
import type { UnitRarity } from '../config/units';
import { foldRunStats, RUN_STAT_BASES, type RunStatKey, type RunStatModifier } from './runStats';
import { isIndex } from './Command';
import { RECRUITMENT } from '../config/recruitment';
import { HEALTH } from '../config/health';
import { DECK } from '../config/deck';
import type { DifficultyMultipliers } from '../config/difficulty';
import { daemonById, type DaemonConfig } from '../config/daemons';
import { packetById } from '../config/packets';
import type { RunSnapshot } from './RunSnapshot';
import type { InstantOp } from './daemon';

/** What the holdings need from the run. `Run.holdingsHost` answers it. */
export interface HoldingsHost {
  readonly bus: EventBus<GameEvents>;
  /** Its `bits` scales every earn (`effectiveBits`). */
  readonly difficultyMultipliers: Pick<DifficultyMultipliers, 'bits'>;
}

/** What a run holds, as it starts or as a save has it. */
interface Held {
  readonly bits: number;
  readonly playerHealth: number;
  readonly cache: string[];
  readonly daemons: DaemonConfig[];
}

/** A save's holdings. Each daemon and packet id is checked against the
 *  catalogs, and an unknown one (a retired entry, a bespoke daemon) rejects
 *  rather than drop silently. */
export function savedHoldings(
  saved: Pick<RunSnapshot, 'bits' | 'playerHealth' | 'cache' | 'daemonIds'>,
): Held {
  return {
    daemons: saved.daemonIds.map((id) => {
      const daemon = daemonById(id);
      if (daemon === undefined) {
        throw new Error(`Run.fromJSON: unknown daemon id '${id}' (not in the catalog)`);
      }
      return daemon;
    }),
    bits: saved.bits,
    // A cache over its size is legal; the overflow derives again.
    cache: saved.cache.map((id) => {
      if (packetById(id) === undefined) {
        throw new Error(`Run.fromJSON: unknown packet id '${id}' (not in the catalog)`);
      }
      return id;
    }),
    playerHealth: saved.playerHealth,
  };
}

export class Holdings {
  /** The owned daemons in the order gained: the starting one first (the
   *  character's, or `RunConfig.daemon`'s, or none), then any a reward, a
   *  port or an event adds (`addDaemon`), with no cap. The pre-turn grants
   *  come from these and from a packet's `grantRedraws`. Saved by id. */
  readonly daemons: DaemonConfig[];
  /**
   * The run's bits, an integer floored at 0, changed only through `addBits`,
   * which clamps and emits `run:bitsChanged`. Earnings go through `gainBits`,
   * which applies the folded `bitsGain` stat and the bits multiplier; spending
   * through `spendBits`. Starts at `RunConfig.startingBits`, else
   * `config/difficulty.json`'s.
   */
  bits: number;
  /**
   * The cache: owned packet ids in the order gained, resolved from the
   * catalog as read. Its capacity is not stored but folded from the
   * `cacheSize` stat when read (`effectiveCacheSize`), so a daemon that
   * changes it applies at once. The list may hold more than that capacity
   * when a daemon shrinks it under what it holds; the overflow
   * (`cacheOverflow`) stands until the forced discards resolve it. Changed by
   * `addPacket` and `handleDiscardPacket` (a sale, a use and an event's
   * removal go through it), each emitting `run:cacheChanged`, and at
   * construction by a granted packet.
   */
  cache: string[];
  /**
   * The player's pool, kept for the whole run and never refilled between
   * encounters except by a heal (a rest, the sector seam's floor, a heal op).
   * At 0 or below the run is lost. Starts at, and is capped by,
   * `HEALTH.playerHealthMax`. Each turn charges it by the chip rule
   * (`chipRule.ts`).
   */
  playerHealth: number;

  /** `drawAmountAdd` is the forced-draw dial (`RunConfig.drawAmountAdd`),
   *  folded into `effectiveRunStats` as one more `drawAmount` add; 0 adds no
   *  modifier, so the fold's no-modifier path holds. */
  constructor(
    private readonly run: HoldingsHost,
    private readonly drawAmountAdd: number,
    held: Held,
  ) {
    this.daemons = held.daemons;
    this.cache = held.cache;
    this.playerHealth = held.playerHealth;
    // The floor at 0 is kept, not trusted: neither a config nor a
    // hand-edited save starts a run below it.
    this.bits = Math.max(0, held.bits);
  }

  // ── the bits ──────────────────────────────────────────────────────────────────

  /**
   * The bits an earn of `base` grants: `base` times the folded `bitsGain`
   * and the run's `bits` difficulty multiplier, rounded once. The multiplier
   * sits inside the settle, so every earn scales alike. Public because the
   * reward screen prices its bits rows with it, so what it shows is what the
   * settle grants, and a bits daemon taken from the offer reprices the rows
   * left.
   */
  effectiveBits(base: number): number {
    return Math.round(
      base * this.effectiveRunStats().bitsGain * this.run.difficultyMultipliers.bits,
    );
  }

  /**
   * Earn bits: `effectiveBits`, then `addBits`. Every earn comes through
   * here (a daemon's instant op, an event's `gainBits`, a reward's bits
   * portion, which is how a battle's tally lands), so a `bitsGain` daemon
   * applies to all of them. A port sale's proceeds are a refund and take the
   * raw `addBits`: through this fold, a `bitsGain` above `1 / sellFraction`
   * would make every buy and sale a profit.
   */
  gainBits(base: number): void {
    this.addBits(this.effectiveBits(base));
  }

  /**
   * Spend bits: the port's buys, the unit removal and an event's bits loss
   * come through here. The affordability check is here, not at the call
   * sites, because `addBits` floors at 0, so a raw negative delta would
   * under-charge a short balance. Returns whether the spend happened; a
   * spend the balance cannot cover changes nothing and emits nothing. No
   * fold applies: a price is what it says, and `bitsGain` scales earns only.
   */
  spendBits(amount: number): boolean {
    if (!Number.isInteger(amount) || amount < 0) {
      throw new Error(`spendBits: amount must be a nonnegative integer (got ${amount})`);
    }
    if (amount > this.bits) return false;
    this.addBits(-amount);
    return true;
  }

  /**
   * Every change to `bits` after construction and load: floors the balance
   * at 0 and emits `run:bitsChanged` with the delta applied after the floor,
   * only when the balance moves, so a spend of 0 or a grant rounded to 0 is
   * silent.
   */
  addBits(delta: number): void {
    const next = Math.max(0, this.bits + delta);
    if (next === this.bits) return;
    const applied = next - this.bits;
    this.bits = next;
    this.run.bus.emit('run:bitsChanged', { bits: this.bits, delta: applied });
  }

  // ── the pool, and the ops that move it ────────────────────────────────────────

  /**
   * Every write to the player's pool after construction and load: floors at
   * 0 and emits `run:poolChanged` when the value moves, whatever moved it
   * (the chip, a heal, an event's damage, a rest, the sector seam). Each
   * caller applies its own cap: a heal and a rest stop at the maximum, and
   * the seam raises a pool below its floor and leaves one above it. The chip
   * also emits `pools:chipped`, with the enemy pool and the uncapped charges.
   * `max` is read at each call, since the fuzz sweep's `--set` writes
   * `HEALTH` in place.
   */
  setPlayerHealth(next: number, reason: PoolChangeReason): void {
    const after = Math.max(0, next);
    const before = this.playerHealth;
    this.playerHealth = after;
    if (after !== before) {
      this.run.bus.emit('run:poolChanged', { before, after, max: HEALTH.playerHealthMax, reason });
    }
  }

  /**
   * Execute resolved instant ops: `gainBits` through `gainBits`, `healPool`
   * onto the player's pool up to its maximum. The callers resolve them (a
   * daemon walk's coins, a packet's use, a reward's heal), so this draws
   * nothing.
   */
  executeInstantOps(ops: readonly InstantOp[]): void {
    for (const op of ops) {
      // Exhaustive, so a new `InstantOp` fails to compile here. An event's
      // ops have their own executor, `executeEventOp`.
      switch (op.op) {
        case 'gainBits':
          this.gainBits(op.amount);
          break;
        case 'healPool':
          this.setPlayerHealth(
            Math.min(HEALTH.playerHealthMax, this.playerHealth + op.amount),
            'heal',
          );
          break;
        default:
          op satisfies never;
      }
    }
  }

  // ── the packet cache ──────────────────────────────────────────────────────────

  /** The packet cache's slots: the `cacheSize` fold, floored. */
  get effectiveCacheSize(): number {
    return Math.floor(this.effectiveRunStats().cacheSize);
  }

  /**
   * The packets held beyond the cache's size, 0 when none. An event's
   * `addPacket` on a full cache makes one, as would a fold that shrinks the
   * size (no shipped daemon moves `cacheSize`). Derived, never saved: a load
   * restores the cache and the daemons, and this follows. While it is above
   * 0 the cache overlay asks for discards.
   */
  get cacheOverflow(): number {
    return Math.max(0, this.cache.length - this.effectiveCacheSize);
  }

  /** Room for one more packet. The reward accept, the port buy, a
   *  construction grant and an event's `cacheHasRoom` condition read it. */
  get cacheHasRoom(): boolean {
    return this.cache.length < this.effectiveCacheSize;
  }

  /**
   * Add a packet to the cache. The cache saves ids, so an id not in the
   * catalog throws rather than poison a save. Fullness is the caller's: the
   * reward accept and the port buy check `cacheHasRoom` first (the reward's
   * swap discards a slot), and an event's `addPacket` keeps its grant over a
   * full cache (`cacheOverflow`). One id may fill several slots.
   */
  addPacket(packetId: string): void {
    if (packetById(packetId) === undefined) {
      throw new Error(`Holdings.addPacket: unknown packet id '${packetId}'`);
    }
    this.cache.push(packetId);
    this.emitCacheChanged();
  }

  /**
   * Discard one cache slot (the `discardPacket` command), at will or to
   * clear an overflow. A bad index is a no-op (`Command.ts`). Allowed in any
   * phase: the cache touches no battle, the overlay opens on any screen, and
   * an overflow must be cleared wherever it arose.
   */
  handleDiscardPacket(cacheIndex: number): void {
    if (!isIndex(cacheIndex, this.cache.length)) return;
    this.cache.splice(cacheIndex, 1);
    this.emitCacheChanged();
  }

  /** The one `run:cacheChanged` emit: a copy of the ids and the size, so a
   *  reader repaints from the payload alone. */
  private emitCacheChanged(): void {
    this.run.bus.emit('run:cacheChanged', {
      packetIds: this.cache.slice(),
      size: this.effectiveCacheSize,
    });
  }

  // ── the daemons ───────────────────────────────────────────────────────────────

  /**
   * Add a daemon (a reward, a port buy, an event's `addDaemon`). Its stat
   * modifiers count at once; its grant hooks from the next turn's
   * resolution and its battle rules from the next turn's battle, so an
   * acquisition never grants the turn in hand. No cap on how many. Keeping
   * out a second copy is the caller's: the reward tables and the port stock
   * leave owned daemons out, and the event op skips an owned one.
   */
  addDaemon(daemon: DaemonConfig): void {
    this.daemons.push(daemon);
    // The cache's size is a fold over the daemons, so it can move (into an
    // overflow, even) with the cache untouched; the cache repaints.
    this.emitCacheChanged();
  }

  /**
   * Remove the first daemon with `daemonId` (an event's `removeDaemon`);
   * an id not owned is a no-op, and an event gates with `hasDaemon` where
   * it matters. In play there is one copy at most; only a construction
   * grant can add a second (`RunConfig.grants`). The folds follow at once,
   * and the cache repaints, as for `addDaemon`.
   */
  removeDaemon(daemonId: string): void {
    const index = this.daemons.findIndex((d) => d.id === daemonId);
    if (index === -1) return;
    this.daemons.splice(index, 1);
    this.emitCacheChanged();
  }

  /** The owned daemons' ids, derived at each call: what the reward rolls
   *  leave out. */
  ownedDaemonIds(): ReadonlySet<string> {
    return new Set(this.daemons.map((d) => d.id));
  }

  // ── the stats folded from the daemons ─────────────────────────────────────────

  /**
   * The run stats: `RUN_STAT_BASES` folded with the `drawAmountAdd` dial and
   * every owned daemon's `modifier` rules, at each call, so a daemon gained
   * or removed counts at once. The fold never rounds (`runStats.ts`); its
   * readers are the bits settle and the cache, offer, port and draw getters
   * below, which round or floor, the rarity weights and the event's fight
   * chance.
   */
  effectiveRunStats(): Readonly<Record<RunStatKey, number>> {
    const mods: RunStatModifier[] = [];
    // The dial folds as a daemon's modifier would, so the hand dealt and the
    // wave's basis (`rollTurnWave`) both see it; at 0 nothing is added.
    if (this.drawAmountAdd !== 0) {
      mods.push({ stat: 'drawAmount', op: 'add', value: this.drawAmountAdd });
    }
    for (const daemon of this.daemons) {
      for (const rule of daemon.rules ?? []) {
        if (rule.kind === 'modifier') mods.push(rule);
      }
    }
    return foldRunStats(RUN_STAT_BASES, mods);
  }

  /** The rarity weights as the run-stat fold gives them (Patrician's Seal's
   *  ×0 on common lands here), derived at each roll. A fold with no
   *  modifier returns its base block itself, so the path with none hands
   *  back the config's own record. Both the recruit offer and the port stock
   *  read it, where the offer's size is the recruit offer's alone. */
  effectiveRarityWeights(): Readonly<Record<UnitRarity, number>> {
    const stats = this.effectiveRunStats();
    if (stats === RUN_STAT_BASES) return RECRUITMENT.rarityWeights;
    return {
      common: stats.rarityWeightCommon,
      uncommon: stats.rarityWeightUncommon,
      rare: stats.rarityWeightRare,
      legendary: stats.rarityWeightLegendary,
    };
  }

  /** The post-battle recruit offer's slots: the `recruitOfferSize` fold,
   *  floored. A port's unit count does not read it. */
  get effectiveOfferSize(): number {
    return Math.floor(this.effectiveRunStats().recruitOfferSize);
  }

  /** The port unit slots forced to legendary: the `portLegendaryOffers`
   *  fold, floored; `rollPortStock` caps it at the slot count. */
  get effectivePortLegendaryOffers(): number {
    return Math.floor(this.effectiveRunStats().portLegendaryOffers);
  }

  /**
   * The cards a turn draws: the `drawAmount` fold, floored, at most
   * `DECK.maxHandSize` (`deck.ts` says why the cap sits here) and at least
   * 1. The roster is never empty (`removeRosterUnit`), so no modifier can
   * deal an empty hand.
   */
  get effectiveDrawAmount(): number {
    return Math.max(1, Math.min(DECK.maxHandSize, Math.floor(this.effectiveRunStats().drawAmount)));
  }
}
