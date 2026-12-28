/**
 * Pressing on, by itself: which acts keep a press going, and whom the squad
 * is sent at. The offer and the turn around it are `pressOn.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { PressOn } from './PressOn';
import type { CampInstance } from './Camps';
import type { Team, Unit } from '../Unit';
import { AT_WILL, type TeamObjective } from '../objective';
import { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';

const TICK = 50;
const unit = (id: number, team: Team, x: number, more: Partial<Unit> = {}): Unit =>
  ({
    id,
    team,
    position: { x, y: 0 },
    currentHp: 9,
    campId: team === 'camp' ? 1 : null,
    ...more,
  }) as Unit;

/** A press-on part over `units` with one camp standing, at tick 50. */
function press(units: Unit[], order: TeamObjective = AT_WILL) {
  const orders: TeamObjective[] = [];
  const part = new PressOn({
    bus: new EventBus<GameEvents>(),
    clock: { tick: TICK },
    units,
    findUnit: (id) => units.find((u) => u.id === id),
    camps: { unclearedCamps: () => [{ id: 1 } as CampInstance] },
    objectives: {
      byTeam: { player: order, enemy: AT_WILL },
      setObjective: (_team, objective) => orders.push(objective),
    },
  });
  return { part, orders };
}
const at = (unitId: number): TeamObjective => ({
  mode: 'engage',
  target: { kind: 'neutral', unitId },
});

describe('PressOn', () => {
  it('counts the squad’s steps, swaps and blows, landed or dodged, and no one else’s', () => {
    const { part } = press([unit(1, 'player', 0), unit(2, 'camp', 5)]);
    const cell = { x: 0, y: 0 };
    const acts = (id: number): [keyof GameEvents, GameEvents[keyof GameEvents]][] => [
      ['unit:moved', { unitId: id, from: cell, to: cell, durationTicks: 1 }],
      ['unit:swapped', { unitA: id, unitB: 9, cellA: cell, cellB: cell, durationTicks: 1 }],
      ['unit:attacked', { attackerId: id, targetId: 9, damage: 1, crit: false }],
      ['unit:missed', { attackerId: id, targetId: 9 }],
    ];
    const last = { state: 'pressed', uncleared: 1, actedTick: 3 } as const;
    for (const [id, actedTick] of [
      [1, TICK],
      [2, 3],
    ] as const) {
      for (const [event, payload] of acts(id)) {
        part.state = last;
        part.notePressAct(event, payload);
        expect(part.state, `${event} by ${id}`).toEqual({ ...last, actedTick });
      }
    }
  });

  it('leaves an offer as it stands, whoever acts', () => {
    const { part } = press([unit(1, 'player', 0)]);
    part.state = { state: 'offered' };
    part.notePressAct('unit:missed', { attackerId: 1, targetId: 9 });
    expect(part.state).toEqual({ state: 'offered' });
  });

  it('goes for the living member nearest the living squad', () => {
    const { part, orders } = press([
      unit(1, 'player', 0),
      unit(2, 'player', 40, { currentHp: 0 }),
      unit(3, 'camp', 1, { currentHp: 0 }),
      unit(4, 'camp', 6),
      unit(5, 'camp', 18),
    ]);
    part.beginPress();
    expect(orders).toEqual([at(4)]);
    expect(part.state).toEqual({ state: 'pressed', uncleared: 1, actedTick: TICK });
  });

  it('keeps an order on a living camp member, and on nothing else', () => {
    const units = [
      unit(1, 'player', 0),
      unit(4, 'camp', 6),
      unit(5, 'camp', 18),
      unit(6, 'camp', 19, { currentHp: 0 }),
      unit(7, 'scenery', 3),
    ];
    const sent = (order: TeamObjective): TeamObjective[] => {
      const { part, orders } = press(units, order);
      part.beginPress();
      return orders;
    };
    expect(sent(at(5))).toEqual([]);
    expect(sent(at(6))).toEqual([at(4)]);
    expect(sent(at(7))).toEqual([at(4)]);
  });
});
