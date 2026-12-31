/**
 * The chooser that goes by the lab's own numbers (`worths.json`, which
 * `lab -- worths` writes): it drafts the card that saves the most morale,
 * buys what saves the most for its price and doesn't sit on its bits, and
 * keeps a packet for the fight it does most in. Paths and events stay the
 * plain bot's, and so do its redraws and empowers.
 *
 * A worth is morale saved in one fight, by act, so what is kept is worth that
 * in every fight still to come (`toCome`).
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DECK } from '../../src/config/deck';
import type { EncounterKind } from '../../src/config/encounters';
import { HEALTH } from '../../src/config/health';
import { packetById, type PacketConfig } from '../../src/config/packets';
import { SECTORS } from '../../src/config/sectors';
import { PRE_ROOT_NODE_ID, type NodeKind } from '../../src/run/NodeMap';
import type { Run } from '../../src/run/Run';
import type { UnitTemplate } from '../../src/sim/Unit';
import { RNG } from '../../src/core/RNG';
import { selectEmpowerPosition } from '../fuzz/empowerPolicy';
import type { FuzzStrategy, PortBuy } from '../fuzz/Strategy';
import { minPowerIndex } from '../fuzz/strategies/scored';

export type ByAct = readonly [number, number, number];

export interface Worths {
  /** Over nothing: the deck with one more of them against the deck. */
  readonly units: Readonly<Record<string, ByAct>>;
  /** The units an event gives and the draft doesn't have. */
  readonly granted: Readonly<Record<string, ByAct>>;
  readonly daemons: Readonly<Record<string, ByAct>>;
  /** Fired once, in a fight of the kind. */
  readonly packets: Readonly<Record<string, Readonly<Record<EncounterKind, number>>>>;
  /** Fights a run that finishes the act has in it. */
  readonly fights: ByAct;
}

export interface Dials {
  /** Morale a fight a card has to save to be drafted. */
  readonly draftBar: number;
  /** Morale a bit has to buy, over the rest of the run. */
  readonly bitBar: number;
}
export const DIALS: Dials = { draftBar: 0, bitBar: 0 };

/** Where the numbers are kept. */
export const WORTHS = fileURLToPath(new URL('./worths.json', import.meta.url));
export const loadWorths = (): Worths => JSON.parse(readFileSync(WORTHS, 'utf8')) as Worths;

/** The fights still to come, by act: the rest of this act's, and all of the
 *  later ones'. */
export function toCome(worths: Worths, run: Run): ByAct {
  const act = SECTORS.findIndex((s) => s.id === run.currentSectorId);
  const hops = run.nodeMap.hops.length;
  const at = run.nodeMap.nodes.find((n) => n.id === run.currentNodeId)?.hop ?? -1;
  const left = (hops - 1 - at) / hops;
  return [0, 1, 2].map((a) =>
    a < act ? 0 : a === act ? worths.fights[a]! * left : worths.fights[a]!,
  ) as unknown as ByAct;
}

/** Morale saved over the fights to come. */
export const total = (perFight: ByAct | undefined, fights: ByAct): number =>
  perFight === undefined ? 0 : perFight.reduce((sum, w, a) => sum + w * fights[a]!, 0);

const FIGHT_OF: Partial<Record<NodeKind, EncounterKind>> = {
  battle: 'normal',
  elite: 'elite',
  boss: 'boss',
};

export function valuedStrategy(
  name: string,
  worths: Worths,
  base: FuzzStrategy,
  { draftBar, bitBar }: Dials = DIALS,
): FuzzStrategy {
  const kindAhead = (run: Run, rng: RNG): EncounterKind | undefined => {
    const ahead =
      run.currentNodeId === PRE_ROOT_NODE_ID
        ? [run.nodeMap.rootId]
        : run.nodeMap.edges.filter((e) => e.from === run.currentNodeId).map((e) => e.to);
    if (ahead.length === 0) return undefined;
    const next = base.pickNextNode(ahead, run, rng);
    return FIGHT_OF[run.nodeMap.nodes.find((n) => n.id === next)!.kind];
  };

  /** Whether this packet is worth firing in a fight of `kind`: in an elite's
   *  or a boss's if it does anything there, and in a normal one only to make
   *  room. */
  const worthFiring = (run: Run, packet: PacketConfig, kind: EncounterKind): boolean => {
    const worth = worths.packets[packet.id]?.[kind] ?? 0;
    if (kind !== 'normal') return worth > 0;
    return !run.cacheHasRoom;
  };

  const target = (packet: PacketConfig, units: readonly UnitTemplate[]): number =>
    packet.effect.op === 'discardCards'
      ? minPowerIndex(units)!
      : selectEmpowerPosition(
          units,
          { empowersRemaining: 1 },
          { kind: 'level', dir: 'hi' },
          new RNG(0),
          packet.effect.op === 'applyBuff' ? packet.effect.buff : undefined,
        )!;

  return {
    ...base,
    name,
    pickRecruit: (offer, run) => {
      const worth = offer.map((card) => total(unitCard(worths, card), toCome(worths, run)));
      const best = worth.indexOf(Math.max(...worth));
      const fights = toCome(worths, run).reduce((sum, f) => sum + f, 0);
      return worth[best]! > draftBar * fights ? best : null;
    },
    pickPortBuy: (stock, run) => {
      const fights = toCome(worths, run);
      const asks: { buy: PortBuy; price: number; worth: number }[] = [
        ...stock.daemons.map((slot, index) => ({
          buy: { kind: 'daemon' as const, index },
          slot,
          worth: total(worths.daemons[slot.daemonId], fights),
        })),
        ...stock.units.map((slot, index) => ({
          buy: { kind: 'unit' as const, index },
          slot,
          worth: total(unitCard(worths, slot.template), fights),
        })),
        ...stock.packets.map((slot, index) => ({
          buy: { kind: 'packet' as const, index },
          slot,
          worth: run.cacheHasRoom ? packetWorth(worths, slot.packetId) : 0,
        })),
      ]
        .filter(({ slot, worth }) => !slot.sold && slot.price <= run.bits && worth > 0)
        .map(({ buy, slot, worth }) => ({ buy, price: slot.price, worth }));
      const best = asks.sort((a, b) => b.worth / b.price - a.worth / a.price)[0];
      return best !== undefined && best.worth / best.price > bitBar ? best.buy : null;
    },
    pickPacketFire: (context, run, rng) => {
      const kind = context === 'preTurn' ? run.selectedEncounter?.kind : kindAhead(run, rng);
      for (let cacheIndex = 0; cacheIndex < run.cache.length; cacheIndex++) {
        const packet = packetById(run.cache[cacheIndex]!)!;
        if (!packet.usableIn.includes(context) || packet.target === 'tile') continue;
        if (packet.effect.op === 'healPool') {
          if (HEALTH.playerHealthMax - run.playerHealth >= packet.effect.amount)
            return { cacheIndex };
          continue;
        }
        if (kind === undefined || !worthFiring(run, packet, kind)) continue;
        // The game refuses these two, and a refusal ends the asking.
        if (packet.effect.op === 'drawCards' && run.hand.length >= DECK.maxHandSize) continue;
        if (packet.effect.op === 'discardCards' && run.hand.length <= 1) continue;
        if (packet.target !== 'unit') return { cacheIndex };
        return context === 'preTurn'
          ? {
              cacheIndex,
              handIndex: target(
                packet,
                run.hand.map((slot) => run.team[slot]!),
              ),
            }
          : { cacheIndex, rosterIndex: target(packet, run.team) };
      }
      return null;
    },
  };
}

const unitCard = (worths: Worths, unit: UnitTemplate): ByAct | undefined =>
  worths.units[unit.archetype];

/** A packet is kept for the fight it does most in; a heal gives its amount. */
function packetWorth(worths: Worths, id: string): number {
  const effect = packetById(id)!.effect;
  if (effect.op === 'healPool') return effect.amount;
  return Math.max(0, ...Object.values(worths.packets[id] ?? {}));
}
