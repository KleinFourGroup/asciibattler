/** The two bots that play a fight in the lab. Between fights both are the
 *  plain one: the scored strategy on the 92c2 weights, which redraws and
 *  empowers by level and looks ahead at nothing. */

import { fileURLToPath } from 'node:url';
import { AUDITION_SCRIPTS } from '../../src/bot/TrafficScriptDriver';
import { parseEmpowerFlag } from '../fuzz/empowerPolicy';
import type { HarnessOptions } from '../fuzz/harness';
import { parseRedrawFlag } from '../fuzz/redrawPolicy';
import { scoredStrategy } from '../fuzz/strategies/scored';
import { loadWeightsFile } from '../fuzz/strategies/scoredWeights';

/** `plain` gives no orders in a fight; `search` tries the shipped scripts'
 *  orders in copies of the fight and sends the best (`RolloutSearchDriver`). */
export type BotName = 'plain' | 'search';

export const BOTS: Record<BotName, string> = {
  plain: 'the plain bot (92c2 weights, no orders)',
  search: 'the searching bot (the plain one, its orders searched over the shipped scripts)',
};

export const PLAIN = scoredStrategy(
  'scored:92c2-winner',
  loadWeightsFile(fileURLToPath(new URL('../fuzz/fixtures/92c2-winner.json', import.meta.url))),
);

export function botOptions(bot: BotName): HarnessOptions {
  return {
    redraw: parseRedrawFlag('level:2'),
    empower: parseEmpowerFlag('level:hi'),
    ...(bot === 'search' ? { rolloutSearch: { scripts: AUDITION_SCRIPTS } } : {}),
  };
}
