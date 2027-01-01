/**
 * How hard every encounter is: `npm run lab -- levels`. Each is fought from
 * the doors of the runs that met it, by the searching bot for the level and
 * by the plain one beside it, and read against its band on the signed curve.
 *
 * An encounter its act's runs met too rarely borrows the doors of others of
 * its act and kind (`FightOptions.encounter`); a boss never does.
 */

import { aimOf, bandOf } from './curve';
import type { EncounterKind } from '../../src/config/encounters';
import { ENCOUNTERS } from '../../src/config/encounters';
import { SECTORS } from '../../src/config/sectors';
import type { Door, Supply } from './doors';
import type { Fight, FightOptions } from './fight';
import { measureAll, type MeasureOptions } from './measure';
import type { Patch } from './patch';
import { meanOf, type Mean } from './stats';

export const KINDS: readonly EncounterKind[] = ['normal', 'elite', 'boss'];

export interface Level {
  readonly act: number;
  readonly encounter: string;
  readonly name: string;
  readonly kind: EncounterKind;
  /** Whether the act's own pool draws it, or only an event opens it there. */
  readonly pooled: boolean;
  /** Doors its act's runs gave it, and of the fights here how many began at
   *  one of them, how many of those from an event, and how many borrowed. */
  readonly met: number;
  readonly own: number;
  readonly fromEvents: number;
  readonly borrowed: number;
  /** Morale a fight costs: the whole of it, and as a run would have paid it,
   *  whose fight ends when its morale does. */
  readonly search: Mean;
  readonly asPaid: Mean;
  readonly plain: Mean;
  /** What the searching bot saves over the plain one, fight by fight. */
  readonly saved: Mean;
  /** Turns a fight takes, of the searching bot's that it won. */
  readonly turns: Mean;
  readonly band: readonly [number, number];
  readonly verdict: Verdict;
}

export type Verdict = 'too hard' | 'too easy' | 'in its band' | 'on the line' | 'too few to tell';

/** Under this many fights the standard error itself can't be trusted. */
const ENOUGH = 20;

/** Outside or inside its band by more than two standard errors, or on the line. */
export function verdictOf({ n, mean, se }: Mean, [low, high]: readonly [number, number]): Verdict {
  if (n < ENOUGH) return 'too few to tell';
  if (mean - 2 * se > high) return 'too hard';
  if (mean + 2 * se < low) return 'too easy';
  return mean - 2 * se >= low && mean + 2 * se <= high ? 'in its band' : 'on the line';
}

export interface ActAverage {
  readonly act: number;
  readonly kind: EncounterKind;
  readonly full: Mean;
  readonly asPaid: Mean;
  readonly plain: Mean;
  readonly turns: Mean;
  readonly aim: number;
}

export const charged = (fight: Pick<Fight, 'charges'>): number =>
  fight.charges.reduce((sum, c) => sum + c, 0);

/** The charges up to the turn that would have ended the run. */
export function paid(fight: Pick<Fight, 'charges'>, pool: number): number {
  let sum = 0;
  for (const charge of fight.charges) {
    sum += charge;
    if (sum >= pool) break;
  }
  return sum;
}

export interface Drawn {
  readonly own: readonly Door[];
  readonly borrowed: readonly Door[];
  /** All the doors its act's runs gave it, and whether the act's pool has it. */
  readonly met: number;
  readonly pooled: boolean;
}

/** Up to `n` doors to fight an act's encounter from: its own, then others of
 *  its act and kind. */
export function doorsOf(doors: readonly Door[], act: number, id: string, n: number): Drawn {
  const { kind } = ENCOUNTERS.find((e) => e.id === id)!;
  const entry = SECTORS[act - 1]!.encounters[kind].find((e) => e.encounterId === id);
  const mine = doors.filter((d) => d.act === act);
  const met = mine.filter((d) => d.encounter === id);
  const own = met.slice(0, n);
  const borrowed =
    entry !== undefined && kind !== 'boss'
      ? mine
          .filter(
            (d) =>
              d.openedBy === 'node' &&
              d.kind === kind &&
              d.encounter !== id &&
              d.hop >= (entry.minHop ?? 1),
          )
          .slice(0, n - own.length)
      : [];
  return { own, borrowed, met: met.length, pooled: entry !== undefined };
}

/** The measurements that fight an encounter from those doors by one bot, its
 *  own first. */
export const fightsOf = (
  { own, borrowed }: Pick<Drawn, 'own' | 'borrowed'>,
  id: string,
  bot: FightOptions['bot'],
  patch: readonly Patch[] = [],
): { options: FightOptions; doors: readonly Door[]; patch: readonly Patch[] }[] => [
  { options: { bot }, doors: own, patch },
  { options: { bot, encounter: id }, doors: borrowed, patch },
];

/** An encounter fought from the same doors under each patch: one side a
 *  patch, every side in the doors' order. */
export async function fightsUnder(
  { info }: Supply,
  drawn: Pick<Drawn, 'own' | 'borrowed'>,
  id: string,
  patches: readonly (readonly Patch[])[],
  bot: FightOptions['bot'],
  options: MeasureOptions,
): Promise<Fight[][]> {
  const answers = await measureAll(
    patches.flatMap((patch) =>
      fightsOf(drawn, id, bot, patch).map((fights) => ({ supply: info, ...fights })),
    ),
    options,
  );
  return patches.map((_, i) =>
    [drawn.own, drawn.borrowed].flatMap((side, k) =>
      side.map((d) => answers[2 * i + k]!.get(d.id)!),
    ),
  );
}

export async function readLevels(
  { info, doors }: Supply,
  n: number,
  options: MeasureOptions,
): Promise<{ levels: Level[]; averages: ActAverage[] }> {
  const plans = [1, 2, 3].flatMap((act) =>
    ENCOUNTERS.map((e) => ({ act, encounter: e, ...doorsOf(doors, act, e.id, n) })).filter(
      (p) => p.pooled || p.met > 0,
    ),
  );
  const bots: FightOptions['bot'][] = ['search', 'plain'];
  const answers = await measureAll(
    plans.flatMap((p) =>
      bots.flatMap((bot) =>
        fightsOf(p, p.encounter.id, bot).map((fights) => ({ supply: info, ...fights })),
      ),
    ),
    options,
  );
  const levels = plans.map((p, i): Level => {
    const [searchOwn, searchBorrowed, plainOwn, plainBorrowed] = answers.slice(
      i * 4,
      i * 4 + 4,
    ) as Map<string, Fight>[];
    const fights = [
      ...p.own.map((door) => ({
        door,
        search: searchOwn!.get(door.id)!,
        plain: plainOwn!.get(door.id)!,
      })),
      ...p.borrowed.map((door) => ({
        door,
        search: searchBorrowed!.get(door.id)!,
        plain: plainBorrowed!.get(door.id)!,
      })),
    ];
    const search = meanOf(fights.map((f) => charged(f.search)));
    const band = bandOf(p.act, p.encounter.kind);
    return {
      act: p.act,
      encounter: p.encounter.id,
      name: p.encounter.name,
      kind: p.encounter.kind,
      pooled: p.pooled,
      met: p.met,
      own: p.own.length,
      fromEvents: p.own.filter((d) => d.openedBy !== 'node').length,
      borrowed: p.borrowed.length,
      search,
      asPaid: meanOf(fights.map((f) => paid(f.search, f.door.pool))),
      plain: meanOf(fights.map((f) => charged(f.plain))),
      saved: meanOf(fights.map((f) => charged(f.plain) - charged(f.search))),
      turns: meanOf(fights.filter((f) => f.search.won).map((f) => f.search.charges.length)),
      band,
      verdict: verdictOf(search, band),
    };
  });
  const averages = [1, 2, 3].flatMap((act) =>
    KINDS.map((kind): ActAverage => {
      const these = levels.filter((l) => l.act === act && l.kind === kind && l.met > 0);
      return {
        act,
        kind,
        full: mixed(these, (l) => l.search),
        asPaid: mixed(these, (l) => l.asPaid),
        plain: mixed(these, (l) => l.plain),
        turns: mixed(
          these.filter((l) => l.turns.n > 0),
          (l) => l.turns,
        ),
        aim: aimOf(act, kind),
      };
    }),
  );
  return { levels, averages };
}

/** The average fight of an act and kind: each encounter's mean, weighted by
 *  how often the act's runs met it, events' fights with the rest. */
function mixed(levels: readonly Level[], of: (level: Level) => Mean): Mean {
  const met = levels.reduce((sum, l) => sum + l.met, 0);
  // One fight has no spread to speak of, so it adds none.
  const se = Math.sqrt(levels.reduce((sum, l) => sum + ((l.met / met) * (of(l).se || 0)) ** 2, 0));
  const n = levels.reduce((sum, l) => sum + of(l).n, 0);
  return { n, mean: levels.reduce((sum, l) => sum + (l.met / met) * of(l).mean, 0), sd: NaN, se };
}

export const f1 = (value: number): string => (Number.isNaN(value) ? '–' : value.toFixed(1));

/** The reading as text, for the terminal. */
export function levelsText({
  levels,
  averages,
}: {
  levels: readonly Level[];
  averages: readonly ActAverage[];
}): string {
  const pm = (m: Mean): string => `${f1(m.mean)} ± ${f1(m.se)}`.padStart(11);
  return [
    'act kind    whole fight   as paid       aim   plain bot      turns',
    ...averages.map(
      (a) =>
        `${a.act}   ${a.kind.padEnd(7)}${pm(a.full)}${pm(a.asPaid)}${f1(a.aim).padStart(8)}${pm(a.plain)}${pm(a.turns)}`,
    ),
    '',
    'act kind   encounter                 whole fight    as paid   plain bot      saved      turns       band  verdict       fights',
    ...levels.map(
      (l) =>
        `${l.act}   ${l.kind.padEnd(6)} ${(l.encounter + (l.pooled ? '' : ' *')).padEnd(26)}${pm(l.search)}${pm(l.asPaid)}${pm(l.plain)}${pm(l.saved)}${pm(l.turns)}` +
        `${`${l.band[0]}-${l.band[1]}`.padStart(11)}  ${l.verdict.padEnd(12)}  ${l.own} own (${l.fromEvents} ev) + ${l.borrowed}, met ${l.met}`,
    ),
  ].join('\n');
}
