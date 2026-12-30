/** One of the lab's processes (pool.ts): a task as JSON on stdin, a row of
 *  JSON on stdout for each run or fight in it. */

import { writeSync } from 'node:fs';
import { HEALTH } from '../../src/config/health';
import type { BotName } from './bots';
import { collect, type Door } from './doors';
import { DEEP, fight, type FightOptions } from './fight';

export type Task =
  | { readonly kind: 'runs'; readonly seeds: readonly number[]; readonly bot: BotName }
  | {
      readonly kind: 'fights';
      readonly doors: readonly Door[];
      readonly options: FightOptions;
      /** The config files that were patched, each of which must have loaded. */
      readonly patched: readonly string[];
    };

let input = '';
for await (const chunk of process.stdin) input += String(chunk);
const task = JSON.parse(input) as Task;
const row = (value: unknown): void => void writeSync(1, `${JSON.stringify(value)}\n`);

if (task.kind === 'runs') {
  for (const seed of task.seeds) row(collect(seed, task.bot));
} else {
  const loaded =
    (globalThis as unknown as { __labPatched?: Set<string> }).__labPatched ?? new Set<string>();
  const missed = task.patched.filter((file) => !loaded.has(file));
  if (missed.length > 0)
    throw new Error(
      `lab: nothing in a fight reads ${missed.join(', ')}, so its patch changed nothing`,
    );
  if (task.options.asSaved !== true && HEALTH.playerHealthMax <= DEEP)
    throw new Error('lab: the pool was not made deep');
  for (const door of task.doors) row(fight(door, task.options));
}
