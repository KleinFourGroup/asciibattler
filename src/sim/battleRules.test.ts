import { describe, it, expect } from 'vitest';
import { World } from './World';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import { rollUnit } from './archetypes';
import { statusDef } from '../config/statuses';
import type { BattleRule } from './battleRules';
import type { GameEvents } from '../core/events';
import type { Unit } from './Unit';

/**
 * The battle-domain daemon rules: install → trigger evaluation →
 * tally/status execution → serialization round-trip. Bespoke rule literals
 * (the daemon.test.ts fixture pattern); the launch evaluation semantics
 * (player-team acting only, filter-before-chance, status-on-actor by
 * default + the `applyTo: 'target'` axis) are each pinned here.
 */

const BITS_ON_HIT: BattleRule = { on: 'dealHit', effect: { op: 'gainBits', amount: 1 } };
const ROGUE_BITS: BattleRule = {
  on: 'dealHit',
  filter: { archetype: 'rogue' },
  effect: { op: 'gainBits', amount: 1 },
};
const CRIT_EMBOLDEN: BattleRule = {
  on: 'dealHit',
  filter: { crit: true },
  effect: { op: 'applyStatus', statusId: 'emboldened' },
};
const KILL_BOUNTY: BattleRule = { on: 'kill', effect: { op: 'gainBits', amount: 5 } };
/** The target-side axis (venom's shape: your hits poison the struck unit). */
const VENOM_HITS: BattleRule = {
  on: 'dealHit',
  effect: { op: 'applyStatus', statusId: 'poison', applyTo: 'target' },
};

interface Scene {
  world: World;
  bus: EventBus<GameEvents>;
  player: Unit;
  rogue: Unit;
  enemy: Unit;
}

/** A world with the given rules installed + three combatants (a mercenary,
 *  a rogue, and an enemy) far enough apart that nothing acts on its own —
 *  every hit in these tests is a direct `applyDamage` call. */
function scene(rules: readonly BattleRule[]): Scene {
  const bus = new EventBus<GameEvents>();
  const rng = new RNG(1);
  const world = new World(bus, rng);
  world.installBattleRules(rules);
  const player = world.spawnUnit(rollUnit('mercenary', rng), 'player', { x: 0, y: 0 });
  const rogue = world.spawnUnit(rollUnit('rogue', rng), 'player', { x: 0, y: 11 });
  const enemy = world.spawnUnit(rollUnit('mercenary', rng), 'enemy', { x: 11, y: 11 });
  return { world, bus, player, rogue, enemy };
}

describe('registerBattleRules — evaluation semantics', () => {
  it('a dealHit rule tallies for a PLAYER attacker only (the player-relic gate)', () => {
    const { world, player, enemy } = scene([BITS_ON_HIT]);
    world.applyDamage(player.id, enemy, 3, { crit: false });
    expect(world.bitsTallied()).toBe(1);
    // The enemy hitting back earns the player nothing.
    world.applyDamage(enemy.id, player, 3, { crit: false });
    expect(world.bitsTallied()).toBe(1);
  });

  it('the archetype filter names the ACTING unit (Laverna: rogue blows only)', () => {
    const { world, player, rogue, enemy } = scene([ROGUE_BITS]);
    world.applyDamage(player.id, enemy, 3, { crit: false });
    expect(world.bitsTallied()).toBe(0);
    world.applyDamage(rogue.id, enemy, 3, { crit: false });
    expect(world.bitsTallied()).toBe(1);
  });

  it('the crit filter gates on the resolved flag; the status lands on the ACTOR (Fortuna)', () => {
    const { world, player, enemy } = scene([CRIT_EMBOLDEN]);
    const baseStrength = player.effectiveStats.strength;
    world.applyDamage(player.id, enemy, 3, { crit: false });
    expect(player.effects).toHaveLength(0);
    world.applyDamage(player.id, enemy, 3, { crit: true });
    expect(player.effects.map((e) => e.key)).toEqual(['emboldened']);
    // The def's statMods fold into effectiveStats.
    const mod = statusDef('emboldened').statMods!.strength!.add!;
    expect(player.effectiveStats.strength).toBe(baseStrength + mod);
    // The target is untouched.
    expect(enemy.effects).toHaveLength(0);
  });

  it("applyTo 'target' lands the status on the STRUCK unit; the actor is untouched (venom)", () => {
    const { world, player, enemy } = scene([VENOM_HITS]);
    world.applyDamage(player.id, enemy, 3, { crit: false });
    expect(enemy.effects.map((e) => e.key)).toEqual(['poison']);
    expect(player.effects).toHaveLength(0);
    // Attribution stays the ACTOR (a scaling periodic would read the striker).
    expect(enemy.effects[0]!.sourceUnitId).toBe(player.id);
  });

  it('a LETHAL blow never decorates the corpse (dealHit fires, the target-side apply skips)', () => {
    const { world, bus, player, enemy } = scene([VENOM_HITS]);
    const applied: string[] = [];
    bus.on('status:applied', (p) => applied.push(p.statusId));
    world.applyDamage(player.id, enemy, 10_000, { crit: false, bypassDefense: true });
    expect(applied).toEqual([]); // no phantom status:applied on the dead unit
    expect(enemy.effects).toHaveLength(0);
  });

  it('a kill rule pays on the lethal blow only', () => {
    const { world, player, enemy } = scene([KILL_BOUNTY]);
    world.applyDamage(player.id, enemy, 1, { crit: false });
    expect(world.bitsTallied()).toBe(0);
    world.applyDamage(player.id, enemy, 10_000, { crit: false, bypassDefense: true });
    expect(world.bitsTallied()).toBe(5);
  });

  it('rules accumulate: two bits rules on one hit both pay, in installed order', () => {
    const { world, rogue, enemy } = scene([BITS_ON_HIT, ROGUE_BITS]);
    world.applyDamage(rogue.id, enemy, 3, { crit: false });
    expect(world.bitsTallied()).toBe(2);
  });

  it('a chance-less rule costs NO combatRng draw; a failed filter costs none either', () => {
    const { world, player, rogue, enemy } = scene([ROGUE_BITS, CRIT_EMBOLDEN]);
    const before = world.combatRng.toJSON();
    world.applyDamage(player.id, enemy, 3, { crit: false }); // both filters fail
    world.applyDamage(rogue.id, enemy, 3, { crit: true }); // both fire, chance-less
    expect(world.combatRng.toJSON()).toEqual(before);
  });

  it('a 0<chance<1 rule draws exactly once per matching firing, off combatRng', () => {
    const coin: BattleRule = { on: 'dealHit', chance: 0.5, effect: { op: 'gainBits', amount: 1 } };
    const outcomes = new Set<number>();
    for (let seed = 0; seed < 20; seed++) {
      const bus = new EventBus<GameEvents>();
      const rng = new RNG(seed);
      const world = new World(bus, rng);
      world.installBattleRules([coin]);
      const player = world.spawnUnit(rollUnit('mercenary', rng), 'player', { x: 0, y: 0 });
      const enemy = world.spawnUnit(rollUnit('mercenary', rng), 'enemy', { x: 11, y: 11 });
      const manual = RNG.fromJSON(world.combatRng.toJSON());
      world.applyDamage(player.id, enemy, 3, { crit: false });
      // Exactly the one draw, and the flip decides the tally.
      expect(world.bitsTallied()).toBe(manual.next() < 0.5 ? 1 : 0);
      expect(world.combatRng.toJSON()).toEqual(manual.toJSON());
      outcomes.add(world.bitsTallied());
    }
    expect(outcomes).toEqual(new Set([0, 1]));
  });
});

describe('healActor — the striker healed by its blow', () => {
  const steal = (fraction: number, over: Partial<BattleRule> = {}): BattleRule => ({
    on: 'dealHit', effect: { op: 'healActor', fraction }, ...over,
  });
  /** Blows of a fixed size: past defense, no crit. */
  const BLOW = { crit: false, bypassDefense: true };
  function hurt(rules: readonly BattleRule[]) {
    const s = scene(rules);
    for (const u of [s.player, s.rogue, s.enemy]) {
      u.derived = { ...u.derived, maxHp: 100 };
      u.currentHp = 50;
    }
    const healed: GameEvents['unit:healed'][] = [];
    s.bus.on('unit:healed', (e) => healed.push(e));
    return { ...s, healed };
  }

  it('heals the striker by the fraction of the HP its blow removed, the foe named, and no one else', () => {
    const { world, player, rogue, enemy, healed } = hurt([steal(0.5)]);
    world.applyDamage(player.id, enemy, 12, BLOW);
    expect([player.currentHp, rogue.currentHp, enemy.currentHp]).toEqual([56, 50, 38]);
    expect(healed).toEqual([{ unitId: player.id, amount: 6, healerId: player.id, stolenFrom: [enemy.id], byRule: true }]);
  });

  it('is past defense', () => {
    const { world, player, enemy } = hurt([steal(1)]);
    world.applyDamage(player.id, enemy, 12, { crit: false });
    expect(enemy.currentHp).toBeGreaterThan(50 - 12); // the control: the mercenary's defense took some
    expect(player.currentHp - 50).toBe(50 - enemy.currentHp);
  });

  it('is at most what its target had', () => {
    const { world, player, enemy } = hurt([steal(1)]);
    enemy.currentHp = 3;
    world.applyDamage(player.id, enemy, 12, BLOW);
    expect(player.currentHp).toBe(53);
  });

  it('is rounded a blow, and below a half gives nothing and says nothing', () => {
    const { world, player, enemy, healed } = hurt([steal(0.1)]);
    world.applyDamage(player.id, enemy, 4, BLOW); // 0.4
    world.applyDamage(player.id, enemy, 4, BLOW);
    expect(player.currentHp).toBe(50);
    expect(healed).toEqual([]);
    world.applyDamage(player.id, enemy, 5, BLOW); // 0.5
    expect(player.currentHp).toBe(51);
  });

  it('gives once a victim, so three halves of one are three and not two', () => {
    const { world, player, enemy, healed } = hurt([steal(0.5)]);
    for (let i = 0; i < 3; i++) world.applyDamage(player.id, enemy, 1, BLOW);
    expect(player.currentHp).toBe(53);
    expect(healed.length).toBe(3);
  });

  it('stops at max HP, and a full striker shows none', () => {
    const { world, player, enemy, healed } = hurt([steal(1)]);
    player.currentHp = 98;
    world.applyDamage(player.id, enemy, 10, BLOW);
    expect(player.currentHp).toBe(100);
    world.applyDamage(player.id, enemy, 10, BLOW);
    expect(player.currentHp).toBe(100);
    expect(healed.map((e) => e.amount)).toEqual([2]);
  });

  it('never brings back a striker at 0, even where its own blow took it there', () => {
    const { world, player, healed } = hurt([steal(1)]);
    player.currentHp = 5;
    world.applyDamage(player.id, player, 12, BLOW);
    expect(player.currentHp).toBeLessThanOrEqual(0);
    expect(healed).toEqual([]);
  });

  it("is the player's alone, and pays on a blow at its own side as at any foe", () => {
    const { world, player, rogue, enemy, healed } = hurt([steal(1)]);
    world.applyDamage(enemy.id, player, 10, BLOW);
    expect(enemy.currentHp).toBe(50);
    expect(healed).toEqual([]);
    world.applyDamage(player.id, rogue, 4, BLOW);
    expect([player.currentHp, rogue.currentHp]).toEqual([44, 46]);
  });

  it('gives nothing off scenery, though it is struck', () => {
    const { world, player, healed } = hurt([steal(1)]);
    const cover = world.spawnEnvironment({ archetype: 'half_cover_destructible', position: { x: 4, y: 4 }, maxHp: 100 });
    world.applyDamage(player.id, cover, 10, BLOW);
    expect(cover.currentHp).toBe(90); // the control
    expect(player.currentHp).toBe(50);
    expect(healed).toEqual([]);
  });

  it('honours the archetype and the crit filters, and a chance', () => {
    const rogues = hurt([steal(1, { filter: { archetype: 'rogue' } })]);
    rogues.world.applyDamage(rogues.player.id, rogues.enemy, 5, BLOW);
    expect(rogues.player.currentHp).toBe(50);
    rogues.world.applyDamage(rogues.rogue.id, rogues.enemy, 5, BLOW);
    expect(rogues.rogue.currentHp).toBe(55);
    const crits = hurt([steal(1, { filter: { crit: true } })]);
    crits.world.applyDamage(crits.player.id, crits.enemy, 5, BLOW);
    expect(crits.player.currentHp).toBe(50);
    crits.world.applyDamage(crits.player.id, crits.enemy, 5, { ...BLOW, crit: true });
    expect(crits.player.currentHp).toBe(55);
    const never = hurt([steal(1, { chance: 0 })]);
    never.world.applyDamage(never.player.id, never.enemy, 5, BLOW);
    expect(never.player.currentHp).toBe(50);
  });

  it('stacks with a second steal, each on the whole of the blow', () => {
    const { world, player, enemy } = hurt([steal(0.15), steal(0.25)]);
    world.applyDamage(player.id, enemy, 12, BLOW); // round(1.8) + round(3)
    expect(player.currentHp).toBe(55);
  });

  it('books nothing to the healing ledger and draws nothing', () => {
    const { world, player, enemy } = hurt([steal(1)]);
    const before = world.combatRng.toJSON();
    world.applyDamage(player.id, enemy, 10, BLOW);
    expect(player.currentHp).toBe(60); // the control
    expect(world.utilityDoneBy(player.id)).toBe(0);
    expect(world.combatRng.toJSON()).toEqual(before);
  });

  it('round-trips, and the restored world still heals by it', () => {
    const { world, player, enemy } = hurt([BITS_ON_HIT, steal(0.5)]);
    const wire = JSON.parse(JSON.stringify(world.toJSON()));
    expect(wire.battleRules[1]).toEqual({ on: 'dealHit', effect: { op: 'healActor', fraction: 0.5 } });
    const restored = World.fromJSON(wire, new EventBus<GameEvents>());
    const striker = restored.findUnit(player.id)!;
    striker.derived = { ...striker.derived, maxHp: 100 };
    restored.applyDamage(striker.id, restored.findUnit(enemy.id)!, 12, BLOW);
    expect(striker.currentHp).toBe(56);
  });

  it('a healActor on kill, which carries no blow, throws at INSTALL time', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1));
    expect(() => world.installBattleRules([steal(0.5, { on: 'kill' })])).toThrow(/healActor needs 'dealHit'/);
  });
});

describe('installBattleRules — the install contract', () => {
  it('an unknown applyStatus ref throws at INSTALL time, never mid-tick', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1));
    expect(() =>
      world.installBattleRules([
        { on: 'dealHit', effect: { op: 'applyStatus', statusId: 'no-such-status' } },
      ]),
    ).toThrow(/unknown status id 'no-such-status'/);
  });

  it('a second install throws (rules are per-battle constants)', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1));
    world.installBattleRules([BITS_ON_HIT]);
    expect(() => world.installBattleRules([BITS_ON_HIT])).toThrow(/already installed/);
  });

  it('an empty install is a free no-op (the daemon-less common case)', () => {
    const world = new World(new EventBus<GameEvents>(), new RNG(1));
    world.installBattleRules([]);
    world.installBattleRules([]); // still fine — nothing was installed
    expect(world.bitsTallied()).toBe(0);
  });
});

describe('serialization (the battleRules snapshot fields)', () => {
  it('battle:ended carries a COPY of the tally', () => {
    const { world, bus, player, enemy } = scene([BITS_ON_HIT]);
    const payloads: GameEvents['battle:ended'][] = [];
    bus.on('battle:ended', (p) => payloads.push(p));
    world.applyDamage(player.id, enemy, 3, { crit: false });
    world.resolveAsDraw();
    expect(payloads).toHaveLength(1);
    expect(payloads[0]!.tallies).toEqual({ bits: 1 });
    // A copy, not the live accumulator.
    world.tallyBits(99);
    expect(payloads[0]!.tallies).toEqual({ bits: 1 });
  });

  it('rules + an in-flight tally round-trip, and the restored world still evaluates', () => {
    const { world, player, enemy } = scene([BITS_ON_HIT, CRIT_EMBOLDEN, VENOM_HITS]);
    world.applyDamage(player.id, enemy, 3, { crit: false });
    expect(world.bitsTallied()).toBe(1);

    const wire = JSON.parse(JSON.stringify(world.toJSON()));
    expect(wire.tallies).toEqual({ bits: 1 });
    expect(wire.battleRules).toHaveLength(3);
    // The applyTo axis serializes.
    expect(wire.battleRules[2].effect.applyTo).toBe('target');

    const restored = World.fromJSON(wire, new EventBus<GameEvents>());
    expect(restored.bitsTallied()).toBe(1);
    // The handlers re-registered from the data (the status behaviors'
    // registry pattern) — a post-restore hit still tallies, still emboldens
    // the actor, and still lands the target-side poison.
    const rPlayer = restored.findUnit(player.id)!;
    const rEnemy = restored.findUnit(enemy.id)!;
    restored.applyDamage(rPlayer.id, rEnemy, 3, { crit: true });
    expect(restored.bitsTallied()).toBe(2);
    expect(rPlayer.effects.map((e) => e.key)).toEqual(['emboldened']);
    expect(rEnemy.effects.map((e) => e.key)).toEqual(['poison']);
  });

  it('a stale (v-1) snapshot is rejected', () => {
    const { world } = scene([BITS_ON_HIT]);
    const wire = JSON.parse(JSON.stringify(world.toJSON()));
    const stale = { ...wire, schemaVersion: wire.schemaVersion - 1 };
    expect(() => World.fromJSON(stale, new EventBus<GameEvents>())).toThrow(
      /unsupported schema version/,
    );
  });
});
