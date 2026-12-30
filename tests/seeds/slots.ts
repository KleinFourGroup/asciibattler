/**
 * The seeds that tests picked by hand, in one place: which run each test
 * plays (`dials`), and what it needs that run to do (`need`). Most seeds
 * don't do it, and any change to play makes every seed another run, so the
 * pick has to be made again: `npm run reseed` (cli.ts) tries seeds in order
 * and writes the shortest that serves to picks.json.
 *
 * A need stands on its own slot, so one can be picked again without the
 * others. The exception is the chaos set, whose need is over the five
 * together (`CHAOS_CHANGES`). The tests keep their own asserts: a need that
 * leaves something out here fails there.
 */

import type { JournalStart } from '../../src/journal/journal';
import type { RunPhase } from '../../src/run/Run';
import { chaosRun, KINDS } from '../chaos/chaos';
import { driveRun, replayPlants, type Plants } from '../journalDrive';
import PICKS from './picks.json';

export type SlotName = keyof typeof PICKS;

/** The run a slot's picked seed plays. */
export const picked = (name: SlotName): { readonly kind: 'seed'; readonly seed: number; readonly dials: string } => ({
  kind: 'seed',
  seed: PICKS[name],
  dials: SLOTS[name].dials,
});

/** The command kinds that change the run on the chaos seeds together, held
 *  by chaos.test.ts; the kinds left out are the driver's blind side there. */
export const CHAOS_CHANGES: readonly string[] = [
  'acceptReward',
  'advanceTurn',
  'buyPortUnit',
  'chooseEventOption',
  'chooseRecruit',
  'chooseRestOption',
  'declineReward',
  'discardPacket',
  'dismissPromotion',
  'dismissSectorCleared',
  'empowerUnit',
  'enterNode',
  'leavePort',
  'passGrant',
  'passRecruit',
  'payToRemoveUnit',
  'redrawCards',
  'usePacket',
];
export const CHAOS_ORDERS: readonly string[] = [
  'atWill',
  'clearObjective',
  'engage enemy',
  'engage neutral',
  'engage tile',
  'focus enemy',
  'focus neutral',
  'focus tile',
  'hold',
  'pressOn',
  'withdraw',
];

/** One seed's run: its length, and whether it does what the slot needs. */
export interface Measured {
  readonly ticks: number;
  readonly ok: boolean;
  /** A chaos seed's share of the joint need. */
  readonly covers?: readonly string[];
}

export interface Slot {
  readonly dials: string;
  readonly need: string;
  readonly measure: (seed: number) => Measured;
}

interface Walk {
  readonly ticks: readonly number[];
  readonly met: ReadonlySet<RunPhase>;
  readonly gates: number;
  readonly orders: ReadonlyArray<{ readonly battle: number; readonly kind: string }>;
  readonly setupOrders: number;
}

/** Drive a run to its end as the journal tests do, noting what it met. */
function walk(start: JournalStart, choiceSeed: number, plants: Plants = {}): Walk {
  const ticks: number[] = [];
  const met = new Set<RunPhase>();
  let gates = 0;
  const orders: { battle: number; kind: string }[] = [];
  const { run, journal } = driveRun({
    start,
    choiceSeed,
    plants: {
      ...plants,
      orders: (battle, tick, world) => {
        ticks[battle] = tick;
        return plants.orders?.(battle, tick, world) ?? [];
      },
    },
    reloadAt: (_gate, at) => {
      gates++;
      met.add(at.phase);
      return null;
    },
  });
  met.add(run.phase);
  let battle = 0;
  let setupOrders = 0;
  for (const entry of journal!.segments[0]!.entries) {
    if (entry.t === 'battle') battle++;
    if (entry.t !== 'order') continue;
    orders.push({ battle, kind: entry.command.kind });
    if (entry.command.kind === 'setObjective' && entry.command.team === 'enemy') setupOrders++;
  }
  return { ticks, met, gates, orders, setupOrders };
}

const total = (ticks: readonly number[]): number => ticks.reduce((sum, t) => sum + t, 0);

/** A plain run (no orders, no recorder's plants) judged on the walk alone. */
const plain = (dials: string, need: string, ok: (w: Walk) => boolean, choice?: number): Slot => ({
  dials,
  need,
  measure: (seed) => {
    const w = walk({ kind: 'seed', seed, dials }, choice ?? seed);
    return { ticks: total(w.ticks), ok: ok(w) };
  },
});

/** A run with the replay tests' orders and mid-battle discards. */
const planted = (dials: string, need: string, ok: (w: Walk, discards: number) => boolean): Slot => ({
  dials,
  need,
  measure: (seed) => {
    const discards: { battle: number }[] = [];
    const w = walk({ kind: 'seed', seed, dials }, seed, replayPlants(discards));
    return { ticks: total(w.ticks), ok: ok(w, discards.length) };
  },
});

const chaos = (dials: string): Slot => ({
  dials,
  need: 'with the other four, changes the run by every kind in CHAOS_CHANGES and by no other',
  measure: (seed) => {
    const r = chaosRun({ seed, dials });
    const changed = KINDS.filter((k) => (r.census[k]?.applied ?? 0) > 0);
    return {
      ticks: r.ticks,
      ok: changed.every((k) => CHAOS_CHANGES.includes(k)),
      covers: [...changed, ...KINDS.filter((k) => r.census[k] !== undefined).map((k) => `sent ${k}`), ...Object.keys(r.orders)],
    };
  },
});
/** Everything the five chaos picks must cover between them. */
export const CHAOS_COVER: readonly string[] = [...CHAOS_CHANGES, ...KINDS.map((k) => `sent ${k}`), ...CHAOS_ORDERS];
export const CHAOS_SLOTS = ['chaosProcedural', 'chaosPlain', 'chaosTwoHop', 'chaosGamblerA', 'chaosGamblerB'] as const;

/** Both answers to the press-on offer, turn about (journal-replay.test.ts). */
export const pressing = (): Plants => {
  let offers = 0;
  return { ...replayPlants(), press: () => (offers++ % 2 === 0 ? 'pressOn' : 'withdraw') };
};

export const SLOTS: Record<SlotName, Slot> = {
  chaosProcedural: chaos('hops=3&layout=procedural'),
  chaosPlain: chaos(''),
  chaosTwoHop: chaos('sectorHops=2'),
  chaosGamblerA: chaos('character=gambler&bits=300'),
  chaosGamblerB: chaos('character=gambler&bits=300'),

  // resume-gates and continuation: with `fullRun`, every gate kind.
  twoHopWon: plain(
    'sectorHops=2&character=soldier',
    'completes the walk',
    ({ met }) => met.has('complete') && met.has('sectorCleared') && met.has('promotion') && met.has('recruit'),
  ),
  twoHopLost: plain(
    'sectorHops=2&character=soldier',
    'clears a sector, then ends in defeat',
    ({ met }) => met.has('defeat') && met.has('sectorCleared'),
  ),
  fullRun: plain(
    'character=soldier',
    'meets a port and a rest',
    ({ met }) => met.has('port') && met.has('rest') && met.has('event') && met.has('reward'),
  ),
  procedural: plain('hops=3&layout=procedural&character=priest', 'fights three times', ({ ticks }) => ticks.length >= 3),
  ladder: plain('escalation=3&character=gambler', 'fights three times', ({ ticks }) => ticks.length >= 3),

  // journal-across-loads: its last load is at gate 33, its choices seed 8's.
  acrossLoads: plain(
    'sectorHops=2&character=soldier',
    'completes the walk, past its last load',
    ({ met, gates }) => met.has('complete') && gates > 34,
    8,
  ),

  // journal-replay: one battle is left at tick 150 of the third.
  replayShort: planted(
    'hops=3&character=soldier',
    'four battles or more, the third over 150 ticks',
    ({ ticks }) => ticks.length >= 4 && ticks[2]! > 150,
  ),
  replayPriest: planted(
    'hops=4&character=priest',
    'discards a held packet in mid-battle',
    ({ ticks }, discards) => ticks.length >= 3 && discards > 0,
  ),
  replayGambler: planted('sectorHops=3&character=gambler', 'three battles or more', ({ ticks }) => ticks.length >= 3),
  replayPress: {
    dials: 'hops=4&character=soldier',
    need: 'presses on twice, and withdraws in a battle that pressed on',
    measure: (seed) => {
      const w = walk({ kind: 'seed', seed, dials: 'hops=4&character=soldier' }, seed, pressing());
      const pressedIn = new Set(w.orders.filter((o) => o.kind === 'pressOn').map((o) => o.battle));
      return {
        ticks: total(w.ticks),
        ok:
          w.orders.filter((o) => o.kind === 'pressOn').length > 1 &&
          w.orders.some((o) => o.kind === 'withdraw' && pressedIn.has(o.battle)),
      };
    },
  },
  replayFull: planted(
    'character=soldier',
    'over ten battles, a mid-battle discard, and a battle whose setup sends an order of its own',
    ({ ticks, setupOrders }, discards) => ticks.length > 10 && discards > 0 && setupOrders > 0,
  ),
};
