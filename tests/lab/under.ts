/** The game's own lists with a patch applied, for what the lab works out
 *  without playing: its processes load the game patched (patch-hook.ts), and
 *  this one doesn't. */

import { readFileSync } from 'node:fs';
import { PacketsSchema } from '../../src/config/packets';
import { PRICES, PricesSchema } from '../../src/config/prices';
import { applyPatch, type Patch } from './patch';

function under(file: string, patch: readonly Patch[]): unknown {
  const json = JSON.parse(readFileSync(`config/${file}`, 'utf8')) as unknown;
  for (const one of patch) if (one[0] === file) applyPatch(json, one);
  return json;
}

/** Several changes as one. A price is changed by its whole table, since an
 *  item may have had none of its own, so the tables are made one: left as
 *  they are, the last would undo the others. */
export function combined(patches: readonly (readonly Patch[])[]): Patch[] {
  const isTable = ([file, path]: Patch): boolean =>
    file === 'prices.json' && path.length === 2 && path[1] === 'byId';
  const all = patches.flat();
  const lists = [...new Set(all.filter(isTable).map(([, path]) => path[0] as 'daemons'))];
  return [
    ...all.filter((p) => !isTable(p)),
    ...lists.map((list): Patch => {
      const today: Readonly<Record<string, number>> = PRICES[list].byId;
      const changed = all
        .filter((p) => isTable(p) && p[1][0] === list)
        .flatMap(([, , table]) => Object.entries(table as Record<string, number>))
        .filter(([id, price]) => today[id] !== price);
      return ['prices.json', [list, 'byId'], { ...today, ...Object.fromEntries(changed) }];
    }),
  ];
}

export const pricesUnder = (patch: readonly Patch[]) =>
  PricesSchema.parse(under('prices.json', patch));
/** What each healing packet heals, by its id. */
export const healsUnder = (patch: readonly Patch[]): Map<string, number> =>
  new Map(
    PacketsSchema.parse(under('packets.json', patch)).packets.flatMap(({ id, effect }) =>
      effect.op === 'healPool' ? [[id, effect.amount] as const] : [],
    ),
  );
