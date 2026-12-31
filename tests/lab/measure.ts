/**
 * Fight a list of doors under one version of the game, once: every fight is
 * kept (output/lab/kept/), so the unchanged side of a comparison is fought
 * the first time and read after that, and a longer reading adds to a
 * shorter one.
 *
 * What a kept fight answers for is in its file's name and first line: the
 * supply, the patch, the options, and the code it was fought on. Any change
 * to that code, a comment too, starts a new file.
 */

import { createHash } from 'node:crypto';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_JOBS, doAll } from './pool';
import type { Door, SupplyInfo } from './doors';
import { deepPatch, type Fight, type FightOptions } from './fight';
import type { Patch } from './patch';

const KEPT_ROOT = join('output', 'lab', 'kept');
/** What a fight's outcome rests on. */
const CODE = [
  'config',
  'src/config',
  'src/core',
  'src/sim',
  'src/run',
  'src/bot',
  'tests/fuzz',
  'tests/lab',
];
const SKIP = new Set(['output', 'corpus', 'commands', 'rollout', 'journals']);

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((entry) => {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return SKIP.has(entry.name) ? [] : filesUnder(path);
      return /\.(ts|json)$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
    });
}

let code: string | null = null;
/** A digest of the code and the data a fight is played on. */
export function codeId(): string {
  if (code !== null) return code;
  const hash = createHash('sha1');
  // The readers and the pages don't change a fight, so they may change.
  const fights = new Set([
    'tests/lab/bots.ts',
    'tests/lab/fight.ts',
    'tests/lab/patch.ts',
    'tests/lab/patch-hook.ts',
  ]);
  for (const path of CODE.flatMap(filesUnder)) {
    if (path.startsWith('tests/lab/') && !fights.has(path)) continue;
    hash.update(path).update(readFileSync(path));
  }
  return (code = hash.digest('hex').slice(0, 12));
}

export interface Measurement {
  readonly supply: SupplyInfo;
  readonly patch?: readonly Patch[];
  readonly options: FightOptions;
}

export interface MeasureOptions {
  readonly jobs?: number;
  /** Fight them all again and keep nothing: for a check that they repeat. */
  readonly afresh?: boolean;
  /** Told how many fights are done of how many. */
  readonly onProgress?: (done: number, of: number) => void;
}

/** The pool as the game has it. */
export const SHIPPED_MAX = (
  JSON.parse(readFileSync('config/health.json', 'utf8')) as { playerHealthMax: number }
).playerHealthMax;

/** About how long one process should work before it hands its rows over: a
 *  start costs it 2 to 4 seconds. */
const TASK_SECONDS = 40;
const SECONDS: Record<FightOptions['bot'], number> = { plain: 0.45, search: 4.5 };

/** Several measurements side by side, so that one process pool serves them
 *  all. Each answer maps a door's id to its fight. */
export async function measureAll(
  list: ReadonlyArray<Measurement & { readonly doors: readonly Door[] }>,
  { jobs = DEFAULT_JOBS, afresh = false, onProgress }: MeasureOptions = {},
): Promise<Map<string, Fight>[]> {
  const works: { of: number; doors: Door[]; file: string | null }[] = [];
  const answers = list.map(({ supply, patch = [], options, doors }, of) => {
    const key = { supply: supply.id, code: codeId(), patch, options };
    const file = join(
      KEPT_ROOT,
      `${createHash('sha1').update(JSON.stringify(key)).digest('hex').slice(0, 16)}.jsonl`,
    );
    const answer = new Map<string, Fight>();
    if (!afresh) {
      if (existsSync(file)) {
        for (const line of readFileSync(file, 'utf8').split('\n').slice(1).filter(Boolean)) {
          const kept = JSON.parse(line) as Fight;
          answer.set(kept.id, kept);
        }
      } else {
        mkdirSync(KEPT_ROOT, { recursive: true });
        writeFileSync(file, `${JSON.stringify(key)}\n`);
      }
    }
    const missing = doors.filter((door) => !answer.has(door.id));
    const size = Math.max(1, Math.round(TASK_SECONDS / SECONDS[options.bot]));
    for (let i = 0; i < missing.length; i += size) {
      works.push({ of, doors: missing.slice(i, i + size), file: afresh ? null : file });
    }
    return answer;
  });
  const total = works.reduce((n, w) => n + w.doors.length, 0);
  let done = 0;
  await doAll(
    works.map(({ of, doors }) => {
      const { patch = [], options } = list[of]!;
      const all = options.asSaved === true ? patch : [deepPatch(SHIPPED_MAX), ...patch];
      return {
        task: { kind: 'fights', doors, options, patched: [...new Set(all.map(([file]) => file))] },
        patch: all,
      };
    }),
    jobs,
    (rows, index) => {
      const { of, file } = works[index]!;
      for (const row of rows as readonly Fight[]) answers[of]!.set(row.id, row);
      if (file !== null) appendFileSync(file, rows.map((r) => `${JSON.stringify(r)}\n`).join(''));
      onProgress?.((done += rows.length), total);
    },
  );
  return answers;
}

export async function measure(
  measurement: Measurement,
  doors: readonly Door[],
  options?: MeasureOptions,
): Promise<Map<string, Fight>> {
  return (await measureAll([{ ...measurement, doors }], options))[0]!;
}
