/**
 * How hard every encounter is: `npm run lab -- levels`. Each is fought from
 * the doors of the runs that met it, by the searching bot for the level and
 * by the plain one beside it, and read against its band on the signed curve.
 *
 * An encounter its act's runs met too rarely borrows the doors of others of
 * its act and kind (`FightOptions.encounter`); a boss never does.
 */

import { BANDS, AIMS } from './curve';
import type { EncounterKind } from '../../src/config/encounters';
import { ENCOUNTERS } from '../../src/config/encounters';
import { SECTORS } from '../../src/config/sectors';
import type { Door, Supply } from './doors';
import type { Fight, FightOptions } from './fight';
import { measureAll, type MeasureOptions } from './measure';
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

export async function readLevels(
  { info, doors }: Supply,
  n: number,
  options: MeasureOptions,
): Promise<{ levels: Level[]; averages: ActAverage[] }> {
  const plans = SECTORS.slice(0, 3).flatMap((sector, s) => {
    const act = s + 1;
    const mine = doors.filter((d) => d.act === act);
    const met = new Map<string, Door[]>();
    for (const door of mine) met.set(door.encounter, [...(met.get(door.encounter) ?? []), door]);
    const pool = new Map(
      KINDS.flatMap((kind) => sector.encounters[kind].map((e) => [e.encounterId, e.minHop ?? 1])),
    );
    return ENCOUNTERS.filter((e) => pool.has(e.id) || met.has(e.id)).map((e) => {
      const own = (met.get(e.id) ?? []).slice(0, n);
      const borrowed =
        pool.has(e.id) && e.kind !== 'boss'
          ? mine
              .filter(
                (d) =>
                  d.openedBy === 'node' &&
                  d.kind === e.kind &&
                  d.encounter !== e.id &&
                  d.hop >= pool.get(e.id)!,
              )
              .slice(0, n - own.length)
          : [];
      return {
        act,
        encounter: e,
        pooled: pool.has(e.id),
        met: met.get(e.id)?.length ?? 0,
        own,
        borrowed,
      };
    });
  });
  const bots: FightOptions['bot'][] = ['search', 'plain'];
  const answers = await measureAll(
    plans.flatMap((p) =>
      bots.flatMap((bot) => [
        { supply: info, options: { bot }, doors: p.own },
        { supply: info, options: { bot, encounter: p.encounter.id }, doors: p.borrowed },
      ]),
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
    const band = BANDS[p.act - 1]![p.encounter.kind];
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
        aim: AIMS[act - 1]![kind],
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
    'act kind    whole fight   as paid       aim   plain bot',
    ...averages.map(
      (a) =>
        `${a.act}   ${a.kind.padEnd(7)}${pm(a.full)}${pm(a.asPaid)}${f1(a.aim).padStart(8)}${pm(a.plain)}`,
    ),
    '',
    'act kind   encounter                 whole fight    as paid   plain bot      saved       band  verdict       fights',
    ...levels.map(
      (l) =>
        `${l.act}   ${l.kind.padEnd(6)} ${(l.encounter + (l.pooled ? '' : ' *')).padEnd(26)}${pm(l.search)}${pm(l.asPaid)}${pm(l.plain)}${pm(l.saved)}` +
        `${`${l.band[0]}-${l.band[1]}`.padStart(11)}  ${l.verdict.padEnd(12)}  ${l.own} own (${l.fromEvents} ev) + ${l.borrowed}, met ${l.met}`,
    ),
  ].join('\n');
}
