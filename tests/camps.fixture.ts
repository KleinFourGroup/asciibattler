import { getCamp, type CampUnit } from '../src/config/camps';

/**
 * Makes `bandit-squatters` two bandits at the squad's level for the test
 * file that calls it, whatever `config/camps.json` lists: the tests of how a
 * camp drips in, wakes, dies and pays are about a camp of two, and a camp's
 * size is tuned. Vitest loads the catalog afresh for each test file, so
 * nothing needs putting back.
 */
export function twoBanditSquatters(): void {
  const camp = getCamp('bandit-squatters');
  if (!camp) throw new Error('camps.json lost bandit-squatters');
  (camp as { units: readonly CampUnit[] }).units = [{ archetype: 'bandit', count: 2 }];
}
