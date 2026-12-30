import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { JournalEntry, RunJournal } from '../../src/journal/journal';
import { CHAOS_CHANGES, CHAOS_ORDERS, CHAOS_SLOTS, picked } from '../seeds/slots';
import { ChaosFailure, KINDS, chaosRun, type ChaosOptions, type ChaosResult } from './chaos';

// 115c — the chaos driver's every-commit seeds (chaos.ts says what it sends
// and checks). `npm run chaos -- --seeds=N` sweeps more. The five are picked
// together, the shortest set that changes the run by every kind in
// `CHAOS_CHANGES` and by no other; a change to play moves them, and
// `npm run reseed` picks them again (tests/seeds/slots.ts). The Gambler's
// daemon grants a redraw every turn, and her bits buy at ports.
//
// A seed takes under 1 s alone and up to about 3 s beside the whole suite.
// Its limit is half the suite's 30 s, to trip on a long walk: the seeds run
// 3 to 7 times slower beside the suite, so a walk of 4 s alone takes 13 s or
// more there.
const SEED_TIMEOUT_MS = 15_000;
const EVERY_COMMIT = CHAOS_SLOTS.map((slot) => {
  const { seed, dials } = picked(slot);
  return [seed, dials] as const;
});

const dir = mkdtempSync(join(tmpdir(), 'chaos-test-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** The driver's failure for a planted run, or a test failure if it passed. */
function failureOf(options: ChaosOptions): ChaosFailure {
  try {
    chaosRun({ journalDir: dir, ...options });
  } catch (error) {
    if (error instanceof ChaosFailure) return error;
    throw error;
  }
  throw new Error('the planted run passed');
}

describe('115c — the chaos driver', () => {
  const results: ChaosResult[] = [];

  it.each(EVERY_COMMIT.map(([seed, dials]) => [seed, dials || '(no dials)', dials] as const))(
    'seed %i, %s: green',
    { timeout: SEED_TIMEOUT_MS },
    (seed, _name, dials) => {
      const result = chaosRun({ seed, dials, journalDir: dir });
      expect(result.battles).toBeGreaterThan(0);
      expect(result.roundTrips).toBeGreaterThan(result.battles);
      results.push(result);
    },
  );

  it('the census: across those seeds every command kind is sent, and every kind of order', () => {
    expect(results).toHaveLength(EVERY_COMMIT.length);
    const sent = new Set(results.flatMap((r) => Object.keys(r.census)));
    expect(KINDS.filter((k) => !sent.has(k))).toEqual([]);
    const orders = new Set(results.flatMap((r) => Object.keys(r.orders)));
    expect([...orders].sort()).toEqual(CHAOS_ORDERS);
  });

  it('the census: which kinds change the run on those seeds, and which are only ever sent', () => {
    // Sending a kind shows the driver can form it. Only a command that
    // changes the run reaches the code that applies it, so that is what a
    // change to that code can lean on. A kind counts here when one command of
    // it changed the run's text on any seed above (`applied`, chaos.ts). Both
    // lists are pinned, so the test fails when a kind stops changing the run
    // and when one starts to: either way the driver's reach has moved and
    // whoever moved it should know.
    const changesTheRun = (kind: string): boolean => results.some((r) => (r.census[kind]?.applied ?? 0) > 0);
    expect(KINDS.filter(changesTheRun).sort()).toEqual(CHAOS_CHANGES);
    // The driver's blind side on these five seeds. The journal corpus
    // (tests/fuzz/corpus) reaches all of them.
    expect(KINDS.filter((kind) => !changesTheRun(kind)).sort()).toEqual([
      'buyPortDaemon',
      'buyPortPacket',
      'sellPacket',
    ]);
  });

  describe('each check fails on its plant, naming the seed and writing the journal', () => {
    const [seed, dials] = EVERY_COMMIT[0]!;

    it('a round trip that changes the run', () => {
      const failure = failureOf({ seed, dials, plant: { roundTrip: (snap) => void (snap.bits += 1) } });
      expect(failure.message).toContain(`chaos seed ${seed} (${dials})`);
      expect(failure.message).toContain("the round trip changed the run at the 'map' phase");
      expect(failure.journalPath).not.toBeNull();
      const journal = JSON.parse(readFileSync(failure.journalPath!, 'utf8')) as RunJournal;
      expect(journal.segments[0]!.end!.reason).toBe('abandoned');
    });

    it('two units on one cell', () => {
      const failure = failureOf({ seed, dials, plant: { overlap: { battle: 0, tick: 5 } } });
      expect(failure.message).toContain('battle 0, tick 5: cell(s)');
      expect(existsSync(failure.journalPath!)).toBe(true);
    });

    it('a command that must be a no-op and changed the run', () => {
      const failure = failureOf({ seed, dials, plant: { strictProgress: true } });
      expect(failure.message).toMatch(/an illegal \{"kind":"\w+".*\} in the '\w+' phase changed the run/);
    });

    it('a journal that replays elsewhere', () => {
      const failure = failureOf({
        seed,
        dials,
        plant: {
          journal: (journal) => {
            const entries = journal.segments[0]!.entries as JournalEntry[];
            const at = entries.findIndex((e) => e.t === 'run' && e.command.kind === 'enterNode');
            entries.splice(at, 1);
          },
        },
      });
      // The replay either refuses mid-way or ends on another hash.
      expect(failure.message).toMatch(new RegExp(`^chaos seed ${seed} .*: (replayJournal: |its journal replayed to)`));
    });
  });
});
