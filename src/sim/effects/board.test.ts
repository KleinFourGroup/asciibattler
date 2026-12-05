import { describe, expect, it } from 'vitest';
import { World } from '../World';
import { Unit, type Behavior, type Team, type UnitArchetype, type UnitStats } from '../Unit';
import type { ObjectiveTeam } from '../objective';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import { deriveStats } from '../stats';
import { STATS } from '../../config/stats';
import { statusDef } from '../../config/statuses';
import type { GameEvents } from '../../core/events';
import type { GridCoord } from '../../core/types';
import type { ActionProposal } from '../Action';
import { engagementReach } from '../archetypes';
import { EffectAbility } from './EffectAbility';
import { EffectAction, type EffectActionData } from './EffectAction';
import { executeOp, newFireScratch, type OpFireContext } from './interpreter';
import { proposeEffectAbility } from './propose';
import { parseAbilityDef, type AbilityDef, type Affects, type EffectOp, type TargetSelector } from './schema';
import { resolveBoardVictims } from './targeting';

/**
 * The `board` selector: every hittable unit that `affects` admits, wherever it
 * stands. The expected victims are written out by hand, from where each unit
 * was put and what it is, not from the team filter the code runs.
 */

const BASE: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

let nextId = 1;
function makeUnit(team: Team, pos: GridCoord, opts: { archetype?: string; campId?: number } = {}): Unit {
  return new Unit({
    id: nextId++, team, archetype: (opts.archetype ?? 'mercenary') as UnitArchetype, glyph: 'M',
    stats: BASE, derived: deriveStats(BASE, 1), position: pos,
    ...(opts.campId !== undefined ? { campId: opts.campId } : {}),
  });
}

/** A 16×16 board with one of everything, the foes in opposite corners. */
function setup(hostileTo: ObjectiveTeam[] = []) {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1), 16, 16);
  const units = {
    nearFoe: makeUnit('enemy', { x: 7, y: 8 }),
    ally: makeUnit('player', { x: 0, y: 15 }),
    rubble: makeUnit('scenery', { x: 12, y: 3 }, { archetype: 'rubble_1x1' }),
    caster: makeUnit('player', { x: 8, y: 8 }),
    wall: makeUnit('scenery', { x: 4, y: 4 }, { archetype: 'wall' }),
    camper: makeUnit('camp', { x: 15, y: 15 }, { archetype: 'wolf', campId: 1 }),
    dead: makeUnit('enemy', { x: 1, y: 1 }),
    farFoe: makeUnit('enemy', { x: 0, y: 0 }),
  };
  units.dead.currentHp = 0;
  world.placeUnits(...Object.values(units));
  world.installCamps(
    [{ id: 1, defId: 'test-den', anchor: { x: 15, y: 15 }, hostileTo: new Set(hostileTo), pending: [], killedBy: null }],
    new RNG(5),
  );
  return { bus, world, ...units };
}

const board = (affects: Affects): TargetSelector => ({ kind: 'board', affects });

function ctx(over: Partial<OpFireContext> & Pick<OpFireContext, 'caster' | 'world'>): OpFireContext {
  return {
    orphanPolicy: 'commit-at-cast', selector: board(['hostiles', 'neutrals']), target: undefined, targetCell: undefined,
    resolution: {}, phaseTicks: 0, remainingTicks: 0, fireScratch: newFireScratch(), strikesFromLanding: false,
    ...over,
  };
}

const DAMAGE: EffectOp = {
  kind: 'damage', scaling: 'none', might: 10, critBase: 0, critable: true, evadable: false, bypassDefense: false,
};

function boardDef(affects: Affects, op: unknown = DAMAGE): AbilityDef {
  return parseAbilityDef({
    id: 'test_board', name: 'Test Board', description: 'A test.', cooldownSeconds: 5, speedScaled: false, rangeCells: 0,
    target: { kind: 'board', affects },
    timeline: [{ phase: 'windup', seconds: 0.2 }, { phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 0.3 }],
    orphanPolicy: 'commit-at-cast', priority: 50,
    effects: [{ phase: 'impact', op }],
  });
}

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

describe('the board selector: its victims', () => {
  it('takes every hittable unit it affects, wherever it stands, in the units’ own order', () => {
    const w = setup();
    const ids = (affects: Affects): number[] => resolveBoardVictims(w.world, w.caster, affects).map((v) => v.unit.id);
    // The wall has no HP and the dead foe none left: neither is ever taken.
    expect(ids(['hostiles', 'neutrals'])).toEqual([w.nearFoe.id, w.rubble.id, w.camper.id, w.farFoe.id]);
    expect(ids(['allies', 'self'])).toEqual([w.ally.id, w.caster.id]);
    expect(ids(['hostiles', 'neutrals', 'allies', 'self'])).toEqual([w.nearFoe.id, w.ally.id, w.rubble.id, w.caster.id, w.camper.id, w.farFoe.id]);
    // A camp member's own side (`sameSide`): the camps and the rubble.
    expect(resolveBoardVictims(w.world, w.camper, ['allies', 'self']).map((v) => v.unit.id)).toEqual([w.rubble.id, w.camper.id]);
  });

  it('damage lands whole on each, on one crit roll for them all', () => {
    const w = setup();
    const next = w.world.combatRng.next.bind(w.world.combatRng);
    let draws = 0;
    w.world.combatRng.next = () => {
      draws++;
      return next();
    };
    executeOp(DAMAGE, ctx({ ...w, resolution: { baseDamage: 10, critChance: 1 } }));
    expect(draws).toBe(1);
    const lost = (u: Unit): number => u.derived.maxHp - u.currentHp;
    const blow = Math.round(10 * STATS.critMult);
    expect([w.nearFoe, w.farFoe, w.rubble, w.camper].map(lost)).toEqual([blow, blow, blow, blow]);
    expect([w.ally, w.caster, w.wall].map(lost)).toEqual([0, 0, 0]);
  });

  it('a status lands on each, but not on one a damage op beside it missed', () => {
    const w = setup();
    const fireScratch = newFireScratch();
    fireScratch.missed.add(w.nearFoe.id);
    executeOp({ kind: 'applyStatus', statusId: 'burn' }, ctx({ ...w, fireScratch }));
    const has = (u: Unit): boolean => u.effects.some((e) => e.key === 'burn');
    expect([w.farFoe, w.camper, w.rubble].map(has)).toEqual([true, true, true]);
    expect([w.nearFoe, w.ally, w.caster, w.dead].map(has)).toEqual([false, false, false, false]);
  });

  it('a push moves each away from the caster, and no ally', () => {
    const w = setup();
    executeOp({ kind: 'push', cells: 1, direction: 'away', from: 'caster' }, ctx({ ...w }));
    for (let i = 0; i < 40; i++) w.world.tick();
    expect(w.nearFoe.position).toEqual({ x: 6, y: 8 });
    expect(w.ally.position).toEqual({ x: 0, y: 15 });
    expect(w.caster.position).toEqual({ x: 8, y: 8 });
  });

  it('a confused caster’s takes both sides', () => {
    for (const op of [DAMAGE, { kind: 'applyStatus', statusId: 'burn' }] as const) {
      const w = setup();
      w.world.applyStatusEffect(w.caster, statusDef('confusion'), null);
      executeOp(op as EffectOp, ctx({ ...w, resolution: { baseDamage: 10, critChance: 0 } }));
      const taken = (u: Unit): boolean => u.currentHp < u.derived.maxHp || u.effects.some((e) => e.key === 'burn');
      expect([w.ally, w.caster, w.farFoe].map(taken), op.kind).toEqual([true, true, true]);
    }
  });
});

describe('the board selector: proposing', () => {
  const propose = (def: AbilityDef, unit: Unit, world: World): ActionProposal | null =>
    new EffectAbility(def).propose(unit, world);

  it('proposes with a foe anywhere on the board, and captures no unit and no cell', () => {
    const w = setup();
    w.nearFoe.currentHp = 0; // the one left stands in the far corner
    const p = propose(boardDef(['hostiles', 'neutrals']), w.caster, w.world);
    expect(p).not.toBeNull();
    const data = (p!.action as unknown as { toData(): EffectActionData }).toData();
    expect(data.targetId).toBe(-1);
    expect(data.targetCell).toBeUndefined();
  });

  it('abstains with only rubble and a passive camp to take, and proposes once the camp turns on it', () => {
    const passive = setup();
    passive.nearFoe.currentHp = passive.farFoe.currentHp = 0;
    expect(propose(boardDef(['hostiles', 'neutrals']), passive.caster, passive.world)).toBeNull();
    const hostile = setup(['player']);
    hostile.nearFoe.currentHp = hostile.farFoe.currentHp = 0;
    expect(propose(boardDef(['hostiles', 'neutrals']), hostile.caster, hostile.world)).not.toBeNull();
  });

  it('one for its own side always proposes, its caster among its victims', () => {
    const w = setup();
    w.nearFoe.currentHp = w.farFoe.currentHp = 0; // no foe to propose at
    expect(propose(boardDef(['allies', 'self'], { kind: 'applyStatus', statusId: 'emboldened' }), w.caster, w.world)).not.toBeNull();
  });

  it('cast through a tick, it takes both corners at its impact and surfaces no unit and no cell', () => {
    const w = setup();
    w.caster.behaviors.push(new CastOnce(boardDef(['hostiles', 'neutrals'])));
    const phases: GameEvents['action:phase'][] = [];
    w.bus.on('action:phase', (e) => phases.push(e));
    for (let i = 0; i < 40; i++) w.world.tick();
    expect(w.nearFoe.currentHp).toBe(90);
    expect(w.farFoe.currentHp).toBe(90);
    expect(w.ally.currentHp).toBe(100);
    expect(phases.map((e) => e.phase)).toContain('impact');
    for (const e of phases) expect([e.targetId, e.targetCell]).toEqual([undefined, undefined]);
  });

  it('surfaces nothing even where its action carries a unit or a cell', () => {
    const action = new EffectAction(boardDef(['hostiles', 'neutrals']), { targetId: 7, targetCell: { x: 3, y: 3 }, ops: [{}] });
    expect(action.phaseTarget()).toEqual({});
  });

  it('sets no reach, whoever it affects', () => {
    for (const affects of [['hostiles', 'neutrals'], ['allies', 'self'], ['hostiles', 'neutrals', 'allies', 'self']] satisfies Affects[]) {
      expect(engagementReach(boardDef(affects, { kind: 'applyStatus', statusId: 'burn' })), affects.join()).toBeNull();
    }
  });
});

describe('the board selector: what the parse refuses on it', () => {
  it('a range or a floor, which would mean nothing and move its carrier', () => {
    const raw = { ...boardDef(['hostiles', 'neutrals']) };
    expect(() => parseAbilityDef(raw)).not.toThrow();
    expect(() => parseAbilityDef({ ...raw, rangeCells: 3 })).toThrow(/reaches everywhere/);
    expect(() => parseAbilityDef({ ...raw, minRangeCells: 1 })).toThrow(/reaches everywhere/);
  });

  it('a chain, a move, a push from a centre and a heal of the other side', () => {
    const chain = { kind: 'chain', maxJumps: 2, rangeCells: 2, falloff: 1, ops: [DAMAGE] };
    expect(() => boardDef(['hostiles', 'neutrals'], chain)).toThrow(/no primary for a chain/);
    expect(() => boardDef(['allies', 'self'], { kind: 'move', mode: 'advance' })).toThrow(/no landing for a move/);
    expect(() => boardDef(['hostiles', 'neutrals'], { kind: 'push', cells: 1, direction: 'away', from: 'center' })).toThrow(/needs an 'aoe'/);
    const heal = { kind: 'heal', scaling: 'magic', might: 1 };
    expect(() => boardDef(['hostiles', 'neutrals'], heal)).toThrow(/a heal needs a selector/);
    for (const affects of [['allies', 'self'], ['hostiles', 'neutrals', 'allies', 'self'], ['self']] satisfies Affects[]) {
      expect(() => boardDef(affects, heal), affects.join()).not.toThrow();
    }
  });

  it('as a summon’s anchor, having no place', () => {
    const summon = (at: unknown) => ({ kind: 'summon', summon: { archetype: 'ghoul', maxLive: 1 }, at });
    expect(() => boardDef(['allies', 'self'], summon({ kind: 'self' }))).not.toThrow();
    expect(() => boardDef(['allies', 'self'], summon({ kind: 'board', affects: ['allies', 'self'] }))).toThrow();
  });
});
