import { describe, expect, it } from 'vitest';
import campsJson from '../../config/camps.json';
import rewardsJson from '../../config/rewards.json';
import type { RewardTable } from '../config/rewards';
import { campText, prizeText } from './campText';

const TABLES: Readonly<Record<string, RewardTable>> = {
  small: { id: 'small', entries: [{ kind: 'bits', weight: 1, min: 8, max: 15 }] },
  flat: { id: 'flat', entries: [{ kind: 'bits', weight: 1, min: 10, max: 10 }] },
  packets: {
    id: 'packets',
    entries: [
      { kind: 'packet', weight: 1, packet: 'patch' },
      { kind: 'packet', weight: 1, packet: 'shield' },
    ],
  },
  rescue: {
    id: 'rescue',
    entries: [
      { kind: 'unit', weight: 2, archetype: 'healer', level: 3 },
      { kind: 'poolHealth', weight: 1, amount: 5 },
    ],
  },
  idols: { id: 'idols', entries: [{ kind: 'daemon', weight: 1, daemon: 'mars' }] },
};
const byId = (id: string): RewardTable | undefined => TABLES[id];
const same = (n: number): number => n;
const always = (table: string) => ({ table, trigger: { chance: 1 } });

describe('prizeText', () => {
  it('names the bits as a range, and a chance prize with its chance', () => {
    expect(prizeText([always('small'), { table: 'packets', trigger: { chance: 0.3 } }], byId, same)).toBe(
      '8–15 bits + a packet (30%)',
    );
  });

  it('sums the bits that always come, whatever order they are authored in', () => {
    expect(prizeText([{ table: 'packets', trigger: { chance: 0.5 } }, always('small'), always('flat')], byId, same)).toBe(
      '18–25 bits + a packet (50%)',
    );
  });

  it('prices the bits as the settle does, each earn by itself', () => {
    expect(prizeText([always('small')], byId, (n) => Math.round(n * 0.75))).toBe('6–11 bits');
    expect(prizeText([always('flat')], byId, (n) => Math.round(n * 1.5))).toBe('15 bits');
  });

  it('a table of several kinds says each once; a sure prize has no chance', () => {
    expect(prizeText([always('rescue'), always('idols')], byId, same)).toBe('a unit / morale + a daemon');
  });

  it('bits that may not come keep their chance and stay out of the sum', () => {
    expect(prizeText([always('flat'), { table: 'small', trigger: { chance: 0.5 } }], byId, same)).toBe(
      '10 bits + 8–15 bits (50%)',
    );
  });

  it('a camp that pays nothing says so', () => {
    expect(prizeText([], byId, same)).toBe('no prize');
  });

  it('an unknown table throws', () => {
    expect(() => prizeText([always('nowhere')], byId, same)).toThrow(/unknown reward table "nowhere"/);
  });
});

describe('campText over the shipped camps', () => {
  it('has both lines for every camp, the sure bits read from the raw files', () => {
    for (const camp of campsJson) {
      const text = campText(camp.id, same);
      expect(text.name).toBe(camp.name);
      const sure = camp.rewards
        .filter((r) => r.trigger.chance === 1)
        .flatMap((r): readonly object[] => rewardsJson.tables.find((tb) => tb.id === r.table)!.entries)
        .filter((e): e is { min: number; max: number } => 'min' in e);
      const [min, max] = [sure.reduce((a, e) => a + e.min, 0), sure.reduce((a, e) => a + e.max, 0)];
      if (max > 0) expect(text.prize.startsWith(min === max ? `${min} bits` : `${min}–${max} bits`), text.prize).toBe(true);
    }
  });
});
