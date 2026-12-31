/**
 * What the lab has to agree with: five old settings the user called from play
 * (round-15.5-spec.md, call 4), each put back into the game as it is, and
 * what counts as the lab calling it the same way. `npm run lab -- cases`.
 *
 * Every case reads today's setting beside the old one, by the same reading.
 * Each bar is written here in code, and was committed before any old setting
 * was fought.
 */

import { DAEMONS } from '../../src/config/daemons';
import { ESCALATION_LEVELS, leverFactors } from '../../src/config/escalation';
import { bandOf } from './curve';
import type { RunSnapshot } from '../../src/run/Run';
import { unpack, type Supply } from './doors';
import { ITEM_TIMES, timesMiddle } from './flags';
import { offersOf } from './reads';
import { charged, doorsOf, fightsUnder, verdictOf, type Drawn } from './levels';
import type { MeasureOptions } from './measure';
import type { Patch } from './patch';
import { collectStems, playForks, type Payoff } from './payoffs';
import type { Chooser } from './play';
import { groupedMean, meanOf, type Mean } from './stats';
import { readItems, type ItemWorth } from './worth';

export interface Case {
  readonly name: string;
  readonly called: string;
  readonly must: string;
  readonly old: string;
  readonly today: string;
  readonly agrees: boolean;
}

/** The old Mars, one idol for all three stats (until 9bf51cd8). */
export const OLD_MARS: Patch = [
  'daemons.json',
  ['daemons', 'mars', 'rules', 0, 'effect', 'buff', 'mods'],
  { strength: { add: 4 }, ranged: { add: 4 }, magic: { add: 8 } },
];

const wave = (id: string, spec: object): Patch => [
  'encounters.json',
  [id, 'waves', 0, 'body', 0, 'spec'],
  spec,
];
const weighed = (archetype: string, count = 1): object => ({
  archetype,
  count: { kind: 'weight', weight: count },
  level: { kind: 'weight', weight: 1 },
});

/** Cats! as the user authored and first met it (22c8b7c4). */
export const OLD_CATS = wave('cats', {
  levelBudget: { kind: 'mean', factor: 1.4 },
  count: { kind: 'hand', factor: 1.75 },
  units: [{ ...weighed('tiger'), count: { kind: 'fixed', value: 2 } }, weighed('puma')],
});

/** Rats' Nest as the user authored and first met it (22c8b7c4). */
export const OLD_RATS = wave('rats-nest', {
  levelBudget: { kind: 'mean', factor: 1.65 },
  count: { kind: 'hand', factor: 2 },
  units: [weighed('giant_rat')],
});

/** Infernal Column as the user first met it (5d251319). Its morale stays
 *  today's 17: the 10 it had was counted under another rule, where a side
 *  paid for the enemies left standing and not for its own fallen. */
export const OLD_COLUMN = wave('infernalColumn', {
  levelBudget: { kind: 'mean', factor: 1.25 },
  count: { kind: 'hand', factor: 1.5 },
  units: [weighed('mercenary', 3), weighed('reaver'), weighed('archer')],
});

/** Escalation at a level, as the game's own difficulty: a run's multipliers
 *  are these times the level's, and these are all 1. */
export function escalated(level: number): Patch[] {
  const by = leverFactors(ESCALATION_LEVELS[level - 1]!);
  return [
    ['difficulty.json', ['waveSizeMultiplier'], by.waveSize],
    ['difficulty.json', ['levelBudgetMultiplier'], by.levelBudget],
    ['difficulty.json', ['bitsMultiplier'], by.bits],
    ['difficulty.json', ['enemyMoraleMultiplier'], by.enemyMorale],
  ];
}

const pm = (m: Pick<Mean, 'mean' | 'se'>): string => `${m.mean.toFixed(2)} ± ${m.se.toFixed(2)}`;
const surely = (m: Pick<Mean, 'mean' | 'se'>, over: number): boolean => m.mean - 2 * m.se > over;

/** What an encounter costs the searching bot from those doors, as it is and
 *  under a patch. */
async function costs(
  supply: Supply,
  id: string,
  doors: Pick<Drawn, 'own' | 'borrowed'>,
  patch: Patch,
  options: MeasureOptions,
): Promise<{ today: Mean; old: Mean; more: Mean }> {
  const sides = await fightsUnder(supply, doors, id, [[], [patch]], 'search', options);
  const [today, old] = sides.map((side) => side.map(charged)) as [number[], number[]];
  return { today: meanOf(today), old: meanOf(old), more: meanOf(old.map((c, i) => c - today[i]!)) };
}

export async function readCases(
  supply: Supply,
  known: { items: readonly ItemWorth[]; payoffs: readonly Payoff[]; bosses: Mean },
  chooser: Chooser,
  options: MeasureOptions,
): Promise<Case[]> {
  const { doors } = supply;
  const N = 125;

  const all = offersOf(known);
  const times = (offers: typeof all): Pick<Mean, 'mean' | 'se'> =>
    timesMiddle(
      offers.find((o) => o.item === 'mars')!,
      all,
    );
  const asked = { only: ['mars'], patch: [OLD_MARS] };
  const items = await readItems(supply, 400, 'plain', options, asked);
  const mars = times(offersOf({ ...known, items }));

  const cats = await costs(supply, 'cats', doorsOf(doors, 1, 'cats', N), OLD_CATS, options);
  const over = (m: Mean): Pick<Mean, 'mean' | 'se'> => ({
    mean: m.mean - known.bosses.mean,
    se: Math.hypot(m.se, known.bosses.se),
  });

  const nest = doorsOf(doors, 1, 'rats-nest', N);
  const rats = await costs(supply, 'rats-nest', nest, OLD_RATS, options);
  const ratsBand = bandOf(1, 'normal');

  // From the act's first hop, where today's comes no sooner than the sixth.
  const anyHop = doors
    .filter((d) => d.act === 3 && d.kind === 'normal' && d.openedBy === 'node')
    .slice(0, N);
  const theirs = {
    own: anyHop.filter((d) => d.encounter === 'infernalColumn'),
    borrowed: anyHop.filter((d) => d.encounter !== 'infernalColumn'),
  };
  const column = await costs(supply, 'infernalColumn', theirs, OLD_COLUMN, options);
  const columnBand = bandOf(3, 'normal');

  const price = 40;
  const paying = async (
    patch: readonly Patch[],
  ): Promise<Record<'daemon' | 'bits' | 'more', Mean>> => {
    const seeds = Array.from({ length: 440 }, (_, i) => i + 1);
    const { stems } = await collectStems(seeds, chooser, options, patch);
    const daemon = 'dis-pater';
    const starts = stems.filter(
      (s) =>
        s.event === null &&
        s.act === 1 &&
        !((JSON.parse(unpack(s)) as RunSnapshot).daemonIds as string[]).includes(daemon),
    );
    const forks = [
      ...starts.map((stem) => ({ stem })),
      ...starts.map((stem) => ({ stem, change: { daemon, owned: true } })),
      ...starts.map((stem) => ({ stem, bits: price })),
    ];
    const played = await playForks(forks, chooser, true, options, patch);
    const paid = (side: number, i: number): number => played[side * starts.length + i]!.paid;
    const mean = (value: (i: number) => number): Mean =>
      groupedMean(starts.map((s, i) => ({ group: s.seed, value: value(i) })));
    return {
      daemon: mean((i) => paid(0, i) - paid(1, i)),
      bits: mean((i) => paid(0, i) - paid(2, i)),
      more: mean((i) => paid(2, i) - paid(1, i)),
    };
  };
  const poor = await paying(escalated(3));
  const plenty = await paying([]);
  const pays = ({ daemon, bits, more }: typeof poor): string =>
    `saves ${pm(daemon)}, and ${price} bits ${pm(bits)}: ${(daemon.mean / bits.mean).toFixed(1)} times, ${pm(more)} more`;

  return [
    {
      name: 'Mars at +4 strength, +4 range, +8 magic',
      called: 'too strong',
      must: `surely over ${ITEM_TIMES} times what its kind saves for the price`,
      old: `${pm(mars)} times`,
      today: `${pm(times(all))} times`,
      agrees: surely(mars, ITEM_TIMES),
    },
    {
      name: 'Cats, a third more of them at higher levels',
      called: 'harder than the boss',
      must: `surely over act 1's bosses, ${pm(known.bosses)} morale a fight`,
      old: `${pm(cats.old)}, ${pm(over(cats.old))} over`,
      today: `${pm(cats.today)}, ${pm(over(cats.today))} over`,
      agrees: surely(over(cats.old), 0),
    },
    {
      name: "Rats' Nest with its first rats",
      called: 'hardly did damage',
      must: `surely under its band, ${ratsBand.join(' to ')}`,
      old: `${pm(rats.old)}, ${verdictOf(rats.old, ratsBand)}`,
      today: `${pm(rats.today)}, ${verdictOf(rats.today, ratsBand)}`,
      agrees: verdictOf(rats.old, ratsBand) === 'too easy',
    },
    {
      name: "Infernal Column, a quarter more units at higher levels, from the act's first hop",
      called: 'way too hard',
      must: `surely over its band, ${columnBand.join(' to ')}, and surely harder than today's`,
      old: `${pm(column.old)}, ${verdictOf(column.old, columnBand)}, ${pm(column.more)} over today's`,
      today: `${pm(column.today)}, ${verdictOf(column.today, columnBand)}`,
      agrees: verdictOf(column.old, columnBand) === 'too hard' && surely(column.more, 0),
    },
    {
      name: `${DAEMONS.find((d) => d.id === 'dis-pater')!.name} on Escalation 3`,
      called: 'everything is affordable with it, and nothing without',
      must: `over a run, at least twice what its price in bits saves, and surely more`,
      old: pays(poor),
      today: `without Escalation, ${pays(plenty)}`,
      agrees: poor.daemon.mean >= 2 * poor.bits.mean && surely(poor.more, 0),
    },
  ];
}

export const casesText = (cases: readonly Case[]): string =>
  cases
    .flatMap((c) => [
      `${c.agrees ? 'agrees  ' : 'DISAGREES'} ${c.name}: "${c.called}"`,
      `    must read: ${c.must}`,
      `    old:       ${c.old}`,
      `    today:     ${c.today}`,
    ])
    .join('\n');
