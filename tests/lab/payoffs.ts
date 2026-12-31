/**
 * What pays in bits, in offers or by an event's choice, over the rest of the
 * run: `npm run lab -- payoffs`. One chooser plays whole runs, each kept as
 * it enters an act and as it opens an event (forks.ts), and the rest of the
 * run is played again from there with the thing changed.
 *
 * Runs won is the measure, and the two sides are the same run up to the
 * change, so what counts is the runs one side wins and the other loses.
 */

import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DAEMONS } from '../../src/config/daemons';
import { EVENT_IDS, getEvent } from '../../src/config/events';
import type { RunSnapshot } from '../../src/run/Run';
import { unpack } from './doors';
import { waysThrough, type Fork, type Forked, type Stem } from './forks';
import { type Chooser, type Played } from './play';
import { codeId, type MeasureOptions } from './measure';
import { DEFAULT_JOBS, doAll } from './pool';
import { groupedMean, meanOf, type Mean } from './stats';
import { WORTHS } from './valued';
import type { Task } from './worker';
import { FIGHTING_DAEMONS } from './worth';

export interface Payoff {
  readonly what: string;
  readonly act: number | null;
  /** Of the runs played on from there, the share won, in points of a hundred,
   *  over the side it is read against, and that side's own share. */
  readonly over: Mean;
  readonly base: number;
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
  kind: 'stems' | 'forks',
  chooser: Chooser,
  asks: ReadonlyMap<string, Ask>,
  perTask: number,
  taskOf: (some: readonly Ask[]) => Task,
  { jobs = DEFAULT_JOBS, onProgress }: MeasureOptions,
): Promise<Map<string, Row>> {
  const runs = createHash('sha1');
  for (const file of CHOICE) runs.update(readFileSync(file));
  const key = JSON.stringify({ kind, code: codeId(), runs: runs.digest('hex'), chooser });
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
    tasks.map((names) => ({ task: taskOf(names.map((name) => asks.get(name)!)), patch: [] })),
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
): Promise<{ runs: Played[]; stems: Stem[] }> {
  const rows = await kept<number, { run: Played; stems: Stem[] }>(
    'stems',
    chooser,
    new Map(seeds.map((seed) => [String(seed), seed])),
    8,
    (some) => ({ kind: 'stems', seeds: some, chooser }),
    options,
  );
  const inOrder = seeds.map((seed) => rows.get(String(seed))!);
  return { runs: inOrder.map((r) => r.run), stems: inOrder.flatMap((r) => r.stems) };
}

/** Play every fork, `null` where a choice couldn't be taken. */
export async function playForks(
  forks: readonly Fork[],
  chooser: Chooser,
  options: MeasureOptions,
): Promise<(Forked | null)[]> {
  const nameOf = ({ stem, ...change }: Fork): string => `${stem.id} ${JSON.stringify(change)}`;
  const rows = await kept<Fork, Forked | null>(
    'forks',
    chooser,
    new Map(forks.map((fork) => [nameOf(fork), fork])),
    14,
    (some) => ({ kind: 'forks', forks: some, chooser }),
    options,
  );
  return forks.map((fork) => rows.get(nameOf(fork))!);
}

const points = (rows: readonly { group: number; won: number }[]): Mean =>
  groupedMean(rows.map(({ group, won }) => ({ group, value: 100 * won })));

/** The daemons no single fight can price, and two it can, to compare. */
export const PAYING_DAEMONS = DAEMONS.map((d) => d.id).filter(
  (id) => !FIGHTING_DAEMONS.includes(id),
);
const BESIDE = ['minerva', 'leech-jar', 'mars'];

export async function readPayoffs(
  stems: readonly Stem[],
  chooser: Chooser,
  options: MeasureOptions,
): Promise<Payoff[]> {
  const starts = stems.filter((s) => s.event === null);
  const has = new Map(
    starts.map((s) => [s.id, (JSON.parse(unpack(s)) as RunSnapshot).daemonIds as string[]]),
  );
  const sides: { what: string; fork: (stem: Stem) => Fork }[] = [
    { what: 'as it was', fork: (stem) => ({ stem }) },
    { what: '50 bits more', fork: (stem) => ({ stem, bits: 50 }) },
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
    options,
  );
  const won = (side: number, i: number): number => Number(answers[side * starts.length + i]!.won);
  return [1, 2, 3].flatMap((act) => {
    const mine = starts.map((s, i) => ({ s, i })).filter(({ s }) => s.act === act);
    const against = (what: string, a: number, b: number): Payoff => ({
      what,
      act,
      over: points(mine.map(({ s, i }) => ({ group: s.seed, won: won(a, i) - won(b, i) }))),
      base: 100 * meanOf(mine.map(({ i }) => won(b, i))).mean,
    });
    return [
      against('50 bits', 1, 0),
      ...[...PAYING_DAEMONS, ...BESIDE].map((daemon, k) => against(daemon, 2 + 2 * k, 3 + 2 * k)),
    ];
  });
}

export interface EventWay {
  readonly event: string;
  /** The labels chosen, page by page. */
  readonly labels: readonly string[];
  readonly way: Readonly<Record<string, string>>;
  /** Over the event's other ways together, in points of a hundred. */
  readonly over: Mean;
  readonly won: number;
}

/** Every way through every event, on the stems where each can be taken. */
export async function readEvents(
  stems: readonly Stem[],
  n: number,
  chooser: Chooser,
  options: MeasureOptions,
): Promise<EventWay[]> {
  const plan = EVENT_IDS.flatMap((event) => {
    const mine = stems.filter((s) => s.event === event).slice(0, n);
    return waysThrough(event).map((way) => ({ event, way, mine }));
  });
  const answers = await playForks(
    plan.flatMap(({ way, mine }) => mine.map((stem) => ({ stem, way }))),
    chooser,
    options,
  );
  let at = 0;
  const sides = plan.map((p) => ({ ...p, rows: answers.slice(at, (at += p.mine.length)) }));
  return EVENT_IDS.flatMap((event) => {
    const mine = sides.filter((s) => s.event === event);
    const all = mine[0]!.mine
      .map((stem, i) => ({ stem, i }))
      .filter(({ i }) => mine.every((s) => s.rows[i] !== null));
    return mine.map((side, w): EventWay => {
      const others = mine.filter((_, o) => o !== w);
      return {
        event,
        way: side.way,
        labels: Object.entries(side.way).map(
          ([page, id]) => getEvent(event)!.pages[page]!.choices.find((c) => c.id === id)!.label,
        ),
        over: points(
          all.map(({ stem, i }) => ({
            group: stem.seed,
            won: Number(side.rows[i]!.won) - meanOf(others.map((o) => Number(o.rows[i]!.won))).mean,
          })),
        ),
        won: 100 * meanOf(all.map(({ i }) => Number(side.rows[i]!.won))).mean,
      };
    });
  });
}

const pm = ({ mean, se }: Mean): string =>
  `${mean < 0 ? '−' : '+'}${Math.abs(mean).toFixed(1)} ± ${se.toFixed(1)}`;

export const payoffsText = (rows: readonly Payoff[]): string =>
  [
    'runs won, in points of a hundred, from the start of the act on',
    ...[1, 2, 3].flatMap((act) => {
      const mine = rows.filter((r) => r.act === act);
      return [
        `act ${act}, ${mine[0]!.over.n} runs`,
        ...mine
          .sort((a, b) => b.over.mean - a.over.mean)
          .map(
            (r) =>
              `  ${r.what.padEnd(18)}${pm(r.over).padStart(13)}   without it ${r.base.toFixed(1)}`,
          ),
      ];
    }),
  ].join('\n');

export const eventsText = (ways: readonly EventWay[]): string =>
  [
    'runs won from the event on, by the way through it, over its other ways',
    ...EVENT_IDS.flatMap((event) => {
      const mine = ways.filter((w) => w.event === event);
      return [
        `${event}, ${mine[0]?.over.n ?? 0} runs`,
        ...mine.map(
          (w) =>
            `  ${pm(w.over).padStart(13)}  won ${w.won.toFixed(1).padStart(5)}   ${w.labels.join(' > ')}`,
        ),
      ];
    }),
  ].join('\n');
