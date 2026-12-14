import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type { JournalEntry, RunJournal } from '../../src/journal/journal';
import { ChaosFailure, KINDS, chaosRun, type ChaosOptions, type ChaosResult } from './chaos';

// 115c — the chaos driver's every-commit seeds (chaos.ts says what it sends
// and checks). `npm run chaos -- --seeds=N` sweeps more. The seeds were
// picked from a sweep for being short (WORKLOG §115c); the Gambler's daemon
// grants a redraw every turn, and her bits buy at ports. A change that moves
// a run's streams makes each seed another walk, and a long one times out
// under the whole suite: the slot with no dials was seed 2 until three events
// gained pages and its walk went from 0.7 s to 4 s, then seed 31 (the
// shortest of 40 that kept the census below whole) until act 1's fights were
// retuned and its walk took 5 s; seed 18 is the shortest of 40 that leaves
// both census lists as they are. The
// procedural slot was seed 3 until every strike landed and its walk stopped
// declining a reward and empowering a unit, then seed 5 until act 1 went in
// front and it stopped again, then seed 32 until act 1's waves shrank, then
// seed 3 again until the bow slowed and the rioter took a point of defense
// and it stopped empowering, then seed 9 until power's growth draw came out
// and it stopped doing both; seed 32 is the shortest of 40 that does both. The
// Gambler's slot was seed 4 until act 1 went in front and its walk grew to 34
// battles, 8.7 s alone, then seed 3 until act 1's waves shrank and it stopped
// redrawing and docking, then seed 12 until the bow slowed and it stopped
// redrawing and recruiting, then seed 31 until power's growth draw came out and
// it stopped redrawing, then seed 32 (the shortest of 40 that redraws, docks
// at a port, recruits and rests, the rest added then since no other slot
// rests) until the ronin took its whirlwind and the walk stopped buying a
// packet; seed 11, the one of 80 that did all of that and bought a packet
// while leaving both census lists as they are (2.1 s alone), did all but
// the redraw since the puma's pounce moved the walks. No seed of 120 then
// redrew, bought a packet and rested inside a slot's time (two did, in 6 s
// and 12 s alone), so the redraw went to a second Gambler slot: seed 69, the
// shortest of 120 that redraws and leaves both lists as they are (0.2 s
// alone). The first Gambler slot was seed 11 until the bow and five other
// weapons freed their wielders between shots and its walk stopped buying a
// unit at a port and resting; seed 2 is the shorter of the two of 80 that do
// both and leave both lists as they are (1.3 s alone, the other 6.8 s).
// Once four authored layouts joined the pools, seed 2 stopped buying a unit
// and resting and seed 69 bought a daemon, so the two Gambler slots were
// re-picked together from 160 seeds, the pair whose longer walk is
// shortest of the 244 that leave both lists as they are: seed 150, which
// buys a unit at a port (2.0 s alone), and seed 116, which redraws, rests
// and declines (1.2 s alone). The
// two-hop slot was seed 6 until that draw came out and its walk
// stopped clearing a sector, then seed 32 until the grenade's stun moved the
// walks and none of the four declined a reward, then seed 1 until the
// puma's pounce moved them and it stopped clearing one; seed 8 is the
// shortest of 40 that clears one (0.6 s alone), the decline left then to
// seed 11.
// Once a won battle could offer to press on and a half-fought camp stopped
// holding it open, seed 8 stopped clearing a sector and seed 150 buying a
// unit. Seeds 41 and 164 took their slots: of 622 sets that keep the other
// three and leave both lists as they are, the one with the least time.
// Once the camps grew, seed 18 stopped empowering a unit and seed 164 buying
// one and paying to remove one. Seeds 55 and 40 took their slots: of 301
// pairs (120 seeds with no dials, 300 Gamblers) that keep the other three
// and leave both lists as they are, the one with the least time.
//
// A seed takes under 1 s alone and up to about 3 s beside the whole suite,
// which failed the default 5 s under load with nothing wrong. 15 s leaves
// room for that and still trips on a long walk: the seeds run 3 to 7 times
// slower beside the suite, so a walk of 4 s alone takes 13 s or more there.
const SEED_TIMEOUT_MS = 15_000;
const EVERY_COMMIT: ReadonlyArray<readonly [number, string]> = [
  [32, 'hops=3&layout=procedural'],
  [55, ''],
  [41, 'sectorHops=2'],
  [40, 'character=gambler&bits=300'],
  [116, 'character=gambler&bits=300'],
];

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
    expect([...orders].sort()).toEqual([
      'atWill',
      'clearObjective',
      'engage enemy',
      'engage neutral',
      'engage tile',
      'focus enemy',
      'focus neutral',
      'focus tile',
      'hold',
      'pressOn',
      'withdraw',
    ]);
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
    expect(KINDS.filter(changesTheRun).sort()).toEqual([
      'acceptReward',
      'advanceTurn',
      'buyPortUnit',
      'chooseEventOption',
      'chooseRecruit',
      'chooseRestOption',
      'declineReward',
      'discardPacket',
      'dismissPromotion',
      'dismissSectorCleared',
      'empowerUnit',
      'enterNode',
      'leavePort',
      'passGrant',
      'passRecruit',
      'payToRemoveUnit',
      'redrawCards',
      'usePacket',
    ]);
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
