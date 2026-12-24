import { describe, expect, it, vi } from 'vitest';
import type { JournalEntry, RunJournal } from '../../../src/journal/journal';
import { JournalDivergence } from '../../../src/journal/replayJournal';
import { SwapAction } from '../../../src/sim/actions/SwapAction';
import {
  CORPUS,
  TRADE_KINDS,
  loadBaseline,
  loadJournal,
  reachDifferences,
  recordRow,
  replayReach,
  rowId,
  storedIds,
  tradesLost,
} from './corpus';

// THE JOURNAL CORPUS (corpus.ts): every stored journal, replayed on this
// tree, reaches what it reached when it was recorded, event for event. A
// failure here means behaviour changed. If the change was meant, corpus.ts
// says which of `--rebaseline` and `--record` applies, and what has to be
// shown first. Neither `npm test` nor the smoke runs this file (package.json's
// `fuzz:smoke` leaves it out): run it, or `npm run corpus`, on the change
// that claims to leave behaviour alone.

const baseline = loadBaseline();
const ids = CORPUS.map(rowId);

describe('the journal corpus', () => {
  it('the table, the stored journals and the baseline name the same runs', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect(storedIds()).toEqual([...ids].sort());
    expect(Object.keys(baseline).sort()).toEqual([...ids].sort());
    expect(ids.length).toBeGreaterThanOrEqual(30);
  });

  it.each(ids)('%s reaches its baseline', (id) => {
    const { reach } = replayReach(loadJournal(id));
    expect(reachDifferences(baseline[id]!, reach)).toEqual([]);
    expect(reach).toEqual(baseline[id]);
  });

  it('the corpus reaches a win, a loss, every phase a command is sent in, and the kinds the survey found', () => {
    const reaches = Object.values(baseline);
    expect(new Set(reaches.map((r) => r.end))).toEqual(new Set(['defeat', 'victory']));
    const changed = new Set(
      reaches.flatMap((r) => Object.entries(r.commands).flatMap(([kind, [, n]]) => (n > 0 ? [kind] : []))),
    );
    // All 21 kinds since the recording of 2026-11-07; from 2026-11-02 to then
    // it was 20, the packet sale in no row. The five trades rest on the trade
    // row (its own test below); which row reaches each other kind is in
    // corpus.ts's table.
    expect([...changed].sort()).toEqual([
      'acceptReward',
      'advanceTurn',
      'buyPortDaemon',
      'buyPortPacket',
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
      'sellPacket',
      'usePacket',
    ]);
  });

  const tradeRow = CORPUS.find((row) => row.trades)!;

  it('the trade row makes the five port trades on its own', () => {
    expect(tradeRow).toBeDefined();
    expect(tradesLost(baseline[rowId(tradeRow)]!)).toEqual([]);
  });

  /** How often a camp member swaps with scenery as `journal` replays. */
  const scenerySwaps = (journal: RunJournal): number => {
    let swaps = 0;
    const start = SwapAction.prototype.start;
    const spy = vi.spyOn(SwapAction.prototype, 'start').mockImplementation(function (this: SwapAction, unit, world) {
      const partner = world.units.find((u) => u.id === this.partnerId);
      if (unit.team === 'camp' && partner?.team === 'scenery') swaps++;
      start.call(this, unit, world);
    });
    try {
      replayReach(journal);
    } finally {
      spy.mockRestore();
    }
    return swaps;
  };

  it('a camp member swaps with scenery in the row chosen for it, and in no short row', () => {
    const row = CORPUS.find((r) => r.campBesideScenery)!;
    expect(scenerySwaps(loadJournal(rowId(row)))).toBeGreaterThan(0);
    const plain = CORPUS.find((r) => r.quick && r.driver === 'chaos')!;
    expect(scenerySwaps(loadJournal(rowId(plain)))).toBe(0);
  });

  describe('the instrument catches its plants', () => {
    it('the trade row with its port taken out of the script loses the five trades', () => {
      const noPort = { ...tradeRow, dials: tradeRow.dials.replace(/&?script=[^&]*/, '') };
      expect(noPort.dials).not.toContain('port=');
      expect(tradesLost(replayReach(recordRow(noPort)).reach)).toEqual([...TRADE_KINDS]);
    });

    const id = rowId(CORPUS.find((row) => row.quick && row.driver === 'player')!);
    /** The stored journal with its entries passed through `edit`. */
    const edited = (edit: (entries: JournalEntry[]) => void): RunJournal => {
      const journal = loadJournal(id);
      const entries = journal.segments[0]!.entries.map((e) => ({ ...e })) as JournalEntry[];
      edit(entries);
      return { ...journal, segments: [{ ...journal.segments[0]!, entries }] };
    };

    it('an order dropped from a journal changes what it reaches', () => {
      const dropped = edited((entries) => {
        const at = entries.findIndex((e) => e.t === 'order' && e.command.kind === 'setObjective' && e.command.team === 'player');
        expect(at).toBeGreaterThanOrEqual(0);
        entries.splice(at, 1);
      });
      let differences: string[];
      try {
        differences = reachDifferences(baseline[id]!, replayReach(dropped).reach);
      } catch (error) {
        if (!(error instanceof JournalDivergence)) throw error;
        differences = [error.message];
      }
      expect(differences).not.toEqual([]);
    });

    it('a baseline with one battle’s digest changed is reported as that battle', () => {
      const then = baseline[id]!;
      const battles = then.battles.map((digest, i) => (i === 2 ? '00000000' : digest));
      expect(reachDifferences({ ...then, battles }, then)).toEqual(['the events of battle 3 differ']);
    });
  });
});
