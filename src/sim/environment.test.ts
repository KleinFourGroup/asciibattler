import { describe, it, expect } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { findTarget } from './Targeting';
import { Unit } from './Unit';
import {
  RUBBLE_ARCHETYPE_BY_SIZE,
  WALL_ARCHETYPE,
  HALF_COVER_ARCHETYPE,
  WALL_DESTRUCTIBLE_ARCHETYPE,
  HALF_COVER_DESTRUCTIBLE_ARCHETYPE,
  spawnWall,
  spawnHalfCover,
  spawnRubble,
  TREE_ARCHETYPES,
  SHRUB_ARCHETYPE,
} from './environment';
import { isCombatTargetable } from './effects/targeting';
import { cellKey, cellsOccupiedBy, occupiedCells } from './occupancy';
import { hasLineOfSight } from './LineOfSight';
import { collectLosBlockers } from './positioning';
import { deriveStats } from './stats';
import { ARCHETYPE_CONFIG } from './archetypes';
import { ALL_UNIT_DEFS, NEUTRAL_DEFS } from '../config/units';
import { statusDef } from '../config/statuses';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';

describe('environment / spawnWall', () => {
  it('spawns as a neutral-team unit with the wall glyph', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const wall = spawnWall(w, { x: 5, y: 5 });

    expect(wall.team).toBe('scenery');
    // Walls carry the `wall` catalog id; the fold resolves glyph / flat HP /
    // LOS-blocking from NEUTRAL_DEFS.
    expect(wall.archetype).toBe('wall');
    expect(wall.glyph).toBe(NEUTRAL_DEFS.wall!.glyph);
    expect(wall.blocksLineOfSight).toBe(true);
    expect(wall.position).toEqual({ x: 5, y: 5 });
    expect(wall.behaviors).toEqual([]);
    expect(wall.activeAction).toBeNull();
  });

  it('a catalog-spawned wall/half-cover has the environment shape', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));

    const wall = spawnWall(w, { x: 1, y: 1 });
    expect(wall.archetype).toBe('wall');
    expect(wall.glyph).toBe(NEUTRAL_DEFS.wall!.glyph);
    expect(wall.blocksLineOfSight).toBe(true); // wall semantics (default)
    // A wall is hp-LESS (indestructible); `spawnEnvironment` falls back to
    // the nominal filler maxHp (1, `NOMINAL_NEUTRAL_MAXHP`), which is never a
    // damage target.
    expect(NEUTRAL_DEFS.wall!.hp).toBeUndefined();
    expect(wall.derived.maxHp).toBe(1);

    const cover = spawnHalfCover(w, { x: 2, y: 2 });
    expect(cover.archetype).toBe('half_cover');
    expect(cover.glyph).toBe(NEUTRAL_DEFS.half_cover!.glyph);
    expect(cover.blocksLineOfSight).toBe(false); // half-cover is LOS-transparent, on the def
    expect(cover.behaviors).toEqual([]);
  });

  it('emits unit:spawned just like a combatant', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const events: GameEvents['unit:spawned'][] = [];
    bus.on('unit:spawned', (p) => events.push(p));

    const wall = spawnWall(w, { x: 0, y: 0 });

    expect(events).toEqual([{ unitId: wall.id, instant: true }]);
  });

  it('is never picked as a target by findTarget', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const stats = { ...ARCHETYPE_CONFIG.mercenary.baseStats };
    const derived = deriveStats(stats, 1);
    const player = new Unit({
      id: 101, // clear of the wall's id, 1, the World's first
      team: 'player',
      archetype: 'mercenary',
      glyph: 'M',
      stats,
      derived,
      position: { x: 0, y: 0 },
    });
    w.placeUnits(player);
    spawnWall(w, { x: 1, y: 1 }); // closer than any enemy
    const enemy = new Unit({
      id: 3,
      team: 'enemy',
      archetype: 'mercenary',
      glyph: 'M',
      stats,
      derived,
      position: { x: 5, y: 5 },
    });
    w.placeUnits(enemy);

    expect(findTarget(player, w)?.id).toBe(enemy.id);
  });

  it('walls round-trip through the World snapshot path', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    spawnWall(w, { x: 2, y: 3 });
    spawnWall(w, { x: 4, y: 5 });

    const snap = w.toJSON();
    const restored = World.fromJSON(snap, new EventBus<GameEvents>());

    expect(restored.units).toHaveLength(2);
    expect(restored.units[0]!.team).toBe('scenery');
    expect(restored.units[0]!.archetype).toBe('wall');
    expect(restored.units[0]!.glyph).toBe(NEUTRAL_DEFS.wall!.glyph);
    expect(restored.units[0]!.position).toEqual({ x: 2, y: 3 });
    expect(restored.units[1]!.position).toEqual({ x: 4, y: 5 });
  });

  it('spawns with the requested maxHp on derived, not stats (hp ⇒ destructible def)', () => {
    // Passing an `hp` routes to the `wall_destructible` def (the maxHp
    // lives on `derived`, the contract this test guards); it is the layout's per-
    // instance HP knob. The destructible-vs-indestructible routing is pinned in the
    // destructible walls block below.
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const wall = spawnWall(w, { x: 1, y: 1 }, 5);
    expect(wall.archetype).toBe(WALL_DESTRUCTIBLE_ARCHETYPE);
    expect(wall.derived.maxHp).toBe(5);
    expect(wall.currentHp).toBe(5);
  });

  it('removes a wall when its HP drops to 0 and emits unit:died with team neutral', () => {
    // A wall handed an `hp` is a real destructible; drop its HP from outside,
    // advance a tick, expect the same crumble-reap the rubble tests exercise:
    // spliced from `world.units`, `unit:died{ team: 'scenery' }` emitted.
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const deaths: GameEvents['unit:died'][] = [];
    bus.on('unit:died', (p) => deaths.push(p));

    const wall = spawnWall(w, { x: 3, y: 3 }, 5);
    wall.currentHp = 0;

    w.tick();

    expect(w.findUnit(wall.id)).toBeUndefined();
    expect(deaths).toMatchObject([{ unitId: wall.id, team: 'scenery', campId: null, power: 0 }]); // scenery books nothing
  });
});

/**
 * OPTIONAL wall/cover destructibility. A wall/cover placement carrying a
 * per-instance `hp` (the layout-schema knob) spawns as a SEPARATE hp-bearing neutral
 * def (`wall_destructible` / `half_cover_destructible`); HP-presence is the signal
 * that makes it combat-targetable (AoE / manual / focused fire), while the absent
 * `autoTarget` keeps it off the rubble auto-chip path (proven in rubbleAutoTarget.test).
 * No `hp` ⇒ the indestructible default — the locked "wall-destructibility OFF by
 * default" rule. Balance-proof: nothing here hardcodes the pool (only the routing).
 */
describe('destructible walls / cover', () => {
  it('a wall given an HP pool spawns DESTRUCTIBLE (combat-targetable) at that maxHp', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const wall = spawnWall(w, { x: 2, y: 2 }, 40);
    expect(wall.archetype).toBe(WALL_DESTRUCTIBLE_ARCHETYPE);
    expect(wall.glyph).toBe(NEUTRAL_DEFS.wall!.glyph); // reads as a wall until it crumbles (shared glyph)
    expect(wall.blocksLineOfSight).toBe(true); // the LOS contract is unchanged
    expect(wall.derived.maxHp).toBe(40); // the per-instance layout HP became maxHp
    expect(wall.currentHp).toBe(40);
    expect(isCombatTargetable(wall)).toBe(true); // HP-presence ⇒ AoE / focused fire hits it
  });

  it('a wall with NO hp stays the indestructible default (OFF by default)', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const wall = spawnWall(w, { x: 2, y: 2 });
    expect(wall.archetype).toBe(WALL_ARCHETYPE);
    expect(isCombatTargetable(wall)).toBe(false); // hp-less ⇒ nothing damages it
  });

  it('half-cover mirrors walls: hp ⇒ destructible (LOS-transparent), none ⇒ indestructible', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const destructible = spawnHalfCover(w, { x: 1, y: 1 }, 25);
    expect(destructible.archetype).toBe(HALF_COVER_DESTRUCTIBLE_ARCHETYPE);
    expect(destructible.glyph).toBe(NEUTRAL_DEFS.half_cover!.glyph);
    expect(destructible.blocksLineOfSight).toBe(false); // half-cover stays LOS-transparent
    expect(destructible.derived.maxHp).toBe(25);
    expect(isCombatTargetable(destructible)).toBe(true);

    const indestructible = spawnHalfCover(w, { x: 2, y: 2 });
    expect(indestructible.archetype).toBe(HALF_COVER_ARCHETYPE);
    expect(isCombatTargetable(indestructible)).toBe(false);
  });
});

/**
 * The statusSusceptibility gate at `World.applyStatusEffect` (the single
 * status-apply chokepoint). A neutral's `UnitDef.statusSusceptibility` is an
 * allow-list: walls opt into burn/frozen, out of poison/bleed. Combatants omit
 * the field ⇒ susceptible to all (byte-identical). Balance-proof: the allow-list
 * is read from `NEUTRAL_DEFS`, never hardcoded.
 */
describe('statusSusceptibility gate', () => {
  const wallAllows = NEUTRAL_DEFS.wall!.statusSusceptibility!; // ['burn','frozen']

  it("a wall takes a status it's susceptible to, ignores one it isn't", () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const wall = spawnWall(w, { x: 5, y: 5 });

    // Derive the allowed/denied ids from the catalog, not literals.
    const allowed = wallAllows[0]!; // 'burn'
    const denied = ['poison', 'bleed'].find((s) => !wallAllows.includes(s))!; // 'poison'

    w.applyStatusEffect(wall, statusDef(denied), null);
    expect(wall.effects.some((e) => e.key === denied), `${denied} filtered`).toBe(false);

    w.applyStatusEffect(wall, statusDef(allowed), null);
    expect(wall.effects.some((e) => e.key === allowed), `${allowed} allowed`).toBe(true);
  });

  it('a filtered status is a silent no-op (no status:applied emitted)', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const applied: GameEvents['status:applied'][] = [];
    bus.on('status:applied', (p) => applied.push(p));
    const wall = spawnWall(w, { x: 1, y: 1 });

    const denied = ['poison', 'bleed'].find((s) => !wallAllows.includes(s))!;
    w.applyStatusEffect(wall, statusDef(denied), null);
    expect(applied).toEqual([]); // no event for the filtered application

    const allowed = wallAllows[0]!;
    w.applyStatusEffect(wall, statusDef(allowed), null);
    expect(applied).toEqual([{ unitId: wall.id, statusId: allowed, sourceUnitId: null }]);
  });

  it('a combatant (no susceptibility list) still takes any status — allow-all', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const stats = { ...ARCHETYPE_CONFIG.mercenary.baseStats };
    const merc = new Unit({
      id: 99,
      team: 'player',
      archetype: 'mercenary',
      glyph: 'M',
      stats,
      derived: deriveStats(stats, 1),
      position: { x: 0, y: 0 },
    });
    w.placeUnits(merc);

    // The same id a wall filters out — a combatant (list absent) accepts it.
    const anyId = ['poison', 'bleed'].find((s) => !wallAllows.includes(s))!;
    w.applyStatusEffect(merc, statusDef(anyId), null);
    expect(merc.effects.some((e) => e.key === anyId)).toBe(true);
  });
});

/**
 * The statusImmunities gate (susceptibility's blocklist complement) at
 * the same chokepoint. First consumer: the healer's panic immunity (the
 * wail-panic × sustain-hand parity repair). Balance-proof: the blocked id is
 * read from `ALL_UNIT_DEFS.healer`, never hardcoded; the same-status control
 * (a listless combatant still panics) pins that the gate is per-def, not
 * global.
 */
describe('statusImmunities gate', () => {
  const spawnCombatant = (w: World, archetype: 'healer' | 'mercenary', id: number): Unit => {
    const stats = { ...ARCHETYPE_CONFIG[archetype].baseStats };
    const u = new Unit({
      id,
      team: 'player',
      archetype,
      glyph: archetype[0]!.toUpperCase(),
      stats,
      derived: deriveStats(stats, 1),
      position: { x: id, y: 0 },
    });
    w.placeUnits(u);
    return u;
  };

  it('an immune unit silently refuses the blocked status, still takes others', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const applied: GameEvents['status:applied'][] = [];
    bus.on('status:applied', (p) => applied.push(p));

    const immunities = ALL_UNIT_DEFS.healer!.statusImmunities!;
    expect(immunities.length).toBeGreaterThan(0); // the healer declares at least one
    const blocked = immunities[0]!;

    const healer = spawnCombatant(w, 'healer', 90);
    w.applyStatusEffect(healer, statusDef(blocked), null);
    expect(healer.effects.some((e) => e.key === blocked), `${blocked} blocked`).toBe(false);
    expect(applied).toEqual([]); // silent no-op — no status:applied

    // A status NOT on the list still lands (the gate is per-status, not blanket).
    const allowed = ['burn', 'poison'].find((s) => !immunities.includes(s))!;
    w.applyStatusEffect(healer, statusDef(allowed), null);
    expect(healer.effects.some((e) => e.key === allowed), `${allowed} allowed`).toBe(true);
  });

  it('a listless combatant still takes the same status (the gate is per-def)', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const blocked = ALL_UNIT_DEFS.healer!.statusImmunities![0]!;
    const merc = spawnCombatant(w, 'mercenary', 91);
    w.applyStatusEffect(merc, statusDef(blocked), null);
    expect(merc.effects.some((e) => e.key === blocked)).toBe(true);
  });
});

/**
 * Rubble, the multi-tile neutral: a destructible neutral
 * `UnitDef` (flat HP + a footprint + the burnable-not-poisonable allow-list).
 * These prove the footprint fill live (a rubble occupies its whole N×N
 * block), the flat-HP reap lifecycle on a neutral, and the susceptibility gate —
 * all balance-proof (derived from `NEUTRAL_DEFS`, never hardcoded). Here we
 * drive HP / status directly; the paths that damage rubble in play are
 * pinned in rubbleAutoTarget.test.ts and Targeting.test.ts.
 */
describe('rubble (a multi-tile neutral)', () => {
  it('spawns as scenery with the rubble glyph, catalog HP, and blocks LOS', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const def = NEUTRAL_DEFS[RUBBLE_ARCHETYPE_BY_SIZE[2]]!;
    const rubble = spawnRubble(w, { x: 5, y: 5 }, 2);

    expect(rubble.team).toBe('scenery');
    expect(rubble.archetype).toBe(RUBBLE_ARCHETYPE_BY_SIZE[2]);
    expect(rubble.glyph).toBe(def.glyph);
    expect(rubble.blocksLineOfSight).toBe(true); // rubble blocks LOS, by design
    expect(rubble.derived.maxHp).toBe(def.hp); // flat HP from the def
    expect(rubble.behaviors).toEqual([]); // inert — no abilities
    expect(rubble.activeAction).toBeNull();
  });

  it('occupies its whole N×N footprint from the canonical corner (the footprint fill)', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const corners: Record<1 | 2 | 3, GridCoord> = {
      1: { x: 1, y: 1 },
      2: { x: 4, y: 4 },
      3: { x: 8, y: 8 },
    };
    for (const size of [1, 2, 3] as const) {
      const rubble = spawnRubble(w, corners[size], size);
      // Balance-proof: the block count is the catalog footprint², never hardcoded.
      const n = NEUTRAL_DEFS[RUBBLE_ARCHETYPE_BY_SIZE[size]]!.footprint;
      expect(n, `catalog footprint for size ${size}`).toBe(size);
      const cells = cellsOccupiedBy(rubble);
      expect(cells, `size ${size} occupies ${n}×${n}`).toHaveLength(n * n);
      expect(cells).toContainEqual(corners[size]); // position stays the canonical corner
    }
  });

  it('takes an overridden maxHp (the per-placement configurable HP)', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const rubble = spawnRubble(w, { x: 1, y: 1 }, 1, 7);
    expect(rubble.derived.maxHp).toBe(7);
    expect(rubble.currentHp).toBe(7);
  });

  it('reaps at 0 HP and emits unit:died with team neutral (the crumble lifecycle)', () => {
    const bus = new EventBus<GameEvents>();
    const w = new World(bus, new RNG(1));
    const deaths: GameEvents['unit:died'][] = [];
    bus.on('unit:died', (p) => deaths.push(p));

    const rubble = spawnRubble(w, { x: 3, y: 3 }, 2, 5);
    rubble.currentHp = 0;
    w.tick();

    expect(w.findUnit(rubble.id)).toBeUndefined();
    expect(deaths).toMatchObject([{ unitId: rubble.id, team: 'scenery', campId: null, power: 0 }]); // scenery books nothing
  });

  it('is burnable/freezable but not poisonable (statusSusceptibility, catalog-derived)', () => {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const rubble = spawnRubble(w, { x: 5, y: 5 }, 1);
    const allows = NEUTRAL_DEFS[RUBBLE_ARCHETYPE_BY_SIZE[1]]!.statusSusceptibility!;
    const allowed = allows[0]!; // 'burn'
    const denied = ['poison', 'bleed'].find((s) => !allows.includes(s))!; // 'poison'

    w.applyStatusEffect(rubble, statusDef(denied), null);
    expect(rubble.effects.some((e) => e.key === denied), `${denied} filtered`).toBe(false);

    w.applyStatusEffect(rubble, statusDef(allowed), null);
    expect(rubble.effects.some((e) => e.key === allowed), `${allowed} allowed`).toBe(true);
  });
});

describe("the trees: one rule, three looks", () => {
  /** What a scenery def does on the board, read through the sim's own checks:
   *  the cells movement treats as taken, the line-of-sight blockers, whether
   *  it can be hit, and which statuses it takes. */
  function behaviour(archetype: string) {
    const w = new World(new EventBus<GameEvents>(), new RNG(1));
    const at = { x: 5, y: 5 };
    const u = w.spawnEnvironment({ archetype, position: at });
    const takes = ['burn', 'frozen', 'poison', 'bleed'].filter((s) => {
      w.applyStatusEffect(u, statusDef(s), null);
      return u.effects.some((e) => e.key === s);
    });
    return {
      team: u.team,
      blocksMovement: occupiedCells(w).has(cellKey(at)),
      sightAcross: hasLineOfSight({ x: 3, y: 5 }, { x: 7, y: 5 }, collectLosBlockers(w)),
      targetable: isCombatTargetable(u),
      cells: cellsOccupiedBy(u).length,
      takes,
    };
  }

  it('each tree blocks movement and sight, cannot be hit, and takes burn and frozen, as the wall does', () => {
    const wall = behaviour(WALL_ARCHETYPE);
    expect(wall).toEqual({
      team: 'scenery',
      blocksMovement: true,
      sightAcross: false,
      targetable: false,
      cells: 1,
      takes: ['burn', 'frozen'],
    });
    for (const id of TREE_ARCHETYPES) expect(behaviour(id), id).toEqual(wall);
  });

  it('the control: half-cover, which a shot sees through, reads apart from the wall', () => {
    const cover = behaviour(HALF_COVER_ARCHETYPE);
    expect(cover.sightAcross).toBe(true);
    expect(cover).not.toEqual(behaviour(WALL_ARCHETYPE));
  });

  it("the shrub plays as the plain half cover, and its def is the half cover's under a glyph of its own", () => {
    expect(behaviour(SHRUB_ARCHETYPE)).toEqual(behaviour(HALF_COVER_ARCHETYPE));
    const { glyph: coverGlyph, ...cover } = NEUTRAL_DEFS[HALF_COVER_ARCHETYPE]!;
    const { glyph, ...shrub } = NEUTRAL_DEFS[SHRUB_ARCHETYPE]!;
    expect(shrub).toEqual(cover);
    expect(glyph).not.toBe(coverGlyph);
  });

  it("each tree's def is the plain wall's under a glyph of its own", () => {
    const { glyph: wallGlyph, ...wall } = NEUTRAL_DEFS.wall!;
    const glyphs = TREE_ARCHETYPES.map((id) => {
      const { glyph, ...rest } = NEUTRAL_DEFS[id]!;
      expect(rest, id).toEqual(wall);
      return glyph;
    });
    expect(new Set([...glyphs, wallGlyph]).size).toBe(4);
  });
});
