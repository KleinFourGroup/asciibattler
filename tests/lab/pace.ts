/** How fast a machine is at the lab's work: `npm run lab -- pace`. Every
 *  process plays the same runs at the same time, so the seconds one takes
 *  compare between machines whatever their number of cores. */

import { doAll } from './pool';

const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);

/** The seconds each of `jobs` processes took, all working at once. */
export const readPace = (jobs: number): Promise<number[]> =>
  Promise.all(
    Array.from({ length: jobs }, async () => {
      const began = performance.now();
      await doAll([{ task: { kind: 'runs', seeds: SEEDS, bot: 'plain' }, patch: [] }], 1, () => {});
      return (performance.now() - began) / 1000;
    }),
  );

export const paceText = (seconds: readonly number[]): string => {
  const mean = seconds.reduce((sum, s) => sum + s, 0) / seconds.length;
  const [low, high] = [Math.min(...seconds), Math.max(...seconds)];
  return `pace: ${mean.toFixed(1)} s for ${SEEDS.length} whole runs (${low.toFixed(1)} to ${high.toFixed(1)}), ${seconds.length} processes at once`;
};
