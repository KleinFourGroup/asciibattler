import { describe, expect, it } from 'vitest';
import { mapLevelsAt, towardMap } from './enemyLevels';

const LINES = {
  acts: [
    { mean: [5, 8], highest: [5, 11] },
    { mean: [9, 9], highest: [12, 12] },
  ],
} satisfies Parameters<typeof mapLevelsAt>[3];

describe("the map's level", () => {
  it('rises in a straight line from the first hop of an act to its boss', () => {
    expect(mapLevelsAt(0, 0, 4, LINES)).toEqual({ mean: 5, highest: 5 });
    expect(mapLevelsAt(0, 1, 4, LINES)).toEqual({ mean: 6, highest: 7 });
    expect(mapLevelsAt(0, 3, 4, LINES)).toEqual({ mean: 8, highest: 11 });
    expect(mapLevelsAt(1, 2, 4, LINES)).toEqual({ mean: 9, highest: 12 });
  });

  it('past the last act is the last act, and an act of one hop is its boss', () => {
    expect(mapLevelsAt(5, 0, 4, LINES)).toEqual(mapLevelsAt(1, 0, 4, LINES));
    expect(mapLevelsAt(0, 0, 1, LINES)).toEqual({ mean: 8, highest: 11 });
  });
});

describe("the enemies' level", () => {
  const squad = { mean: 6.123, highest: 9 };
  const map = { mean: 8.123, highest: 13 };

  it("is the squad's own, to the last digit, at a share of 0, and the map's at 1", () => {
    expect(towardMap(squad, map, 0)).toEqual(squad);
    expect(towardMap(squad, map, 1).mean).toBeCloseTo(map.mean);
    expect(towardMap(squad, map, 1).highest).toBe(13);
  });

  it('is between them at a share between', () => {
    expect(towardMap(squad, map, 0.5).mean).toBeCloseTo(7.123);
    expect(towardMap(squad, map, 0.5).highest).toBe(11);
  });
});
