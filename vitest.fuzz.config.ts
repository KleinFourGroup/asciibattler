/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

/**
 * Vitest config for the headless fuzz harness smoke test. The default
 * `vite.config.ts` excludes `tests/fuzz/**` so `npm test` stays fast;
 * `npm run fuzz:smoke` points at this config to flip the inclusion.
 *
 * Smoke-only: this isn't where balance data comes from. Real fuzz runs
 * are `npm run fuzz` (CLI in `tests/fuzz/cli.ts`) — that writes
 * artifacts; this config just asserts the harness still constructs and
 * runs without throwing.
 *
 * `npm run fuzz:smoke` leaves out `parallelRunDecisions.test.ts` by its
 * `--exclude`, and `npm run fuzz:jobs-parity` runs that file alone: it holds a
 * `--jobs` batch byte-identical to a serial one, and runs where that can break
 * (`.githooks/pre-commit`, `scripts/box-batch.sh`). It leaves out the journal
 * corpus's `corpus.test.ts` as well, which a change meant to alter behaviour
 * would fail: that file runs on demand, beside `npm run corpus`.
 *
 * `testTimeout` is raised well above the 5s default: these cases each drive
 * SEVERAL full multi-hop runs, and under the full-suite's parallel CPU
 * contention (20 files at once) a real-battle case can exceed 5s — especially
 * after §36b's deferred moves + pursuit-hold lengthened battles, and again
 * after §45's cooperation changes shifted greedy-run TRAJECTORIES (several
 * seeds run materially deeper/longer — sim content, not compute: the §45c
 * perf probe measured per-tick cost +~1% on equal seeds; 30s → 90s, the 43a
 * precedent). A genuine sim deadlock is caught by the harness tick-cap
 * (resolve-as-draw), NOT this wall-clock guard, so a generous default can't
 * mask a hang. The heaviest corpus sweeps (occupancyInvariant) still set
 * their own higher per-test timeouts.
 */
export default defineConfig({
  test: {
    include: ['tests/fuzz/**/*.test.ts'],
    environment: 'node',
    testTimeout: 90000,
    // 73b — shared-worker module registry, following 73a's main-suite flip.
    // Same contract as vite.config.ts: a test that mutates module-level
    // state MUST restore it, in try/finally, and the setup file checks what
    // `src/config` exports.
    isolate: false,
    setupFiles: ['tests/catalogs.setup.ts'],
  },
});
