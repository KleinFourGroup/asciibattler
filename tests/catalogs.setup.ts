import { afterAll } from 'vitest';
import { catalogTexts, changedCatalogs } from './catalogs';

/**
 * Runs before each test file (`setupFiles` in vite.config.ts and
 * vitest.fuzz.config.ts) and fails the file if it ends with a catalog
 * changed. Vitest runs the after-hooks last registered first, so this one
 * comes after the file's own, which put its fixtures back.
 */
const modules = import.meta.glob<Record<string, unknown>>(['../src/config/*.ts', '!../src/config/*.test.ts'], { eager: true });

const before = catalogTexts(modules);

afterAll(() => {
  const changed = changedCatalogs(before, catalogTexts(modules));
  if (changed.length > 0) {
    throw new Error(
      `this test file left ${changed.length} of the game's catalogs changed, and the files after it in the worker would read them so. Put each back in an afterAll:\n${changed.join('\n')}`,
    );
  }
});
