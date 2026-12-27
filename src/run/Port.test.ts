// A port's trade: what Run.test.ts ("the port") leaves open. Each run starts
// docked at a port whose script stocks it, so no draw decides what is for
// sale.
import { describe, expect, it } from 'vitest';
import { LEVELING } from '../config/leveling';
import { PRICES, unitPrice } from '../config/prices';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { Run } from './Run';
import type { RunConfig } from './RunConfig';

function docked(config: RunConfig = {}, seed = 1): Run {
  const run = new Run(seed, new EventBus<GameEvents>(), {
    daemon: null,
    startingBits: 9999,
    script: [
      {
        hop: 1,
        port: [
          { kind: 'unit', archetype: 'rogue', level: 99 },
          { kind: 'packet', id: 'patch' },
          { kind: 'daemon', id: 'minerva' },
        ],
      },
    ],
    ...config,
  });
  run.dispatch({ kind: 'enterNode', nodeId: run.nodeMap.rootId });
  expect(run.phase).toBe('port');
  return run;
}
/** What a trade can change. */
const held = (run: Run): unknown => ({
  bits: run.bits,
  cache: [...run.cache],
  daemons: run.daemons.map((d) => d.id),
  units: run.team.length,
  sold: Object.values(run.portStock ?? {}).map((slots) =>
    (slots as { sold: boolean }[]).map((s) => s.sold),
  ),
});

describe('Port', () => {
  it('sells each slot once', () => {
    const run = docked();
    run.dispatch({ kind: 'buyPortUnit', index: 0 });
    run.dispatch({ kind: 'buyPortPacket', index: 0 });
    run.dispatch({ kind: 'buyPortDaemon', index: 0 });
    const after = held(run);
    expect(after).toMatchObject({
      cache: ['patch'],
      daemons: ['minerva'],
      sold: [[true], [true], [true]],
    });
    run.dispatch({ kind: 'buyPortUnit', index: 0 });
    run.dispatch({ kind: 'buyPortPacket', index: 0 });
    run.dispatch({ kind: 'buyPortDaemon', index: 0 });
    expect(held(run)).toEqual(after);
  });

  it('gives nothing to a buyer one bit short', () => {
    const { units, packets, daemons } = docked().portStock!;
    for (const [kind, price] of [
      ['buyPortUnit', units[0]!.price],
      ['buyPortPacket', packets[0]!.price],
      ['buyPortDaemon', daemons[0]!.price],
    ] as const) {
      const short = docked({ startingBits: price - 1 });
      const before = held(short);
      short.dispatch({ kind, index: 0 });
      expect(held(short)).toEqual(before);
      // The control: one bit more buys it.
      const enough = docked({ startingBits: price });
      enough.dispatch({ kind, index: 0 });
      expect(enough.bits).toBe(0);
    }
  });

  it('refuses a swap that names no held packet', () => {
    const run = docked();
    while (run.cacheHasRoom) run.addPacket('venom');
    const before = held(run);
    for (const swapCacheIndex of [-1, run.cache.length, 0.5]) {
      run.dispatch({ kind: 'buyPortPacket', index: 0, swapCacheIndex });
      expect(held(run)).toEqual(before);
    }
    run.dispatch({ kind: 'buyPortPacket', index: 0, swapCacheIndex: 0 });
    expect(run.cache).toHaveLength(run.effectiveCacheSize);
    expect(run.cache.at(-1)).toBe('patch');
  });

  it('charges nothing to remove a unit that is not there', () => {
    const run = docked();
    const before = held(run);
    for (const rosterIndex of [-1, run.team.length, 0.5]) {
      run.dispatch({ kind: 'payToRemoveUnit', rosterIndex });
    }
    expect(held(run)).toEqual(before);
  });

  it('is left once, and trades with nobody away from the dock', () => {
    const run = docked();
    run.dispatch({ kind: 'leavePort' });
    expect(run.phase).toBe('map');
    run.addPacket('venom');
    const before = held(run);
    run.dispatch({ kind: 'payToRemoveUnit', rosterIndex: 0 });
    run.dispatch({ kind: 'sellPacket', cacheIndex: 0 });
    expect(held(run)).toEqual(before);
    run.phase = 'recruit';
    run.dispatch({ kind: 'leavePort' });
    expect(run.phase).toBe('recruit');
  });

  it('caps a scripted unit’s level', () => {
    expect(docked().portStock!.units[0]!.template.level).toBe(LEVELING.levelCap);
  });

  it('rolls units at the team’s level or above, each at a price of its own', () => {
    const level = 8;
    const ratios: number[] = [];
    for (let seed = 1; seed <= 10; seed++) {
      const run = docked(
        {
          startingRoster: [
            { archetype: 'mercenary', level },
            { archetype: 'archer', level },
          ],
          script: [{ hop: 1, kind: 'port' }],
        },
        seed,
      );
      for (const { template, price } of run.portStock!.units) {
        expect(template.level).toBeGreaterThanOrEqual(level);
        ratios.push(price / unitPrice(template.archetype, template.level));
      }
    }
    const { jitter } = PRICES.units;
    // A price is a whole number, so its ratio can pass the band by a hair.
    expect(Math.max(...ratios)).toBeLessThan(1 + jitter + 0.05);
    expect(Math.min(...ratios)).toBeGreaterThan(1 - jitter - 0.05);
    expect(Math.max(...ratios) - Math.min(...ratios)).toBeGreaterThan(jitter);
  });

  it('shares no slot with the save it is loaded from', () => {
    const saved = docked().toJSON();
    const loaded = Run.fromJSON(saved, new EventBus<GameEvents>());
    const before = JSON.stringify(saved);
    loaded.dispatch({ kind: 'buyPortUnit', index: 0 });
    loaded.dispatch({ kind: 'buyPortPacket', index: 0 });
    loaded.dispatch({ kind: 'buyPortDaemon', index: 0 });
    expect(held(loaded)).toMatchObject({ sold: [[true], [true], [true]] });
    expect(JSON.stringify(saved)).toBe(before);
  });
});
