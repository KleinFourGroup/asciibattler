/**
 * The bots' totem rule (`totemRule.ts`): which totem it focuses, when it
 * holds, and that it answers null, so the driver decides, when no totem
 * stands. Totems are spawned as a layout spawns them; the player's units
 * are built by hand with no behaviours, so nothing moves, and a totem falls
 * by its HP set to 0 and the next tick's reap.
 */

import { describe, it, expect } from 'vitest';
import { World } from '../sim/World';
import { Unit, type Team, type UnitArchetype, type UnitStats } from '../sim/Unit';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { deriveStats } from '../sim/stats';
import { TOTEM_IDS } from '../config/units';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import type { WorldCommand } from '../sim/Command';
import { decideTotemFocus, standingTotems, TOTEMS_AGAINST_PLAYER } from './totemRule';

const STATS: UnitStats = {
  constitution: 100,
  strength: 0,
  ranged: 0,
  magic: 0,
  luck: 0,
  defense: 2,
  speed: 0,
  mobility: 0,
  power: 1,
};

let nextId = 100;
function makeUnit(team: Team, pos: GridCoord): Unit {
  return new Unit({
    id: nextId++,
    team,
    archetype: 'mercenary' as UnitArchetype,
    glyph: 'M',
    stats: STATS,
    derived: deriveStats(STATS, 1),
    position: pos,
  });
}

function emptyWorld(): World {
  return new World(new EventBus<GameEvents>(), new RNG(1), 16, 16);
}

function focusOn(unitId: number): WorldCommand[] {
  return [
    {
      kind: 'setObjective',
      team: 'player',
      objective: { mode: 'focus', target: { kind: 'neutral', unitId } },
    },
  ];
}

/** The rule's command enqueued and a tick run, as the harness does. */
function apply(world: World): WorldCommand[] | null {
  const commands = decideTotemFocus(world);
  for (const c of commands ?? []) world.enqueueCommand(c);
  world.tick();
  return commands;
}

describe("the bots' totem rule", () => {
  it('the totems it breaks are every totem in the config; a new totem fails here until it is listed or left out', () => {
    expect([...TOTEMS_AGAINST_PLAYER].sort()).toEqual([...TOTEM_IDS].sort());
  });

  it('answers null with no totem on the board, scenery and all', () => {
    const world = emptyWorld();
    world.spawnEnvironment({ archetype: 'half_cover', position: { x: 3, y: 3 } });
    world.placeUnits(makeUnit('player', { x: 1, y: 1 }), makeUnit('enemy', { x: 9, y: 9 }));
    expect(decideTotemFocus(world)).toBeNull();
  });

  it("focuses the totem nearest the centroid of the player's living units", () => {
    const world = emptyWorld();
    const far = world.spawnEnvironment({
      archetype: 'totem_wellspring',
      position: { x: 14, y: 14 },
    });
    const near = world.spawnEnvironment({ archetype: 'totem_frailty', position: { x: 4, y: 2 } });
    // The centroid is (2, 2): the near totem is 2 away, the far one 12.
    world.placeUnits(makeUnit('player', { x: 1, y: 1 }), makeUnit('player', { x: 3, y: 3 }));
    expect(standingTotems(world).map((t) => t.id)).toEqual([far.id, near.id]);
    expect(decideTotemFocus(world)).toEqual(focusOn(near.id));
  });

  it('breaks a tie by unit order', () => {
    const world = emptyWorld();
    const first = world.spawnEnvironment({ archetype: 'totem_healing', position: { x: 5, y: 2 } });
    world.spawnEnvironment({ archetype: 'totem_frailty', position: { x: 2, y: 5 } });
    world.placeUnits(makeUnit('player', { x: 2, y: 2 }));
    expect(decideTotemFocus(world)).toEqual(focusOn(first.id));
  });

  it('holds while its focus stands, and replaces any other order', () => {
    const world = emptyWorld();
    const totem = world.spawnEnvironment({ archetype: 'totem_healing', position: { x: 5, y: 5 } });
    const enemy = makeUnit('enemy', { x: 9, y: 9 });
    world.placeUnits(makeUnit('player', { x: 1, y: 1 }), enemy);
    expect(apply(world)).toEqual(focusOn(totem.id));
    expect(decideTotemFocus(world)).toEqual([]);
    world.enqueueCommand({
      kind: 'setObjective',
      team: 'player',
      objective: { mode: 'engage', target: { kind: 'enemy', unitId: enemy.id } },
    });
    world.tick();
    expect(decideTotemFocus(world)).toEqual(focusOn(totem.id));
  });

  it('on a board with two totems, breaks the nearer, then the other, then hands back to the driver', () => {
    const world = emptyWorld();
    const far = world.spawnEnvironment({
      archetype: 'totem_wellspring',
      position: { x: 12, y: 12 },
    });
    const near = world.spawnEnvironment({ archetype: 'totem_healing', position: { x: 3, y: 3 } });
    world.placeUnits(makeUnit('player', { x: 1, y: 1 }), makeUnit('enemy', { x: 14, y: 1 }));

    expect(apply(world)).toEqual(focusOn(near.id));
    expect(world.objectiveFor('player')).toEqual({
      mode: 'focus',
      target: { kind: 'neutral', unitId: near.id },
    });
    near.currentHp = 0;
    world.tick(); // the reap; the focus on a gone target reverts to atWill
    expect(world.objectiveFor('player').mode).toBe('atWill');
    expect(apply(world)).toEqual(focusOn(far.id));

    far.currentHp = 0;
    world.tick();
    expect(world.objectiveFor('player').mode).toBe('atWill');
    expect(standingTotems(world)).toEqual([]);
    expect(decideTotemFocus(world)).toBeNull();
  });

  it("with none of the player's units alive, issues nothing", () => {
    const world = emptyWorld();
    world.spawnEnvironment({ archetype: 'totem_healing', position: { x: 5, y: 5 } });
    world.placeUnits(makeUnit('enemy', { x: 9, y: 9 }));
    expect(decideTotemFocus(world)).toEqual([]);
  });
});
