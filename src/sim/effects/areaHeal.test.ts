import { describe, expect, it } from 'vitest';
import { World } from '../World';
import { Unit, type Behavior, type Team, type UnitArchetype, type UnitStats } from '../Unit';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import { deriveStats } from '../stats';
import { statusDef } from '../../config/statuses';
import type { GameEvents } from '../../core/events';
import type { GridCoord } from '../../core/types';
import type { ActionProposal } from '../Action';
import type { EffectActionData } from './EffectAction';
import { executeOp, newFireScratch, type OpFireContext } from './interpreter';
import { proposeEffectAbility } from './propose';
import { parseAbilityDef, type AbilityDef, type Affects, type EffectOp, type TargetSelector } from './schema';

/**
 * A heal on an area or the board: whom it mends, by how much, what it books and
 * emits, and when it proposes. Every body has 100 HP at full but for the rubble's
 * and the camp's, and the HP each is left at is written out by hand.
 */

const BASE: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 7, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

let nextId = 1;
function makeUnit(team: Team, pos: GridCoord, hp: number, opts: { archetype?: string; campId?: number } = {}): Unit {
  const unit = new Unit({
    id: nextId++, team, archetype: (opts.archetype ?? 'mercenary') as UnitArchetype, glyph: 'M',
    stats: BASE, derived: deriveStats(BASE, 1), position: pos,
    ...(opts.campId !== undefined ? { campId: opts.campId } : {}),
  });
  unit.currentHp = hp;
  return unit;
}

/** A 16×16 board: the caster at (8, 8), one body beside it, the rest far off. */
function setup() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1), 16, 16);
  const units = {
    far: makeUnit('player', { x: 0, y: 15 }, 40),
    foe: makeUnit('enemy', { x: 7, y: 8 }, 40),
    full: makeUnit('player', { x: 15, y: 0 }, 100),
    caster: makeUnit('player', { x: 8, y: 8 }, 95),
    near: makeUnit('player', { x: 9, y: 9 }, 40),
    dead: makeUnit('player', { x: 9, y: 8 }, 0),
    rubble: makeUnit('scenery', { x: 12, y: 3 }, 40, { archetype: 'rubble_1x1' }),
    camper: makeUnit('camp', { x: 14, y: 14 }, 40, { archetype: 'wolf', campId: 1 }),
    otherCamp: makeUnit('camp', { x: 2, y: 2 }, 40, { archetype: 'wolf', campId: 2 }),
  };
  world.placeUnits(...Object.values(units));
  const healed: GameEvents['unit:healed'][] = [];
  bus.on('unit:healed', (e) => healed.push(e));
  const heal = (caster: Unit, selector: TargetSelector, amount = 10): void => executeOp(HEAL, ctx({ caster, world, selector, resolution: { healAmount: amount } }));
  return { bus, world, healed, heal, ...units };
}

const HEAL: EffectOp = { kind: 'heal', scaling: 'magic', might: 3 };
const board = (affects: Affects): TargetSelector => ({ kind: 'board', affects });
const burst = (affects: Affects, over: object = {}): TargetSelector => ({
  kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects, ringMultiplier: 1, ...over,
});

function ctx(over: Partial<OpFireContext> & Pick<OpFireContext, 'caster' | 'world'>): OpFireContext {
  return {
    orphanPolicy: 'commit-at-cast', selector: board(['allies', 'self']), target: undefined, targetCell: undefined,
    resolution: {}, phaseTicks: 0, remainingTicks: 0, fireScratch: newFireScratch(), strikesFromLanding: false,
    ...over,
  };
}

function healDef(target: object, over: object = {}): AbilityDef {
  return parseAbilityDef({
    id: 'test_heal', name: 'Test Heal', description: 'A test.', cooldownSeconds: 5, speedScaled: false, rangeCells: 0,
    target,
    timeline: [{ phase: 'windup', seconds: 0.2 }, { phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 0.3 }],
    orphanPolicy: 'commit-at-cast', priority: 50,
    effects: [{ phase: 'impact', op: HEAL }],
    ...over,
  });
}

const hp = (...units: Unit[]): number[] => units.map((u) => u.currentHp);

describe('a heal on an area or the board: what it mends', () => {
  it('the board: every ally wherever it stands, clamped, and no foe, corpse or scenery', () => {
    const w = setup();
    w.heal(w.caster, board(['allies', 'self']));
    expect(hp(w.far, w.near, w.caster, w.full)).toEqual([50, 50, 100, 100]);
    expect(hp(w.foe, w.dead, w.rubble, w.camper)).toEqual([40, 0, 40, 40]);
  });

  it('an area: the allies in its cells alone, the ring by its share, rounded', () => {
    const w = setup();
    w.heal(w.caster, burst(['allies', 'self'], { ringMultiplier: 0.25 }), 10);
    // Ten at the centre, clamped at 5; 2.5 on the ring, rounded to 3.
    expect(hp(w.caster, w.near, w.far, w.foe)).toEqual([100, 43, 40, 40]);
  });

  it('an area aimed at a cell mends around that cell', () => {
    const w = setup();
    executeOp(HEAL, ctx({
      caster: w.caster, world: w.world, selector: burst(['allies', 'self'], { anchor: 'targetCell' }),
      targetCell: { x: 1, y: 14 }, resolution: { healAmount: 10 },
    }));
    expect(hp(w.far, w.near, w.caster)).toEqual([50, 40, 95]);
  });

  it('a camp member’s mends every camp, and never the rubble its side holds', () => {
    const w = setup();
    w.heal(w.camper, board(['allies', 'self']));
    expect(hp(w.camper, w.otherCamp)).toEqual([50, 50]);
    expect(hp(w.rubble, w.near, w.foe)).toEqual([40, 40, 40]);
    expect(w.healed.map((e) => e.unitId)).toEqual([w.camper.id, w.otherCamp.id]);
  });

  it('one that affects all mends both sides, and a confused caster’s does', () => {
    for (const confused of [false, true]) {
      const w = setup();
      if (confused) w.world.applyStatusEffect(w.caster, statusDef('confusion'), null);
      w.heal(w.caster, board(confused ? ['allies', 'self'] : ['hostiles', 'neutrals', 'allies', 'self']));
      expect(hp(w.near, w.foe, w.camper, w.rubble), `confused ${confused}`).toEqual([50, 50, 50, 40]);
    }
  });

  it('draws nothing', () => {
    const w = setup();
    let draws = 0;
    for (const rng of [w.world.combatRng, w.world.rng]) {
      const next = rng.next.bind(rng);
      rng.next = () => {
        draws++;
        return next();
      };
    }
    w.heal(w.caster, board(['allies', 'self']));
    w.heal(w.caster, burst(['allies', 'self']));
    expect(draws).toBe(0);
  });
});

describe('a heal on an area or the board: what it tells', () => {
  it('one event a body in the units’ order, marked as an area’s, the full ones at 0', () => {
    const w = setup();
    w.heal(w.caster, board(['allies', 'self']));
    const event = (u: Unit, amount: number): GameEvents['unit:healed'] => ({ unitId: u.id, amount, healerId: w.caster.id, area: true });
    expect(w.healed).toEqual([event(w.far, 10), event(w.full, 0), event(w.caster, 5), event(w.near, 10)]);
  });

  it('a single target’s is not marked', () => {
    const w = setup();
    executeOp(HEAL, ctx({
      caster: w.caster, world: w.world, selector: { kind: 'lowestHpAlly', rangeCells: 3 }, target: w.near,
      resolution: { healAmount: 10 },
    }));
    expect(w.healed).toEqual([{ unitId: w.near.id, amount: 10, healerId: w.caster.id }]);
    expect('area' in w.healed[0]!).toBe(false);
  });

  it('books to its caster the HP each body gained', () => {
    const w = setup();
    w.heal(w.caster, board(['allies', 'self']));
    expect(w.world.utilityDoneBy(w.caster.id)).toBe(25);
  });
});

/** Casts `def` once, the first tick it proposes. */
class CastOnce implements Behavior {
  readonly kind = 'test:castOnce';
  private used = false;
  constructor(private readonly def: AbilityDef) {}
  proposeAction(unit: Unit, world: World): ActionProposal | null {
    if (this.used) return null;
    const p = proposeEffectAbility(this.def, unit, world);
    if (p !== null) this.used = true;
    return p;
  }
}

describe('a heal on an area or the board: proposing', () => {
  /** All the caster's side at full. */
  function mended() {
    const w = setup();
    for (const u of [w.far, w.near, w.caster]) u.currentHp = 100;
    return w;
  }
  const proposes = (def: AbilityDef, unit: Unit, world: World): boolean => proposeEffectAbility(def, unit, world) !== null;

  it('the board: not with everyone full, and with one hurt ally anywhere, or the caster', () => {
    const w = mended();
    const def = healDef(board(['allies', 'self']));
    expect(proposes(def, w.caster, w.world)).toBe(false);
    w.far.currentHp = 99;
    expect(proposes(def, w.caster, w.world)).toBe(true);
    w.far.currentHp = 100;
    w.caster.currentHp = 99;
    expect(proposes(def, w.caster, w.world)).toBe(true);
  });

  it('a hurt foe is no reason to cast one that affects all', () => {
    const w = mended();
    const def = healDef(board(['hostiles', 'neutrals', 'allies', 'self']));
    expect(w.foe.currentHp).toBe(40);
    expect(proposes(def, w.caster, w.world)).toBe(false);
    w.near.currentHp = 99;
    expect(proposes(def, w.caster, w.world)).toBe(true);
  });

  it('a camp member’s is for a hurt camp, not for hurt rubble', () => {
    const w = setup();
    const def = healDef(board(['allies', 'self']));
    w.camper.currentHp = w.otherCamp.currentHp = 100;
    expect(w.rubble.currentHp).toBe(40);
    expect(proposes(def, w.camper, w.world)).toBe(false);
    w.otherCamp.currentHp = 99;
    expect(proposes(def, w.camper, w.world)).toBe(true);
  });

  it('a blast on its caster: only with a hurt ally in its cells', () => {
    const w = mended();
    const def = healDef(burst(['allies', 'self']));
    w.far.currentHp = 40;
    expect(proposes(def, w.caster, w.world)).toBe(false);
    w.near.currentHp = 40;
    expect(proposes(def, w.caster, w.world)).toBe(true);
  });

  it('one aimed at its foe: only with a hurt ally in the blast there', () => {
    const w = mended();
    const def = healDef(burst(['allies', 'self'], { anchor: 'targetCell' }), { rangeCells: 3 });
    w.caster.targetId = w.foe.id;
    w.near.currentHp = 40; // two cells from the foe
    expect(proposes(def, w.caster, w.world)).toBe(false);
    w.caster.currentHp = 99; // beside it
    expect(proposes(def, w.caster, w.world)).toBe(true);
  });

  it('one with another op beside its heal is not held to a hurt body', () => {
    const w = mended();
    const def = healDef(board(['allies', 'self']), {
      effects: [
        { phase: 'impact', op: HEAL },
        { phase: 'impact', op: { kind: 'applyStatus', statusId: 'emboldened' } },
      ],
    });
    expect(proposes(def, w.caster, w.world)).toBe(true);
  });

  it('captures its amount at cast, no unit and no cell, and mends both corners at its impact', () => {
    const w = mended();
    w.far.currentHp = w.near.currentHp = 40;
    const p = proposeEffectAbility(healDef(board(['allies', 'self'])), w.caster, w.world)!;
    const data = (p.action as unknown as { toData(): EffectActionData }).toData();
    expect(data).toEqual({ defId: 'test_heal', targetId: -1, targetCell: undefined, ops: [{ healAmount: 10 }] });

    w.caster.behaviors.push(new CastOnce(healDef(board(['allies', 'self']))));
    const phases: GameEvents['action:phase'][] = [];
    w.bus.on('action:phase', (e) => phases.push(e));
    const seen: number[][] = [];
    for (let i = 0; i < 40; i++) {
      w.world.tick();
      seen.push(hp(w.far, w.near));
    }
    expect(seen[0]).toEqual([40, 40]); // the wind-up first
    expect(seen.at(-1)).toEqual([50, 50]);
    expect(phases.map((e) => e.phase)).toContain('impact');
    for (const e of phases) expect([e.targetId, e.targetCell]).toEqual([undefined, undefined]);
  });
});
