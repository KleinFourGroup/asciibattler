/**
 * Press on: once the last enemy falls with a camp still standing, a driver
 * that asks (`offersPressOn`) is offered the choice, and the clock stands
 * still until it answers. One that doesn't ask, as every bot, takes its win
 * at once. That both answers replay from a journal is in
 * `tests/integration/journal-replay.test.ts`.
 */

import { describe, it, expect } from 'vitest';
import { World } from './World';
import type { Archetype, Unit, UnitStats, Team } from './Unit';
import type { GridCoord } from '../core/types';
import { spawnCamps, tickTurn } from './battleSetup';
import { spawnWall } from './environment';
import { AbilityBehavior } from './behaviors/AbilityBehavior';
import { createMovementBehavior } from './behaviors/registry';
import { createAbility } from './abilities/registry';
import { abilityIdsForArchetype } from './archetypes';
import { SIM } from '../config/sim';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GameEvents } from '../core/events';
import { twoBanditSquatters } from '../../tests/camps.fixture';

twoBanditSquatters();

const BASE: UnitStats = {
  constitution: 60, strength: 40, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};
/** Where the two camps stand; the squad starts nearer the first. */
const NEAR: GridCoord = { x: 5, y: 2 };
const FAR: GridCoord = { x: 10, y: 10 };
const SQUAD: GridCoord = { x: 1, y: 2 };

interface Board {
  world: World;
  bus: EventBus<GameEvents>;
  ended: GameEvents['battle:ended'][];
  offers: GameEvents['press:offered'][];
  squad: Unit;
  enemy: Unit;
}

/** A squad of one and one enemy, with a camp at each of `tiles`, all of its
 *  members on the board, and combat begun. */
function board(opts: { asks?: boolean; tiles?: readonly GridCoord[]; archetype?: Archetype } = {}): Board {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1));
  world.offersPressOn = opts.asks ?? true;
  const ended: Board['ended'] = [];
  const offers: Board['offers'] = [];
  bus.on('battle:ended', (e) => ended.push(e));
  bus.on('press:offered', (e) => offers.push(e));
  spawnCamps(world, opts.tiles ?? [NEAR, FAR], [{ campId: 'bandit-squatters' }], 42, 1, false);
  const squad = fighter(world, 'player', SQUAD, opts.archetype);
  const enemy = world.spawnUnit({ archetype: 'mercenary', level: 1, stats: BASE, xp: 0 }, 'enemy', { x: 0, y: 11 });
  // Both hold, so nobody strikes until a test says so.
  world.setInitialObjective('player', { mode: 'hold' });
  while (world.campsList().some((c) => c.pending.length > 0)) world.tick();
  expect(ended).toHaveLength(0);
  return { world, bus, ended, offers, squad, enemy };
}

function fighter(world: World, team: Team, pos: GridCoord, archetype: Archetype = 'mercenary'): Unit {
  const u = world.spawnUnit({ archetype, level: 1, stats: BASE, xp: 0 }, team, pos);
  u.behaviors.push(createMovementBehavior(archetype), new AbilityBehavior());
  for (const id of abilityIdsForArchetype(archetype)) u.abilities.push(createAbility(id));
  return u;
}

const kill = (world: World, attacker: Unit, victim: Unit): void => {
  world.applyDamage(attacker.id, victim, victim.currentHp, { crit: false, bypassDefense: true });
};
const members = (world: World, campId: number): Unit[] =>
  world.units.filter((u) => u.campId === campId && u.currentHp > 0);
const killCamp = (b: Board, campId: number): void => {
  for (const m of members(b.world, campId)) kill(b.world, b.squad, m);
};
/** The last enemy falls, and the tick that notices it runs. */
const winField = (b: Board): void => {
  kill(b.world, b.squad, b.enemy);
  b.world.tick();
};
const answer = (b: Board, kind: 'pressOn' | 'withdraw'): void => {
  b.world.enqueueCommand({ kind });
  b.world.tick();
};
const orderedCamp = (world: World): number | null => {
  const o = world.objectiveFor('player');
  return o.mode === 'engage' && o.target.kind === 'neutral' ? (world.findUnit(o.target.unitId)?.campId ?? null) : null;
};

describe('a driver that does not ask', () => {
  it('takes its win the tick the last enemy falls, camps standing or not', () => {
    const b = board({ asks: false });
    const at = b.world.currentTick;
    winField(b);
    expect(b.ended).toHaveLength(1);
    expect(b.ended[0]).toMatchObject({ winner: 'player', reason: 'decisive' });
    expect(b.world.currentTick).toBe(at + 1);
    expect(b.offers).toHaveLength(0);
  });

  it('leaves a camp it has half fought', () => {
    const b = board({ asks: false });
    kill(b.world, b.squad, members(b.world, 1)[0]!);
    expect(b.world.campHostileTo(1, 'player')).toBe(true);
    winField(b);
    expect(b.ended).toHaveLength(1);
    expect('campKills' in b.ended[0]!).toBe(false);
  });
});

describe('the offer', () => {
  it('holds the clock, once, and names the camps still standing', () => {
    const b = board();
    winField(b);
    const at = b.world.currentTick;
    for (let i = 0; i < 50; i++) tickTurn(b.world);
    expect(b.world.currentTick).toBe(at);
    expect(b.ended).toHaveLength(0);
    expect(b.offers).toEqual([
      { camps: [{ campId: 1, defId: 'bandit-squatters' }, { campId: 2, defId: 'bandit-squatters' }] },
    ]);
    expect(b.world.pressOffered).toBe(true);
  });

  it('puts at stake what the squad would book by falling, a summon at nothing', () => {
    const b = board();
    const second = b.world.spawnUnit({ archetype: 'mercenary', level: 1, stats: { ...BASE, power: 3 }, xp: 0 }, 'player', { x: 1, y: 4 });
    b.world.spawnSummon('ghoul', 1, 'player', { x: 1, y: 6 }, second.id);
    b.world.tick(); // the summon joins
    winField(b);
    const stake = b.world.powerAtStake('player');
    expect(stake).toBe(4);
    const before = b.world.fallenPowerSoFar().player;
    const raider = members(b.world, 1)[0]!;
    answer(b, 'pressOn');
    for (const u of b.world.units.filter((x) => x.team === 'player')) kill(b.world, raider, u);
    b.world.tick();
    expect(b.world.fallenPowerSoFar().player - before).toBe(stake);
    expect(b.world.powerAtStake('player')).toBe(0);
  });

  it('counts a half-fought camp and leaves out a cleared one', () => {
    const b = board();
    killCamp(b, 1);
    kill(b.world, b.squad, members(b.world, 2)[0]!);
    winField(b);
    expect(b.offers).toEqual([{ camps: [{ campId: 2, defId: 'bandit-squatters' }] }]);
  });

  it('is not made with every camp cleared, with no camps, or with enemies queued', () => {
    const cleared = board();
    killCamp(cleared, 1);
    killCamp(cleared, 2);
    winField(cleared);
    expect(cleared.offers).toHaveLength(0);
    expect(cleared.ended).toHaveLength(1);

    const bare = board({ tiles: [] });
    winField(bare);
    expect(bare.offers).toHaveLength(0);
    expect(bare.ended).toHaveLength(1);

    const queued = board();
    queued.world.queueUnit('enemy', { archetype: 'mercenary', level: 1, stats: BASE, xp: 0 });
    winField(queued);
    expect(queued.offers).toHaveLength(0);
    expect(queued.ended).toHaveLength(0);
  });

  it('is not made to a squad with nobody left who can strike', () => {
    const b = board({ archetype: 'healer' });
    winField(b);
    expect(b.offers).toHaveLength(0);
    expect(b.ended[0]).toMatchObject({ winner: 'player', reason: 'decisive' });
  });

  it('takes an order while it stands, without answering it', () => {
    const b = board();
    winField(b);
    b.world.enqueueCommand({ kind: 'setObjective', team: 'player', objective: { mode: 'atWill' } });
    b.world.tick();
    expect(b.world.objectiveFor('player')).toEqual({ mode: 'atWill' });
    expect(b.world.pressOffered).toBe(true);
  });
});

describe('withdrawing', () => {
  it('ends the turn as if it had never been asked', () => {
    const asked = board();
    winField(asked);
    const at = asked.world.currentTick;
    answer(asked, 'withdraw');
    const never = board({ asks: false });
    winField(never);
    expect(asked.ended).toEqual(never.ended);
    // Over, it holds no offer, and its save none.
    expect(asked.world.toJSON().pressOn).toBeNull();
    expect(asked.world.currentTick).toBe(at);
    expect(at).toBe(never.world.currentTick);
  });

  it('reports the command before the end, so a journal holds it', () => {
    const b = board();
    const seen: string[] = [];
    b.bus.on('command:applied', ({ tick, command }) => seen.push(`${command.kind} ${tick}`));
    b.bus.on('battle:ended', () => seen.push('ended'));
    winField(b);
    const at = b.world.currentTick;
    b.world.enqueueCommand({ kind: 'withdraw' });
    b.world.drainCommands(); // as the scene does, parked
    expect(seen).toEqual([`withdraw ${at + 1}`, 'ended']);
  });
});

describe('pressing on', () => {
  it('sends the squad at the nearest camp, runs on until it falls, then asks again', () => {
    const b = board();
    winField(b);
    const at = b.world.currentTick;
    answer(b, 'pressOn');
    expect(b.world.currentTick).toBe(at + 1);
    expect(orderedCamp(b.world)).toBe(1);
    for (let i = 0; i < 20; i++) b.world.tick();
    expect(b.ended).toHaveLength(0);
    expect(b.offers).toHaveLength(1);
    killCamp(b, 1);
    b.world.tick();
    expect(b.offers).toHaveLength(2);
    expect(b.offers[1]).toEqual({ camps: [{ campId: 2, defId: 'bandit-squatters' }] });
    answer(b, 'pressOn');
    expect(orderedCamp(b.world)).toBe(2);
    killCamp(b, 2);
    b.world.tick();
    expect(b.offers).toHaveLength(2);
    expect(b.ended).toHaveLength(1);
    expect(b.ended[0]).toMatchObject({ winner: 'player', reason: 'decisive' });
    expect(b.ended[0]!.campKills).toEqual([
      { campId: 1, defId: 'bandit-squatters', killedBy: 'player' },
      { campId: 2, defId: 'bandit-squatters', killedBy: 'player' },
    ]);
  });

  it('keeps an order the player already has on a standing camp', () => {
    const b = board();
    winField(b);
    const far = members(b.world, 2)[0]!;
    const objective = { mode: 'focus', target: { kind: 'neutral', unitId: far.id } } as const;
    b.world.enqueueCommand({ kind: 'setObjective', team: 'player', objective });
    answer(b, 'pressOn');
    expect(b.world.objectiveFor('player')).toEqual(objective);
  });

  it('asks again whichever camp falls', () => {
    const b = board();
    winField(b);
    answer(b, 'pressOn');
    killCamp(b, 2);
    b.world.tick();
    expect(b.offers[1]).toEqual({ camps: [{ campId: 1, defId: 'bandit-squatters' }] });
  });

  it('pays for a camp whose last member falls to a blow whose striker is gone', () => {
    const b = board({ tiles: [NEAR] });
    winField(b);
    answer(b, 'pressOn');
    const gone = 9999;
    for (const m of members(b.world, 1)) b.world.applyDamage(gone, m, m.currentHp, { crit: false, bypassDefense: true });
    b.world.tick();
    expect(b.ended[0]!.campKills).toEqual([{ campId: 1, defId: 'bandit-squatters', killedBy: 'player' }]);
  });

  it('a squad lost to the camp is a turn neither side holds', () => {
    const b = board();
    winField(b);
    answer(b, 'pressOn');
    kill(b.world, members(b.world, 1)[0]!, b.squad);
    b.world.tick();
    expect(b.ended).toHaveLength(1);
    expect(b.ended[0]).toMatchObject({ winner: 'draw', reason: 'mutualWipe' });
    expect(b.ended[0]!.fallenPower).toEqual({ player: 1, enemy: 1 });
  });
});

describe('giving up', () => {
  /** A squad pressed at a camp no route reaches. */
  function sealed(): Board {
    const b = board({ tiles: [FAR] });
    for (let x = 8; x <= 11; x++) for (let y = 8; y <= 11; y++) {
      if ((x === 8 || y === 8) && !b.world.units.some((u) => u.position.x === x && u.position.y === y)) {
        spawnWall(b.world, { x, y });
      }
    }
    for (const m of members(b.world, 1)) m.behaviors.length = 0;
    winField(b);
    return b;
  }

  it('withdraws once nobody in the squad has stepped or struck for the limit', () => {
    const b = sealed();
    b.squad.behaviors.length = 0; // rooted: neither steps nor strikes
    answer(b, 'pressOn');
    const at = b.world.currentTick;
    while (b.ended.length === 0 && b.world.currentTick < at + 2 * SIM.pressStallTicks) b.world.tick();
    expect(b.ended).toHaveLength(1);
    expect(b.ended[0]).toMatchObject({ winner: 'player', reason: 'decisive' });
    expect(b.world.currentTick - at).toBe(SIM.pressStallTicks - 1);
  });

  it('a step or a strike starts the count over', () => {
    const b = sealed();
    b.squad.behaviors.length = 0;
    answer(b, 'pressOn');
    const at = b.world.currentTick;
    const half = Math.floor(SIM.pressStallTicks / 2);
    for (let i = 0; i < half; i++) b.world.tick();
    b.world.emit('unit:moved', { unitId: b.squad.id, from: SQUAD, to: SQUAD, durationTicks: 1 });
    for (let i = 0; i < half; i++) b.world.tick();
    b.world.applyDamage(b.squad.id, members(b.world, 1)[0]!, 1, { crit: false });
    for (let i = 0; i < half; i++) b.world.tick();
    expect(b.world.currentTick - at).toBeGreaterThan(SIM.pressStallTicks);
    expect(b.ended).toHaveLength(0);
  });

  it('what the camp does is not the squad acting', () => {
    const b = sealed();
    b.squad.behaviors.length = 0;
    answer(b, 'pressOn');
    for (let i = 0; i < 2 * SIM.pressStallTicks && b.ended.length === 0; i++) {
      const m = members(b.world, 1)[0]!;
      b.world.emit('unit:moved', { unitId: m.id, from: m.position, to: m.position, durationTicks: 1 });
      b.world.tick();
    }
    expect(b.ended).toHaveLength(1);
  });
});

describe('the turn\'s limit', () => {
  it('with the enemies all fallen, the limit is a win and never the survivors\' charge', () => {
    const b = board();
    winField(b);
    answer(b, 'pressOn');
    tickTurn(b.world, b.world.currentTick + 1);
    expect(b.ended).toHaveLength(1);
    expect(b.ended[0]).toMatchObject({ winner: 'player', reason: 'decisive' });
  });

  it('with an enemy standing or queued, it is the capped draw it was', () => {
    const standing = board();
    tickTurn(standing.world, standing.world.currentTick + 1);
    expect(standing.ended[0]).toMatchObject({ winner: 'draw', reason: 'cap' });
    const queued = board();
    queued.world.queueUnit('enemy', { archetype: 'mercenary', level: 1, stats: BASE, xp: 0 });
    kill(queued.world, queued.squad, queued.enemy);
    tickTurn(queued.world, queued.world.currentTick + 1);
    expect(queued.ended[0]).toMatchObject({ winner: 'draw', reason: 'cap' });
  });
});

describe('an answer with no offer standing', () => {
  it.each(['pressOn', 'withdraw'] as const)('%s changes nothing', (kind) => {
    const b = board();
    const before = JSON.stringify(b.world.toJSON());
    b.world.enqueueCommand({ kind });
    b.world.drainCommands();
    expect(JSON.stringify(b.world.toJSON())).toBe(before);
    winField(b);
    expect(b.world.pressOffered).toBe(true);
  });
});

describe('a snapshot', () => {
  const restore = (world: World): { world: World; ended: GameEvents['battle:ended'][]; offers: GameEvents['press:offered'][] } => {
    const bus = new EventBus<GameEvents>();
    const ended: GameEvents['battle:ended'][] = [];
    const offers: GameEvents['press:offered'][] = [];
    bus.on('battle:ended', (e) => ended.push(e));
    bus.on('press:offered', (e) => offers.push(e));
    return { world: World.fromJSON(JSON.parse(JSON.stringify(world.toJSON())), bus), ended, offers };
  };

  it('keeps a standing offer, and a copy that does not ask takes the win', () => {
    const b = board();
    winField(b);
    const asking = restore(b.world);
    asking.world.offersPressOn = true;
    asking.world.tick();
    expect(asking.world.pressOffered).toBe(true);
    expect(asking.ended).toHaveLength(0);
    const bot = restore(b.world);
    bot.world.tick();
    expect(bot.ended).toHaveLength(1);
    expect(bot.ended[0]).toMatchObject({ winner: 'player', reason: 'decisive' });
    expect(bot.world.currentTick).toBe(b.world.currentTick);
  });

  it('keeps a press under way, its count included', () => {
    const b = board();
    b.squad.behaviors.length = 0;
    winField(b);
    answer(b, 'pressOn');
    for (let i = 0; i < 30; i++) b.world.tick();
    const copy = restore(b.world);
    copy.world.offersPressOn = true;
    while (b.ended.length === 0) b.world.tick();
    while (copy.ended.length === 0) copy.world.tick();
    expect(copy.world.currentTick).toBe(b.world.currentTick);
    expect(copy.ended).toEqual(b.ended);
  });
});
