// The roster on its own: what its tests through `Run` (Run.test.ts) leave
// open.
import { describe, expect, it } from 'vitest';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { RNG } from '../core/RNG';
import { rollUnit } from '../sim/archetypes';
import type { StatusEffect } from '../sim/statusEffects';
import { Roster, type RosterHost } from './Roster';
import { Run } from './Run';

const host = (): RosterHost => ({
  phase: 'map',
  levelupRng: () => new RNG(5),
  deck: { forget: () => {} },
});
const team = (): ReturnType<typeof rollUnit>[] => {
  const rng = new RNG(3);
  return [rollUnit('mercenary', rng, 1), rollUnit('archer', rng, 1)];
};
const buff = (): StatusEffect => ({
  key: 'empower',
  magnitude: 1,
  merge: 'add',
  lifetime: { kind: 'endOfTurn' },
  mods: { strength: { add: 2 } },
});

describe('Roster', () => {
  it('shares nothing with the save it is made from', () => {
    const saved = {
      team: team(),
      deploymentCounts: [1, 0],
      encounterEffects: [[buff()], []],
      pendingEncounterEffects: [[], [buff()]],
    };
    const before = JSON.stringify(saved);
    const roster = new Roster(host(), { saved });
    expect(roster.encounterEffects).toEqual(saved.encounterEffects);
    roster.recordDeployment([0, 1]);
    roster.addEncounterEffect(0, buff());
    roster.addPendingEffect(1, buff());
    expect(roster.encounterEffects[0]![0]!.magnitude).toBe(2);
    roster.removeRosterUnit(1);
    roster.bankXpAwards([{ unitId: 0, rosterIndex: 0, damageDealt: 0, xpGained: 1 }]);
    expect(JSON.stringify(saved)).toBe(before);
  });

  it('starts at the levels a config gives its units', () => {
    const startingRoster = [
      { archetype: 'mercenary', level: 4 },
      { archetype: 'archer', level: 1 },
    ] as const;
    const { team } = new Run(1, new EventBus<GameEvents>(), { startingRoster });
    expect(team.map((t) => [t.archetype, t.level])).toEqual([
      ['mercenary', 4],
      ['archer', 1],
    ]);
  });
});
