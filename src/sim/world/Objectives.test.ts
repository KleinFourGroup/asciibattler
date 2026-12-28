/**
 * The orders on their own: when one may be set, which targets hold one, and
 * that a save brings both teams' back. What an order does to a unit is
 * `objective.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { Objectives } from './Objectives';
import type { Team, Unit } from '../Unit';
import { AT_WILL, type TeamObjective } from '../objective';
import { EventBus } from '../../core/EventBus';
import type { GameEvents } from '../../core/events';

function orders(tick = 0, target?: { team: Team; currentHp: number }) {
  return new Objectives({
    bus: new EventBus<GameEvents>(),
    clock: { tick },
    findUnit: () => target as Unit | undefined,
    validNeutralTarget: () => null,
  });
}
const AT_7: TeamObjective = { mode: 'engage', target: { kind: 'enemy', unitId: 7 } };

describe('Objectives', () => {
  it('takes a plan before the first tick and not after it', () => {
    const plan = orders(0);
    plan.setInitialObjective('player', { mode: 'hold' });
    expect(plan.objectiveFor('player')).toEqual({ mode: 'hold' });
    expect(() => orders(1).setInitialObjective('player', { mode: 'hold' })).toThrow(/setup-phase/);
  });

  it('keeps an order on a living enemy, and on nobody else', () => {
    const kept = (target?: { team: Team; currentHp: number }): boolean => {
      const o = orders(5, target);
      o.setObjective('player', AT_7);
      o.clearResolvedObjectives();
      return o.objectiveFor('player') === AT_7;
    };
    expect(kept({ team: 'enemy', currentHp: 1 })).toBe(true);
    expect(kept({ team: 'enemy', currentHp: 0 })).toBe(false);
    expect(kept({ team: 'player', currentHp: 1 })).toBe(false);
    expect(kept({ team: 'camp', currentHp: 1 })).toBe(false);
    expect(kept()).toBe(false);
  });

  it('comes back from a save, each team’s own', () => {
    const o = orders();
    o.restore({ objectives: { player: { mode: 'hold' }, enemy: AT_7 } });
    expect(o.objectiveFor('player')).toEqual({ mode: 'hold' });
    expect(o.objectiveFor('enemy')).toBe(AT_7);
    expect(o.objectiveFor('camp')).toBe(AT_WILL);
  });
});
