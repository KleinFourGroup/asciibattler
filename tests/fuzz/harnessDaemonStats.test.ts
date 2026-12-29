/**
 * L1c3 guarantee (5) — the per-daemon bucketing, split out of
 * `harnessDaemon.test.ts` at 73b: this single case drives three full 4-hop
 * runs a daemon and is the whole fuzz suite's tail bound. Same test,
 * byte-identical assertions; only the file boundary moved.
 */

import { describe, it, expect } from 'vitest';
import { runOne } from './harness';
import { SHORT } from './shortRun';
import { makeStrategy } from './strategies/registry';
import { perDaemonStats } from './reporters';
import { DAEMONS } from '../../src/config/daemons';

const strat = () => makeStrategy('greedy')!;

describe('harness daemon arm (L1c3) — per-daemon bucketing', () => {
  // Three runs a daemon in the catalog, so it grows with the catalog and with
  // how long a battle is. It is CPU work with nothing to wait on, and its
  // length says nothing about performance. Beside the rest of the smoke it
  // takes about 55 s (2026-12-29); under the coverage tool beside another
  // suite it took 300 when it took 90 alone.
  it('perDaemonStats buckets a batch by carried idol, sorted', () => {
    // 63c — the run-start roll is retired (a default run always carries the
    // Soldier's Mars now), so the idol spread is forced per-arm: three runs
    // per idol via the fixed arm exercises the bucketing exactly as the old
    // rolled batch did.
    const results = DAEMONS.flatMap((d, i) =>
      [1, 2, 3].map((s) =>
        runOne(s + i * 3, strat(), { ...SHORT, daemon: { kind: 'fixed', id: d.id } }),
      ),
    );
    const buckets = perDaemonStats(results);
    expect(buckets.length).toBe(DAEMONS.length); // one bucket per forced idol
    const keys = buckets.map((b) => b.daemon);
    expect([...keys].sort()).toEqual(keys); // stable sorted output
    for (const k of keys) expect(DAEMONS.some((d) => d.id === k)).toBe(true);
    const total = buckets.reduce((acc, b) => acc + b.stats.totalRuns, 0);
    expect(total).toBe(results.length);
  }, 600_000);
});
