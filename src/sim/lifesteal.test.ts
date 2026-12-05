import { describe, expect, it } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import type { ActionProposal } from './Action';
import type { Behavior, Team, Unit, UnitStats } from './Unit';
import { EffectAbility } from './effects/EffectAbility';
import { EffectAction } from './effects/EffectAction';
import { parseAbilityDef, type AbilityDef } from './effects/schema';
import { proposeEffectAbility } from './effects/propose';
import { spawnCamps } from './battleSetup';
import { statusDef } from '../config/statuses';
import statsJson from '../../config/stats.json';

/**
 * The `lifesteal` op through real casts: a test behaviour proposes the def
 * once, the World seats it, and its ops fire in the tick as a shipped
 * ability's do. Each expected heal is worked by hand from the rule, "the
 * fraction of the HP the blows removed, rounded, capped at max HP", on blows
 * whose size the def and the target's defense and HP fix.
 */

const BASE: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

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

function setup(seed = 1) {
  const bus = new EventBus<GameEvents>();
  const world = new World(bus, new RNG(seed), 16, 16);
  const healed: GameEvents['unit:healed'][] = [];
  const hits: { targetId: number; damage: number }[] = [];
  bus.on('unit:healed', (e) => healed.push(e));
  bus.on('unit:attacked', ({ targetId, damage }) => hits.push({ targetId, damage }));
  const spawn = (team: Team, pos: GridCoord, stats: Partial<UnitStats> = {}, def?: AbilityDef): Unit => {
    const u = world.spawnUnit({ archetype: 'mercenary', level: 1, stats: { ...BASE, ...stats }, xp: 0 }, team, pos);
    if (def) u.behaviors.push(new CastOnce(def));
    return u;
  };
  /** A caster of `def` at (7,8) with `hp` of its 100 left. */
  const caster = (def: AbilityDef, hp: number, stats: Partial<UnitStats> = {}): Unit => {
    const u = spawn('player', { x: 7, y: 8 }, stats, def);
    u.currentHp = hp;
    return u;
  };
  return { bus, world, spawn, caster, healed, hits };
}

const hit = (might: number, over: Record<string, unknown> = {}) => ({
  kind: 'damage', scaling: 'none', might, critBase: 0, critable: false, evadable: false, bypassDefense: false, ...over,
});
const steal = (fraction: number) => ({ kind: 'lifesteal', fraction });
const on = (phase: string, ...ops: unknown[]) => ops.map((op) => ({ phase, op }));

const def = (effects: unknown, over: Record<string, unknown> = {}): AbilityDef =>
  parseAbilityDef({
    id: 'test_steal', name: 'Test Steal', description: 'A test.', cooldownSeconds: 2, rangeCells: 1,
    target: { kind: 'enemyInRange' },
    timeline: [{ phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 'fill' }],
    orphanPolicy: 'commit-at-cast', priority: 10, effects, ...over,
  });

const BLAST = { kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects: ['hostiles', 'neutrals'] };
const blast = (effects: unknown, over: Record<string, unknown> = {}): AbilityDef =>
  def(effects, { target: BLAST, orphanPolicy: 'ground-target', ...over });

describe('what a blow gives back', () => {
  it('is the fraction of the HP it removed, as its own heal, after the hit', () => {
    const { bus, world, spawn, caster, healed } = setup();
    const order: string[] = [];
    bus.on('unit:attacked', () => order.push('attacked'));
    bus.on('unit:healed', () => order.push('healed'));
    const striker = caster(def(on('impact', hit(10), steal(0.5))), 50);
    const foe = spawn('enemy', { x: 8, y: 8 });
    world.tick();
    expect(foe.currentHp).toBe(90);
    expect(striker.currentHp).toBe(55);
    expect(healed).toEqual([{ unitId: striker.id, amount: 5, healerId: striker.id, stolenFrom: [foe.id] }]);
    expect(order).toEqual(['attacked', 'healed']);
  });

  it('is of the HP removed past defense, not of the weapon', () => {
    const { world, spawn, caster } = setup();
    const striker = caster(def(on('impact', hit(10), steal(0.5))), 50);
    spawn('enemy', { x: 8, y: 8 }, { defense: 4 }); // 6 removed
    world.tick();
    expect(striker.currentHp).toBe(53);
  });

  it('is at most what its target had, where the number on the hit is the whole blow', () => {
    const { world, spawn, caster, healed, hits } = setup();
    const striker = caster(def(on('impact', hit(10), steal(1))), 50);
    const foe = spawn('enemy', { x: 8, y: 8 });
    foe.currentHp = 3;
    world.tick();
    expect(hits).toEqual([{ targetId: foe.id, damage: 10 }]);
    expect(striker.currentHp).toBe(53);
    expect(healed.map((e) => e.amount)).toEqual([3]);
  });

  it('counts a crit\'s damage', () => {
    // The chance is capped below 1, so the seeds decide: some crit, some don't.
    const gained = new Set<number>();
    for (let seed = 1; seed <= 20; seed++) {
      const { world, spawn, caster } = setup(seed);
      const striker = caster(def(on('impact', hit(5, { critBase: 1, critable: true }), steal(1))), 50);
      const foe = spawn('enemy', { x: 8, y: 8 });
      world.tick();
      expect(striker.currentHp - 50).toBe(100 - foe.currentHp);
      gained.add(striker.currentHp - 50);
    }
    expect([...gained].sort((a, b) => a - b)).toEqual([5, 5 * statsJson.critMult]);
  });

  it('is rounded, and below a half gives nothing and says nothing', () => {
    for (const [removed, want] of [[4, 0], [5, 1], [14, 1], [15, 2]] as const) {
      const { world, spawn, caster, healed } = setup();
      const striker = caster(def(on('impact', hit(removed), steal(0.1))), 50);
      spawn('enemy', { x: 8, y: 8 });
      world.tick();
      expect(striker.currentHp, `a blow of ${removed}`).toBe(50 + want);
      expect(healed.length).toBe(want > 0 ? 1 : 0);
    }
  });

  it('stops at max HP, the number shown with it, and a full striker shows none', () => {
    const hurt = setup();
    const striker = hurt.caster(def(on('impact', hit(10), steal(1))), 98);
    hurt.spawn('enemy', { x: 8, y: 8 });
    hurt.world.tick();
    expect(striker.currentHp).toBe(100);
    expect(hurt.healed.map((e) => e.amount)).toEqual([2]);

    const full = setup();
    const whole = full.caster(def(on('impact', hit(10), steal(1))), 100);
    full.spawn('enemy', { x: 8, y: 8 });
    full.world.tick();
    expect(full.hits.length).toBe(1); // the control: the blow landed
    expect(whole.currentHp).toBe(100);
    expect(full.healed).toEqual([]);
  });

  it('is not booked to the healing ledger, and the damage is as ever', () => {
    const { world, spawn, caster } = setup();
    const striker = caster(def(on('impact', hit(10), steal(1))), 50);
    spawn('enemy', { x: 8, y: 8 });
    world.tick();
    expect(striker.currentHp).toBe(60);
    expect(world.utilityDoneBy(striker.id)).toBe(0);
    expect(world.damageDealtBy(striker.id)).toBe(10);
  });

  it('never brings back a striker at 0', () => {
    // A confused caster's blast takes the caster's own last HP with the foe's.
    const { world, spawn, caster, healed, hits } = setup();
    const striker = caster(blast(on('impact', hit(10), steal(1))), 5);
    spawn('enemy', { x: 8, y: 8 });
    world.applyStatusEffect(striker, statusDef('confusion'), null);
    world.tick();
    expect(hits.map((h) => h.targetId)).toContain(striker.id); // the control
    expect(striker.currentHp).toBeLessThanOrEqual(0);
    expect(world.findUnit(striker.id)).toBeUndefined(); // reaped
    expect(healed).toEqual([]);
  });

  it("gives a confused striker what its blow on its own side removed, as any blow's", () => {
    const { world, spawn, caster, healed } = setup();
    const striker = caster(blast(on('impact', hit(4), steal(1))), 50);
    const friend = spawn('player', { x: 6, y: 8 });
    const foe = spawn('enemy', { x: 8, y: 8 });
    world.applyStatusEffect(striker, statusDef('confusion'), null);
    world.tick();
    // 4 off each of the three, the striker's own among them, and 12 back.
    expect([striker.currentHp, friend.currentHp, foe.currentHp]).toEqual([58, 96, 96]);
    expect([...healed[0]!.stolenFrom!].sort()).toEqual([striker.id, friend.id, foe.id].sort());
  });
});

describe('which blows count', () => {
  it("an area's, summed over its victims and rounded once, as one heal", () => {
    const { world, spawn, caster, healed } = setup();
    const striker = caster(blast(on('impact', hit(1), steal(0.5))), 50);
    const foes = [{ x: 8, y: 8 }, { x: 6, y: 8 }, { x: 7, y: 7 }].map((p) => spawn('enemy', p));
    world.tick();
    // 3 HP: half is 1.5, so 2; a round a victim would make 3 of three halves.
    expect(striker.currentHp).toBe(52);
    expect(healed).toEqual([{ unitId: striker.id, amount: 2, healerId: striker.id, stolenFrom: foes.map((f) => f.id) }]);
  });

  it("not scenery's, in an area or alone, though it takes the damage", () => {
    const mixed = setup();
    const striker = mixed.caster(blast(on('impact', hit(6), steal(1))), 50);
    const cover = mixed.world.spawnEnvironment({ archetype: 'half_cover_destructible', position: { x: 6, y: 8 }, maxHp: 100 });
    const foe = mixed.spawn('enemy', { x: 8, y: 8 });
    mixed.world.tick();
    expect([cover.currentHp, foe.currentHp]).toEqual([94, 94]); // the control: both were struck
    expect(striker.currentHp).toBe(56);
    expect(mixed.healed[0]!.stolenFrom).toEqual([foe.id]);

    const alone = setup();
    const breaker = alone.spawn('player', { x: 7, y: 8 });
    breaker.currentHp = 50;
    const rubble = alone.world.spawnEnvironment({ archetype: 'rubble_1x1', position: { x: 8, y: 8 }, maxHp: 100 });
    breaker.targetId = rubble.id;
    const blow = proposeEffectAbility(def(on('impact', hit(6), steal(1))), breaker, alone.world)!;
    alone.world.seatAction(breaker, blow.action, blow.phases);
    blow.action.start(breaker, alone.world);
    expect(rubble.currentHp).toBe(94); // the control: it was struck
    expect(breaker.currentHp).toBe(50);
    expect(alone.healed).toEqual([]);
  });

  it("a camp member's, which is no scenery", () => {
    const { world, caster, healed, spawn } = setup();
    spawn('enemy', { x: 1, y: 1 });
    caster(blast(on('impact', hit(10), steal(1))), 10);
    spawnCamps(world, [{ x: 8, y: 8 }], [{ campId: 'bandit-squatters' }], 42, 1);
    const member = world.units.find((u) => u.campId !== null)!;
    member.position = { x: 8, y: 8 };
    spawn('enemy', { x: 6, y: 8 }); // what the burst is for
    world.tick();
    const fromMember = member.derived.maxHp - member.currentHp;
    expect(fromMember).toBeGreaterThan(0); // the control
    expect(healed[0]!.amount).toBe(fromMember + 10);
    expect(healed[0]!.stolenFrom).toContain(member.id);
  });

  it('not a dodged one, alone or in an area', () => {
    const dodgeAll = parseAbilityDef({
      id: 'test_dodge', name: 'Test Dodge', cooldownSeconds: 1, rangeCells: 0, target: { kind: 'self' },
      timeline: [{ phase: 'recovery', seconds: 'fill' }],
      orphanPolicy: 'commit-at-cast', priority: 0, effects: [], dodge: { dodges: 1, strikes: 2 },
    });
    const evadable = hit(10, { evadable: true });
    const alone = setup();
    const striker = alone.caster(def(on('impact', evadable, steal(1))), 50);
    const dodger = alone.spawn('enemy', { x: 8, y: 8 });
    dodger.abilities.push(new EffectAbility(dodgeAll));
    dodger.dodgeMeter = 1;
    alone.world.tick();
    expect(dodger.currentHp).toBe(100); // the control: it dodged
    expect(striker.currentHp).toBe(50);
    expect(alone.healed).toEqual([]);

    const area = setup();
    const spinner = area.caster(blast(on('impact', evadable, steal(1))), 50);
    const quick = area.spawn('enemy', { x: 8, y: 8 });
    quick.abilities.push(new EffectAbility(dodgeAll));
    quick.dodgeMeter = 1;
    const slow = area.spawn('enemy', { x: 6, y: 8 });
    area.world.tick();
    expect(spinner.currentHp).toBe(60);
    expect(area.healed[0]!.stolenFrom).toEqual([slow.id]);
  });

  it("a shot's that fizzles on a gone target none, and a shot's that lands its own", () => {
    const shot = (): AbilityDef =>
      def(on('impact', hit(8), steal(1)), {
        orphanPolicy: 'fizzle', rangeCells: 4,
        timeline: [{ phase: 'windup', seconds: 0.5 }, { phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 'fill' }],
      });
    const lands = setup();
    const a = lands.caster(shot(), 50);
    lands.spawn('enemy', { x: 10, y: 8 });
    for (let i = 0; i < 15; i++) lands.world.tick();
    expect(a.currentHp).toBe(58);

    const gone = setup();
    const b = gone.caster(shot(), 50);
    const foe = gone.spawn('enemy', { x: 10, y: 8 });
    gone.spawn('enemy', { x: 1, y: 1 }); // keeps the battle on
    gone.world.tick();
    expect(b.activeAction).not.toBeNull(); // the control: the shot is under way
    foe.currentHp = 0;
    for (let i = 0; i < 15; i++) gone.world.tick();
    expect(b.currentHp).toBe(50);
    expect(gone.healed).toEqual([]);
  });

  it('every one before it on its phase, and none after it', () => {
    const both = setup();
    const striker = both.caster(def(on('impact', hit(3), hit(4), steal(1))), 50);
    both.spawn('enemy', { x: 8, y: 8 });
    both.world.tick();
    expect(striker.currentHp).toBe(57);

    const after = setup();
    const early = after.caster(def(on('impact', hit(3), steal(1), hit(4))), 50);
    const foe = after.spawn('enemy', { x: 8, y: 8 });
    after.world.tick();
    expect(foe.currentHp).toBe(93); // the control: both blows landed
    expect(early.currentHp).toBe(53);
  });

  it("not another boundary's", () => {
    const { world, spawn, caster } = setup();
    const striker = caster(
      def([...on('windup', hit(20)), ...on('impact', hit(4), steal(1))], {
        timeline: [{ phase: 'windup', seconds: 0.5 }, { phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 'fill' }],
      }),
      50,
    );
    const foe = spawn('enemy', { x: 8, y: 8 });
    for (let i = 0; i < 15; i++) world.tick();
    expect(foe.currentHp).toBe(76); // the control: both blows landed
    expect(striker.currentHp).toBe(54);
  });

  it("not a chain's", () => {
    const { world, spawn, caster } = setup();
    const striker = caster(
      def(on('impact', hit(4), { kind: 'chain', maxJumps: 2, rangeCells: 3, falloff: 1, hopDelaySeconds: 0, ops: [hit(10)] }, steal(1))),
      50,
    );
    const foe = spawn('enemy', { x: 8, y: 8 });
    const next = spawn('enemy', { x: 10, y: 8 });
    world.tick();
    expect([foe.currentHp, next.currentHp]).toEqual([86, 90]); // the control: the chain landed
    expect(striker.currentHp).toBe(54);
  });
});

describe('the op itself', () => {
  it('captures nothing at cast and draws nothing', () => {
    const { world, spawn, caster } = setup();
    const stealing = def(on('impact', hit(4), steal(1)));
    const striker = caster(stealing, 50);
    striker.targetId = spawn('enemy', { x: 8, y: 8 }).id;
    const proposal = proposeEffectAbility(stealing, striker, world)!;
    const data = (proposal.action as EffectAction).toData();
    expect(data.ops).toEqual([{ baseDamage: 4, critChance: 0 }, {}]);

    // The World's whole serialized state after the blow, with the steal and
    // without: they differ in the striker's HP and nowhere else.
    const after = (ops: unknown[]) => {
      const s = setup(7);
      const u = s.caster(def(on('impact', ...ops)), 50);
      s.spawn('enemy', { x: 8, y: 8 });
      s.world.tick();
      const hp = u.currentHp;
      u.currentHp = 50;
      return { hp, state: JSON.stringify(s.world.toJSON()) };
    };
    const without = after([hit(4, { critable: true, critBase: 0.5 })]);
    const stolen = after([hit(4, { critable: true, critBase: 0.5 }), steal(0.5)]);
    expect(stolen.hp).toBeGreaterThan(without.hp);
    expect(stolen.state.replace(/,\{\}\]/g, ']')).toBe(without.state);
  });

  it('is refused at parse with a fraction outside (0, 1], or no damage op before it on its phase', () => {
    const chain = { kind: 'chain', maxJumps: 2, rangeCells: 3, falloff: 1, ops: [hit(4)] };
    const twoPhases = { timeline: [{ phase: 'windup', seconds: 0.5 }, { phase: 'impact', seconds: 0 }] };
    const good: [string, () => unknown][] = [
      ['all of it', () => def(on('impact', hit(4), steal(1)))],
      ['a sliver', () => def(on('impact', hit(4), steal(0.01)))],
      ['past a status', () => def(on('impact', hit(4), { kind: 'applyStatus', statusId: 'bleed' }, steal(0.5)))],
      ['beside a chain with a hit of its own', () => def(on('impact', hit(4), chain, steal(0.5)))],
    ];
    for (const [what, parse] of good) expect(parse, what).not.toThrow();
    const bad: [string, () => unknown][] = [
      ['none of it', () => def(on('impact', hit(4), steal(0)))],
      ['less than none', () => def(on('impact', hit(4), steal(-0.5)))],
      ['more than all', () => def(on('impact', hit(4), steal(1.1)))],
      ['alone', () => def(on('impact', steal(0.5)))],
      ['before its damage', () => def(on('impact', steal(0.5), hit(4)))],
      ['on another phase than its damage', () => def([...on('windup', hit(4)), ...on('impact', steal(0.5))], twoPhases)],
      ['with only a chain', () => def(on('impact', chain, steal(0.5)))],
      ['with only a status', () => def(on('impact', { kind: 'applyStatus', statusId: 'bleed' }, steal(0.5)))],
      ["in a chain's hop", () => def(on('impact', hit(4), { ...chain, ops: [hit(4), steal(0.5)] }))],
    ];
    for (const [what, parse] of bad) expect(parse, what).toThrow();
  });
});
