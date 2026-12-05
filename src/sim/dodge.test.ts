import { describe, expect, it } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import type { Team, Unit, UnitStats } from './Unit';
import { createMovementBehavior } from './behaviors/registry';
import { AbilityBehavior } from './behaviors/AbilityBehavior';
import { createAbility } from './abilities/registry';
import { EffectAbility } from './effects/EffectAbility';
import { parseAbilityDef, type AbilityDef } from './effects/schema';
import { executeOp, newFireScratch, type OpFireContext } from './effects/interpreter';
import { proposeEffectAbility } from './effects/propose';
import { cloneForRollout } from '../bot/rollout';
import { ABILITY_DEFS } from '../config/abilities';
import { CombatantUnitDefSchema } from '../config/units';
import { statusDef } from '../config/statuses';
import abilitiesJson from '../../config/abilities.json';
import unitsJson from '../../config/units.json';

/**
 * The dodge: a passive that takes n of every d evadable strikes at its
 * carrier, counted on the carrier's meter and drawing nothing. Each expected
 * sequence is written out by hand from the rule ("each evadable strike adds n;
 * the strike that brings the meter to d is dodged and d comes off"), and what
 * a weapon carries is read from the raw config.
 */

const BASE: UnitStats = {
  constitution: 400, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

const dodgeDef = (dodges: number, strikes: number, over: Record<string, unknown> = {}): AbilityDef =>
  parseAbilityDef({
    id: 'test_dodge', name: 'Test Dodge', cooldownSeconds: 1, rangeCells: 0, target: { kind: 'self' },
    timeline: [{ phase: 'recovery', seconds: 'fill' }],
    orphanPolicy: 'commit-at-cast', priority: 0, effects: [],
    dodge: { dodges, strikes },
    ...over,
  });

function setup() {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(1), 16, 16);
  const log: string[] = [];
  bus.on('unit:missed', (e) => log.push(`missed ${e.attackerId}>${e.targetId}`));
  bus.on('unit:attacked', (e) => log.push(`attacked ${e.attackerId}>${e.targetId} ${e.damage}`));
  const spawn = (team: Team, pos: GridCoord, stats: Partial<UnitStats> = {}): Unit =>
    world.spawnUnit({ archetype: 'mercenary', level: 1, stats: { ...BASE, ...stats }, xp: 0 }, team, pos);
  const dodger = (dodges: number, strikes: number, team: Team = 'enemy', pos: GridCoord = { x: 8, y: 8 }): Unit => {
    const u = spawn(team, pos);
    u.abilities.push(new EffectAbility(dodgeDef(dodges, strikes)));
    return u;
  };
  return { bus, world, log, spawn, dodger };
}

/** The 1-based strikes, of `n` evadable ones for 1 damage, that are dodged. */
function dodgedOf(world: World, attackerId: number, target: Unit, n: number): number[] {
  const out: number[] = [];
  for (let k = 1; k <= n; k++) {
    if (world.applyDamage(attackerId, target, 1, { crit: false, evadable: true }) === null) out.push(k);
  }
  return out;
}

describe('the meter', () => {
  it('spreads n dodges over d strikes evenly and exactly', () => {
    const want: [number, number, number, number[]][] = [
      [1, 3, 12, [3, 6, 9, 12]],
      [1, 4, 12, [4, 8, 12]],
      [2, 5, 15, [3, 5, 8, 10, 13, 15]],
      [3, 7, 14, [3, 5, 7, 10, 12, 14]],
    ];
    for (const [n, d, strikes, dodged] of want) {
      const { world, spawn, dodger } = setup();
      const attacker = spawn('player', { x: 7, y: 8 });
      expect(dodgedOf(world, attacker.id, dodger(n, d), strikes), `${n} in ${d}`).toEqual(dodged);
    }
  });

  it('counts every evadable strike, whoever makes it', () => {
    const { world, spawn, dodger } = setup();
    const a = spawn('player', { x: 7, y: 8 });
    const b = spawn('player', { x: 9, y: 8 });
    const target = dodger(1, 3);
    const landed = [a, b, a, b, a, b].map((u) => world.applyDamage(u.id, target, 1, { crit: false, evadable: true }) !== null);
    expect(landed).toEqual([true, true, false, true, true, false]);
  });

  it('is each carrier\'s own, and empty on a unit as it spawns', () => {
    const { world, spawn, dodger } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const one = dodger(1, 3);
    const other = dodger(1, 3, 'enemy', { x: 10, y: 10 });
    expect([one.dodgeMeter, other.dodgeMeter]).toEqual([0, 0]);
    dodgedOf(world, attacker.id, one, 2);
    expect(dodgedOf(world, attacker.id, other, 3)).toEqual([3]);
    expect(dodgedOf(world, attacker.id, one, 1)).toEqual([1]);
  });

  it('is not moved by a strike that cannot be evaded, which always lands', () => {
    const { world, spawn, dodger } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = dodger(1, 3);
    dodgedOf(world, attacker.id, target, 2);
    for (const opts of [{ crit: false }, { crit: false, evadable: false }]) {
      for (let i = 0; i < 5; i++) expect(world.applyDamage(attacker.id, target, 1, opts)).toBe(1);
    }
    expect(dodgedOf(world, attacker.id, target, 1)).toEqual([1]);
  });

  it('is not moved by a status tick or a fall', () => {
    const { world, spawn, dodger } = setup();
    const attacker = spawn('player', { x: 1, y: 1 });
    const target = dodger(1, 3);
    dodgedOf(world, attacker.id, target, 1);
    const hp = target.currentHp;
    world.applyStatusEffect(target, statusDef('burn'), attacker.id, 1);
    for (let i = 0; i < 60; i++) world.tick();
    expect(target.currentHp).toBeLessThan(hp); // the burn ticked
    expect(target.dodgeMeter).toBe(1);
    world.tileGrid.setKind(target.position, 'chasm');
    world.landForcedMove(target, attacker.id);
    expect(target.currentHp).toBeLessThanOrEqual(0); // it fell
    expect(target.dodgeMeter).toBe(1);
  });

  it('moves on a held dodger as on a free one', () => {
    for (const held of ['stunned', 'frozen', 'panic']) {
      const { world, spawn, dodger } = setup();
      const attacker = spawn('player', { x: 7, y: 8 });
      const target = dodger(1, 3);
      world.applyStatusEffect(target, statusDef(held), attacker.id, 1);
      expect(target.effects.map((e) => e.key)).toEqual([held]);
      expect(dodgedOf(world, attacker.id, target, 6), held).toEqual([3, 6]);
    }
  });

  it('a unit with no dodge is never missed, and its meter stays empty', () => {
    const { world, log, spawn } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = spawn('enemy', { x: 8, y: 8 });
    expect(dodgedOf(world, attacker.id, target, 20)).toEqual([]);
    expect(target.dodgeMeter).toBe(0);
    expect(log.filter((l) => l.startsWith('missed'))).toEqual([]);
  });
});

describe('a dodged strike', () => {
  it('moves no HP, books nothing, angers no camp, and emits unit:missed alone', () => {
    const { world, log, spawn, dodger } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = dodger(1, 2);
    target.dodgeMeter = 1;
    const hp = target.currentHp;
    expect(world.applyDamage(attacker.id, target, 10, { crit: true, evadable: true })).toBeNull();
    expect(target.currentHp).toBe(hp);
    expect(world.damageDealtBy(attacker.id)).toBe(0);
    expect(log).toEqual([`missed ${attacker.id}>${target.id}`]);
  });

  it('fires dealMiss then evade after unit:missed, and no dealHit, takeHit or kill', () => {
    const { world, log, spawn, dodger } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = dodger(1, 2);
    target.dodgeMeter = 1;
    target.currentHp = 1;
    for (const name of ['dealHit', 'takeHit', 'kill', 'dealMiss', 'evade'] as const) {
      world.registerTrigger(name, (ctx: { attacker: Unit; target?: Unit }) => {
        log.push(`${name} ${ctx.attacker.id}>${ctx.target?.id ?? '-'}`);
      });
    }
    world.applyDamage(attacker.id, target, 10, { crit: false, evadable: true });
    const who = `${attacker.id}>${target.id}`;
    expect(log).toEqual([`missed ${who}`, `dealMiss ${who}`, `evade ${who}`]);
  });

  it('with its attacker gone, emits unit:missed and fires no trigger', () => {
    const { world, log, dodger } = setup();
    const target = dodger(1, 2);
    target.dodgeMeter = 1;
    const fired: string[] = [];
    for (const name of ['dealMiss', 'evade'] as const) world.registerTrigger(name, () => fired.push(name));
    expect(world.applyDamage(999, target, 10, { crit: false, evadable: true })).toBeNull();
    expect(log).toEqual([`missed 999>${target.id}`]);
    expect(fired).toEqual([]);
  });

  it('fires no battle rule: a dealHit rule tallies for a hit and not for a dodge', () => {
    const { world, spawn, dodger } = setup();
    world.installBattleRules([{ on: 'dealHit', effect: { op: 'gainBits', amount: 1 } }]);
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = dodger(1, 2);
    world.applyDamage(attacker.id, target, 1, { crit: false, evadable: true });
    expect(world.bitsTallied()).toBe(1);
    expect(world.applyDamage(attacker.id, target, 1, { crit: false, evadable: true })).toBeNull();
    expect(world.bitsTallied()).toBe(1);
  });

  it('draws nothing of its own', () => {
    const { world, spawn, dodger } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = dodger(1, 2);
    const before = JSON.stringify([world.rng.toJSON(), world.combatRng.toJSON()]);
    expect(dodgedOf(world, attacker.id, target, 4)).toEqual([2, 4]);
    expect(JSON.stringify([world.rng.toJSON(), world.combatRng.toJSON()])).toBe(before);
  });
});

describe("applyDamage's return", () => {
  it('is the HP the strike removed: the damage after defense, at most what the target had', () => {
    const { world, log, spawn } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = spawn('enemy', { x: 8, y: 8 }, { defense: 3 });
    expect(world.applyDamage(attacker.id, target, 10, { crit: false })).toBe(7);
    target.currentHp = 2;
    expect(world.applyDamage(attacker.id, target, 10, { crit: false })).toBe(2);
    // The event and the ledger keep the damage as dealt, overkill included.
    expect(log).toEqual([`attacked ${attacker.id}>${target.id} 7`, `attacked ${attacker.id}>${target.id} 7`]);
    expect(world.damageDealtBy(attacker.id)).toBe(14);
  });

  it('is 0, not null, for a strike on a target already spent', () => {
    const { world, spawn } = setup();
    const attacker = spawn('player', { x: 7, y: 8 });
    const target = spawn('enemy', { x: 8, y: 8 });
    target.currentHp = -4;
    expect(world.applyDamage(attacker.id, target, 10, { crit: false, evadable: true })).toBe(0);
  });
});

describe('the damage op', () => {
  const op = (evadable: boolean) =>
    ({ kind: 'damage', scaling: 'none', might: 5, critBase: 0, critable: true, evadable, bypassDefense: false }) as const;
  const ctxOf = (world: World, caster: Unit, over: Partial<OpFireContext>): OpFireContext => ({
    caster, world, orphanPolicy: 'commit-at-cast', selector: { kind: 'enemyInRange' }, target: undefined,
    targetCell: undefined, resolution: { baseDamage: 5, critChance: 0.5 }, phaseTicks: 0, remainingTicks: 0,
    fireScratch: newFireScratch(), strikesFromLanding: false, ...over,
  });

  // Each of the op's three branches, evadable and not, on a dodger whose meter
  // is one strike from full.
  for (const [name, over] of [
    ['a single-target strike', {}],
    ['a fizzle shot', { orphanPolicy: 'fizzle' }],
    ['an area', { selector: { kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects: ['hostiles', 'neutrals'], ringMultiplier: 1 }, orphanPolicy: 'ground-target' }],
  ] as [string, Partial<OpFireContext>][]) {
    it(`${name} is dodged and recorded as missed when authored evadable, and lands when not`, () => {
      for (const evadable of [true, false]) {
        const { world, log, spawn, dodger } = setup();
        const caster = spawn('player', { x: 7, y: 8 });
        const target = dodger(1, 2);
        target.dodgeMeter = 1;
        const ctx = ctxOf(world, caster, { target, targetCell: target.position, ...over });
        executeOp(op(evadable), ctx);
        expect(log.map((l) => l.split(' ')[0]), `evadable ${evadable}`).toEqual([evadable ? 'missed' : 'attacked']);
        expect([...ctx.fireScratch.missed]).toEqual(evadable ? [target.id] : []);
      }
    });
  }

  it('draws its one crit first, dodged or not, so a dodge moves no later draw', () => {
    const after = [true, false].map((dodges) => {
      const { world, spawn, dodger } = setup();
      const caster = spawn('player', { x: 7, y: 8 });
      const target = dodger(1, 2);
      target.dodgeMeter = dodges ? 1 : 0;
      const sibling = RNG.fromJSON(world.combatRng.toJSON());
      executeOp(op(true), ctxOf(world, caster, { target }));
      sibling.next();
      expect(world.combatRng.toJSON()).toEqual(sibling.toJSON());
      return JSON.stringify(world.combatRng.toJSON());
    });
    expect(after[0]).toBe(after[1]);
  });

  it('an area strikes each foe by its own meter: one dodges, the others take it', () => {
    const { world, log, spawn, dodger } = setup();
    const caster = spawn('player', { x: 7, y: 8 });
    const struck = spawn('enemy', { x: 6, y: 8 });
    const target = dodger(1, 2);
    target.dodgeMeter = 1;
    executeOp(op(true), ctxOf(world, caster, {
      selector: { kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects: ['hostiles', 'neutrals'], ringMultiplier: 1 },
      orphanPolicy: 'ground-target', resolution: { baseDamage: 5, critChance: 0 },
    }));
    expect(log.sort()).toEqual([`attacked ${caster.id}>${struck.id} 5`, `missed ${caster.id}>${target.id}`].sort());
  });

  it('a leap that falls short of its foe moves no meter and shows no miss', () => {
    const { world, log, spawn, dodger } = setup();
    const caster = spawn('player', { x: 2, y: 8 });
    const target = dodger(1, 2);
    target.dodgeMeter = 1;
    executeOp(op(true), ctxOf(world, caster, { target, strikesFromLanding: true }));
    expect(target.dodgeMeter).toBe(1);
    expect(log).toEqual([]);
  });
});

/* -------------------------------------------------------------------------- */
/* The shipped weapons, driven by real ticks.                                 */
/* -------------------------------------------------------------------------- */

type RawOp = { kind: string; evadable?: boolean; ops?: RawOp[] };
const RAW = abilitiesJson as unknown as Record<string, { rangeCells: number; minRangeCells?: number; effects: { phase: string; op: RawOp }[] }>;

describe("a shipped weapon's rider rides only a strike that lands", () => {
  /** One strike of `id` by a mercenary's body at a foe `cells` east, the foe a
   *  dodger one strike from full or a unit with no dodge. */
  function strikeOnce(id: string, dodges: boolean) {
    const { world, log, spawn, dodger } = setup();
    const caster = spawn('player', { x: 2, y: 8 });
    caster.currentHp = 50; // room for a lifesteal
    caster.abilities.push(new EffectAbility(ABILITY_DEFS[id]!));
    caster.behaviors.push(new AbilityBehavior());
    const at = { x: 2 + RAW[id]!.rangeCells, y: 8 };
    const foe = dodges ? dodger(1, 2, 'enemy', at) : spawn('enemy', at);
    foe.dodgeMeter = dodges ? 1 : 0;
    for (let i = 0; i < 80 && log.length === 0; i++) world.tick();
    for (let i = 0; i < 4; i++) world.tick(); // a knockback's or a pull's slide
    return { log, foe, at, caster, effects: foe.effects.map((e) => e.key) };
  }

  // The riders, from the raw config: what else an ability with an evadable hit
  // does on that hit's phase.
  const riders = Object.entries(RAW).flatMap(([id, def]) => {
    const hit = def.effects.find((e) => e.op.kind === 'damage' && e.op.evadable === true);
    if (!hit) return [];
    return def.effects.filter((e) => e !== hit && e.phase === hit.phase && e.op.kind !== 'move').map((e) => [id, e.op.kind] as const);
  });

  it('six weapons carry one', () => {
    expect(riders.map(([id, kind]) => `${id} ${kind}`).sort()).toEqual([
      'bite lifesteal', 'charge push', 'cleaver applyStatus', 'light_ray applyStatus', 'rake applyStatus', 'snag push',
    ]);
  });

  for (const [id, kind] of riders) {
    it(`${id}: its ${kind} lands with the hit and not with a dodge`, () => {
      const landed = strikeOnce(id, false);
      expect(landed.log[0]).toMatch(/^attacked/);
      const dodged = strikeOnce(id, true);
      expect(dodged.log[0]).toMatch(/^missed/);
      if (kind === 'push') {
        expect(landed.foe.position).not.toEqual(landed.at);
        expect(dodged.foe.position).toEqual(dodged.at);
      } else if (kind === 'lifesteal') {
        expect(landed.caster.currentHp).toBeGreaterThan(50);
        expect(dodged.caster.currentHp).toBe(50);
      } else {
        expect(landed.effects.length).toBe(1);
        expect(dodged.effects).toEqual([]);
      }
    });
  }

  it('a dodged Gambit still springs back', () => {
    for (const dodges of [false, true]) {
      const { world, log, spawn, dodger } = setup();
      const caster = spawn('player', { x: 7, y: 8 });
      caster.abilities.push(new EffectAbility(ABILITY_DEFS.gambit_strike!));
      caster.behaviors.push(new AbilityBehavior());
      const foe = dodges ? dodger(1, 2) : spawn('enemy', { x: 8, y: 8 });
      foe.dodgeMeter = dodges ? 1 : 0;
      for (let i = 0; i < 40 && caster.position.x === 7; i++) world.tick();
      expect(log[0]!.split(' ')[0]).toBe(dodges ? 'missed' : 'attacked');
      expect(caster.position.x).toBe(6);
    }
  });

  it("the whirlwind's cut can be dodged", () => {
    const { world, log, spawn, dodger } = setup();
    const ronin = spawn('player', { x: 7, y: 8 });
    ronin.abilities.push(new EffectAbility(ABILITY_DEFS.whirlwind!));
    ronin.behaviors.push(new AbilityBehavior());
    const target = dodger(1, 2);
    target.dodgeMeter = 1;
    const struck = spawn('enemy', { x: 6, y: 7 });
    for (let i = 0; i < 40 && log.length < 2; i++) world.tick();
    expect(log.map((l) => l.replace(/ \d+$/, '')).sort()).toEqual([`attacked ${ronin.id}>${struck.id}`, `missed ${ronin.id}>${target.id}`]);
  });
});

/* -------------------------------------------------------------------------- */
/* The seat.                                                                  */
/* -------------------------------------------------------------------------- */

describe("the dodge's seat", () => {
  it('never proposes, whatever stands where a leap would land', () => {
    const { world, spawn } = setup();
    const u = spawn('player', { x: 2, y: 8 });
    const foe = spawn('enemy', { x: 6, y: 8 });
    u.targetId = foe.id;
    // A range a leap could use, to rule out a dodge that abstains for want of one.
    const def = dodgeDef(1, 3, { rangeCells: 3 });
    expect(proposeEffectAbility(def, u, world)).toBeNull();
    const leap = parseAbilityDef({
      ...def, id: 'test_leap', dodge: undefined,
      timeline: [{ phase: 'impact', seconds: 0 }], effects: [{ phase: 'impact', op: { kind: 'move', mode: 'advance' } }],
    });
    expect(proposeEffectAbility(leap, u, world)).not.toBeNull(); // the control
  });

  it('is refused at parse unless it is the whole of a self ability, n whole and below d', () => {
    expect(() => dodgeDef(1, 3)).not.toThrow();
    const hit = { phase: 'impact', op: { kind: 'damage', scaling: 'none', might: 1, critBase: 0, critable: true, evadable: true, bypassDefense: false } };
    const bad: [string, () => unknown][] = [
      ['ops', () => dodgeDef(1, 3, { timeline: [{ phase: 'impact', seconds: 0 }], effects: [hit] })],
      ['an aura', () => dodgeDef(1, 3, { aura: { radius: 2, statusId: 'inspired', affects: ['allies', 'self'] } })],
      ['another selector', () => dodgeDef(1, 3, { target: { kind: 'enemyInRange' } })],
      ['every strike', () => dodgeDef(3, 3)],
      ['more than every strike', () => dodgeDef(4, 3)],
      ['none', () => dodgeDef(0, 3)],
      ['a fraction', () => dodgeDef(0.5, 3)],
      ['of a fraction', () => dodgeDef(1, 2.5)],
    ];
    for (const [what, parse] of bad) expect(parse, what).toThrow();
  });
});

describe('in a kit', () => {
  it('holds one dodge at most', () => {
    // The dash stands in as a second one beside the rogue's own.
    const rogue = (unitsJson as Record<string, unknown>).rogue;
    const kept = ABILITY_DEFS.dash!;
    expect(CombatantUnitDefSchema.safeParse(rogue).success).toBe(true);
    ABILITY_DEFS.dash = { ...dodgeDef(1, 4), id: 'dash' };
    const two = CombatantUnitDefSchema.safeParse(rogue);
    ABILITY_DEFS.dash = kept;
    expect(two.success).toBe(false);
    expect(JSON.stringify(two.error?.issues)).toContain('one dodge at most');
  });

  it('a meter mid-count survives a snapshot and a rollout clone', () => {
    const { world, spawn } = setup();
    const attacker = spawn('enemy', { x: 7, y: 8 });
    const rogue = world.spawnUnit({ archetype: 'rogue', level: 1, stats: BASE, xp: 0 }, 'player', { x: 8, y: 8 });
    world.wireSpawned(rogue, createMovementBehavior('rogue'), true);
    expect(dodgedOf(world, attacker.id, rogue, 4)).toEqual([3]);
    expect(rogue.dodgeMeter).toBe(1);
    const restored = World.fromJSON(JSON.parse(JSON.stringify(world.toJSON())), new EventBus<GameEvents>());
    const clone = cloneForRollout(world, 5);
    for (const w of [world, restored, clone]) {
      const u = w.findUnit(rogue.id)!;
      expect(u.dodgeMeter).toBe(1);
      expect(dodgedOf(w, attacker.id, u, 5)).toEqual([2, 5]);
    }
  });
});

describe('the carriers, from the raw config', () => {
  type RawAbility = { dodge?: { dodges: number; strikes: number } };
  const RAW = abilitiesJson as unknown as Record<string, RawAbility>;
  const KITS = unitsJson as unknown as Record<string, { abilities?: string[] }>;
  /** Each carrier's share, as its kit's dodge is written. */
  const carriers = Object.entries(KITS).flatMap(([id, u]) =>
    (u.abilities ?? []).flatMap((a) => (RAW[a]!.dodge ? [[id, `${RAW[a]!.dodge!.dodges} in ${RAW[a]!.dodge!.strikes}`] as const] : [])),
  );

  it('are the rogue and the ninja at 1 in 3, the adventurer at 1 in 5', () => {
    expect(Object.fromEntries(carriers)).toEqual({ rogue: '1 in 3', ninja: '1 in 3', adventurer: '1 in 5' });
  });

  /** How each of the first ten strikes at a carrier standing still with its
   *  kit's abilities went, from a foe with `weapon` `cells` away. */
  function struck(archetype: string, weapon: string, cells: number): string[] {
    const { world, bus, spawn } = setup();
    const u = world.spawnUnit({ archetype, level: 1, stats: BASE, xp: 0 }, 'player', { x: 8, y: 8 });
    for (const id of KITS[archetype]!.abilities!) u.abilities.push(createAbility(id));
    const foe = spawn('enemy', { x: 8 + cells, y: 8 }, { magic: 2 }); // an area whose damage is 0 strikes no one
    foe.abilities.push(new EffectAbility(ABILITY_DEFS[weapon]!));
    foe.behaviors.push(new AbilityBehavior());
    const out: string[] = [];
    bus.on('unit:attacked', (e) => { out.push(e.targetId === u.id ? 'hit' : 'other'); });
    bus.on('unit:missed', (e) => { out.push(e.targetId === u.id ? 'miss' : 'other'); });
    for (let i = 0; i < 4000 && out.length < 10; i++) world.tick();
    return out;
  }

  // The strikes of ten that each share names, written out by hand.
  const dodged: Record<string, number[]> = { rogue: [3, 6, 9], ninja: [3, 6, 9], adventurer: [5, 10] };
  for (const [id, which] of Object.entries(dodged)) {
    it(`the ${id} dodges a blade's and an arrow's strikes by its share, and none of a bolt's`, () => {
      const want = Array.from({ length: 10 }, (_, k) => (which.includes(k + 1) ? 'miss' : 'hit'));
      expect(struck(id, 'sword', 1)).toEqual(want);
      expect(struck(id, 'bow', 3)).toEqual(want);
      expect(struck(id, 'magic_bolt', 3)).toEqual(Array(10).fill('hit'));
    });
  }
});
