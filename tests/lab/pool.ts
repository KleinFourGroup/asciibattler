/** The lab's processes: at most `jobs` at once, each playing one version of
 *  the game (patch-hook.ts) for one task (worker.ts). */

import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import type { Patch } from './patch';
import type { Task } from './worker';

const HOOK = new URL('./patch-hook.ts', import.meta.url).href;
const WORKER = fileURLToPath(new URL('./worker.ts', import.meta.url));

/** 11 on the PC: the cap is 12 over everything running (process/measurement.md),
 *  and the parent is one. */
export const DEFAULT_JOBS = Math.min(11, Math.max(1, cpus().length - 1));

export interface Work {
  readonly task: Task;
  readonly patch: readonly Patch[];
}

/** The rows a task answers with. */
const countOf = (task: Task): number =>
  task.kind === 'fights'
    ? task.doors.length
    : task.kind === 'forks' || task.kind === 'ways'
      ? task.forks.length
      : task.seeds.length;

function one({ task, patch }: Work): Promise<unknown[]> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', '--import', HOOK, WORKER], {
      stdio: ['pipe', 'pipe', 'pipe'],
      env: { ...process.env, LAB_PATCH: JSON.stringify(patch) },
    });
    let out = '';
    let err = '';
    child.stdout.setEncoding('utf8').on('data', (d: string) => (out += d));
    child.stderr.setEncoding('utf8').on('data', (d: string) => (err += d));
    child.on('error', reject);
    child.on('close', (code) => {
      const rows = out.split('\n').filter(Boolean);
      const want = countOf(task);
      if (code !== 0 || rows.length !== want) {
        reject(
          new Error(
            `a lab process exited ${code} with ${rows.length} of ${want} rows\n${err.slice(-2000)}`,
          ),
        );
      } else resolve(rows.map((r) => JSON.parse(r) as unknown));
    });
    // A process that dies as it loads, on a patch the game refuses say, takes
    // its input with it; what it said is told as it closes.
    child.stdin.on('error', () => {});
    child.stdin.end(JSON.stringify(task));
  });
}

/** Do every piece of work, handing each one's rows over as it ends. */
export async function doAll(
  works: readonly Work[],
  jobs: number,
  onDone: (rows: readonly unknown[], index: number) => void,
): Promise<void> {
  let next = 0;
  const lane = async (): Promise<void> => {
    while (next < works.length) {
      const index = next++;
      onDone(await one(works[index]!), index);
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, works.length) }, lane));
}
