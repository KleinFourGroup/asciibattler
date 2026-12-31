/**
 * `npm run lab -- check`: what every reading of the lab rests on, each
 * beside the control that must fail.
 *
 * - A door repeats its run: fought as saved, each fight charges what it
 *   charged in the run, turn by turn. Control: on other dice it doesn't.
 * - A measured fight repeats itself in another process, by either bot.
 * - A unit's changed stat shows, since the deck is rebuilt. Control: with the
 *   saved stats kept, no fight moves. The unit is one no wave and no camp
 *   fields, so nothing but the player's deck can show it.
 * - One thing more in the run's hands shows: the Leech Jar makes fights
 *   cheaper. Control: a daemon that pays in bits moves none.
 * - Rebuilding the deck doesn't move the level: the same growth, rolled again.
 */

import { readFileSync } from 'node:fs';
import type { RunSnapshot } from '../../src/run/Run';
import { unpack, type Door, type Supply } from './doors';
import type { Fight } from './fight';
import { measureAll } from './measure';
import type { Patch } from './patch';
import { pairedDifference, plusMinus } from './stats';

/** Player's units that no encounter, camp or summon fields, by the text of
 *  the three files that could. */
function deckOnlyUnits(): string[] {
  const read = (file: string): string => readFileSync(`config/${file}`, 'utf8');
  const fielded = read('encounters.json') + read('camps.json') + read('abilities.json');
  return Object.keys(JSON.parse(read('units.json')) as object).filter(
    (id) => !fielded.includes(`"${id}"`),
  );
}

const same = (a: Fight, b: Fight): boolean =>
  a.cost === b.cost && a.charges.join() === b.charges.join();

export async function runChecks(
  { info, doors }: Supply,
  n: number,
  jobs: number,
): Promise<boolean> {
  const units = deckOnlyUnits();
  const held = (door: Door): string | undefined =>
    (JSON.parse(unpack(door)) as RunSnapshot).team
      .map((u) => u.archetype)
      .find((id) => units.includes(id));
  const sample = doors.slice(0, n);
  const searches = doors.slice(0, Math.ceil(n / 3));
  const events = doors.filter((d) => d.openedBy.startsWith('event:')).slice(0, Math.ceil(n / 4));
  const asRun = [...new Set([...sample, ...events])];
  const byUnit = new Map<string, Door[]>();
  for (const door of doors.slice(0, n * 20)) {
    const id = held(door);
    if (id !== undefined) byUnit.set(id, [...(byUnit.get(id) ?? []), door]);
  }
  const [unit, holders] = [...byUnit].sort((a, b) => b[1].length - a[1].length)[0]!;
  const withUnit = holders.slice(0, n);
  const base = (
    JSON.parse(readFileSync('config/units.json', 'utf8')) as Record<
      string,
      { baseStats: { constitution: number } }
    >
  )[unit]!.baseStats.constitution;
  const tougher: Patch[] = [['units.json', [unit, 'baseStats', 'constitution'], base + 20]];

  const began = performance.now();
  const plain = { bot: 'plain' } as const;
  const search = { bot: 'search' } as const;
  const asks = {
    saved: { options: { ...plain, asSaved: true }, doors: asRun },
    dice: { options: { ...plain, asSaved: true, dice: 7 }, doors: asRun },
    first: { options: plain, doors: sample },
    again: { options: plain, doors: [...sample].reverse() },
    searched: { options: search, doors: searches },
    searchedAgain: { options: search, doors: [...searches].reverse() },
    unit: { options: plain, doors: withUnit },
    tougher: { options: plain, patch: tougher, doors: withUnit },
    keptUnit: { options: { ...plain, keepStats: true }, doors: withUnit },
    keptTougher: { options: { ...plain, keepStats: true }, patch: tougher, doors: withUnit },
    jar: { options: { ...plain, change: { daemon: 'leech-jar', owned: true } }, doors: sample },
    purse: { options: { ...plain, change: { daemon: 'dis-pater', owned: true } }, doors: sample },
    keptStats: { options: { ...plain, keepStats: true }, doors: sample },
  };
  const names = Object.keys(asks) as (keyof typeof asks)[];
  const answers = await measureAll(
    names.map((name) => ({ supply: info, ...asks[name] })),
    { jobs, afresh: true },
  );
  const got = Object.fromEntries(names.map((name, i) => [name, answers[i]!])) as Record<
    keyof typeof asks,
    Map<string, Fight>
  >;

  const asTheRun = (side: Map<string, Fight>): number =>
    asRun.filter((d) => side.get(d.id)!.charges.join() === d.charges.join()).length;
  const moved = (a: Map<string, Fight>, b: Map<string, Fight>): number =>
    [...a].filter(([id, f]) => !same(f, b.get(id)!)).length;
  const rebuilt = pairedDifference(got.keptStats, got.first);
  const ran = asTheRun(got.saved);
  const onDice = asTheRun(got.dice);
  const repeats = sample.length - moved(got.first, got.again);
  const searchRepeats = searches.length - moved(got.searched, got.searchedAgain);
  const shown = moved(got.unit, got.tougher);
  const hidden = moved(got.keptUnit, got.keptTougher);
  const helped = pairedDifference(got.first, got.jar);
  const paid = moved(got.first, got.purse);

  const rows: [boolean, string][] = [
    [
      ran === asRun.length,
      `a fight opened as saved repeats its run: ${ran} of ${asRun.length} (${events.length} an event's)`,
    ],
    [onDice < asRun.length / 2, `  control, on other dice: ${onDice} of ${asRun.length}`],
    [
      repeats === sample.length,
      `a measured fight repeats in another process: ${repeats} of ${sample.length}`,
    ],
    [
      searchRepeats === searches.length,
      `and with the searching bot: ${searchRepeats} of ${searches.length}`,
    ],
    [
      shown > withUnit.length / 4,
      `the ${unit} given 20 more constitution moves ${shown} of ${withUnit.length} fights with one in the deck`,
    ],
    [hidden === 0, `  control, the saved stats kept: ${hidden} of ${withUnit.length}`],
    [
      helped.mean < -3 * helped.se,
      `the Leech Jar owned moves a fight's cost by ${plusMinus(helped)} (down, by 3 SE)`,
    ],
    [paid === 0, `  control, a daemon that pays in bits moves ${paid} of ${sample.length}`],
    [
      Math.abs(rebuilt.mean) < 3 * rebuilt.se,
      `rebuilding the deck moves a fight's cost by ${plusMinus(rebuilt)} on average (nothing, within 3 SE)`,
    ],
  ];
  for (const [ok, text] of rows) console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`);
  console.log(`${Math.round((performance.now() - began) / 1000)} s`);
  return rows.every(([ok]) => ok);
}
