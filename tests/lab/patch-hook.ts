/**
 * The game's numbers changed before anything reads them. Loaded with
 * `node --import tsx --import <this file>`, it rewrites a `config/*.json` as
 * Node loads it, by the patches in LAB_PATCH (JSON), so everything the game
 * derives from the file at load is right. A process therefore plays one
 * version of the game; pool.ts starts one for each.
 */

import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { fileURLToPath } from 'node:url';
import { applyPatch, type Patch } from './patch';

const patches = JSON.parse(process.env['LAB_PATCH'] ?? '[]') as Patch[];
const CONFIG = new URL('../../config/', import.meta.url).href;

/** The files a patch has reached, for the worker to check: a patched file
 *  that nothing loads is a change that nothing saw. */
const reached = new Set<string>();
(globalThis as unknown as { __labPatched: Set<string> }).__labPatched = reached;

registerHooks({
  load(url, context, next) {
    const bare = url.split('?')[0]!;
    const mine = patches.filter(([file]) => bare === CONFIG + file);
    if (mine.length === 0) return next(url, context);
    const json = JSON.parse(readFileSync(fileURLToPath(bare), 'utf8')) as unknown;
    for (const patch of mine) applyPatch(json, patch);
    reached.add(mine[0]![0]);
    // tsx serves JSON as a module, so this does.
    return {
      format: 'module',
      source: `export default ${JSON.stringify(json)};`,
      shortCircuit: true,
    };
  },
});
