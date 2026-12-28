/**
 * What a push ends, what it tells, and who is credited with a fall, where the
 * rules' own tests don't look: those are `forcedMove.test.ts`'s (the slide and
 * the hold), `push.test.ts`'s (where it lands) and `fall.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { World } from '../World';
import type { Action, ActionPhase } from '../Action';
import type { Unit } from '../Unit';
import { scaledUnit } from '../archetypes';
import { MoveAction } from '../actions/MoveAction';
import { SwapAction } from '../actions/SwapAction';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import type { GameEvents } from '../../core/events';

const HERE = { x: 2, y: 2 };
const NEXT = { x: 3, y: 2 };
const AWAY = { x: 2, y: 6 };
/** A step's window with its flip on the second tick. */
const STEP: readonly ActionPhase[] = [
  { phase: 'travel', ticks: 2 },
  { phase: 'impact', ticks: 0 },
  { phase: 'recovery', ticks: 6 },
];

function board() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1));
  const stand = (team: 'player' | 'enemy', at: { x: number; y: number }): Unit => {
    const u = world.spawnUnit(scaledUnit('mercenary', 1), team, at);
    u.behaviors.length = 0;
    return u;
  };
  const [unit, mate, foe] = [
    stand('player', HERE),
    stand('player', NEXT),
    stand('enemy', { x: 9, y: 9 }),
  ];
  const told: string[] = [];
  for (const name of [
    'unit:moveAborted',
    'unit:swapAborted',
    'unit:shoved',
    'unit:fell',
  ] as const) {
    bus.on(name, () => told.push(name));
  }
  const begin = (action: Action, ticks: number): void => {
    world.clearActiveAction(unit);
    world.seatAction(unit, action, STEP);
    action.start(unit, world);
    for (let i = 0; i < ticks; i++) world.tick();
    told.length = 0;
  };
  return { bus, world, unit: unit!, mate: mate!, foe: foe!, told, begin };
}

describe('a push', () => {
  it('tells of a step it cuts short, and not of one already flipped', () => {
    for (const [ticks, aborted] of [
      [1, ['unit:moveAborted']],
      [3, []],
    ] as const) {
      const { world, unit, told, begin } = board();
      begin(new MoveAction(HERE, { x: 1, y: 2 }, 8), ticks);
      world.forceMove(unit, AWAY, 1);
      expect(told).toEqual([...aborted, 'unit:shoved']);
    }
  });

  it('tells of a swap it cuts short, not of one exchanged, and frees the partner', () => {
    for (const [ticks, aborted] of [
      [1, ['unit:swapAborted']],
      [3, []],
    ] as const) {
      const { world, unit, mate, told, begin } = board();
      begin(new SwapAction(HERE, NEXT, mate.id, 8), ticks);
      expect(world.isSwapReservedPartner(mate.id)).toBe(true);
      world.forceMove(unit, AWAY, 1);
      expect(told).toEqual([...aborted, 'unit:shoved']);
      expect(world.isSwapReservedPartner(mate.id)).toBe(false);
    }
  });

  it('puts the unit on a cell of its own, not the caller’s', () => {
    const { world, unit } = board();
    const to = { ...AWAY };
    world.forceMove(unit, to, 1);
    to.x = 11;
    expect(unit.position).toEqual(AWAY);
  });
});

describe('a landing where the tile drops', () => {
  function overChasm() {
    const b = board();
    b.world.tileGrid.setKind(HERE, 'chasm');
    const fell: GameEvents['unit:fell'][] = [];
    b.bus.on('unit:fell', (e) => fell.push(e));
    return { ...b, fell };
  }

  it('takes all a unit has, whatever its defense', () => {
    const { world, unit, foe, fell } = overChasm();
    unit.addEffect({
      key: 'plated',
      magnitude: 1,
      mods: { defense: { add: 50 } },
      lifetime: { kind: 'endOfTurn' },
      merge: 'add',
    });
    world.landForcedMove(unit, foe.id);
    expect(unit.currentHp).toBe(0);
    expect(fell).toEqual([{ unitId: unit.id, into: 'chasm', pusherId: foe.id }]);
  });

  it('is nobody’s doing with the pusher gone', () => {
    const { world, unit, foe, fell } = overChasm();
    world.removeUnit(foe.id);
    world.landForcedMove(unit, foe.id);
    expect(fell).toEqual([{ unitId: unit.id, into: 'chasm', pusherId: null }]);
  });

  it('is nothing to a unit a blow has already felled', () => {
    const { world, unit, foe, fell } = overChasm();
    unit.currentHp = 0;
    world.landForcedMove(unit, foe.id);
    expect(fell).toEqual([]);
  });
});
