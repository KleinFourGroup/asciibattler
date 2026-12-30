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
import { RNG } from '../../src/core/RNG';
import type { RunSnapshot } from '../../src/run/Run';
import { rollUnit } from '../../src/sim/archetypes';
import { runOne } from '../fuzz/harness';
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

export interface FightOptions {
  readonly bot: BotName;
  /** The fight as the run had it: the deck as saved and the pool not deep. */
  readonly asSaved?: boolean;
  /** The deck as saved, the pool deep: the trap, for `lab -- check`. */
  readonly keepStats?: boolean;
  /** Another encounter fought in the door's place, of its act and kind. A
   *  boss is drawn as its act opens, so a boss's door takes no other. */
  readonly encounter?: string;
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

/** The deck of `snap` again, from types and levels. */
export function rebuildDeck(snap: RunSnapshot): void {
  snap.team = snap.team.map((unit, slot) => ({
    ...rollUnit(
      unit.archetype,
      new RNG((snap.streamRoot ^ Math.imul(slot + 1, 0x9e3779b1)) >>> 0),
      unit.level,
    ),
    xp: unit.xp,
  }));
}

export function fight(door: Door, options: FightOptions): Fight {
  const began = performance.now();
  const snap = JSON.parse(unpack(door)) as RunSnapshot;
  const asSaved = options.asSaved === true;
  if (!asSaved && options.keepStats !== true) rebuildDeck(snap);

  const wanted = options.encounter ?? door.encounter;
  let open = (): number => 0;
  let opened = 0;
  let after = 0;
  let enemy = Infinity;
  let moves = 0;
  const result = runOne(door.seed, PLAIN, {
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
  return {
    id: door.id,
    cost: opened - after,
    charges: result.battles.map((b) => b.playerCharge ?? 0),
    won: enemy <= 0,
    ms: Math.round(performance.now() - began),
  };
}
