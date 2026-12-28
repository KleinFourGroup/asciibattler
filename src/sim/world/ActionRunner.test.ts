/**
 * How a free unit starts an action and how the partner index holds together,
 * with behaviours that propose what the test says. What the real behaviours
 * and actions do is their own tests'.
 */

import { describe, it, expect } from 'vitest';
import { World } from '../World';
import type { Action, ActionPhase, ActionProposal } from '../Action';
import type { Unit, UnitStats } from '../Unit';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import type { GameEvents } from '../../core/events';

const STATS: UnitStats = {
  constitution: 10,
  strength: 0,
  ranged: 0,
  magic: 0,
  luck: 0,
  defense: 0,
  speed: 0,
  mobility: 0,
  power: 1,
};
const LONG: readonly ActionPhase[] = [{ phase: 'windup', ticks: 5 }];

function board() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1));
  let x = 0;
  const idle = (): Unit => {
    const u = world.spawnUnit(
      { archetype: 'mercenary', level: 1, stats: STATS, xp: 0 },
      x % 2 === 0 ? 'player' : 'enemy',
      { x: x++, y: 1 },
    );
    u.behaviors.length = 0;
    return u;
  };
  return { bus, world, idle };
}

/** A behaviour that always proposes `action`. */
function proposes(unit: Unit, action: Action, rest: Partial<ActionProposal> = {}): void {
  unit.behaviors.push({
    kind: 'test',
    proposeAction: () => ({ action, score: 1, cooldown: 3, phases: LONG, ...rest }),
  });
}
const act = (id: string, more: Partial<Action> = {}): Action => ({
  id,
  start: () => {},
  toData: () => null,
  ...more,
});
const reserves = (partner: number): Action =>
  act('swap-like', { reservedPartnerId: () => partner });

describe('starting an action', () => {
  it('takes the best score, the first of equals, and no proposal on cooldown', () => {
    const { world, idle } = board();
    const u = idle();
    idle();
    proposes(u, act('low'), { score: 1 });
    proposes(u, act('first'), { score: 2 });
    proposes(u, act('second'), { score: 2 });
    proposes(u, act('resting'), { score: 9 });
    u.actionCooldowns.set('resting', 100);
    world.tick();
    expect(u.activeAction?.action.id).toBe('first');
    expect(u.actionCooldowns.get('first')).toBe(3);
    expect(u.actionCooldowns.has('second')).toBe(false);
  });

  it('keeps a cooldown under the proposal’s own key', () => {
    const { world, idle } = board();
    const u = idle();
    idle();
    proposes(u, act('blow'), { cooldownKey: 'mace' });
    world.tick();
    expect([...u.actionCooldowns.keys()]).toEqual(['mace']);
  });

  it('rests a proposal whose own key is on cooldown', () => {
    const { world, idle } = board();
    const u = idle();
    idle();
    proposes(u, act('blow'), { cooldownKey: 'mace' });
    u.actionCooldowns.set('mace', 100);
    world.tick();
    expect(u.activeAction).toBeNull();
  });

  it('runs an action of no length at once: started, its phases told, never seated', () => {
    const { bus, world, idle } = board();
    const u = idle();
    idle();
    let started = 0;
    const phases: string[] = [];
    bus.on('action:phase', (e) => phases.push(e.phase));
    proposes(u, act('nod', { start: () => void started++ }), {
      cooldown: 0,
      phases: [{ phase: 'impact', ticks: 0 }],
    });
    world.tick();
    expect(started).toBe(1);
    expect(phases).toEqual(['impact']);
    expect(u.activeAction).toBeNull();
    expect(u.actionCooldowns.size).toBe(0);
  });
});

describe('an action in flight', () => {
  it('tells each phase with what the action is aimed at', () => {
    const { bus, world, idle } = board();
    const u = idle();
    idle();
    const told: GameEvents['action:phase'][] = [];
    bus.on('action:phase', (e) => told.push(e));
    proposes(u, act('aim', { phaseTarget: () => ({ targetId: 9, targetCell: { x: 2, y: 3 } }) }));
    world.tick();
    expect(told).toEqual([
      { unitId: u.id, actionId: 'aim', phase: 'windup', targetId: 9, targetCell: { x: 2, y: 3 } },
    ]);
  });

  it('gives up a blocked destination only while it holds the claim on it', () => {
    const { world, idle } = board();
    const [u, other] = [idle(), idle()];
    const taken = { ...other.position };
    world.seatAction(u, act('step', { destinationCell: () => taken }), LONG);
    world.tick();
    world.tick();
    expect(u.activeAction?.action.id).toBe('step');
    world.claimCell(taken, u.id);
    world.tick();
    expect(u.activeAction).toBeNull();
    expect(world.claims.size).toBe(0);
  });
});

describe('the claims', () => {
  it('keep the cell as it was claimed', () => {
    const { world } = board();
    const cell = { x: 4, y: 4 };
    world.claimCell(cell, 1);
    (cell as { x: number }).x = 7;
    expect(world.claims.get('4,4')?.cell).toEqual({ x: 4, y: 4 });
  });
});

describe('the reserved partners', () => {
  it('refuses a second actor for one partner', () => {
    const { world, idle } = board();
    const [a, b, partner] = [idle(), idle(), idle()];
    world.seatAction(a, reserves(partner.id), LONG);
    expect(() => world.seatAction(b, reserves(partner.id), LONG)).toThrow(
      /already the reserved partner/,
    );
    // The same actor seated again is no second one.
    world.seatAction(a, reserves(partner.id), LONG);
    expect([...world.swapReservedPartnerIndex]).toEqual([[partner.id, a.id]]);
  });

  it('frees the partner of the action it seats over', () => {
    const { world, idle } = board();
    const [a, first, second] = [idle(), idle(), idle()];
    world.seatAction(a, reserves(first.id), LONG);
    world.seatAction(a, reserves(second.id), LONG);
    expect([...world.swapReservedPartnerIndex]).toEqual([[second.id, a.id]]);
  });

  it('refuses to clear a reservation it does not hold', () => {
    const { world, idle } = board();
    const [a, partner] = [idle(), idle()];
    // Past the index, as nothing in the game seats one.
    a._setActiveAction({ action: reserves(partner.id), startTick: 0, finishTick: 5, phases: LONG });
    expect(() => world.clearActiveAction(a)).toThrow(/swapReservedPartners desync/);
  });

  it('forgets an actor that leaves the grid', () => {
    const { world, idle } = board();
    const [a, partner] = [idle(), idle()];
    world.seatAction(a, reserves(partner.id), LONG);
    world.removeUnit(a.id);
    expect(world.swapReservedPartnerIndex.size).toBe(0);
  });
});
