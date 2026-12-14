import { afterAll, beforeAll } from 'vitest';
import { getCamp, type CampUnit } from '../src/config/camps';

/**
 * Makes `bandit-squatters` two bandits at the squad's level for the test
 * file that calls it, whatever `config/camps.json` lists: the tests of how a
 * camp drips in, wakes, dies and pays are about a camp of two, and a camp's
 * size is tuned. The shipped camp is put back after the file, since the test
 * files in one worker share the catalog (`isolate: false`, vite.config.ts).
 */
export function twoBanditSquatters(): void {
  const camp = getCamp('bandit-squatters') as { units: readonly CampUnit[] } | undefined;
  if (!camp) throw new Error('camps.json lost bandit-squatters');
  const shipped = camp.units;
  beforeAll(() => {
    camp.units = [{ archetype: 'bandit', count: 2 }];
  });
  afterAll(() => {
    camp.units = shipped;
  });
}
