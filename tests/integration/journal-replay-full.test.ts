import { expect, it } from 'vitest';
import { expectSameReplay } from '../journalDrive';
import { picked } from '../seeds/slots';

// The phase's exit at the shipped length: a whole recorded run replays to the
// same bytes. In its own file because it is the slowest journal test by far,
// and files run side by side (journal-replay.test.ts holds the rest).

it('a run at the shipped length replays to the same bytes', () => {
  const { battles, discards, setupOrders } = expectSameReplay(picked('replayFull'));
  expect(battles).toBeGreaterThan(10);
  // Its mid-battle discards were real ones (a packet was held).
  expect(discards).toBeGreaterThan(0);
  // And it crossed battles whose setup enqueues an order of its own, which
  // the journal records and the replay's setup then enqueues a second time.
  expect(setupOrders).toBeGreaterThan(0);
  // About 10 s alone and 30 s under the coverage tool
  // (`npm run oracle -- reach-record`), where a 30 s limit failed every run.
}, 120_000);
