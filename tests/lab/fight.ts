/**
 * One fight from a door, with or without something changed. What it costs is
 * the morale lost from the fight's opening to its last turn, net of any
 * healed on the way.
 *
 * Every measured fight differs from the run's own in two ways, on both sides
 * of a comparison:
 *
 * - *The deck is rebuilt* from each unit's type and level, its growth rolled
 *   on dice that belong to the save and the slot. A save holds the stats a
 *   unit had, so without this a changed stat would show in no saved unit and
 *   every such change would read as harmless.
 * - *The pool is deep.* `DEEP` is added to the morale as the fight opens,
 *   and to its maximum (`DEEP_PATCH`), so no fight ends early in a defeat
 *   that would cap what it costs. The morale missing stays what it was, so a
 *   heal lands as it would have.
 */

import { HEALTH } from '../../src/config/health';
import { LEVELING } from '../../src/config/leveling';
import { packetById } from '../../src/config/packets';
import { RNG } from '../../src/core/RNG';
import { avgTeamLevel } from '../../src/run/Recruitment';
import type { RunSnapshot } from '../../src/run/Run';
import { growthRatesForArchetype, rollUnit, type Archetype } from '../../src/sim/archetypes';
import { simulateLevelUps } from '../../src/sim/leveling';
import { xpToNext } from '../../src/sim/xp';
import { selectEmpowerPosition } from '../fuzz/empowerPolicy';
import type { UnitTemplate } from '../../src/sim/Unit';
import { runOne } from '../fuzz/harness';
import type { FuzzStrategy } from '../fuzz/Strategy';
import { minPowerIndex } from '../fuzz/strategies/scored';
import { botOptions, PLAIN, type BotName } from './bots';
import { unpack, type Door } from './doors';
import type { Patch } from './patch';

export const DEEP = 960;
/** The pool's maximum with `DEEP` over it: a patch every measuring process
 *  loads with. */
export const deepPatch = (shippedMax: number): Patch => [
  'health.json',
  ['playerHealthMax'],
  shippedMax + DEEP,
];

/** One thing changed in what the run holds as the fight's door is opened. */
export type Change =
  /** One unit more, `over` levels above the deck's average. */
  | { readonly unit: Archetype; readonly over: number }
  /** One unit of this kind fewer, the lowest in level. */
  | { readonly without: Archetype }
  /** A daemon owned or not, whichever the run had. */
  | { readonly daemon: string; readonly owned: boolean }
  /** The whole deck so many levels up, or down. */
  | { readonly levels: number }
  /** So much more XP banked by every unit, as a rest banks it. */
  | { readonly xp: number }
  /** A packet more, fired as soon as it can be. */
  | { readonly packet: string };

export interface FightOptions {
  readonly bot: BotName;
  /** The fight as the run had it: the deck as saved and the pool not deep. */
  readonly asSaved?: boolean;
  /** The deck as saved, the pool deep: the trap, for `lab -- check`. */
  readonly keepStats?: boolean;
  /** Another encounter fought in the door's place, of its act and kind. A
   *  boss is drawn as its act opens, so a boss's door takes no other. */
  readonly encounter?: string;
  readonly change?: Change;
  /** Another root for the run's dice once the fight has opened: from before
   *  it, an event node could roll an event instead. */
  readonly dice?: number;
}

export interface Fight {
  readonly id: string;
  readonly cost: number;
  readonly charges: readonly number[];
  readonly won: boolean;
  readonly ms: number;
}

/** The dice a roster slot's growth is rolled on. */
const slotDice = (snap: RunSnapshot, slot: number): RNG =>
  new RNG((snap.streamRoot ^ Math.imul(slot + 1, 0x9e3779b1)) >>> 0);

/** The deck of `snap` again, from types and levels. */
export function rebuildDeck(snap: RunSnapshot): void {
  snap.team = snap.team.map((unit, slot) => ({
    ...rollUnit(unit.archetype, slotDice(snap, slot), unit.level),
    xp: unit.xp,
  }));
}

export function applyChange(snap: RunSnapshot, change: Change): void {
  if ('unit' in change) {
    const level = Math.round(avgTeamLevel(snap.team)) + change.over;
    snap.team.push(
      rollUnit(
        change.unit,
        slotDice(snap, snap.team.length),
        Math.min(LEVELING.levelCap, Math.max(1, level)),
      ),
    );
    // The lists that run beside the roster (`Roster.appendRosterUnit`).
    snap.deploymentCounts.push(0);
    snap.encounterEffects.push([]);
    snap.pendingEncounterEffects.push([]);
  } else if ('without' in change) {
    const mine = snap.team
      .map((unit, slot) => ({ unit, slot }))
      .filter(({ unit }) => unit.archetype === change.without)
      .sort((a, b) => a.unit.level - b.unit.level);
    if (mine.length === 0) throw new Error(`no ${change.without} to take away`);
    const gone = mine[0]!.slot;
    for (const list of [
      snap.team,
      snap.deploymentCounts,
      snap.encounterEffects,
      snap.pendingEncounterEffects,
    ])
      list.splice(gone, 1);
    // The next fight deals from the roster; between fights the piles are only
    // what the last one left (`Deck.forget`).
    for (const pile of ['drawPile', 'discardPile', 'hand'] as const)
      snap[pile] = snap[pile].filter((i) => i !== gone).map((i) => (i > gone ? i - 1 : i));
  } else if ('levels' in change) {
    snap.team = snap.team.map((unit, slot) => {
      const level = Math.min(LEVELING.levelCap, Math.max(1, unit.level + change.levels));
      return { ...rollUnit(unit.archetype, slotDice(snap, slot), level), xp: unit.xp };
    });
  } else if ('xp' in change) {
    snap.team = snap.team.map((unit, slot) => {
      let { level, stats } = unit;
      let xp = unit.xp + change.xp;
      const [growth, dice] = [growthRatesForArchetype(unit.archetype), slotDice(snap, slot)];
      // `Roster.bankXpAwards`, on the save.
      for (; level < LEVELING.levelCap && xp >= xpToNext(level); level++) {
        xp -= xpToNext(level);
        stats = simulateLevelUps(stats, growth, 1, dice);
      }
      return { ...unit, level, stats, xp: level < LEVELING.levelCap ? xp : 0 };
    });
  } else if ('daemon' in change) {
    const others = snap.daemonIds.filter((id) => id !== change.daemon);
    if (!change.owned) snap.daemonIds = others;
    else if (others.length === snap.daemonIds.length) snap.daemonIds.push(change.daemon);
  } else {
    snap.cache.push(change.packet);
  }
}

/** `PLAIN` with one packet to fire before any of its own: on the unit of the
 *  highest level that can use it, a discard on the weakest. */
function firing(id: string, onAsk: () => void): FuzzStrategy {
  const packet = packetById(id);
  if (packet === undefined) throw new Error(`no packet '${id}'`);
  const target = (units: readonly UnitTemplate[]): number =>
    packet.effect.op === 'discardCards'
      ? minPowerIndex(units)!
      : selectEmpowerPosition(
          units,
          { empowersRemaining: 1 },
          { kind: 'level', dir: 'hi' },
          new RNG(0),
          packet.effect.op === 'applyBuff' ? packet.effect.buff : undefined,
        )!;
  let asked = false;
  return {
    ...PLAIN,
    pickPacketFire: (context, run, rng) => {
      if (asked || !packet.usableIn.includes(context))
        return PLAIN.pickPacketFire!(context, run, rng);
      asked = true;
      onAsk();
      const cacheIndex = run.cache.lastIndexOf(id);
      if (packet.target !== 'unit') return { cacheIndex };
      return context === 'preTurn'
        ? { cacheIndex, handIndex: target(run.hand.map((slot) => run.team[slot]!)) }
        : { cacheIndex, rosterIndex: target(run.team) };
    },
  };
}

export function fight(door: Door, options: FightOptions): Fight {
  const began = performance.now();
  const snap = JSON.parse(unpack(door)) as RunSnapshot;
  const asSaved = options.asSaved === true;
  if (!asSaved && options.keepStats !== true) rebuildDeck(snap);
  if (options.change !== undefined) applyChange(snap, options.change);
  const packet =
    options.change !== undefined && 'packet' in options.change ? options.change.packet : null;
  // The packet's own firing: the next one used once it was asked for, since
  // the bot may fire one of its own before or after.
  let next: string | null | undefined;

  const wanted = options.encounter ?? door.encounter;
  let open = (): number => 0;
  let opened = 0;
  let after = 0;
  let enemy = Infinity;
  let moves = 0;
  const result = runOne(door.seed, packet === null ? PLAIN : firing(packet, () => (next = null)), {
    ...botOptions(options.bot),
    start: JSON.stringify(snap),
    ...(options.encounter !== undefined
      ? {
          runConfig: {
            startAct: door.act,
            script: [{ act: door.act, hop: door.hop, encounter: options.encounter }],
          },
        }
      : {}),
    firstMove: door.move,
    onMove: (run) => {
      if (moves++ > 0) return 'stop';
      open = () => {
        // Not in the save: an event's option may ask how much morale the run
        // has, and may heal or hurt it.
        if (!asSaved)
          run.playerHealth = Math.min(run.playerHealth, HEALTH.playerHealthMax - DEEP) + DEEP;
        if (options.dice !== undefined) (run as { streamRoot: number }).streamRoot = options.dice;
        return run.playerHealth;
      };
    },
    observe: (bus) => {
      bus.on('run:packetUsed', ({ packetId }) => (next = next === null ? packetId : next));
      bus.on('turn:starting', ({ turn }) => {
        if (turn === 1) opened = open();
      });
      bus.on('pools:chipped', ({ playerAfter, enemyAfter }) => {
        after = playerAfter;
        enemy = enemyAfter;
      });
    },
  });
  if (result.battles.length === 0 || result.battles.some((b) => b.encounterId !== wanted)) {
    const got = [...new Set(result.battles.map((b) => b.encounterId))].join(', ') || 'no fight';
    throw new Error(`door ${door.id} opened ${got}, not ${wanted}`);
  }
  if (packet !== null && next !== packet) {
    throw new Error(`door ${door.id}: the packet was never fired`);
  }
  return {
    id: door.id,
    cost: opened - after,
    charges: result.battles.map((b) => b.playerCharge ?? 0),
    won: enemy <= 0,
    ms: Math.round(performance.now() - began),
  };
}
