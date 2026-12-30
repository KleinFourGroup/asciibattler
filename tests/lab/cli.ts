/**
 * THE FIGHT LAB: `npm run lab -- <command>`.
 *
 *   supply [--name=now] [--from=1] [--count=440]
 *       play whole runs with the plain bot and keep the save that opens each
 *       of their fights, under output/lab/supply/<name>/
 *   check [--name=now] [--n=60]
 *       what every reading rests on, each with its failing control
 *   levels [--name=now] [--n=125]
 *       how hard every encounter is against the signed curve: the searching
 *       bot for the level, up to n fights an encounter
 *
 * `--jobs=N` everywhere; 11 processes by default on the PC.
 */

import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BotName } from './bots';
import { runChecks } from './check';
import {
  headCommit,
  loadSupply,
  SUPPLY_ROOT,
  type Door,
  type SupplyInfo,
  type SupplyRun,
} from './doors';
import { levelsText, readLevels } from './levels';
import { levelsPage } from './levelsPage';
import { DEFAULT_JOBS, doAll } from './pool';

const [command, ...rest] = process.argv.slice(2);
const arg = (name: string): string | undefined =>
  rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const number = (name: string, fallback: number): number => {
  const raw = arg(name);
  const value = raw === undefined ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < 1)
    throw new Error(`--${name} takes a whole number from 1, not '${raw}'`);
  return value;
};
const name = arg('name') ?? 'now';
const jobs = number('jobs', DEFAULT_JOBS);

const sha1 = (text: string): string => createHash('sha1').update(text).digest('hex');

/** A line now and then, for a reading of many minutes. */
let said = performance.now();
const onProgress = (done: number, of: number): void => {
  if (performance.now() - said < 60_000 && done < of) return;
  said = performance.now();
  console.log(`${done} of ${of} fights`);
};

async function supply(): Promise<void> {
  const [from, count, bot] = [number('from', 1), number('count', 440), 'plain' as BotName];
  const dir = join(SUPPLY_ROOT, name);
  // A supply is one batch on one version of the code: never added to.
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const began = performance.now();
  // Runs differ tenfold in length, so a task is a few of them.
  const PER_TASK = 12;
  const tasks = Array.from({ length: Math.ceil(count / PER_TASK) }, (_, k) =>
    Array.from(
      { length: Math.min(PER_TASK, count - k * PER_TASK) },
      (_unused, i) => from + k * PER_TASK + i,
    ),
  );
  const runs: SupplyRun[] = [];
  const digests: string[] = [];
  let doors = 0;
  await doAll(
    tasks.map((seeds) => ({ task: { kind: 'runs', seeds, bot }, patch: [] })),
    jobs,
    (rows, index) => {
      const done = rows as ReadonlyArray<{ run: SupplyRun; doors: Door[] }>;
      runs.push(...done.map((r) => r.run));
      const mine = done.flatMap((r) => r.doors);
      doors += mine.length;
      const text = mine.map((d) => `${JSON.stringify(d)}\n`).join('');
      digests[index] = sha1(text);
      writeFileSync(join(dir, `${String(index).padStart(4, '0')}.jsonl`), text);
    },
  );
  const info: SupplyInfo = {
    name,
    id: sha1(digests.join()).slice(0, 12),
    made: new Date().toISOString(),
    commit: headCommit(),
    bot,
    from,
    count,
    runs: runs.sort((a, b) => a.seed - b.seed),
  };
  writeFileSync(join(dir, 'supply.json'), JSON.stringify(info));
  const reached = [1, 2, 3].map((act) => runs.filter((r) => r.acts >= act).length);
  console.log(
    `supply '${name}': ${count} runs, ${runs.filter((r) => r.outcome === 'complete').length} won, ` +
      `${reached.join(', ')} reached acts 1 to 3; ${doors} fights kept; ${Math.round((performance.now() - began) / 1000)} s`,
  );
}

if (command === 'supply') await supply();
else if (command === 'check')
  process.exitCode = (await runChecks(loadSupply(name), number('n', 60), jobs)) ? 0 : 1;
else if (command === 'levels') {
  const supplied = loadSupply(name);
  const n = number('n', 125);
  const reading = await readLevels(supplied, n, { jobs, onProgress });
  console.log(levelsText(reading));
  console.log(`page: ${levelsPage(supplied, reading, n)}`);
} else {
  console.log("npm run lab -- supply | check | levels   (tests/lab/cli.ts's header has the flags)");
  process.exitCode = 1;
}
