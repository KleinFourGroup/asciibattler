/**
 * How a unit joins the battle, where no fight is needed to see it: what each
 * kind of spawn stamps on its unit, and what a save keeps of the queue. The
 * queue's draining is `spawn-overflow.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { World } from '../World';
import type { UnitTemplate } from '../Unit';
import { scaledUnit } from '../archetypes';
import { NEUTRAL_DEFS } from '../../config/units';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import type { GameEvents } from '../../core/events';

function board() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1));
  const spawned: GameEvents['unit:spawned'][] = [];
  bus.on('unit:spawned', (e) => spawned.push(e));
  return { bus, world, spawned };
}
const merc = (more: Partial<UnitTemplate> = {}): UnitTemplate => ({
  ...scaledUnit('mercenary', 2),
  ...more,
});

describe('Spawns', () => {
  it('numbers units in the order they join, whatever brings them', () => {
    const { world } = board();
    const ids = [
      world.spawnUnit(merc(), 'player', { x: 0, y: 0 }),
      world.spawnEnvironment({ archetype: 'wall', position: { x: 1, y: 0 } }),
      world.spawnSummon('mercenary', 1, 'player', { x: 2, y: 0 }, 1),
    ].map((u) => u.id);
    expect(ids).toEqual([1, 2, 3]);
    // And a loaded battle goes on from there.
    const again = World.fromJSON(JSON.parse(JSON.stringify(world.toJSON())), new EventBus());
    expect(again.spawnUnit(merc(), 'enemy', { x: 3, y: 0 }).id).toBe(4);
  });

  it('refuses scenery that no def names', () => {
    const { world } = board();
    expect(() =>
      world.spawnEnvironment({ archetype: 'mercenary', position: { x: 0, y: 0 } }),
    ).toThrow(/not a neutral UnitDef/);
    expect(world.units).toHaveLength(0);
  });

  it('gives scenery the HP asked for, and its def’s when none is', () => {
    const { world } = board();
    const [id, def] = Object.entries(NEUTRAL_DEFS).find(([, d]) => d.hp !== undefined)!;
    const own = world.spawnEnvironment({ archetype: id, position: { x: 0, y: 0 } });
    const asked = world.spawnEnvironment({
      archetype: id,
      position: { x: 1, y: 0 },
      maxHp: def.hp! + 5,
    });
    expect(own.derived.maxHp).toBe(def.hp);
    expect(asked.derived.maxHp).toBe(def.hp! + 5);
  });

  it('counts a summoner’s living summons and nobody else’s', () => {
    const { world } = board();
    const a = world.spawnUnit(merc(), 'player', { x: 0, y: 0 });
    const b = world.spawnUnit(merc(), 'player', { x: 1, y: 0 });
    const first = world.spawnSummon('mercenary', 1, 'player', { x: 2, y: 0 }, a.id);
    world.spawnSummon('mercenary', 1, 'player', { x: 3, y: 0 }, a.id);
    world.spawnSummon('mercenary', 1, 'player', { x: 4, y: 0 }, b.id);
    expect(world.liveSummonCount(a.id)).toBe(2);
    first.currentHp = 0;
    expect(world.liveSummonCount(a.id)).toBe(1);
  });

  it('tells a setup spawn from one that joins under way, which is locked out', () => {
    const { world, spawned } = board();
    const setup = world.wireSpawned(
      world.spawnUnit(merc(), 'player', { x: 0, y: 0 }),
      { kind: 'none', proposeAction: () => null },
      true,
    );
    const late = world.spawnSummon('mercenary', 1, 'player', { x: 2, y: 0 }, setup.id);
    expect(spawned).toEqual([
      { unitId: setup.id, instant: true },
      { unitId: late.id, instant: false },
    ]);
    expect(setup.activeAction).toBeNull();
    expect(late.activeAction).not.toBeNull();
  });

  it('saves a queue as it stands, with a slot or a boss named only where there is one', () => {
    const { world } = board();
    const plain = merc();
    const tiles = [{ x: 0, y: 0 }];
    world.setTeamSpawnRegion('enemy', { tiles, availability: 'enemy' });
    world.queueUnit('enemy', plain);
    world.queueUnit('enemy', merc({ boss: true, rosterIndex: 3 }));
    const { spawnQueues, spawnRegions } = world.toJSON();
    world.queueUnit('enemy', plain);
    expect(spawnQueues.map((q) => [q.team, q.templates.length])).toEqual([['enemy', 2]]);
    const [first, second] = spawnQueues[0]!.templates;
    expect(first).not.toHaveProperty('rosterIndex');
    expect(first).not.toHaveProperty('boss');
    expect(first!.stats).toEqual(plain.stats);
    expect(first!.stats).not.toBe(plain.stats);
    expect(second).toMatchObject({ boss: true, rosterIndex: 3 });
    expect(spawnRegions[0]!.region.tiles[0]).not.toBe(tiles[0]);
    expect(spawnRegions).toEqual([
      { team: 'enemy', region: { tiles: [{ x: 0, y: 0 }], availability: 'enemy' } },
    ]);
  });
});

describe('the queue', () => {
  const TILES = [0, 1, 2].map((x) => ({ x, y: 5 }));
  /** An enemy far off, so the battle runs, and the player's region empty. */
  function waiting(...templates: UnitTemplate[]) {
    const b = board();
    b.world.spawnUnit(merc(), 'enemy', { x: 11, y: 11 });
    b.world.setTeamSpawnRegion('player', { tiles: TILES, availability: 'player' });
    for (const t of templates) b.world.queueUnit('player', t);
    return b;
  }

  it('is seated one a free tile, with room to spare, past a tile a unit is headed to', () => {
    const { world } = waiting(merc());
    world.claimCell(TILES[0]!, 99);
    world.tick();
    expect(world.queueLength('player')).toBe(0);
    const squad = world.units.filter((u) => u.team === 'player');
    expect(squad.map((u) => u.position)).toEqual([TILES[1]]);
  });

  it('brings what the run stamped on the unit, as a unit placed at setup does', () => {
    const effects = [
      {
        key: 'hyped',
        magnitude: 1,
        mods: { strength: { add: 4 } },
        lifetime: { kind: 'endOfTurn' },
        merge: 'add',
      },
    ] as const;
    const template = merc({ effects, rosterIndex: 3, xp: 12 });
    const { world } = waiting(template);
    world.tick();
    const placed = world.spawnUnit(template, 'player', { x: 0, y: 9 }, 3);
    const seated = world.units.find((u) => u.team === 'player')!;
    for (const u of [seated, placed]) {
      expect(u.effects.map((e) => e.key)).toEqual(['hyped']);
      expect([u.rosterIndex, u.xp, u.level]).toEqual([3, 12, 2]);
    }
  });

  it('keeps a team with nobody on the board in the battle', () => {
    for (const team of ['player', 'enemy'] as const) {
      const { bus, world } = board();
      const ended: string[] = [];
      bus.on('battle:ended', (e) => ended.push(e.winner));
      world.spawnUnit(merc(), team === 'player' ? 'enemy' : 'player', { x: 11, y: 11 });
      // No region, so nobody is seated.
      world.queueUnit(team, merc());
      world.tick();
      expect(ended).toEqual([]);
    }
  });

  it('leaves the save it was loaded from as it was', () => {
    const wire = waiting(merc()).world.toJSON();
    const again = World.fromJSON(wire, new EventBus());
    again.tick();
    expect(again.queueLength('player')).toBe(0);
    expect(wire.spawnQueues[0]!.templates).toHaveLength(1);
  });
});

describe('World.placeUnits', () => {
  it('refuses an id that is on the grid already', () => {
    const { world } = board();
    const u = world.spawnUnit(merc(), 'player', { x: 0, y: 0 });
    expect(() => world.placeUnits(u)).toThrow(/already placed/);
  });
});
