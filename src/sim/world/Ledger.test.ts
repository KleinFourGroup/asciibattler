/**
 * The books on their own: what earns, what doesn't, who is counted, and that
 * a save brings all of it back.
 */

import { describe, it, expect } from 'vitest';
import { Ledger } from './Ledger';
import { World } from '../World';
import type { Team, Unit, UnitStats } from '../Unit';
import { EventBus } from '../../core/EventBus';
import { RNG } from '../../core/RNG';
import type { GameEvents } from '../../core/events';
import { LEVELING } from '../../config/leveling';

const STATS: UnitStats = {
  constitution: 10,
  strength: 0,
  ranged: 0,
  magic: 0,
  luck: 0,
  defense: 0,
  speed: 0,
  mobility: 0,
  power: 4,
};

/** Two of the player's, on roster slots 0 and 1, and an enemy that names a
 *  slot too, as no spawn path does. */
function field() {
  const world = new World(new EventBus<GameEvents>(), new RNG(1));
  let x = 0;
  const stand = (team: Team, rosterIndex: number): Unit =>
    world.spawnUnit(
      { archetype: 'mercenary', level: 1, stats: STATS, xp: 0 },
      team,
      { x: x++, y: 1 },
      rosterIndex,
    );
  const [a, b, foe] = [stand('player', 0), stand('player', 1), stand('enemy', 5)];
  const ledger = new Ledger({ units: world.units, findUnit: (id) => world.findUnit(id) });
  for (const u of world.units) ledger.enrol(u);
  return { world, ledger, a, b, foe };
}

/** The books as `World.toJSON` writes them. */
const wire = (l: Ledger) => ({
  damageDealt: [...l.damageDealt],
  playerRosterIds: [...l.playerRosterIds],
  utilityDone: [...l.utilityDone],
  tallies: { ...l.tallies },
  fallenPower: { ...l.fallenPower },
});

describe('Ledger', () => {
  it('pays the player’s roster alone, the fallen by their own rate', () => {
    const { ledger, a, b, foe } = field();
    ledger.recordDamage(a.id, foe, 6);
    b.currentHp = 0;
    const awards = ledger.xpAwards();
    expect(awards.map((w) => w.rosterIndex)).toEqual([0, 1]);
    expect(LEVELING.xpFlatPerSurvivor).not.toBe(LEVELING.xpFlatPerFallen);
    expect(awards[1]!.xpGained).toBe(LEVELING.xpFlatPerFallen);
    b.currentHp = 1;
    expect(ledger.xpAwards()[1]!.xpGained).toBe(LEVELING.xpFlatPerSurvivor);
  });

  it('writes nothing for no damage, no healing, or a blow on one’s own side', () => {
    const { ledger, a, b, foe } = field();
    const before = wire(ledger);
    ledger.recordDamage(a.id, foe, 0);
    ledger.recordDamage(a.id, b, 7);
    ledger.recordHealing(a.id, 0);
    expect(wire(ledger)).toEqual(before);
  });

  it('counts the living of the two sides, at the power their statuses give', () => {
    const { world, ledger, a, b, foe } = field();
    world.spawnEnvironment({ archetype: 'wall', position: { x: 5, y: 5 } });
    b.currentHp = 0;
    foe.addEffect({
      key: 'drained',
      magnitude: 1,
      mods: { power: { add: -3 } },
      lifetime: { kind: 'endOfTurn' },
      merge: 'add',
    });
    expect(ledger.survivorsByUnit()).toEqual([
      { unitId: a.id, team: 'player', power: 4 },
      { unitId: foe.id, team: 'enemy', power: 1 },
    ]);
    expect(ledger.survivorPower()).toEqual({ player: 4, enemy: 1 });
    expect(ledger.powerAtStake('player')).toBe(4);
  });

  it('comes back from a save whole', () => {
    const { world, ledger, a, b, foe } = field();
    ledger.recordDamage(a.id, foe, 6);
    ledger.recordHealing(b.id, 3);
    ledger.tallyBits(9);
    ledger.recordFallen(b);
    ledger.recordFallen(foe);
    ledger.recordFallen(foe);
    const again = new Ledger({ units: world.units, findUnit: (id) => world.findUnit(id) });
    again.restore(wire(ledger));
    expect(wire(again)).toEqual(wire(ledger));
    expect(wire(again)).toEqual({
      damageDealt: [[a.id, 6]],
      playerRosterIds: [
        [a.id, 0],
        [b.id, 1],
      ],
      utilityDone: [[b.id, 3]],
      tallies: { bits: 9 },
      fallenPower: { player: 4, enemy: 8 },
    });
  });
});
