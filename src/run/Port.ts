/**
 * A port: the stock it opens with, rolled or a script's, and what the player
 * buys, sells and pays for there. `Run` makes one, at construction and on a
 * load, and saves its stock.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import type { RNG } from '../core/RNG';
import { rollUnit, type Archetype } from '../sim/archetypes';
import type { PortGood } from './RunScript';
import { avgTeamLevel, rollOffer, recruitLevelBonus, draftPoolsFor } from './Recruitment';
import type { CharacterConfig } from '../config/characters';
import type { UnitRarity } from '../config/units';
import { isIndex } from './Command';
import type { Roster } from './Roster';
import type { RunMap } from './RunMap';
import type { Holdings } from './Holdings';
import { RECRUITMENT } from '../config/recruitment';
import { DAEMONS, daemonById } from '../config/daemons';
import { packetById, PACKETS } from '../config/packets';
import { PRICES, unitPrice, packetPrice, daemonPrice, sellPrice } from '../config/prices';
import { LEVELING } from '../config/leveling';
import type {
  RunPhase,
  PortStock,
  PortUnitSlot,
  PortPacketSlot,
  PortDaemonSlot,
  RunSnapshot,
} from './RunSnapshot';
import type { Uses } from '../core/Uses';

/**
 * Up to `count` distinct entries of `pool`, uniformly, by a partial
 * Fisher–Yates on a copy. It draws `min(count, pool.length)` ints, so its
 * draw count follows the pool's size, which the port's owned-daemon filter
 * changes; the daemon sample is the last draw on the port's stock stream.
 */
function sampleDistinct<T>(pool: readonly T[], count: number, rng: RNG): T[] {
  const copy = [...pool];
  const n = Math.min(count, copy.length);
  for (let i = 0; i < n; i++) {
    const j = rng.int(i, copy.length - 1);
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy.slice(0, n);
}

/** What a port needs from the run. `Run.portHost` answers it. */
export interface PortHost {
  readonly bus: EventBus<GameEvents>;
  /** Written here: `port` as one opens, `map` as it is left. */
  phase: RunPhase;
  /** A port's two streams, both keyed by the sector and the node. */
  streamRng(key: 'portStock' | 'portPrice', sectorIndex: number, nodeId: number): RNG;
  /** Whose draft pools and weights the units for sale are drawn from. */
  readonly character: CharacterConfig;
  readonly map: Uses<RunMap, 'sectorIndex' | 'currentHop' | 'portScript' | 'warnScript'>;
  readonly holdings: Uses<
    Holdings,
    | 'bits'
    | 'cache'
    | 'cacheHasRoom'
    | 'daemons'
    | 'effectivePortLegendaryOffers'
    | 'effectiveRarityWeights'
    | 'spendBits'
    | 'addBits'
    | 'addPacket'
    | 'handleDiscardPacket'
    | 'addDaemon'
  >;
  readonly roster: Uses<Roster, 'team' | 'appendRosterUnit' | 'removeRosterUnit'>;
}

export class Port {
  /** The docked port's stock (`PortStock`), `null` when not docked: rolled
   *  in `enterPort`, dropped at `leavePort`. */
  portStock: PortStock | null = null;

  /**
   * `saved` is a load's snapshot: the docked port's stock, its packet and
   * daemon ids checked against the catalogs, the unit templates passed
   * through as the roster's are.
   */
  constructor(
    private readonly run: PortHost,
    saved?: Pick<RunSnapshot, 'portStock'>,
  ) {
    if (saved === undefined || saved.portStock === null) return;
    const { units, packets, daemons } = saved.portStock;
    this.portStock = {
      units: units.map((s) => ({ ...s })),
      packets: packets.map((s) => {
        if (packetById(s.packetId) === undefined) {
          throw new Error(`Run.fromJSON: port stock references unknown packet id '${s.packetId}'`);
        }
        return { ...s };
      }),
      daemons: daemons.map((s) => {
        if (daemonById(s.daemonId) === undefined) {
          throw new Error(`Run.fromJSON: port stock references unknown daemon id '${s.daemonId}'`);
        }
        return { ...s };
      }),
    };
  }

  // ── docking ───────────────────────────────────────────────────────────────────

  /** Dock at a port node. The stock is rolled once, on entry, and saved with
   *  the run; a script's stock for the port takes the roll's place. */
  enterPort(nodeId: number): void {
    this.run.phase = 'port';
    const stock = this.run.map.portScript();
    this.portStock =
      stock === undefined ? this.rollPortStock(nodeId) : this.stockPort(nodeId, stock);
    this.run.bus.emit('port:entered', { nodeId });
  }

  /**
   * Leave the port for the map. Entering moved `currentNodeId` onto the
   * port, so the frontier is already the port's successors. Emits nothing:
   * `Game` mounts the map when the phase lands on `map`.
   */
  handleLeavePort(): void {
    if (this.run.phase !== 'port') return;
    // The stock goes with the visit: the map's edges run one hop forward,
    // so a port is never entered twice.
    this.portStock = null;
    this.run.phase = 'map';
  }

  // ── the stock ─────────────────────────────────────────────────────────────────

  /**
   * Roll a port's stock, on its two streams, both keyed to the sector and
   * the node: the draws do not depend on the route taken there, while what
   * they make does, through the team's level and the daemons owned.
   * - `units` — the recruit offer (`rollOffer`), a recruit's in every way:
   *   the character's pools and weights, the folded tier weights, levels
   *   from the team's average with the level bonus. Each card is priced by
   *   `unitPrice`, jittered by `±units.jitter` on the `'portPrice'` stream
   *   and floored at 1.
   * - `packets` — distinct packets at the price book's prices.
   * - `daemons` — distinct daemons not owned, at the price book's prices;
   *   fewer than the count when fewer are unowned, none when all are.
   * The three draw on the `'portStock'` stream in that order. The units'
   * draws vary in number (the level bonus, then each card's level-ups), so
   * a change to them moves the packets and daemons drawn after them.
   */
  private rollPortStock(nodeId: number): PortStock {
    const stockRng = this.run.streamRng('portStock', this.run.map.sectorIndex, nodeId);
    const priceRng = this.run.streamRng('portPrice', this.run.map.sectorIndex, nodeId);
    const counts = PRICES.portStock;
    const baseLevel = Math.round(avgTeamLevel(this.run.roster.team));
    // The Idol of Portunus forces the first slots' tier to legendary, as
    // many as its fold gives (`effectivePortLegendaryOffers`), up to the
    // slot count. Forcing changes no draw (`rollOffer`).
    const forcedTiers: readonly UnitRarity[] = Array.from(
      { length: Math.min(counts.units, this.run.holdings.effectivePortLegendaryOffers) },
      () => 'legendary' as const,
    );
    const units: PortUnitSlot[] = rollOffer(
      stockRng,
      counts.units,
      (cardRng) =>
        Math.min(
          LEVELING.levelCap,
          baseLevel + recruitLevelBonus(cardRng, RECRUITMENT.recruitBonusChance),
        ),
      draftPoolsFor(this.run.character.blacklist),
      this.run.character.weightOverrides,
      this.run.holdings.effectiveRarityWeights(),
      forcedTiers,
    ).map((template) => {
      const { jitter } = PRICES.units;
      const factor = 1 - jitter + priceRng.next() * 2 * jitter;
      return {
        template,
        price: Math.max(1, Math.round(unitPrice(template.archetype, template.level) * factor)),
        sold: false,
      };
    });
    const packets: PortPacketSlot[] = sampleDistinct(
      PACKETS.map((p) => p.id),
      counts.packets,
      stockRng,
    ).map((packetId) => ({ packetId, price: packetPrice(packetId), sold: false }));
    const owned = new Set(this.run.holdings.daemons.map((d) => d.id));
    const daemons: PortDaemonSlot[] = sampleDistinct(
      DAEMONS.map((d) => d.id).filter((id) => !owned.has(id)),
      counts.daemons,
      stockRng,
    ).map((daemonId) => ({ daemonId, price: daemonPrice(daemonId), sold: false }));
    return { units, packets, daemons };
  }

  /**
   * A script's stock for a port (`RunScript.ts`): exactly its goods, at the
   * price book's prices with no jitter, in place of `rollPortStock`. Only its
   * units draw, their level-ups on the port's own `'portStock'` stream, so
   * no other draw moves. A unit with no level takes the port's base level,
   * the team's average with no bonus roll. A daemon the run owns is left
   * out, as the roll leaves it out, and warns.
   */
  private stockPort(nodeId: number, goods: readonly PortGood[]): PortStock {
    const unitRng = this.run.streamRng('portStock', this.run.map.sectorIndex, nodeId);
    const baseLevel = Math.round(avgTeamLevel(this.run.roster.team));
    const owned = new Set(this.run.holdings.daemons.map((d) => d.id));
    const stock: PortStock = { units: [], packets: [], daemons: [] };
    for (const good of goods) {
      if (good.kind === 'unit') {
        const level = Math.min(LEVELING.levelCap, good.level ?? baseLevel);
        const template = rollUnit(good.archetype as Archetype, unitRng, level);
        stock.units.push({
          template,
          price: unitPrice(template.archetype, template.level),
          sold: false,
        });
      } else if (good.kind === 'packet') {
        stock.packets.push({ packetId: good.id, price: packetPrice(good.id), sold: false });
      } else if (owned.has(good.id)) {
        this.run.map.warnScript(
          `script: act ${this.run.map.sectorIndex + 1}, hop ${this.run.map.currentHop + 1}: port's ${good.id} is left out, since the run owns it`,
        );
      } else {
        stock.daemons.push({ daemonId: good.id, price: daemonPrice(good.id), sold: false });
      }
    }
    return stock;
  }

  // ── the trade ─────────────────────────────────────────────────────────────────

  /**
   * Buy a stocked unit: pay its price, then add it as a recruit is added
   * (`appendRosterUnit`); the deck takes it at the next encounter's
   * rebuild. A sold slot is a no-op, as is a buy out of phase or unpaid
   * (`Command.ts`).
   */
  handleBuyPortUnit(index: number): void {
    if (this.run.phase !== 'port' || this.portStock === null) return;
    const slot = this.portStock.units[index];
    if (slot === undefined || slot.sold) return;
    if (!this.run.holdings.spendBits(slot.price)) return;
    slot.sold = true;
    this.run.roster.appendRosterUnit(slot.template);
  }

  /**
   * Buy a stocked packet. With the cache full, `swapCacheIndex` names the
   * held packet to discard, as a reward's accept takes it; the price is
   * checked before that discard, so a buy that cannot be paid for loses
   * nothing.
   */
  handleBuyPortPacket(index: number, swapCacheIndex?: number): void {
    if (this.run.phase !== 'port' || this.portStock === null) return;
    const slot = this.portStock.packets[index];
    if (slot === undefined || slot.sold) return;
    if (!this.run.holdings.cacheHasRoom) {
      if (!isIndex(swapCacheIndex, this.run.holdings.cache.length)) return;
      if (this.run.holdings.bits < slot.price) return;
      this.run.holdings.handleDiscardPacket(swapCacheIndex);
    }
    if (!this.run.holdings.spendBits(slot.price)) return;
    slot.sold = true;
    this.run.holdings.addPacket(slot.packetId);
  }

  /** Buy a stocked daemon. The stock leaves owned daemons out, so the buy
   *  cannot duplicate one. */
  handleBuyPortDaemon(index: number): void {
    if (this.run.phase !== 'port' || this.portStock === null) return;
    const slot = this.portStock.daemons[index];
    if (slot === undefined || slot.sold) return;
    const daemon = daemonById(slot.daemonId);
    if (daemon === undefined) {
      // The stock is sampled from the catalog and a load checks its ids, so
      // a miss is corruption, and throws rather than lose the purchase.
      throw new Error(`Port.handleBuyPortDaemon: unknown daemon id '${slot.daemonId}'`);
    }
    if (!this.run.holdings.spendBits(slot.price)) return;
    slot.sold = true;
    this.run.holdings.addDaemon(daemon);
  }

  /**
   * Sell a held packet at a port: the slot is discarded, and the refund
   * (`sellPrice` of the price book's buy price) lands through `addBits`,
   * never `gainBits`, since a refund is not an earn: through `gainBits`, a
   * `bitsGain` fold above 1/`sellFraction` would make each buy and sell a
   * profit.
   */
  handleSellPacket(cacheIndex: number): void {
    if (this.run.phase !== 'port') return;
    if (!Number.isInteger(cacheIndex)) return;
    const packetId = this.run.holdings.cache[cacheIndex];
    if (packetId === undefined) return;
    this.run.holdings.handleDiscardPacket(cacheIndex);
    this.run.holdings.addBits(sellPrice(packetPrice(packetId)));
  }

  /**
   * The removal service: pay `unitRemovalPrice`, then remove the unit
   * through `removeRosterUnit`. That method throws on a wrong phase, a bad
   * index and the last unit, for callers that are wrong; a command meeting
   * them is a no-op, so this handler checks all three first.
   */
  handlePayToRemoveUnit(rosterIndex: number): void {
    if (this.run.phase !== 'port') return;
    if (!isIndex(rosterIndex, this.run.roster.team.length)) return;
    if (this.run.roster.team.length <= 1) return;
    if (!this.run.holdings.spendBits(PRICES.unitRemovalPrice)) return;
    this.run.roster.removeRosterUnit(rosterIndex);
  }
}
