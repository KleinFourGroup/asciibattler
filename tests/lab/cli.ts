/**
 * THE FIGHT LAB: `npm run lab -- <command>`.
 *
 *   supply [--name=now] [--from=1] [--count=440] [--of=<file> --under=<name>]
 *       play whole runs with the plain bot and keep the save that opens each
 *       of their fights, under output/lab/supply/<name>/; under a setting of
 *       a file of them, where one is named
 *   check [--name=now] [--n=60]
 *       what every reading rests on, each with its failing control
 *   levels [--name=now] [--n=125]
 *       how hard every encounter is against the signed curve: the searching
 *       bot for the level, up to n fights an encounter
 *   units [--name=now] [--n=1000] [--bot=plain]
 *       what each draftable unit saves a fight, by act, over the average
 *       draftable and over none, from n fights an act
 *   items [--name=now] [--n=400] [--bot=plain]
 *       what each daemon and packet that acts in a fight saves one
 *   worths [--name=now]
 *       write both readings to tests/lab/worths.json, for the valued chooser
 *   play [--choosers=plain,regen,valued] [--from=1] [--count=660]
 *       whole runs by each chooser on the same seeds; "valued:draftBar=0.1"
 *       sets one of its dials, and "+" sets another
 *
 *   payoffs [--chooser=valued] [--from=1] [--count=440] [--n=200]
 *       what bits and the daemons that pay in bits or in offers save the
 *       rest of a run, from the start of each act, n runs an act
 *   events [--chooser=valued] [--from=1] [--count=440] [--n=150] [--runs=150]
 *       every way through every event: what it leaves on n saves of the
 *       event, and the rest of the run on so many of them
 *   worth [--name=now] [--chooser=valued] [--from=1] [--count=440]
 *       all of the above on one page, output/lab/worth.html
 *
 *   flags [--name=now]
 *       what those readings flag, by the signed bars
 *   ladders [--of=unit:telekinetic,encounter:cats@1] [--n=125] [--list=<file>]
 *       a few doses of each number of each flagged thing, on the same fights;
 *       --list writes the one each comes down to as a list for `list`
 *   cases [--name=now]
 *       five old settings the user called from play, and whether the lab
 *       calls them the same way
 *   readings --write=<file>
 *       what every encounter, unit and item reads, kept in a file
 *   moved --today=<file>
 *       in a copy of the game with other numbers: its flags that the game
 *       doesn't have, and everything whose reading has moved. `ladders` takes
 *       the same --today, for the way back from each of those flags
 *   list --of=<file> [--held=held] [--n=125] [--seeds=5001] [--runs=440]
 *       a list of changes (tests/lab/list.ts has its form) on one page: every
 *       row on a supply that no reading has used, and whole runs before and
 *       after the list from seeds nothing has played
 *
 *   settings --of=<file> [--part=fights,level,units,runs] [--only=<names>]
 *            [--name=now] [--n=600]
 *       a few versions of the game side by side (tests/lab/settings.ts has
 *       the file's form and the parts); n fights an act, or runs from each
 *       act's start
 *   average [--name=now]
 *       the average squad's level over each act, for config/enemy-levels.json
 *
 *   take --from=<output/lab of another machine>
 *       join its kept fights and runs to the ones here; the two must agree
 *       where both have one. `scripts/box-batch.sh fetch` runs it
 *   pace
 *       how fast this machine is: every process plays the same twelve runs
 *
 * `--jobs=N` everywhere; 11 processes by default on the PC.
 */

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { keep, movedText, type Kept } from './blind';
import type { BotName } from './bots';
import { casesText, readCases } from './cases';
import { runChecks } from './check';
import {
  headCommit,
  loadSupply,
  SUPPLY_ROOT,
  type Door,
  type SupplyInfo,
  type SupplyRun,
} from './doors';
import type { Flag } from './flags';
import {
  flagsOf,
  ladderText,
  listOf,
  readLadder,
  wayBack,
  type Ladder,
  type Readings,
} from './ladders';
import { listText, loadList, readList } from './list';
import { listPage } from './listPage';
import { levelsText, readLevels, type ActAverage } from './levels';
import { levelsPage } from './levelsPage';
import { paceText, readPace } from './pace';
import { DEFAULT_JOBS, doAll } from './pool';
import type { Stem } from './forks';
import { collectStems, payoffsText, readPayoffs } from './payoffs';
import { chooserOf, playAll, playText, type Chooser } from './play';
import {
  averageText,
  fightsText,
  levelText,
  loadSettings,
  readFights,
  readLevel,
  readRuns,
  readUnitsOver,
  runsText,
  settingOf,
  unitsOverText,
} from './settings';
import { take, takenText } from './take';
import { loadWorths, WORTHS } from './valued';
import { eventsText, readEvents, runScale } from './ways';
import { itemsText, readGranted, readItems, readUnits, unitsText, worthsOf } from './worth';
import { worthPage } from './worthPage';

const [command, ...rest] = process.argv.slice(2);
const arg = (name: string): string | undefined =>
  rest.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const number = (name: string, fallback: number): number => {
  const raw = arg(name);
  const value = raw === undefined ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < 1)
    throw new Error(`--${name} takes a whole number from 1, not '${raw}'`);
  return value;
};
const name = arg('name') ?? 'now';
const bot = (): BotName => {
  const value = arg('bot') ?? 'plain';
  if (value !== 'plain' && value !== 'search')
    throw new Error(`--bot is plain or search, not '${value}'`);
  return value;
};
const jobs = number('jobs', DEFAULT_JOBS);

const sha1 = (text: string): string => createHash('sha1').update(text).digest('hex');

/** A line now and then, for a reading of many minutes. */
let said = performance.now();
const onProgress = (done: number, of: number): void => {
  if (performance.now() - said < 60_000 && done < of) return;
  said = performance.now();
  console.log(`${done} of ${of} fights`);
};

async function supply(): Promise<void> {
  const [from, count, bot] = [number('from', 1), number('count', 440), 'plain' as BotName];
  const dir = join(SUPPLY_ROOT, name);
  const under = arg('under');
  const patch = under === undefined ? [] : settingOf(arg('of') ?? '', under).patch;
  // A supply is one batch on one version of the code: never added to.
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const began = performance.now();
  // Runs differ tenfold in length, so a task is a few of them.
  const PER_TASK = 12;
  const tasks = Array.from({ length: Math.ceil(count / PER_TASK) }, (_, k) =>
    Array.from(
      { length: Math.min(PER_TASK, count - k * PER_TASK) },
      (_unused, i) => from + k * PER_TASK + i,
    ),
  );
  const runs: SupplyRun[] = [];
  const digests: string[] = [];
  let doors = 0;
  await doAll(
    tasks.map((seeds) => ({ task: { kind: 'runs', seeds, bot }, patch })),
    jobs,
    (rows, index) => {
      const done = rows as ReadonlyArray<{ run: SupplyRun; doors: Door[] }>;
      runs.push(...done.map((r) => r.run));
      const mine = done.flatMap((r) => r.doors);
      doors += mine.length;
      const text = mine.map((d) => `${JSON.stringify(d)}\n`).join('');
      digests[index] = sha1(text);
      writeFileSync(join(dir, `${String(index).padStart(4, '0')}.jsonl`), text);
    },
  );
  const info: SupplyInfo = {
    name,
    id: sha1(digests.join()).slice(0, 12),
    made: new Date().toISOString(),
    commit: headCommit(),
    bot,
    from,
    count,
    runs: runs.sort((a, b) => a.seed - b.seed),
    ...(patch.length === 0 ? {} : { patch }),
  };
  writeFileSync(join(dir, 'supply.json'), JSON.stringify(info));
  const reached = [1, 2, 3].map((act) => runs.filter((r) => r.acts >= act).length);
  console.log(
    `supply '${name}': ${count} runs, ${runs.filter((r) => r.outcome === 'complete').length} won, ` +
      `${reached.join(', ')} reached acts 1 to 3; ${doors} fights kept; ${Math.round((performance.now() - began) / 1000)} s`,
  );
}

/** The saves the run readings start from: the runs of one chooser. */
async function stemsAsked(): Promise<{ stems: Stem[]; chooser: Chooser }> {
  const chooser = chooserOf(arg('chooser') ?? 'valued');
  const from = number('from', 1);
  const seeds = Array.from({ length: number('count', 440) }, (_, i) => from + i);
  const { runs, stems } = await collectStems(seeds, chooser, { jobs, onProgress });
  console.log(
    `${runs.length} runs, ${runs.filter((r) => r.won).length} won, ${stems.length} saves`,
  );
  return { stems, chooser };
}

/** Everything read of the game as it is, from what is kept where it is. */
async function readings(): Promise<Readings & { averages: ActAverage[] }> {
  const supplied = loadSupply(name);
  const options = { jobs, onProgress };
  const { levels, averages } = await readLevels(supplied, 125, options);
  const units = await readUnits(supplied, 400, 'plain', options);
  const items = await readItems(supplied, 400, 'plain', options);
  // A copy with other numbers takes what only whole runs show from the game.
  const today = arg('today');
  if (today !== undefined) {
    const { payoffs } = readKept(today);
    const chooser = chooserOf('valued');
    return {
      supply: supplied,
      levels,
      averages,
      units,
      items,
      payoffs,
      events: [],
      stems: [],
      chooser,
    };
  }
  const { stems, chooser } = await stemsAsked();
  const payoffs = await readPayoffs(stems, 200, chooser, options);
  const events = await readEvents(stems, payoffs, { n: 150, runs: 150 }, chooser, options);
  return { supply: supplied, levels, averages, units, items, payoffs, events, stems, chooser };
}

const readKept = (file: string): Kept => JSON.parse(readFileSync(file, 'utf8')) as Kept;

const nameOf = ({ kind, id, act }: Flag): string =>
  `${kind}:${id}${act === undefined ? '' : `@${act}`}`;

const BETWEEN: Readonly<Record<string, string>> = {
  valued: "the lab's own chooser, which drafts and buys by the units' and items' numbers here",
  plain: 'the plain bot of the fuzz harness',
};

if (command === 'supply') await supply();
else if (command === 'check')
  process.exitCode = (await runChecks(loadSupply(name), number('n', 60), jobs)) ? 0 : 1;
else if (command === 'levels') {
  const supplied = loadSupply(name);
  const n = number('n', 125);
  const reading = await readLevels(supplied, n, { jobs, onProgress });
  console.log(levelsText(reading));
  console.log(`page: ${levelsPage(supplied, reading, n)}`);
} else if (command === 'units')
  console.log(
    unitsText(await readUnits(loadSupply(name), number('n', 1000), bot(), { jobs, onProgress })),
  );
else if (command === 'items')
  console.log(
    itemsText(await readItems(loadSupply(name), number('n', 400), bot(), { jobs, onProgress })),
  );
else if (command === 'worths') {
  const supplied = loadSupply(name);
  const units = await readUnits(supplied, number('n', 400), 'plain', { jobs, onProgress });
  const items = await readItems(supplied, number('n', 400), 'plain', { jobs, onProgress });
  const granted = await readGranted(supplied, number('n', 400), 'plain', { jobs, onProgress });
  const worths = worthsOf(supplied, units, items, granted);
  writeFileSync(WORTHS, `${JSON.stringify(worths, null, 2)}\n`);
  console.log(WORTHS);
} else if (command === 'play') {
  const names = (arg('choosers') ?? 'plain,regen,valued').split(',');
  const [from, count] = [number('from', 1), number('count', 660)];
  const seeds = Array.from({ length: count }, (_, i) => from + i);
  const runs = await playAll(names.map(chooserOf), seeds, jobs);
  console.log(playText(names.map((called, i) => ({ name: called, runs: runs[i]! }))));
} else if (command === 'payoffs') {
  const { stems, chooser } = await stemsAsked();
  console.log(
    payoffsText(await readPayoffs(stems, number('n', 200), chooser, { jobs, onProgress })),
  );
} else if (command === 'events') {
  const { stems, chooser } = await stemsAsked();
  const options = { jobs, onProgress };
  const payoffs = await readPayoffs(stems, 200, chooser, options);
  const asked = { n: number('n', 150), runs: number('runs', 150) };
  console.log(eventsText(await readEvents(stems, payoffs, asked, chooser, options)));
} else if (command === 'flags') {
  for (const f of flagsOf(await readings())) console.log(`${nameOf(f).padEnd(30)}${f.says}`);
} else if (command === 'ladders') {
  const read = await readings();
  const asked = arg('of')?.split(',');
  const flags = flagsOf(read).filter((f) => asked?.includes(nameOf(f)) ?? true);
  if (asked !== undefined && flags.length !== asked.length)
    throw new Error(`not all of ${asked.join(', ')} are flagged`);
  const ladders: Ladder[] = [];
  for (const flag of flags) {
    const ladder = await readLadder(read, flag, number('n', 125), { jobs, onProgress });
    ladders.push(ladder);
    const best = wayBack(ladder);
    console.log(`${ladderText(ladder)}\n  way back: ${best?.dial}, ${best?.from} → ${best?.to}\n`);
  }
  const file = arg('list');
  if (file !== undefined)
    writeFileSync(file, `${JSON.stringify(listOf('Every way back', ladders), null, 1)}\n`);
} else if (command === 'readings') {
  const file = arg('write');
  if (file === undefined) throw new Error('readings takes --write=<file>');
  writeFileSync(file, JSON.stringify(keep(await readings())));
} else if (command === 'moved') {
  const file = arg('today');
  if (file === undefined) throw new Error('moved takes --today=<file>');
  console.log(movedText(readKept(file), keep(await readings())));
} else if (command === 'cases') {
  const read = await readings();
  const bosses = read.averages.find((a) => a.act === 1 && a.kind === 'boss')!.full;
  const known = { items: read.items, payoffs: read.payoffs, bosses };
  console.log(casesText(await readCases(read.supply, known, read.chooser, { jobs, onProgress })));
} else if (command === 'list') {
  const file = arg('of');
  if (file === undefined) throw new Error('list takes --of=<file>');
  const known = await readings();
  const held = loadSupply(arg('held') ?? 'held');
  const [from, count, n] = [number('seeds', 5001), number('runs', 440), number('n', 125)];
  const { info } = held;
  if (from < info.from + info.count && info.from < from + count)
    throw new Error("the whole runs' seeds are the supply's");
  const seeds = Array.from({ length: count }, (_, i) => from + i);
  const theirs = Array.from({ length: info.count }, (_, i) => info.from + i);
  const { stems } = await collectStems(theirs, known.chooser, { jobs, onProgress });
  const ground = { ...known, supply: held, stems };
  const read = await readList(loadList(file), ground, { n, seeds }, { jobs, onProgress });
  console.log(listText(read));
  console.log(listPage(`${basename(file, '.json')}.html`, read, ground, { n, seeds }));
} else if (command === 'average') {
  console.log(averageText(loadSupply(name).doors));
} else if (command === 'settings') {
  const only = arg('only')?.split(',');
  const settings = loadSettings(arg('of') ?? '').filter((s) => only?.includes(s.name) ?? true);
  const parts = (arg('part') ?? 'fights,level,units,runs').split(',');
  const options = { jobs, onProgress };
  const n = number('n', 600);
  for (const part of parts) {
    if (part === 'fights')
      console.log(fightsText(await readFights(settings, loadSupply(name), n, options)));
    else if (part === 'level')
      console.log(levelText(await readLevel(settings, loadSupply(name), n, options)));
    else if (part === 'units')
      console.log(unitsOverText(await readUnitsOver(settings, loadSupply(name), n, options)));
    else if (part === 'runs') {
      const [from, count] = [number('from', 1), number('count', 660)];
      const seeds = Array.from({ length: count }, (_, i) => from + i);
      const chooser = chooserOf(arg('chooser') ?? 'valued');
      console.log(runsText(await readRuns(settings, seeds, n, chooser, options)));
    } else throw new Error(`settings has no part '${part}'`);
  }
} else if (command === 'take') {
  const from = arg('from');
  if (from === undefined) throw new Error('take takes --from=<folder>');
  console.log(takenText(take(from)));
} else if (command === 'pace') {
  console.log(paceText(await readPace(jobs)));
} else if (command === 'worth') {
  const { supply: supplied, units, items, payoffs, events } = await readings();
  const worths = loadWorths();
  const between = BETWEEN[arg('chooser') ?? 'valued'] ?? arg('chooser')!;
  console.log(
    `page: ${worthPage(supplied, { units, items, payoffs, events, fights: worths.fights, scale: runScale(worths, payoffs), chooser: between })}`,
  );
} else {
  console.log(
    "npm run lab -- supply | check | levels | units | items | worths | play | payoffs | events | worth | flags | ladders | list | cases | readings | moved | settings | average | take | pace   (tests/lab/cli.ts's header has the flags)",
  );
  process.exitCode = 1;
}
