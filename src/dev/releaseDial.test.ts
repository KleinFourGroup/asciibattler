import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { TICK_RATE } from '../config';
import { ABILITY_DEFS as SHIPPED_DEFS } from '../config/abilities';
import { CONFIG_SOURCES as SHIPPED_SOURCES, configHash as shippedHash } from '../config/configHash';
import { RELEASE_SECONDS, applyReleaseDial, parseReleaseDial, releaseLabel } from './releaseDial';

/**
 * The release dial (./releaseDial.ts). The expectations come from the raw
 * file on disk, which neither the dial nor the catalog's loader reads, and the
 * edit is read back through the sim's own timeline (`resolvePhases`) and the
 * config hash, each in a fresh instance of the modules, so the catalog every
 * other test reads is left as shipped.
 */

type RawPhase = { phase: string; seconds: number | 'fill' };
const onDisk = (): Record<string, { timeline: RawPhase[] }> =>
  JSON.parse(readFileSync('config/abilities.json', 'utf8')) as Record<string, { timeline: RawPhase[] }>;

const SIX = ['bow', 'halberd', 'light_ray', 'vial', 'molotov', 'chain_lightning'];

describe('the release dial', () => {
  it('reads ?release=six as the six weapons that free a step, alone or beside run dials', () => {
    expect(parseReleaseDial('?release=six')).toEqual({ set: 'six', ids: SIX });
    expect(parseReleaseDial('?seed=7&release=six&character=soldier')).toEqual({ set: 'six', ids: SIX });
    expect(parseReleaseDial('?seed=7&character=soldier')).toBeNull();
    expect(parseReleaseDial('')).toBeNull();
    // A name the dial lacks is reported, not read as a set, a name on the
    // object's prototype included.
    expect(parseReleaseDial('?release=all')).toEqual({ unknown: 'all' });
    expect(parseReleaseDial('?release=toString')).toEqual({ unknown: 'toString' });
    expect(parseReleaseDial('?release=')).toEqual({ unknown: '' });
  });

  it("puts the six weapons' fill recoveries at 0.3 s, in the catalog the sim reads and the file the hash reads, and nothing else", async () => {
    vi.resetModules();
    const { ABILITY_DEFS } = await import('../config/abilities');
    const { CONFIG_SOURCES, configHash } = await import('../config/configHash');
    const { resolvePhases } = await import('../sim/effects/timeline');
    // Fresh instances: the shipped catalog and file are other objects.
    expect(ABILITY_DEFS).not.toBe(SHIPPED_DEFS);
    expect(CONFIG_SOURCES['abilities.json']).not.toBe(SHIPPED_SOURCES['abilities.json']);
    const raw = CONFIG_SOURCES['abilities.json'] as Record<string, { timeline: RawPhase[] }>;
    const disk = onDisk();
    const bow = ABILITY_DEFS.bow!;

    const ask = parseReleaseDial('?release=six');
    if (ask === null || !('ids' in ask)) throw new Error('?release=six names no set');
    applyReleaseDial(ask.ids, ABILITY_DEFS, raw);

    const released = (t: readonly RawPhase[]) => t.map((p) => (p.phase === 'recovery' && p.seconds === 'fill' ? { ...p, seconds: 0.3 } : p));
    for (const id of SIX) {
      expect(disk[id]!.timeline.filter((p) => p.seconds === 'fill'), `${id} on disk`).toHaveLength(1);
      expect(raw[id]!.timeline, `${id} in the file`).toEqual(released(disk[id]!.timeline));
      expect(ABILITY_DEFS[id]!.timeline.map(({ phase, seconds }) => ({ phase, seconds })), `${id} in the catalog`).toEqual(
        released(disk[id]!.timeline).map(({ phase, seconds }) => ({ phase, seconds })),
      );
    }
    for (const id of Object.keys(disk).filter((k) => !SIX.includes(k))) expect(raw[id], id).toEqual(disk[id]);
    // The def is edited in place, and the sim's timeline frees the archer 0.3 s
    // after the shot whatever its speed.
    expect(ABILITY_DEFS.bow).toBe(bow);
    for (const speed of [0, 4, 12]) {
      const recovery = resolvePhases(ABILITY_DEFS.bow!, speed).find((p) => p.phase === 'recovery')!;
      expect(recovery.ticks, `speed ${speed}`).toBe(Math.round(RELEASE_SECONDS * TICK_RATE));
    }
    // The page's traces and journals are stamped with a hash no shipped tree has.
    expect(configHash()).not.toBe(shippedHash());
  });

  it('refuses, changing nothing, an id the catalog lacks or an ability with no fill recovery to release', () => {
    const defs = structuredClone({ bow: SHIPPED_DEFS.bow!, dash: SHIPPED_DEFS.dash! });
    const raw = structuredClone({ bow: onDisk().bow, dash: onDisk().dash }) as Record<string, unknown>;
    const before = JSON.stringify([defs, raw]);
    expect(() => applyReleaseDial(['bow', 'no_such_ability'], defs, raw)).toThrow(/no ability 'no_such_ability'/);
    expect(() => applyReleaseDial(['bow', 'dash'], defs, raw)).toThrow(/'dash' has no single fill recovery/);
    expect(JSON.stringify([defs, raw])).toBe(before);
  });

  it('names itself on the page, and says when it names no set', () => {
    const six = releaseLabel({ set: 'six', ids: SIX });
    expect(six).toContain('?release=six');
    for (const id of SIX) expect(six).toContain(id);
    expect(six).toContain('do not replay');
    expect(releaseLabel({ unknown: 'all' })).toBe('?release=all: no such set (six); nothing released');
  });
});
