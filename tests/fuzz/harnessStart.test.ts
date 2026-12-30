import { describe, expect, it } from 'vitest';
import type { RunSnapshot } from '../../src/run/Run';
import { runOne, type HarnessOptions, type Move } from './harness';
import type { FuzzStrategy } from './Strategy';
import { parseEmpowerFlag } from './empowerPolicy';
import { parseRedrawFlag } from './redrawPolicy';

// The harness's way into one fight (`start`, `firstMove`, `onMove`): a save
// taken as a move is about to be sent, opened again with that move, must play
// on as the run it came from did. The run's own streams are keyed by place,
// and this strategy draws nothing off the policy's, which a run opened from a
// save starts afresh: it takes the first of whatever it is offered.

const strategy: FuzzStrategy = {
  name: 'first',
  pickNextNode: (frontier) => frontier[0]!,
  pickRecruit: () => 0,
  pickEventChoice: (run) => run.enabledEventChoices()[0]!,
};
const BASE: HarnessOptions = {
  redraw: parseRedrawFlag('level:2'),
  empower: parseEmpowerFlag('level:hi'),
  // The shrine's first option is a fight, so the run has an event's fight.
  runConfig: { sectorHops: 3, script: [{ act: 1, hop: 2, event: 'corrupted-shrine' }] },
};
const SEED = 16;

interface Taken {
  readonly save: string;
  readonly move: Move;
  /** Battles the run had fought when the move was sent. */
  readonly at: number;
}

function played(): { taken: Taken[]; result: ReturnType<typeof runOne> } {
  const taken: Taken[] = [];
  let battles = 0;
  const result = runOne(SEED, strategy, {
    ...BASE,
    observe: (bus) => bus.on('battle:ended', () => battles++),
    onMove: (run, move) => void taken.push({ save: JSON.stringify(run.toJSON()), move, at: battles }),
  });
  return { taken, result };
}

/** Send `move` from `save` and play until the next one. */
const from = (save: string, move: Move): ReturnType<typeof runOne> => {
  let moves = 0;
  return runOne(SEED, strategy, {
    ...BASE,
    start: save,
    firstMove: move,
    onMove: () => (moves++ > 0 ? 'stop' : undefined),
  });
};

describe('a run opened from a save', () => {
  const { taken, result } = played();

  it('taking the saves changes nothing', () => {
    expect(JSON.stringify(runOne(SEED, strategy, BASE))).toBe(JSON.stringify(result));
  });

  it('fights every fight as the run did, turn for turn', () => {
    // The premise: fights in more than one act, some of them an event's.
    const acts = new Set(result.battles.map((b) => b.sector));
    expect(acts.size).toBeGreaterThan(1);
    let fights = 0;
    let eventFights = 0;
    taken.forEach(({ save, move, at }, i) => {
      const mine = result.battles.slice(at, taken[i + 1]?.at ?? result.battles.length);
      const again = from(save, move);
      expect(JSON.stringify(again.battles), `move ${i}`).toBe(JSON.stringify(mine));
      if (mine.length > 0) fights++;
      if (mine.length > 0 && move.kind === 'chooseEventOption') eventFights++;
    });
    expect(fights).toBeGreaterThan(3);
    expect(eventFights).toBeGreaterThan(0);
  });

  it('plays on to the end the run came to', () => {
    const { save, move, at } = taken[2]!;
    const rest = runOne(SEED, strategy, { ...BASE, start: save, firstMove: move });
    expect(rest.outcome).toBe(result.outcome);
    expect(JSON.stringify(rest.battles)).toBe(JSON.stringify(result.battles.slice(at)));
  });

  it('control: another pool in the save is another fight record', () => {
    const at = taken.findIndex((t, i) => (taken[i + 1]?.at ?? result.battles.length) > t.at);
    const { save, move } = taken[at]!;
    const snap = JSON.parse(save) as RunSnapshot;
    snap.playerHealth -= 1;
    expect(JSON.stringify(from(JSON.stringify(snap), move).battles)).not.toBe(JSON.stringify(from(save, move).battles));
  });

  it("'stop' ends the run before the move is sent", () => {
    const stopped = runOne(SEED, strategy, { ...BASE, onMove: () => 'stop' });
    expect(stopped.outcome).toBe('aborted');
    expect(stopped.battles).toEqual([]);
    expect(stopped.finalHopReached).toBe(-1);
  });
});
