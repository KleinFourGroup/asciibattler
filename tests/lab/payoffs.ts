/**
 * What pays in bits, in offers or by an event's choice, over the rest of the
 * run. One chooser plays whole runs, each kept as it enters an act and as it
 * opens an event (forks.ts), and the rest of the run is played again from
 * there with the thing changed.
 *
 * The measure is the morale the rest of the run pays, in a pool too deep to
 * run out: the currency of the units and the items. Whether the run was won
 * would do too, and needs about ten times the runs to show 50 bits.
 */

import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DAEMONS } from '../../src/config/daemons';
import type { RunSnapshot } from '../../src/run/Run';
import { unpack } from './doors';
import type { Fork, Forked, Stem, Taken } from './forks';
import { type Chooser, type Played } from './play';
import { deepPatch } from './fight';
import { codeId, SHIPPED_MAX, type MeasureOptions } from './measure';
import type { Patch } from './patch';
import { DEFAULT_JOBS, doAll } from './pool';
import { groupedMean, type Mean } from './stats';
import { WORTHS } from './valued';
import type { Task } from './worker';
import { FIGHTING_DAEMONS } from './worth';

export interface Payoff {
  readonly what: string;
  /** The act it was had from the start of. */
  readonly act: number;
  /** Morale saved over the rest of the run. */
  readonly saved: Mean;
}

const KEPT_ROOT = join('output', 'lab', 'kept-runs');
/** What a run rests on beside the code of its fights. */
const CHOICE = ['play', 'valued', 'forks'].map((f) => `tests/lab/${f}.ts`).concat(WORTHS);
const chunks = <T>(list: readonly T[], size: number): T[][] =>
  Array.from({ length: Math.ceil(list.length / size) }, (_, k) =>
    list.slice(k * size, (k + 1) * size),
  );

/** The answers to `asks`, each kept under its name in a file for this code
 *  and chooser, and played only where it isn't there yet. */
async function kept<Ask, Row>(
  kind: 'stems' | 'forks' | 'ways',
  chooser: Chooser,
  asks: ReadonlyMap<string, Ask>,
  perTask: number,
  taskOf: (some: readonly Ask[]) => Task,
  patch: readonly Patch[],
  { jobs = DEFAULT_JOBS, onProgress }: MeasureOptions,
): Promise<Map<string, Row>> {
  const runs = createHash('sha1');
  for (const file of CHOICE) runs.update(readFileSync(file));
  const key = JSON.stringify({ kind, code: codeId(), runs: runs.digest('hex'), chooser, patch });
  const file = join(
    KEPT_ROOT,
    `${createHash('sha1').update(key).digest('hex').slice(0, 16)}.jsonl`,
  );
  const answers = new Map<string, Row>();
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split('\n').slice(1).filter(Boolean)) {
      const [name, row] = JSON.parse(line) as [string, Row];
      if (asks.has(name)) answers.set(name, row);
    }
  } else {
    mkdirSync(KEPT_ROOT, { recursive: true });
    writeFileSync(file, `${key}\n`);
  }
  // Long and short runs mixed, so that no process is left with the long ones.
  const order = (name: string): string => createHash('sha1').update(name).digest('hex');
  const missing = [...asks.keys()]
    .filter((name) => !answers.has(name))
    .sort((a, b) => (order(a) < order(b) ? -1 : 1));
  const tasks = chunks(missing, perTask);
  let done = 0;
  await doAll(
    tasks.map((names) => ({ task: taskOf(names.map((name) => asks.get(name)!)), patch })),
    jobs,
    (rows, index) => {
      const named = (rows as readonly Row[]).map((row, k) => [tasks[index]![k]!, row] as const);
      for (const [name, row] of named) answers.set(name, row);
      appendFileSync(file, named.map((pair) => `${JSON.stringify(pair)}\n`).join(''));
      onProgress?.((done += rows.length), missing.length);
    },
  );
  return answers;
}

export async function collectStems(
  seeds: readonly number[],
  chooser: Chooser,
  options: MeasureOptions,
  patch: readonly Patch[] = [],
): Promise<{ runs: Played[]; stems: Stem[] }> {
  const rows = await kept<number, { run: Played; stems: Stem[] }>(
    'stems',
    chooser,
    new Map(seeds.map((seed) => [String(seed), seed])),
    8,
    (some) => ({ kind: 'stems', seeds: some, chooser }),
    patch,
    options,
  );
  const inOrder = seeds.map((seed) => rows.get(String(seed))!);
  return { runs: inOrder.map((r) => r.run), stems: inOrder.flatMap((r) => r.stems) };
}

/** Play every fork, `null` where a choice couldn't be taken. In a deep pool
 *  every run goes to its end, and what it paid compares; in the game's own,
 *  whether it was won does. */
export async function playForks(
  forks: readonly Fork[],
  chooser: Chooser,
  deep: boolean,
  options: MeasureOptions,
  patch: readonly Patch[] = [],
): Promise<(Forked | null)[]> {
  const nameOf = ({ stem, ...change }: Fork): string => `${stem.id} ${JSON.stringify(change)}`;
  const rows = await kept<Fork, Forked | null>(
    'forks',
    chooser,
    new Map(forks.map((fork) => [nameOf(fork), fork])),
    14,
    (some) => ({ kind: 'forks', forks: some, chooser }),
    [...(deep ? [deepPatch(SHIPPED_MAX)] : []), ...patch],
    options,
  );
  return forks.map((fork) => rows.get(nameOf(fork))!);
}

/** Play every fork's event by its way, up to the next step on the map. */
export async function playWays(
  forks: readonly Fork[],
  chooser: Chooser,
  options: MeasureOptions,
  patch: readonly Patch[] = [],
): Promise<(Taken | null)[]> {
  const nameOf = ({ stem, way }: Fork): string => `${stem.id} ${JSON.stringify(way)}`;
  const rows = await kept<Fork, Taken | null>(
    'ways',
    chooser,
    new Map(forks.map((fork) => [nameOf(fork), fork])),
    60,
    (some) => ({ kind: 'ways', forks: some, chooser }),
    [deepPatch(SHIPPED_MAX), ...patch],
    options,
  );
  return forks.map((fork) => rows.get(nameOf(fork))!);
}

/** The daemons no single fight can price, and two it can, to compare. */
export const PAYING_DAEMONS = DAEMONS.map((d) => d.id).filter(
  (id) => !FIGHTING_DAEMONS.includes(id),
);
const BESIDE = ['leech-jar', 'mars'];
/** The bits given to price a bit: a port's worth of them. */
export const BITS = 50;

/** What bits and each of those daemons save the rest of a run, had from the
 *  start of an act, on the first `n` runs that get there. */
export async function readPayoffs(
  stems: readonly Stem[],
  n: number,
  chooser: Chooser,
  options: MeasureOptions,
): Promise<Payoff[]> {
  const starts = [1, 2, 3].flatMap((act) =>
    stems.filter((s) => s.event === null && s.act === act).slice(0, n),
  );
  const has = new Map(
    starts.map((s) => [s.id, (JSON.parse(unpack(s)) as RunSnapshot).daemonIds as string[]]),
  );
  const sides: { what: string; fork: (stem: Stem) => Fork }[] = [
    { what: 'as it was', fork: (stem) => ({ stem }) },
    { what: 'more bits', fork: (stem) => ({ stem, bits: BITS }) },
    ...[...PAYING_DAEMONS, ...BESIDE].flatMap((daemon) =>
      [true, false].map((owned) => ({
        what: `${daemon} ${owned ? 'owned' : 'not owned'}`,
        // The run as it was is one of the two.
        fork: (stem: Stem): Fork =>
          has.get(stem.id)!.includes(daemon) === owned
            ? { stem }
            : { stem, change: { daemon, owned } },
      })),
    ),
  ];
  const answers = await playForks(
    sides.flatMap((side) => starts.map(side.fork)),
    chooser,
    true,
    options,
  );
  const paid = (side: number, i: number): number => answers[side * starts.length + i]!.paid;
  return [1, 2, 3].flatMap((act) => {
    const mine = starts.map((s, i) => ({ s, i })).filter(({ s }) => s.act === act);
    const against = (what: string, a: number, b: number): Payoff => ({
      what,
      act,
      saved: groupedMean(
        mine.map(({ s, i }) => ({ group: s.seed, value: paid(b, i) - paid(a, i) })),
      ),
    });
    return [
      against(`${BITS} bits`, 1, 0),
      ...[...PAYING_DAEMONS, ...BESIDE].map((daemon, k) => against(daemon, 2 + 2 * k, 3 + 2 * k)),
    ];
  });
}

const pm = ({ mean, se }: Mean): string =>
  `${mean < 0 ? '−' : '+'}${Math.abs(mean).toFixed(1)} ± ${se.toFixed(1)}`;

export const payoffsText = (rows: readonly Payoff[]): string =>
  [
    'morale the rest of the run pays less for it, had from the start of act 1, 2, 3',
    ...[...new Set(rows.map((r) => r.what))].map(
      (what) =>
        `  ${what.padEnd(18)}${rows
          .filter((r) => r.what === what)
          .map((r) => pm(r.saved).padStart(14))
          .join('')}`,
    ),
    `  runs              ${[1, 2, 3].map((act) => String(rows.find((r) => r.act === act)?.saved.n ?? 0).padStart(14)).join('')}`,
  ].join('\n');
