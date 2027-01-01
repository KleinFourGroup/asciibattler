/**
 * The strategy fixtures load: every weight vector under
 * `tests/fuzz/fixtures/` and the default in `config/fuzz-strategies.json`
 * passes the parser the fuzz CLI's `--strategy=<file>` uses. The schema is
 * exhaustive over `ALL_ARCHETYPES` (gotcha #124), so an archetype joined
 * into the config but not into a fixture refuses that fixture at parse,
 * and nothing else on `npm test` loads a fixture: twice the miss surfaced
 * only when a batch launched. This test sees it on the commit that adds
 * the archetype.
 *
 * Contract, the file list read from the directory:
 *   1. every `*.json` in the fixtures directory parses as a weight vector;
 *   2. the shipped default parses.
 * The join convention (a new id at weight 0, appended) is gotcha #124's.
 */

import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_ARCHETYPES } from '../src/sim/archetypes';
import { parseWeights } from './fuzz/strategies/scoredWeights';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = 'tests/fuzz/fixtures';

function readJson(rel: string): unknown {
  return JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
}

const vectors = readdirSync(join(ROOT, FIXTURES))
  .filter((f) => f.endsWith('.json'))
  .sort();

describe('the strategy fixtures load', () => {
  it.each(vectors)('%s parses as a weight vector', (file) => {
    expect(() => parseWeights(readJson(`${FIXTURES}/${file}`))).not.toThrow();
  });

  it('the shipped default parses', () => {
    expect(() => parseWeights(readJson('config/fuzz-strategies.json'))).not.toThrow();
  });

  it('a vector missing one archetype is refused, in either record', () => {
    const id = ALL_ARCHETYPES[ALL_ARCHETYPES.length - 1]!;
    for (const record of ['archetype', 'composition'] as const) {
      const vector = readJson(`${FIXTURES}/${vectors[0]}`) as Record<string, Record<string, number>>;
      delete vector[record]![id];
      expect(() => parseWeights(vector), `${record} without ${id}`).toThrow(id);
    }
  });
});
