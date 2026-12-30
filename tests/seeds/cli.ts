/**
 * `npm run reseed [-- --all --seeds=N --jobs=N --dry]` — make the tests'
 * hand-picked seeds good again after a change to play (slots.ts).
 *
 * It plays every slot's present seed first. A slot whose seed still does what
 * its test needs is left alone, so a change moves as few picks as it must;
 * `--all` picks every slot again, for when the picks have grown long. A
 * broken slot tries seeds 1 to N and takes the one with the fewest ticks,
 * which are the same on every machine where milliseconds are not. The five
 * chaos slots are chosen together, the least ticks in all.
 *
 * It writes picks.json (`--dry` doesn't) and exits 1 if a slot found nothing:
 * widen `--seeds`, or change what the test asks.
 */

import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { CHAOS_COVER, CHAOS_SLOTS, SLOTS, type Measured, type SlotName } from './slots';

const PICKS_PATH = fileURLToPath(new URL('./picks.json', import.meta.url));
const arg = (name: string): string | undefined =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const flag = (name: string): boolean => process.argv.includes(`--${name}`);

interface Job {
  readonly slot: SlotName;
  readonly seed: number;
}
type Row = Job & Measured & { readonly error?: string };

function measure({ slot, seed }: Job): Row {
  try {
    return { slot, seed, ...SLOTS[slot].measure(seed) };
  } catch (error) {
    // A seed that throws serves nothing, and its message is worth seeing.
    return { slot, seed, ticks: Infinity, ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Measure `list` on `jobs` child processes, each taking every jobs-th row. */
async function measureAll(list: readonly Job[], jobs: number): Promise<Row[]> {
  const shares = Array.from({ length: Math.min(jobs, list.length) }, (_, k) => list.filter((_job, i) => i % jobs === k));
  const parts = await Promise.all(
    shares.map(
      (share) =>
        new Promise<Row[]>((resolve, reject) => {
          const child = spawn(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), '--worker'], {
            stdio: ['pipe', 'pipe', 'inherit'],
          });
          let out = '';
          child.stdout.on('data', (d: Buffer) => (out += d.toString()));
          child.on('error', reject);
          child.on('exit', (code) => {
            const rows = out.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row);
            if (code !== 0 || rows.length !== share.length) {
              reject(new Error(`a worker exited ${code} with ${rows.length} of its ${share.length} rows`));
            } else resolve(rows);
          });
          child.stdin.end(JSON.stringify(share));
        }),
    ),
  );
  // JSON has no Infinity: a seed that threw comes back with null ticks.
  return parts.flat().map((r) => (r.error === undefined ? r : { ...r, ticks: Infinity }));
}

/** The five chaos seeds that cover the need between them in the fewest ticks. */
function chooseChaos(rows: readonly Row[]): Map<SlotName, number> | null {
  const bit = new Map(CHAOS_COVER.map((name, i) => [name, 1n << BigInt(i)]));
  const full = (1n << BigInt(CHAOS_COVER.length)) - 1n;
  type Best = { readonly ticks: number; readonly seeds: readonly number[] };
  let best = new Map<bigint, Best>([[0n, { ticks: 0, seeds: [] }]]);
  for (const slot of CHAOS_SLOTS) {
    // A seed is worth keeping only as the shortest with its cover.
    const byCover = new Map<bigint, Row>();
    for (const row of rows) {
      if (row.slot !== slot || !row.ok) continue;
      const cover = row.covers!.reduce((mask, name) => mask | (bit.get(name) ?? 0n), 0n);
      const had = byCover.get(cover);
      if (had === undefined || row.ticks < had.ticks) byCover.set(cover, row);
    }
    const next = new Map<bigint, Best>();
    for (const [mask, so] of best) {
      for (const [cover, row] of byCover) {
        // Two slots play the same dials; the same seed twice adds nothing.
        const joined = mask | cover;
        const ticks = so.ticks + row.ticks;
        const had = next.get(joined);
        if (had === undefined || ticks < had.ticks) next.set(joined, { ticks, seeds: [...so.seeds, row.seed] });
      }
    }
    best = next;
  }
  const found = best.get(full);
  return found === undefined ? null : new Map(CHAOS_SLOTS.map((slot, i) => [slot, found.seeds[i]!]));
}

async function main(): Promise<void> {
  const seeds = Number(arg('seeds') ?? 120);
  const jobs = Number(arg('jobs') ?? Math.min(11, Math.max(1, cpus().length - 1)));
  const picks = JSON.parse(readFileSync(PICKS_PATH, 'utf8')) as Record<SlotName, number>;
  const names = Object.keys(SLOTS) as SlotName[];
  const isChaos = (slot: SlotName): boolean => (CHAOS_SLOTS as readonly string[]).includes(slot);

  const now = await measureAll(names.map((slot) => ({ slot, seed: picks[slot] })), jobs);
  const chaosHolds = chooseChaos(now) !== null;
  const holds = (slot: SlotName): boolean => (isChaos(slot) ? chaosHolds : now.find((r) => r.slot === slot)!.ok);
  const broken = names.filter((slot) => flag('all') || !holds(slot));
  for (const slot of names) {
    const row = now.find((r) => r.slot === slot)!;
    console.log(`${holds(slot) ? 'holds ' : 'BROKEN'} ${slot}: seed ${row.seed}, ${row.ticks} ticks${row.error ? ` (${row.error})` : ''}`);
  }
  if (broken.length === 0) return;

  const list = Array.from({ length: seeds }, (_, i) => broken.map((slot) => ({ slot, seed: i + 1 }))).flat();
  console.log(`trying seeds 1 to ${seeds} for ${broken.length} slot(s), ${list.length} runs on ${jobs} processes`);
  const rows = await measureAll(list, jobs);
  const chosen = new Map<SlotName, number>();
  if (broken.some(isChaos)) for (const [slot, seed] of chooseChaos(rows) ?? []) chosen.set(slot, seed);
  for (const slot of broken.filter((s) => !isChaos(s))) {
    const best = rows.filter((r) => r.slot === slot && r.ok).sort((a, b) => a.ticks - b.ticks || a.seed - b.seed)[0];
    if (best !== undefined) chosen.set(slot, best.seed);
  }
  let missing = 0;
  for (const slot of broken) {
    const mine = rows.filter((r) => r.slot === slot);
    const seed = chosen.get(slot);
    if (seed === undefined) missing++;
    console.log(
      `${slot}: ${seed === undefined ? `NOTHING in ${seeds} seeds` : `seed ${picks[slot]} -> ${seed}, ${mine.find((r) => r.seed === seed)!.ticks} ticks`}` +
        ` (${mine.filter((r) => r.ok).length} of ${seeds} serve${isChaos(slot) ? ' alone; the five are chosen together' : ''}; needs: ${SLOTS[slot].need})`,
    );
    if (seed !== undefined) picks[slot] = seed;
  }
  const threw = rows.filter((r) => r.error !== undefined);
  for (const row of threw.slice(0, 5)) console.log(`seed ${row.seed} of ${row.slot} threw: ${row.error}`);
  if (threw.length > 0) console.log(`${threw.length} seed(s) threw; a chaos seed that throws has found a bug`);
  if (flag('dry')) console.log('--dry: picks.json left as it was');
  else writeFileSync(PICKS_PATH, `${JSON.stringify(picks, null, 2)}\n`);
  if (missing > 0) process.exitCode = 1;
}

if (flag('worker')) {
  let input = '';
  for await (const chunk of process.stdin) input += String(chunk);
  for (const job of JSON.parse(input) as Job[]) console.log(JSON.stringify(measure(job)));
} else await main();
