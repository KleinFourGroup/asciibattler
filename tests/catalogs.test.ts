import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { catalogTexts, changedCatalogs } from './catalogs';

// The reader behind tests/catalogs.setup.ts, on catalogs written here. That
// the setup file fails a real test file was shown by taking the restore out of
// tests/camps.fixture.ts.

const modules = () => ({
  '../src/config/camps.ts': {
    CAMPS: [{ id: 'den', units: [{ archetype: 'wolf', count: 5 }] }],
    CAMPS_PROSE: { den: 'words' },
    CampSchema: z.object({ id: z.string() }),
    getCamp: () => undefined,
    BY_ID: new Map([['den', { count: 5 }]]),
  },
  '../src/config/health.ts': { HEALTH: { max: 40 }, FLOOR: 1 },
});

describe('the catalogs as a test file leaves them', () => {
  it('holds every exported object but the prose and the schemas', () => {
    expect([...catalogTexts(modules()).keys()]).toEqual(['camps.ts CAMPS', 'camps.ts BY_ID', 'health.ts HEALTH']);
  });

  it('names nothing when each value is as it was, put back or never touched', () => {
    const m = modules();
    const before = catalogTexts(m);
    const units = m['../src/config/camps.ts'].CAMPS[0]!.units;
    m['../src/config/camps.ts'].CAMPS[0]!.units = [];
    m['../src/config/camps.ts'].CAMPS[0]!.units = units;
    expect(changedCatalogs(before, catalogTexts(m))).toEqual([]);
  });

  it('names a value changed deep in a catalog, a key added, and a map’s entry', () => {
    const m = modules();
    const before = catalogTexts(m);
    m['../src/config/camps.ts'].CAMPS[0]!.units[0]!.count = 2;
    (m['../src/config/health.ts'].HEALTH as Record<string, number>).floor = 0;
    m['../src/config/camps.ts'].BY_ID.get('den')!.count = 6;
    const changed = changedCatalogs(before, catalogTexts(m));
    expect(changed.map((line) => line.split(':')[0])).toEqual(['camps.ts CAMPS', 'camps.ts BY_ID', 'health.ts HEALTH']);
    expect(changed[0]).toContain('"count":2');
  });
});
