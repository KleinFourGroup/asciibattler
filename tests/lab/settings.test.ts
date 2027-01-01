import { beforeAll, describe, expect, it } from 'vitest';
import { LEVELING } from '../../src/config/leveling';
import type { RunSnapshot } from '../../src/run/Run';
import { xpToNext } from '../../src/sim/xp';
import { collect, unpack } from './doors';
import { applyChange, rebuildDeck } from './fight';
import { lineThrough, partsOf, slopeWithin } from './settings';

describe('a squad some levels up, and with more XP', () => {
  let saved: RunSnapshot;
  beforeAll(() => {
    saved = JSON.parse(unpack(collect(6).doors.at(-1)!)) as RunSnapshot;
    rebuildDeck(saved);
  });
  const changed = (change: Parameters<typeof applyChange>[1]): RunSnapshot => {
    const snap = structuredClone(saved);
    applyChange(snap, change);
    return snap;
  };
  const levels = (snap: RunSnapshot): number[] => snap.team.map((u) => u.level);

  it('keeps what each unit had grown, and grows on from there', () => {
    const up = changed({ levels: 2 });
    expect(levels(up)).toEqual(levels(saved).map((l) => l + 2));
    up.team.forEach((unit, i) => {
      for (const [stat, value] of Object.entries(unit.stats))
        expect(value).toBeGreaterThanOrEqual(saved.team[i]!.stats[stat as 'strength']);
    });
    expect(changed({ levels: 0 }).team).toEqual(saved.team);
  });

  it('stays between level 1 and the cap', () => {
    expect(new Set(levels(changed({ levels: -99 })))).toEqual(new Set([1]));
    expect(new Set(levels(changed({ levels: 99 })))).toEqual(new Set([LEVELING.levelCap]));
  });

  it('banks XP as the run does: no more and no fewer levels than it pays for', () => {
    const more = 1000;
    const bank = (snap: RunSnapshot): number[] =>
      snap.team.map((u) => {
        let total = u.xp;
        for (let level = 1; level < u.level; level++) total += xpToNext(level);
        return total;
      });
    const after = changed({ xp: more });
    expect(bank(after)).toEqual(bank(saved).map((xp) => xp + more));
    for (const unit of after.team) expect(unit.xp).toBeLessThan(xpToNext(unit.level));
    expect(levels(after).some((level, i) => level > levels(saved)[i]!)).toBe(true);
  });
});

describe('what the settings are read by', () => {
  it('draws the line that points lie on', () => {
    const { at } = lineThrough([
      [1, 5],
      [3, 9],
      [4, 11],
    ]);
    expect(at(1)).toBeCloseTo(5);
    expect(at(11)).toBeCloseTo(25);
    expect(lineThrough([[2, 7]]).at(9)).toBe(7);
  });

  it('cuts values into equal parts, the lowest first', () => {
    expect(partsOf([8, 1, 5, 3, 7, 2, 6, 4], 4)).toEqual([3, 0, 2, 1, 3, 0, 2, 1]);
  });

  it('finds a slope inside cells whose averages run the other way', () => {
    // Inside each cell y falls by 2 for each x; over both it rises.
    const rows = [0, 1].flatMap((cell) =>
      [0, 1, 2, 3].map((x) => ({
        cell: `cell ${cell}`,
        group: cell * 4 + x,
        x: x + cell * 10,
        y: 100 * cell - 2 * x,
      })),
    );
    const slope = slopeWithin(rows);
    expect(slope.mean).toBeCloseTo(-2);
    expect(slope.se).toBeCloseTo(0);
  });
});
