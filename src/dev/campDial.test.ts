/**
 * The camp dial, read off a World's seated camp members, not off the catalog
 * it edits. The expected levels and counts are the raw camps.json's.
 */

import { afterEach, describe, expect, it } from 'vitest';
import campsJson from '../../config/camps.json';
import { CAMPS, CAMP_UNIT_MAX_COUNT } from '../config/camps';
import { LEVELING } from '../config/leveling';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { RNG } from '../core/RNG';
import { spawnCamps } from '../sim/battleSetup';
import { World } from '../sim/World';
import { applyCampDial } from './campDial';

type Member = { archetype: string; level: number };

/** The catalog as shipped, put back after each test. */
const shipped = structuredClone(CAMPS);
afterEach(() => {
  CAMPS.forEach((camp, i) => {
    (camp as { units: unknown }).units = structuredClone(shipped[i]!.units);
  });
});

/** Spawns one camp on an empty board, met by a squad of level 5, and drips
 *  it out: its members in the order seated. The end check stays silent on a
 *  board with no teams. */
function seated(campId: string): Member[] {
  const world = new World(new EventBus<GameEvents>(), new RNG(1));
  spawnCamps(world, [{ x: 6, y: 6 }], [{ campId }], 1, 1, false, [], 5);
  const out = new Map<number, Member>();
  for (let t = 0; t < 400; t++) {
    for (const u of world.units) if (u.campId !== null) out.set(u.id, { archetype: u.archetype, level: u.level });
    if (world.campsList()[0]!.pending.length === 0) break;
    world.tick();
  }
  for (const u of world.units) if (u.campId !== null) out.set(u.id, { archetype: u.archetype, level: u.level });
  return [...out.values()];
}

/** The members camps.json lists for a camp, `level` higher and with `extra`
 *  more of the first. */
function listed(campId: string, level = 0, extra = 0): Member[] {
  const def = campsJson.find((c) => c.id === campId)!;
  return (def.units as { archetype: string; count?: number; levelDelta?: number }[]).flatMap((u, i) =>
    Array.from({ length: (u.count ?? 1) + (i === 0 ? extra : 0) }, () => ({
      archetype: u.archetype,
      level: 5 + (u.levelDelta ?? 0) + level,
    })),
  );
}

describe('the camp dial', () => {
  it('leaves every camp as shipped with no query, and with one it cannot read', () => {
    for (const search of ['', '?seed=7', '?campLevel=', '?campLevel=two', '?campExtra=1.5', '?campExtra=-2']) {
      applyCampDial(search);
      for (const camp of campsJson) expect(seated(camp.id), `${search} ${camp.id}`).toEqual(listed(camp.id));
    }
  });

  it('raises every member of every camp', () => {
    applyCampDial('?act=3&campLevel=6');
    for (const camp of campsJson) expect(seated(camp.id), camp.id).toEqual(listed(camp.id, 6));
  });

  it('adds to the first-listed member alone', () => {
    applyCampDial('?campExtra=1');
    for (const camp of campsJson) expect(seated(camp.id), camp.id).toEqual(listed(camp.id, 0, 1));
  });

  it('holds a level between 1 and the cap, and a count at the catalog limit', () => {
    applyCampDial('?campLevel=-9');
    expect(new Set(seated('ghoul-nest').map((m) => m.level))).toEqual(new Set([1]));
    applyCampDial(`?campLevel=99&campExtra=99`);
    expect(new Set(seated('puma-lair').map((m) => m.level))).toEqual(new Set([LEVELING.levelCap]));
    expect(CAMPS.find((c) => c.id === 'puma-lair')!.units[0]!.count).toBe(CAMP_UNIT_MAX_COUNT);
  });
});
