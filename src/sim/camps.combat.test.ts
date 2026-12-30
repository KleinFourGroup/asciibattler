/**
 * The combat widening: hostility gates targeting in BOTH directions,
 * aggro + kill credit ride the damage chokepoint, and camp fights earn XP
 * (the shape-lock's signed XP-yes call). Pins the worksheet's combat rows:
 * the `hostileCandidate` admit rule (passive camps are scenery to targeting),
 * the confusion-pool design call (chaos is chaos), the drip-aware `killedBy`
 * stamp, the ordered-first-blow guarantee in `currentTarget`, the kite path,
 * AoE targetability, and the checkBattleEnd invariant that neutral-only
 * boards stay silent.
 */

import { describe, it, expect } from 'vitest';
import { World } from './World';
import type { Unit, UnitStats, Team } from './Unit';
import type { GridCoord } from '../core/types';
import { spawnCamps } from './battleSetup';
import { spawnWall } from './environment';
import { findTarget, updateTarget, currentTarget } from './Targeting';
import { engagementDirective } from './positioning';
import { isCombatTargetable } from './effects/targeting';
import { CampWanderBehavior } from './behaviors/CampWanderBehavior';
import { MovementBehavior } from './behaviors/MovementBehavior';
import { statusDef } from '../config/statuses';
import { SIM } from '../config/sim';
import { EventBus } from '../core/EventBus';
import { RNG } from '../core/RNG';
import type { GameEvents } from '../core/events';
import { twoBanditSquatters } from '../../tests/camps.fixture';

twoBanditSquatters();

const BASE: UnitStats = {
  constitution: 100, strength: 0, ranged: 0, magic: 0, luck: 0, defense: 0,
  speed: 0, mobility: 0, power: 1,
};

function freshWorld(): { world: World; bus: EventBus<GameEvents> } {
  const bus = new EventBus<GameEvents>();
  return { world: new World(bus, new RNG(1)), bus };
}

function spawnAt(world: World, team: Team, pos: GridCoord, archetype = 'mercenary'): Unit {
  return world.spawnUnit({ archetype, level: 1, stats: BASE, xp: 0 }, team, pos);
}

/** Drip BOTH bandit-squatters members out of the portal (ticking a
 *  neutral-only board is silent — combat never began), park them, and shed
 *  the spawn lockouts. Call BEFORE spawning any faction units. */
function dripBoth(world: World, at1: GridCoord, at2: GridCoord): [Unit, Unit] {
  spawnCamps(world, [{ x: 10, y: 10 }], [{ campId: 'bandit-squatters' }], 42, 1);
  world.tick();
  const m1 = world.units.find((u) => u.campId !== null)!;
  m1.position = at1;
  world.tick();
  const m2 = world.units.find((u) => u.campId !== null && u.id !== m1.id)!;
  m2.position = at2;
  world.clearActiveAction(m1);
  world.clearActiveAction(m2);
  return [m1, m2];
}

/** A lethal, unmissable, defense-bypassing blow (attribution-exact). */
function kill(world: World, attacker: Unit, victim: Unit): void {
  world.applyDamage(attacker.id, victim, victim.currentHp, { crit: false, bypassDefense: true });
}

describe('hostility gates targeting (both directions)', () => {
  it('a passive camp member is scenery to findTarget; a hostile one is admitted per-faction', () => {
    const { world } = freshWorld();
    const [camp] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 3, y: 3 });
    const enemy = spawnAt(world, 'enemy', { x: 3, y: 5 });
    // Passive: neither faction sees the camp; they see each other.
    expect(findTarget(player, world)?.id).toBe(enemy.id);
    expect(findTarget(enemy, world)?.id).toBe(player.id);
    world.markCampHostile(1, 'player');
    // Hostile-to-player: the player unit now ranks the closer camp member;
    // the enemy faction (unmarked) still doesn't see it.
    expect(findTarget(player, world)?.id).toBe(camp.id);
    expect(findTarget(enemy, world)?.id).toBe(player.id);
  });

  it('a camp member acquires only the factions its camp is hostile to', () => {
    const { world } = freshWorld();
    const [camp] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 1, y: 1 });
    spawnAt(world, 'enemy', { x: 4, y: 5 }); // ADJACENT — nearest would pick it
    updateTarget(camp, world);
    expect(camp.targetId).toBeNull(); // passive camps never target
    world.markCampHostile(1, 'player');
    updateTarget(camp, world);
    expect(camp.targetId).toBe(player.id); // the farther player, not the unmarked enemy
  });

  it('currentTarget honors an ordered commitment on a PASSIVE camp member (the first-blow guarantee)', () => {
    const { world } = freshWorld();
    const [camp] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 3, y: 3 });
    player.targetId = camp.id; // what a click-to-engage order resolves to
    expect(currentTarget(player, world)?.id).toBe(camp.id);
  });

  it('confusion admits camp members (chaos is chaos), and the mark is honored', () => {
    const { world } = freshWorld();
    const [m1, m2] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 4, y: 5 });
    world.applyStatusEffect(player, statusDef('confusion'), null);
    updateTarget(player, world);
    // The only candidates are the two (passive!) camp members — the re-roll
    // must land on one of them, and the neutral mark must be honored.
    expect([m1.id, m2.id]).toContain(player.targetId);
    expect(currentTarget(player, world)?.id).toBe(player.targetId);
  });
});

describe('aggro + XP ride the damage chokepoint', () => {
  it('striking a camp member marks the WHOLE camp hostile to the attacker faction only, and records XP', () => {
    const { world } = freshWorld();
    const [camp] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 3, y: 3 });
    expect(world.campHostileTo(1, 'player')).toBe(false);
    world.applyDamage(player.id, camp, 5, { crit: false, bypassDefense: true });
    expect(world.campHostileTo(1, 'player')).toBe(true);
    expect(world.campHostileTo(1, 'enemy')).toBe(false);
    // XP-yes (signed): the ledger credits damage to camp members.
    expect(world.damageDealtBy(player.id)).toBe(5);
  });

  it('damage to an INERT neutral still records nothing', () => {
    const { world } = freshWorld();
    const wall = spawnWall(world, { x: 6, y: 6 });
    const player = spawnAt(world, 'player', { x: 3, y: 3 });
    world.applyDamage(player.id, wall, 5, { crit: false, bypassDefense: true });
    expect(world.damageDealtBy(player.id)).toBe(0);
  });

  it('AoE targetability: camp member yes, wall no', () => {
    const { world } = freshWorld();
    const [camp] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const wall = spawnWall(world, { x: 6, y: 6 });
    expect(isCombatTargetable(camp)).toBe(true);
    expect(isCombatTargetable(wall)).toBe(false);
  });
});

describe('the drip-aware camp-kill stamp', () => {
  it('killedBy stays null while members are pending or alive; the wiping blow stamps the faction', () => {
    const { world } = freshWorld();
    spawnCamps(world, [{ x: 5, y: 5 }], [{ campId: 'bandit-squatters' }], 42, 1);
    world.tick(); // member #1 drips; #2 still pending
    const m1 = world.units.find((u) => u.campId !== null)!;
    const player = spawnAt(world, 'player', { x: 1, y: 1 });
    kill(world, player, m1);
    // Pending non-empty → no stamp yet (the drip-aware half).
    expect(world.campById(1)!.killedBy).toBeNull();
    world.tick(); // #1 reaped, #2 drips onto the freed anchor
    const m2 = world.units.find((u) => u.campId !== null && u.currentHp > 0)!;
    kill(world, player, m2);
    expect(world.campById(1)!.killedBy).toBe('player');
  });

  it('a living-source DoT wipe attributes through the status sourceUnitId', () => {
    const { world } = freshWorld();
    const [m1, m2] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 1, y: 1 });
    spawnAt(world, 'enemy', { x: 11, y: 11 }); // keeps the battle running through the ticks
    kill(world, player, m1);
    m2.currentHp = 1;
    world.applyStatusEffect(m2, statusDef('poison'), player.id);
    for (let i = 0; i < 200 && m2.currentHp > 0; i++) world.tick();
    expect(m2.currentHp).toBeLessThanOrEqual(0);
    expect(world.campById(1)!.killedBy).toBe('player');
  });
});

describe('the ordered camp objective SURVIVES the revert scan', () => {
  it('an engage{neutral} on a living camp member holds; it reverts when the member dies', () => {
    const { world } = freshWorld();
    const [camp, other] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const player = spawnAt(world, 'player', { x: 1, y: 1 });
    spawnAt(world, 'enemy', { x: 11, y: 11 });
    world.enqueueCommand({
      kind: 'setObjective',
      team: 'player',
      objective: { mode: 'engage', target: { kind: 'neutral', unitId: camp.id } },
    });
    world.tick();
    // Pre-fix this reverted the SAME tick (clearResolvedObjectives still
    // demanded isDestructibleNeutral) and the click-to-engage never landed.
    expect(world.objectiveFor('player').mode).toBe('engage');
    kill(world, player, camp);
    world.tick();
    expect(world.objectiveFor('player')).toEqual({ mode: 'atWill' });
    expect(other.currentHp).toBeGreaterThan(0); // only the ordered target died
  });
});

describe('checkBattleEnd invariants', () => {
  it('a neutral-only board stays silent (combat never began)', () => {
    const { world, bus } = freshWorld();
    dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const ended: string[] = [];
    bus.on('battle:ended', (e) => ended.push(e.winner));
    for (let i = 0; i < 5; i++) world.tick();
    expect(ended).toEqual([]);
  });
});

describe('campsStartHostile (the forced-engagement probe dial)', () => {
  it('at the shipped 0, installed camps stay passive (both factions unmarked)', () => {
    const { world } = freshWorld();
    dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    expect(world.campHostileTo(1, 'player')).toBe(false);
    expect(world.campHostileTo(1, 'enemy')).toBe(false);
  });

  it('at 1 (probe-injected), camps install pre-marked hostile to the PLAYER only', () => {
    const mutable = SIM as { campsStartHostile: number };
    const original = SIM.campsStartHostile;
    mutable.campsStartHostile = 1;
    try {
      const { world } = freshWorld();
      const [camp] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
      expect(world.campHostileTo(1, 'player')).toBe(true);
      expect(world.campHostileTo(1, 'enemy')).toBe(false);
      // The whole point: engagement emerges from ordinary targeting, both
      // directions, with no order issued.
      const player = spawnAt(world, 'player', { x: 3, y: 3 });
      const enemy = spawnAt(world, 'enemy', { x: 3, y: 6 });
      expect(findTarget(player, world)?.id).toBe(camp.id); // camp nearer than enemy
      updateTarget(camp, world);
      expect(camp.targetId).toBe(player.id);
      expect(findTarget(enemy, world)?.id).toBe(player.id); // enemy still blind to it
    } finally {
      mutable.campsStartHostile = original;
    }
  });
});

describe('the engagement protocol treats a hostile camp member as mobile', () => {
  it('a ranged unit gets the real firing-cell path (not the rubble bestEffort corner-charge)', () => {
    const { world } = freshWorld();
    const [camp] = dripBoth(world, { x: 6, y: 6 }, { x: 9, y: 9 });
    const archer = spawnAt(world, 'player', { x: 1, y: 1 }, 'archer');
    world.markCampHostile(1, 'player');
    const directive = engagementDirective(archer, world, camp, 0);
    expect(directive.kind).toBe('approach');
    if (directive.kind === 'approach') {
      // The mobile-target shape: pursued-target exclusion, no bestEffort.
      expect(directive.intent.excludeUnitId).toBe(camp.id);
      expect(directive.intent.bestEffort).not.toBe(true);
    }
  });
});

describe('a hostile camp member fights (the stats/archetype verify pin)', () => {
  it('an aggroed camp bandit closes and damages a player unit under real ticks', () => {
    const { world } = freshWorld();
    const [m1, m2] = dripBoth(world, { x: 5, y: 5 }, { x: 9, y: 9 });
    const dummy = spawnAt(world, 'player', { x: 3, y: 5 });
    spawnAt(world, 'enemy', { x: 11, y: 11 }); // keeps the battle running
    world.markCampHostile(1, 'player');
    for (let i = 0; i < 200 && dummy.currentHp === dummy.derived.maxHp; i++) world.tick();
    expect(dummy.currentHp).toBeLessThan(dummy.derived.maxHp);
    // Both members still belong to a living camp — no kill stamp.
    expect(world.campById(1)!.killedBy).toBeNull();
    expect(m1.currentHp).toBeGreaterThan(0);
    expect(m2.currentHp).toBeGreaterThan(0);
  });
});

describe('a camp member\'s summon JOINS the camp (the frost-coven ghoul bug)', () => {
  // A neutral (camp) shaman's ghouls carry its camp: as campId-null
  // neutrals they would take the renderer's wall path (passive tint, no bar,
  // the materialize never resolving), be untargetable, and never act.
  // `spawnSummon` stamps the summoner's camp on the minion; here it is the
  // interpreter's exact call (effects/interpreter.ts's summon op: the
  // caster's team, attributed to the caster).
  it('stamps the summoner campId, wires the camp wander behavior, is targetable once hostile, and counts toward the wipe', () => {
    const { world } = freshWorld();
    const [m1, m2] = dripBoth(world, { x: 4, y: 4 }, { x: 9, y: 9 });
    const ghoul = world.spawnSummon('ghoul', 1, m1.team, { x: 5, y: 5 }, m1.id);
    expect(ghoul.team).toBe('camp');
    expect(ghoul.campId).toBe(m1.campId);
    expect(ghoul.summonedBy).toBe(m1.id);
    expect(ghoul.team).toBe('camp'); // the renderer's camp-member path (halo, bar, fade)
    expect(ghoul.behaviors[0]).toBeInstanceOf(CampWanderBehavior);
    world.tick(); // the summon lockout elapses like a drip spawn's
    world.clearActiveAction(ghoul);
    // Targetable exactly like a dripped member: passive = scenery, hostile =
    // the nearest legal target (the player stands next to the ghoul).
    const player = spawnAt(world, 'player', { x: 6, y: 5 });
    expect(findTarget(player, world) ?? null).toBeNull();
    world.markCampHostile(m1.campId!, 'player');
    expect(findTarget(player, world)?.id).toBe(ghoul.id);
    // The wipe is drip-aware AND summon-aware: both dripped members dead, the
    // ghoul standing → no kill stamp; the ghoul falls → the camp is cleared.
    kill(world, player, m1);
    kill(world, player, m2);
    expect(world.campsList()[0]!.killedBy).toBeNull();
    kill(world, player, ghoul);
    expect(world.campsList()[0]!.killedBy).toBe('player');
  });

  it('a FACTION summoner\'s minion is unchanged: campId null, the catalog movement behavior', () => {
    const { world } = freshWorld();
    const caster = spawnAt(world, 'enemy', { x: 2, y: 2 }, 'shaman');
    const ghoul = world.spawnSummon('ghoul', 1, caster.team, { x: 3, y: 3 }, caster.id);
    expect(ghoul.team).toBe('enemy');
    expect(ghoul.campId).toBeNull();
    expect(ghoul.behaviors[0]).not.toBeInstanceOf(CampWanderBehavior);
  });
});

describe('a panicking camp member with no way back', () => {
  /** A hostile, panicking member at (1,5), its foe at (2,5), and scenery on
   *  (0,4) and (0,6), so (0,5) behind it is the one cell in question. */
  function boxedIn(): { world: World; fleer: Unit; mate: Unit } {
    const { world } = freshWorld();
    const [fleer, mate] = dripBoth(world, { x: 1, y: 5 }, { x: 8, y: 1 });
    const foe = spawnAt(world, 'player', { x: 2, y: 5 });
    world.applyDamage(foe.id, fleer, 1, { crit: false, bypassDefense: true });
    fleer.addEffect({ key: 'panic', magnitude: 1, mods: {}, lifetime: { kind: 'endOfTurn' }, merge: 'replace' });
    spawnWall(world, { x: 0, y: 4 });
    spawnWall(world, { x: 0, y: 6 });
    return { world, fleer, mate };
  }

  it('stays put before a wall: scenery is on its side, and no partner to trade places with', () => {
    const { world, fleer } = boxedIn();
    spawnWall(world, { x: 0, y: 5 });
    expect(new MovementBehavior().proposeAction(fleer, world)).toBeNull();
  });

  it('swaps back with another camp member', () => {
    const { world, fleer, mate } = boxedIn();
    mate.position = { x: 0, y: 5 };
    expect(new MovementBehavior().proposeAction(fleer, world)?.action.id).toBe('swap');
  });
});
