/**
 * A unit's half of the save: every field away from its default comes back
 * from the wire as it went, so a field added to one side alone shows.
 */

import { describe, it, expect } from 'vitest';
import { deriveStats } from '../stats';
import type { UnitStats } from '../Unit';
import { savedUnit, snapshotUnit, type UnitSnapshot } from './WorldSnapshot';

const STATS: UnitStats = {
  constitution: 77,
  strength: 2,
  ranged: 3,
  magic: 4,
  luck: 5,
  defense: 6,
  speed: 8,
  mobility: 9,
  power: 10,
};

const SAVED: UnitSnapshot = {
  id: 41,
  team: 'camp',
  archetype: 'archer',
  glyph: 'Q',
  level: 7,
  xp: 13,
  rosterIndex: 3,
  summonedBy: 12,
  campId: 5,
  boss: true,
  stats: STATS,
  derived: deriveStats(STATS, 6),
  position: { x: 4, y: 9 },
  currentHp: 23,
  blocksLineOfSight: true,
  targetId: 8,
  outOfLosTicks: 6,
  dodgeMeter: 2,
  behaviors: ['ability'],
  abilities: ['whip'],
  actionCooldowns: [
    ['move', 4],
    ['whip', 0],
  ],
  activeAction: null,
  effects: [
    {
      key: 'fatigue',
      magnitude: 1,
      mods: { power: { add: 3 } },
      lifetime: { kind: 'endOfTurn' },
      merge: 'add',
      sourceUnitId: 2,
    },
  ],
};

describe('a unit on the wire', () => {
  it('comes back with every field it was saved with', () => {
    const wire = JSON.parse(JSON.stringify(SAVED)) as UnitSnapshot;
    expect(snapshotUnit(savedUnit(wire))).toEqual(SAVED);
  });

  it('is not changed by a merge onto the live unit after it', () => {
    const unit = savedUnit(JSON.parse(JSON.stringify(SAVED)) as UnitSnapshot);
    const before = snapshotUnit(unit);
    unit.addEffect({ ...unit.effects[0]! });
    expect(unit.effects[0]!.magnitude).toBe(2);
    expect(before).toEqual(SAVED);
  });
});
