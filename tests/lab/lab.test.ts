import { beforeAll, describe, expect, it } from 'vitest';
import type { RunSnapshot } from '../../src/run/Run';
import { collect, unpack, type Door } from './doors';
import { fight, rebuildDeck } from './fight';
import { charged, paid, verdictOf } from './levels';
import { applyPatch } from './patch';
import { doAll } from './pool';

// The fight lab in small, on a run of four fights: `npm run lab -- check` has
// the same claims, and the events, over a real supply.

let doors: Door[];
beforeAll(() => {
  doors = collect(6).doors;
});

describe('the lab', () => {
  it("keeps every fight's opener, and a fight opened as saved repeats its run", () => {
    expect(doors).toHaveLength(4);
    for (const door of doors)
      expect(fight(door, { bot: 'plain', asSaved: true }).charges).toEqual(door.charges);
  });

  it('on other dice, a fight goes another way', () => {
    const other = doors.map(
      (door) => fight(door, { bot: 'plain', asSaved: true, dice: 7 }).charges,
    );
    expect(other).not.toEqual(doors.map((door) => door.charges));
  });

  it("fights another encounter in a door's place", () => {
    const door = doors.find((d) => d.openedBy === 'node' && d.kind === 'normal')!;
    const other = door.encounter === 'wolfpack' ? 'brigands' : 'wolfpack';
    // `fight` throws when another opens than the one asked for.
    expect(fight(door, { bot: 'plain', encounter: other }).charges.length).toBeGreaterThan(0);
    expect(() => fight(door, { bot: 'plain', encounter: 'bear' })).toThrow(
      'a boss encounter goes only on',
    );
  });

  it('rebuilds a deck from types and levels, whatever stats the save kept', () => {
    const saved = JSON.parse(unpack(doors.at(-1)!)) as RunSnapshot;
    const spoilt = structuredClone(saved);
    spoilt.team = spoilt.team.map((unit) => ({
      ...unit,
      stats: { ...unit.stats, constitution: 1 },
    }));
    rebuildDeck(saved);
    rebuildDeck(spoilt);
    expect(saved.team.some((unit) => unit.level > 1)).toBe(true);
    expect(spoilt.team).toEqual(saved.team);
  });

  it("a patch changes the entry it names and refuses one that isn't there", () => {
    const json = [
      { id: 'a', pool: 1, units: [{ n: 1 }] },
      { id: 'b', pool: 2, units: [{ n: 2 }] },
    ];
    applyPatch(json, ['x.json', ['b', 'pool'], 9]);
    applyPatch(json, ['x.json', ['a', 'units', 0, 'n'], 7]);
    expect(json).toEqual([
      { id: 'a', pool: 1, units: [{ n: 7 }] },
      { id: 'b', pool: 9, units: [{ n: 2 }] },
    ]);
    applyPatch(json, ['x.json', ['a'], { id: 'a' }]);
    expect(json[0]).toEqual({ id: 'a' });
    for (const path of [['c', 'pool'], ['b', 'pol'], ['b', 'units', 3], ['c']]) {
      expect(() => applyPatch(json, ['x.json', path, 0])).toThrow('has nothing at');
    }
  });

  it('a process refuses to measure a pool that was not made deep', async () => {
    const task = {
      kind: 'fights',
      doors: doors.slice(0, 1),
      options: { bot: 'plain' },
      patched: [],
    } as const;
    await expect(doAll([{ task, patch: [] }], 1, () => {})).rejects.toThrow('not made deep');
  }, 30_000);
});

describe('an encounter against the curve', () => {
  const at = (mean: number, se: number) => verdictOf({ n: 100, mean, se, sd: NaN }, [2, 6]);

  it('is flagged only when two standard errors clear its band', () => {
    expect(at(7.1, 0.5)).toBe('too hard');
    expect(at(6.9, 0.5)).toBe('on the line');
    expect(at(5.1, 0.5)).toBe('on the line');
    expect(at(4, 0.5)).toBe('in its band');
    expect(at(1.1, 0.5)).toBe('on the line');
    expect(at(0.9, 0.5)).toBe('too easy');
    expect(verdictOf({ n: 19, mean: 0.9, se: 0.1, sd: NaN }, [2, 6])).toBe('too few to tell');
  });

  it('costs a run no more than the turn that ended it', () => {
    const fight = { charges: [6, 0, 6, 6] };
    expect(charged(fight)).toBe(18);
    expect(paid(fight, 40)).toBe(18);
    expect(paid(fight, 12)).toBe(12);
    expect(paid(fight, 7)).toBe(12);
  });
});
