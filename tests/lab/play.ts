/**
 * Whole runs by one chooser or another, on the same seeds: `npm run lab --
 * play`. The chooser drafts, buys and fires; no orders are given in a fight,
 * and the redraws and empowers are the plain bot's.
 */

import { fileURLToPath } from 'node:url';
import type { Run } from '../../src/run/Run';
import type { FuzzStrategy } from '../fuzz/Strategy';
import { runOne } from '../fuzz/harness';
import { scoredStrategy } from '../fuzz/strategies/scored';
import { loadWeightsFile } from '../fuzz/strategies/scoredWeights';
import { botOptions, PLAIN } from './bots';
import { doAll } from './pool';
import { meanOf, type Mean } from './stats';
import { DIALS, loadWorths, valuedStrategy, type Dials } from './valued';

export type Chooser = 'plain' | 'regen' | ({ readonly kind: 'valued' } & Partial<Dials>);

/** How one run went. */
export interface Played {
  readonly seed: number;
  readonly won: boolean;
  /** Acts cleared, 0 to 3. */
  readonly cleared: number;
  /** Morale lost by act, for the acts it entered. */
  readonly lost: readonly number[];
  /** The morale it paid over all of it, less what an event, a prize or a
   *  packet healed. An act's end and a rest heal by the pool's size, so
   *  theirs is left out. */
  readonly paid: number;
  readonly bits: number;
  readonly bought: number;
  readonly drafted: number;
  readonly deck: number;
}

/** A chooser from its name on the command line: `valued:draftBar=0.1+bitBar=0.02`. */
export function chooserOf(name: string): Chooser {
  if (name === 'plain' || name === 'regen') return name;
  const [kind, dials] = name.split(':');
  if (kind !== 'valued') throw new Error(`no chooser '${name}'`);
  const set = (dials?.split('+') ?? []).map((dial) => {
    const [key, value] = dial.split('=');
    if (!(key! in DIALS) || !Number.isFinite(Number(value)))
      throw new Error(`the valued chooser has no dial '${dial}'`);
    return [key!, Number(value)];
  });
  return { kind, ...(Object.fromEntries(set) as Partial<Dials>) };
}

export function strategyOf(chooser: Chooser): FuzzStrategy {
  if (chooser === 'plain') return PLAIN;
  if (chooser === 'regen')
    return scoredStrategy(
      'scored:59-regen',
      loadWeightsFile(
        fileURLToPath(new URL('../fuzz/fixtures/59-regen-vector.json', import.meta.url)),
      ),
    );
  return valuedStrategy('valued', loadWorths(), PLAIN, { ...DIALS, ...chooser });
}

/** A run, or the rest of one, to its end. */
export function follow(
  seed: number,
  strategy: FuzzStrategy,
  { onMove, start }: { onMove?: (run: Run) => void; start?: string } = {},
): Played {
  let bits = 0;
  let deck = 0;
  let paid = 0;
  const result = runOne(seed, strategy, {
    ...botOptions('plain'),
    ...(start === undefined ? {} : { start }),
    observe: (bus) => {
      bus.on('run:poolChanged', ({ before, after, reason }) => {
        if (reason !== 'seam' && reason !== 'rest') paid += before - after;
      });
    },
    onMove: (run) => {
      bits = run.bits;
      deck = run.team.length;
      onMove?.(run);
    },
  });
  const lost: number[] = [];
  for (const b of result.battles) lost[b.sector] = (lost[b.sector] ?? 0) + (b.playerCharge ?? 0);
  const won = result.outcome === 'complete';
  return {
    seed,
    won,
    cleared: won ? 3 : result.sectorsCleared,
    lost,
    paid,
    bits,
    bought: result.portPurchases,
    drafted: result.recruits.length,
    deck,
  };
}

export const play = (seed: number, chooser: Chooser): Played => follow(seed, strategyOf(chooser));

/** Runs won by one side and not by the other, and the chance of a split at
 *  least as uneven if neither were better (a sign test). */
export function paired(a: readonly Played[], b: readonly Played[]): [number, number, number] {
  const other = new Map(b.map((r) => [r.seed, r]));
  const only = a.filter((r) => r.won && !other.get(r.seed)!.won).length;
  const lost = a.filter((r) => !r.won && other.get(r.seed)!.won).length;
  const n = only + lost;
  if (n === 0) return [0, 0, 1];
  const logs = [0];
  for (let i = 1; i <= n; i++) logs[i] = logs[i - 1]! + Math.log(i);
  let tail = 0;
  for (let k = Math.max(only, lost); k <= n; k++)
    tail += Math.exp(logs[n]! - logs[k]! - logs[n - k]! - n * Math.LN2);
  return [only, lost, Math.min(1, 2 * tail)];
}

const share = (runs: readonly Played[], act: number): string => {
  const at = runs.filter((r) => r.cleared >= act - 1);
  return `${((100 * at.filter((r) => r.cleared >= act).length) / at.length).toFixed(0)} %`;
};
const mean = (values: readonly number[]): Mean => meanOf(values);

export function playText(sides: readonly { name: string; runs: readonly Played[] }[]): string {
  return [
    'chooser                    won            acts cleared        bits left  bought  drafted  deck   against the first: won only here, only there, p',
    ...sides.map(({ name, runs }) => {
      const won = runs.filter((r) => r.won).length;
      const p = won / runs.length;
      const m = (f: (r: Played) => number): string => mean(runs.map(f)).mean.toFixed(1).padStart(7);
      const against = name === sides[0]!.name ? '' : paired(runs, sides[0]!.runs);
      return (
        `${name.padEnd(24)} ${(100 * p).toFixed(1).padStart(5)} ± ${(100 * Math.sqrt((p * (1 - p)) / runs.length)).toFixed(1)} %   ` +
        `${[1, 2, 3].map((a) => share(runs, a).padStart(5)).join(' ')}   ${m((r) => r.bits)} ${m((r) => r.bought)} ${m((r) => r.drafted)} ${m((r) => r.deck)}` +
        (against === '' ? '' : `   ${against[0]} : ${against[1]}, ${against[2].toFixed(3)}`)
      );
    }),
  ].join('\n');
}

/** Play the seeds by every chooser, `jobs` processes over all of them. */
export async function playAll(
  choosers: readonly Chooser[],
  seeds: readonly number[],
  jobs: number,
): Promise<Played[][]> {
  const PER_TASK = 12;
  const works = choosers.flatMap((chooser, of) =>
    Array.from({ length: Math.ceil(seeds.length / PER_TASK) }, (_, k) => ({
      of,
      task: {
        kind: 'play' as const,
        chooser,
        seeds: seeds.slice(k * PER_TASK, (k + 1) * PER_TASK),
      },
      patch: [],
    })),
  );
  const played = choosers.map((): Played[] => []);
  await doAll(works, jobs, (rows, index) => {
    played[works[index]!.of]!.push(...(rows as readonly Played[]));
  });
  return played.map((runs) => runs.sort((a, b) => a.seed - b.seed));
}
