/**
 * Whose blow angers a camp, and who is credited with its fall. The blow
 * itself is `xp.test.ts`'s and `dodge.test.ts`'s, a steal `lifesteal.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { Strikes } from './Strikes';
import type { PressState } from './PressOn';
import type { Team, Unit } from '../Unit';

const unit = (team: Team, currentHp = 5): Unit =>
  ({
    id: 1,
    team,
    currentHp,
    campId: team === 'camp' ? 3 : null,
    abilities: [],
    effectiveStats: {},
  }) as unknown as Unit;

/** What a lethal blow on a camp member tells the camps. */
function fells(attacker: Unit | undefined, press: PressState | null = null): string[] {
  const told: string[] = [];
  new Strikes({
    emit: () => {},
    fireTrigger: () => {},
    findUnit: () => attacker,
    ledger: { recordDamage: () => {} },
    camps: {
      markCampHostile: (id, team) => told.push(`${id} angry at ${team}`),
      recordCampKill: (id, team) => told.push(`${id} felled by ${team}`),
    },
    press: { state: press },
  }).dealDamage(attacker, unit('camp'), 5, { bypassDefense: true });
  return told;
}

describe('a camp struck', () => {
  it('turns on the team that struck it, whose kill it is', () => {
    expect(fells(unit('player'))).toEqual(['3 angry at player', '3 felled by player']);
    expect(fells(unit('enemy'))).toEqual(['3 angry at enemy', '3 felled by enemy']);
  });

  it('marks nothing for a confused member’s blow on its own', () => {
    expect(fells(unit('camp'))).toEqual([]);
  });

  it('is nobody’s kill when the striker is gone, unless the squad is pressing on', () => {
    expect(fells(undefined)).toEqual([]);
    expect(fells(undefined, { state: 'pressed', uncleared: 1, actedTick: 0 })).toEqual([
      '3 felled by player',
    ]);
  });
});
