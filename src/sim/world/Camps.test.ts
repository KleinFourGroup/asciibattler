/**
 * The camps on their own, on a board of a few answers: where a member may
 * drip in, which camp holds back a win, and what a save keeps. The fight for
 * a camp is `camps.combat.test.ts`'s, its spoils `camps.economy.test.ts`'s.
 */

import { describe, it, expect } from 'vitest';
import { Camps, type CampInstance, type CampsHost } from './Camps';
import type { Unit } from '../Unit';
import type { GridCoord } from '../../core/types';
import { TileGrid } from '../TileGrid';
import { RNG } from '../../core/RNG';
import { ALL_UNIT_DEFS } from '../../config/units';

const ANCHOR: GridCoord = { x: 5, y: 5 };
const camp = (id: number, more: Partial<CampInstance> = {}): CampInstance => ({
  id,
  defId: 'bandit-squatters',
  anchor: { ...ANCHOR },
  hostileTo: new Set(),
  pending: [{ archetype: 'bandit', level: 1 }],
  killedBy: null,
  ...more,
});

/** Camps on an open board, and where each member they seat is put. */
function board(host: Partial<CampsHost> = {}) {
  const seated: { at: GridCoord; instant: boolean }[] = [];
  const camps = new Camps({
    gridW: 12,
    gridH: 12,
    tileGrid: new TileGrid(12, 12),
    units: [],
    isFree: () => true,
    claimantOf: () => undefined,
    spawns: {
      addUnit: ({ position }, instant) => {
        seated.push({ at: position, instant });
        return {} as Unit;
      },
      wireSpawned: (unit) => unit,
    },
    ...host,
  });
  return { camps, seated };
}

describe('Camps', () => {
  it('seats a member on its anchor, and waits while the tile is shut, held or claimed', () => {
    const chasm = new TileGrid(12, 12);
    chasm.setKind(ANCHOR, 'chasm');
    for (const [host, count] of [
      [{}, 1],
      [{ tileGrid: chasm }, 0],
      [{ isFree: () => false }, 0],
      [{ claimantOf: () => 7 }, 0],
    ] as const) {
      const { camps, seated } = board(host);
      camps.installCamps([camp(1)], new RNG(1));
      camps.runCampDripScan();
      expect(seated).toHaveLength(count);
      expect(camps.campById(1)!.pending).toHaveLength(1 - count);
    }
  });

  it('scatters a body of more than a tile over the placements that cover its anchor', () => {
    // No camp member is that big in the shipped game, so the bandit grows.
    const def = ALL_UNIT_DEFS.bandit as { footprint?: number };
    const shipped = def.footprint;
    const corners = new Set<string>();
    try {
      def.footprint = 2;
      for (let seed = 0; seed < 40; seed++) {
        const { camps, seated } = board();
        camps.installCamps([camp(1)], new RNG(seed));
        camps.primeCampSpawns();
        expect(seated[0]!.instant).toBe(true);
        corners.add(`${seated[0]!.at.x},${seated[0]!.at.y}`);
      }
    } finally {
      if (shipped === undefined) delete def.footprint;
      else def.footprint = shipped;
    }
    expect([...corners].sort()).toEqual(['4,4', '4,5', '5,4', '5,5']);
  });

  it('holds back a team’s win for a camp hostile to that team alone', () => {
    const { camps } = board();
    camps.installCamps([camp(1), camp(2, { pending: [] })], new RNG(1));
    camps.markCampHostile(1, 'player');
    camps.markCampHostile(2, 'enemy');
    // The first still has a member to come; the second is cleared.
    expect(camps.hasUnclearedHostileCamp('player')).toBe(true);
    expect(camps.hasUnclearedHostileCamp('enemy')).toBe(false);
    expect(camps.unclearedCamps().map((c) => c.id)).toEqual([1]);
  });

  it('saves its teams in one order, and shares no list with its save', () => {
    const { camps } = board();
    camps.installCamps([camp(1)], new RNG(3));
    camps.markCampHostile(1, 'enemy');
    camps.markCampHostile(1, 'player');
    const wire = camps.save();
    expect(wire.camps[0]!.hostileTo).toEqual(['player', 'enemy']);
    const again = board().camps;
    again.restore(wire);
    expect(again.save()).toEqual(wire);
    camps.runCampDripScan();
    again.runCampDripScan();
    expect(camps.campById(1)!.pending).toHaveLength(0);
    expect(again.campById(1)!.pending).toHaveLength(0);
    expect(wire.camps[0]!.pending).toHaveLength(1);
  });
});
