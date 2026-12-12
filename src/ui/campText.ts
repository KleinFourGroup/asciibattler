/**
 * A camp's two lines on the board: its name, and what clearing it pays.
 *
 * The prize is read from the camp's own reward refs (`config/camps.json`),
 * so a retuned camp says the new number. The bits that always come are one
 * range, priced as the settle prices them (`Run.effectiveBits`, passed in);
 * everything else is named by its kind, since which packet it is isn't
 * rolled until the camp falls, with its chance where it has one.
 */

import { getCamp } from '../config/camps';
import { rewardTableById, type EncounterRewardRef, type RewardEntry, type RewardTable } from '../config/rewards';
import { t } from '../i18n/ui';

export interface CampText {
  readonly name: string;
  readonly prize: string;
}

const KIND_TEXT: Readonly<Record<Exclude<RewardEntry['kind'], 'bits'>, string>> = {
  packet: t('camp.prize.packet'),
  daemon: t('camp.prize.daemon'),
  unit: t('camp.prize.unit'),
  poolHealth: t('camp.prize.poolHealth'),
};

/** The two lines for `defId`'s camp, its bits priced by `earn`. */
export function campText(defId: string, earn: (base: number) => number): CampText {
  const def = getCamp(defId);
  if (def === undefined) throw new Error(`campText: unknown camp "${defId}"`);
  return { name: def.name, prize: prizeText(def.rewards ?? [], rewardTableById, earn) };
}

export function prizeText(
  refs: readonly EncounterRewardRef[],
  tableById: (id: string) => RewardTable | undefined,
  earn: (base: number) => number,
): string {
  let min = 0;
  let max = 0;
  const parts: string[] = [];
  for (const { table: id, trigger } of refs) {
    const table = tableById(id);
    if (table === undefined) throw new Error(`prizeText: unknown reward table "${id}"`);
    const bits = table.entries.filter((e) => e.kind === 'bits');
    if (bits.length === table.entries.length && trigger.chance >= 1) {
      min += earn(Math.min(...bits.map((e) => e.min)));
      max += earn(Math.max(...bits.map((e) => e.max)));
      continue;
    }
    const names: string[] = [];
    if (bits.length > 0) {
      names.push(bitsText(earn(Math.min(...bits.map((e) => e.min))), earn(Math.max(...bits.map((e) => e.max)))));
    }
    for (const e of table.entries) {
      if (e.kind !== 'bits' && !names.includes(KIND_TEXT[e.kind])) names.push(KIND_TEXT[e.kind]);
    }
    const prize = names.join(' / ');
    parts.push(
      trigger.chance >= 1 ? prize : t('camp.prize.chance', { prize, percent: Math.round(trigger.chance * 100) }),
    );
  }
  if (max > 0) parts.unshift(bitsText(min, max));
  return parts.length > 0 ? parts.join(' + ') : t('camp.prize.none');
}

function bitsText(min: number, max: number): string {
  return min === max ? t('camp.prize.bits', { n: String(min) }) : t('camp.prize.bits', { n: `${min}–${max}` });
}
