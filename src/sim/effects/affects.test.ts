import { describe, it, expect } from 'vitest';
import { World } from '../World';
import { Unit, type Team, type UnitArchetype, type UnitStats } from '../Unit';
import type { ObjectiveTeam } from '../objective';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import { deriveStats } from '../stats';
import type { GameEvents } from '../../core/events';
import type { GridCoord } from '../../core/types';
import { affectsMatch, relationToCaster } from './targeting';
import type { Affects, AffectsName } from './schema';

/**
 * Who an `affects` list admits: how each unit stands to a caster
 * (`relationToCaster`), written out by hand for every caster on a board with
 * both teams, three camps and two pieces of scenery; and the list filter held
 * against the three words it replaced, over every caster, every unit and the
 * camps' hostility, so the migration (`'enemies'` as hostiles and neutrals,
 * `'allies'` as allies and self, `'all'` as all four) is exact. Neither the
 * journal corpus nor the fuzz diff can see a hostile swapped with a neutral,
 * the caster read as an ally, or scenery read apart from a camp member, since
 * every shipped list holds both of the first pair or neither and `self` beside
 * every `allies`: these tests do.
 */

const STATS: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

let nextId = 1;
function makeUnit(team: Team, pos: GridCoord, archetype = 'mercenary', campId?: number): Unit {
  return new Unit({
    id: nextId++, team, archetype: archetype as UnitArchetype, glyph: 'M',
    stats: STATS, derived: deriveStats(STATS, 1), position: pos,
    ...(campId !== undefined ? { campId } : {}),
  });
}

/**
 * The board: the player's caster and an ally, an enemy, a member of each of
 * three camps (the first fights the player, the second the enemy, the third
 * no one, unless `hostility` says otherwise), rubble and a wall.
 */
function setup(hostility: Record<1 | 2 | 3, ObjectiveTeam[]> = { 1: ['player'], 2: ['enemy'], 3: [] }) {
  const world = new World(new EventBus<GameEvents>(), new RNG(1), 16, 16);
  const u = {
    player: makeUnit('player', { x: 1, y: 1 }),
    ally: makeUnit('player', { x: 2, y: 1 }),
    enemy: makeUnit('enemy', { x: 14, y: 14 }),
    camp1: makeUnit('camp', { x: 5, y: 5 }, 'wolf', 1),
    camp2: makeUnit('camp', { x: 9, y: 5 }, 'wolf', 2),
    camp3: makeUnit('camp', { x: 5, y: 9 }, 'wolf', 3),
    rubble: makeUnit('scenery', { x: 7, y: 7 }, 'rubble_1x1'),
    wall: makeUnit('scenery', { x: 8, y: 8 }, 'wall'),
  };
  world.placeUnits(...Object.values(u));
  world.installCamps(
    ([1, 2, 3] as const).map((id) => ({
      id, defId: 'test-den', anchor: { x: 0, y: id }, hostileTo: new Set(hostility[id]), pending: [], killedBy: null,
    })),
    new RNG(5),
  );
  return { world, u };
}

type Key = keyof ReturnType<typeof setup>['u'];
const KEYS: Key[] = ['player', 'ally', 'enemy', 'camp1', 'camp2', 'camp3', 'rubble', 'wall'];

describe('relationToCaster: how a unit stands to a caster', () => {
  // Each row is a caster; each entry how that unit stands to it.
  const TABLE: Partial<Record<Key, Record<Key, AffectsName>>> = {
    player: {
      player: 'self', ally: 'allies', enemy: 'hostiles',
      camp1: 'hostiles', camp2: 'neutrals', camp3: 'neutrals', rubble: 'neutrals', wall: 'neutrals',
    },
    enemy: {
      player: 'hostiles', ally: 'hostiles', enemy: 'self',
      camp1: 'neutrals', camp2: 'hostiles', camp3: 'neutrals', rubble: 'neutrals', wall: 'neutrals',
    },
    camp1: {
      player: 'hostiles', ally: 'hostiles', enemy: 'neutrals',
      camp1: 'self', camp2: 'allies', camp3: 'allies', rubble: 'allies', wall: 'allies',
    },
    camp2: {
      player: 'neutrals', ally: 'neutrals', enemy: 'hostiles',
      camp1: 'allies', camp2: 'self', camp3: 'allies', rubble: 'allies', wall: 'allies',
    },
    camp3: {
      player: 'neutrals', ally: 'neutrals', enemy: 'neutrals',
      camp1: 'allies', camp2: 'allies', camp3: 'self', rubble: 'allies', wall: 'allies',
    },
    // A scenery caster, as a totem casts: from the player's side, so the
    // player's units are its allies and camp 1, which fights the player, a
    // hostile; camp 2 fights the enemy alone, so it is a neutral.
    rubble: {
      player: 'allies', ally: 'allies', enemy: 'hostiles',
      camp1: 'hostiles', camp2: 'neutrals', camp3: 'neutrals', rubble: 'self', wall: 'neutrals',
    },
  };

  for (const [casterKey, row] of Object.entries(TABLE) as [Key, Record<Key, AffectsName>][]) {
    it(`for the ${casterKey} as caster`, () => {
      const { world, u } = setup();
      for (const key of KEYS) {
        expect(relationToCaster(u[key], u[casterKey], world), `${key} to ${casterKey}`).toBe(row[key]);
      }
    });
  }

  it('moves a camp member from neutral to hostile when its camp turns on the caster’s team', () => {
    const { world, u } = setup();
    expect(relationToCaster(u.camp3, u.player, world)).toBe('neutrals');
    expect(relationToCaster(u.player, u.camp3, world)).toBe('neutrals');
    world.markCampHostile(3, 'player');
    expect(relationToCaster(u.camp3, u.player, world)).toBe('hostiles');
    expect(relationToCaster(u.player, u.camp3, world)).toBe('hostiles');
    // The other team's reading is its own.
    expect(relationToCaster(u.camp3, u.enemy, world)).toBe('neutrals');
  });

  it('admits a unit when the list holds its relation, and only then', () => {
    const { world, u } = setup();
    const admits = (affects: Affects, key: Key) => affectsMatch(affects, u[key], u.player, world);
    expect(admits(['self'], 'player')).toBe(true);
    expect(admits(['allies'], 'player')).toBe(false);
    expect(admits(['allies'], 'ally')).toBe(true);
    expect(admits(['self'], 'ally')).toBe(false);
    expect(admits(['hostiles'], 'camp1')).toBe(true);
    expect(admits(['neutrals'], 'camp1')).toBe(false);
    expect(admits(['neutrals'], 'camp3')).toBe(true);
    expect(admits(['hostiles'], 'camp3')).toBe(false);
    expect(admits(['neutrals'], 'rubble')).toBe(true);
    expect(admits(['allies', 'neutrals', 'self'], 'enemy')).toBe(false);
  });
});

/**
 * The three-word filter the four names replaced, written out whole, its side
 * test too, so this expectation reads none of the code it checks.
 */
function threeWordFilter(word: 'enemies' | 'allies' | 'all', unitTeam: Team, casterTeam: Team): boolean {
  const combatant = (t: Team) => t === 'player' || t === 'enemy';
  const sameSide = unitTeam === casterTeam || (!combatant(unitTeam) && !combatant(casterTeam));
  switch (word) {
    case 'enemies':
      return !sameSide;
    case 'allies':
      return sameSide;
    case 'all':
      return true;
  }
}

const MIGRATION: Record<'enemies' | 'allies' | 'all', Affects> = {
  enemies: ['hostiles', 'neutrals'],
  allies: ['allies', 'self'],
  all: ['hostiles', 'neutrals', 'allies', 'self'],
};

describe('the migration: each word’s list admits exactly what the word did', () => {
  const HOSTILITIES: Record<1 | 2 | 3, ObjectiveTeam[]>[] = [
    { 1: [], 2: [], 3: [] },
    { 1: ['player'], 2: ['enemy'], 3: [] },
    { 1: ['player', 'enemy'], 2: ['player'], 3: ['enemy'] },
  ];
  for (const hostility of HOSTILITIES) {
    it(`for every caster and unit, the camps hostile as ${JSON.stringify(hostility)}`, () => {
      const { world, u } = setup(hostility);
      let checked = 0;
      // The casters the words had: the combatants and the camps. No scenery
      // cast when the words were migrated, and a scenery caster now reads
      // from the player's side, on purpose (the table's rubble row).
      const casters = KEYS.filter((k) => u[k].team !== 'scenery');
      for (const casterKey of casters) {
        for (const key of KEYS) {
          for (const word of ['enemies', 'allies', 'all'] as const) {
            const expected = threeWordFilter(word, u[key].team, u[casterKey].team);
            expect(affectsMatch(MIGRATION[word], u[key], u[casterKey], world), `${word}: ${key} to ${casterKey}`).toBe(
              expected,
            );
            checked++;
          }
        }
      }
      expect(casters).toHaveLength(6);
      expect(checked).toBe(casters.length * KEYS.length * 3);
    });
  }
});
