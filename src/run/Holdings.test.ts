// What no caller in a run reaches, asked of the holdings alone. The rest of
// their behaviour is tested through `Run` (Run.test.ts).
import { describe, expect, it } from 'vitest';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { Holdings } from './Holdings';

describe('Holdings.addBits', () => {
  it('floors the balance at 0 and reports the change after the floor', () => {
    const bus = new EventBus<GameEvents>();
    const heard: GameEvents['run:bitsChanged'][] = [];
    bus.on('run:bitsChanged', (e) => heard.push(e));
    const held = { bits: 7, playerHealth: 1, cache: [], daemons: [] };
    const holdings = new Holdings({ bus, difficultyMultipliers: { bits: 1 } }, 0, held);
    holdings.addBits(-20);
    holdings.addBits(-1); // at the floor, nothing moves and nothing is said
    expect(holdings.bits).toBe(0);
    expect(heard).toEqual([{ bits: 0, delta: -7 }]);
  });
});
