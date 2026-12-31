/**
 * A list of changes for the user to sign row by row: `npm run lab -- list
 * --of=<file>`. The rows are written by whoever ran the ladders; what each
 * does is read here, on fights and runs that no reading and no ladder has
 * used.
 *
 * - *The row's own reading* (reads.ts), before it, with it alone and with the
 *   whole list; an encounter's by the searching bot.
 * - *What else moves:* every other encounter by the plain bot, unless the
 *   numbers belong to the rows' own encounters. The same for each change put
 *   beside a row that could stand in its place.
 * - *Whole runs* before and after the whole list, on the same seeds.
 */

import { readFileSync } from 'node:fs';
import { DAEMONS } from '../../src/config/daemons';
import { ENCOUNTERS } from '../../src/config/encounters';
import { getEvent } from '../../src/config/events';
import { PACKETS } from '../../src/config/packets';
import { SECTORS } from '../../src/config/sectors';
import { nameForArchetype, type Archetype } from '../../src/sim/archetypes';
import { deepPatch } from './fight';
import { charged, doorsOf, fightsUnder } from './levels';
import { SHIPPED_MAX, type MeasureOptions } from './measure';
import type { Patch } from './patch';
import { paired, type Chooser, type Played } from './play';
import { DEFAULT_JOBS, doAll } from './pool';
import { readUnder, scaleOf, type Ground, type Of, type Read, type Scale } from './reads';
import { meanOf, type Mean } from './stats';
import { combined } from './under';

/** One way to do what a row is for. */
export interface Arm {
  /** The numbers changed, in words, today's first: "8 mages → 5". */
  readonly says: string;
  readonly patch: readonly Patch[];
}
export interface Row extends Arm {
  readonly of: Of;
  /** What the thing is like now, and why this change and not another. */
  readonly why: string;
  readonly instead?: readonly Arm[];
}
export interface ChangeList {
  readonly title: string;
  /** What the list is, for the head of its page. */
  readonly lead: string;
  readonly rows: readonly Row[];
}
export const loadList = (path: string): ChangeList =>
  JSON.parse(readFileSync(path, 'utf8')) as ChangeList;

export const nameOf = ({ kind, id }: Of): string =>
  kind === 'encounter'
    ? ENCOUNTERS.find((e) => e.id === id)!.name
    : kind === 'unit'
      ? nameForArchetype(id as Archetype)
      : kind === 'event'
        ? getEvent(id)!.name
        : [...DAEMONS, ...PACKETS].find((i) => i.id === id)!.name;

export interface ArmRead extends Read {
  /** The other encounters under this change by itself; none where its numbers
   *  belong to the rows' own. */
  readonly others?: readonly Other[];
}
export interface RowRead {
  readonly row: Row;
  readonly scale: Scale;
  readonly before: Read;
  readonly alone: Read;
  /** None on a list of one row. */
  readonly together?: Read;
  readonly instead: readonly ArmRead[];
  /** An encounter's fights, and how many were in another's place. */
  readonly fights?: { readonly own: number; readonly borrowed: number };
}
export interface Other {
  readonly act: number;
  readonly name: string;
  readonly before: Mean;
  readonly moved: Mean;
}
export interface ListRead {
  readonly list: ChangeList;
  readonly rows: readonly RowRead[];
  /** The other encounters, or `null` where no other can have moved. */
  readonly others: readonly Other[] | null;
  readonly runs: {
    readonly before: readonly Played[];
    readonly after: readonly Played[];
    /** Morale the same runs pay more over their length, in a pool too deep to
     *  run out. */
    readonly moved: Mean;
  };
}

/** The encounters a change belongs to, or `null` where it is anything else's. */
export function onlyEncounters(patches: readonly Patch[]): Set<string> | null {
  if (patches.some(([file]) => file !== 'encounters.json')) return null;
  return new Set(patches.map(([, path]) => String(path[0])));
}

/** What a change does to every encounter that isn't on the list, or `null`
 *  where it can't do anything to one. */
async function othersUnder(
  { supply }: Ground,
  { rows }: ChangeList,
  patch: readonly Patch[],
  n: number,
  options: MeasureOptions,
): Promise<Other[] | null> {
  const mine = onlyEncounters(patch);
  if (
    mine !== null &&
    [...mine].every((id) => rows.some((r) => r.of.kind === 'encounter' && r.of.id === id))
  )
    return null;
  const others: Other[] = [];
  for (const [s, { encounters }] of SECTORS.slice(0, 3).entries())
    for (const { id, name, kind } of ENCOUNTERS) {
      const act = s + 1;
      if (!encounters[kind].some((e) => e.encounterId === id)) continue;
      if (rows.some((r) => r.of.kind === 'encounter' && r.of.id === id && r.of.act === act))
        continue;
      const drawn = doorsOf(supply.doors, act, id, n);
      const sides = await fightsUnder(supply, drawn, id, [[], patch], 'plain', options);
      const [before, after] = sides.map((side) => side.map(charged));
      others.push({
        act,
        name,
        before: meanOf(before!),
        moved: meanOf(after!.map((c, i) => c - before![i]!)),
      });
    }
  return others;
}

async function wholeRuns(
  sides: readonly (readonly Patch[])[],
  seeds: readonly number[],
  chooser: Chooser,
  { jobs = DEFAULT_JOBS }: MeasureOptions,
): Promise<Played[][]> {
  const PER_TASK = 12;
  const works = sides.flatMap((patch, of) =>
    Array.from({ length: Math.ceil(seeds.length / PER_TASK) }, (_, k) => ({
      of,
      patch,
      task: {
        kind: 'play' as const,
        chooser,
        seeds: seeds.slice(k * PER_TASK, (k + 1) * PER_TASK),
      },
    })),
  );
  const played = sides.map((): Played[] => []);
  await doAll(works, jobs, (rows, index) => {
    played[works[index]!.of]!.push(...(rows as readonly Played[]));
  });
  return played.map((runs) => runs.sort((a, b) => a.seed - b.seed));
}

/** `ground` is fights and events that nothing before this read, and `seeds`
 *  runs that nothing played. `n` is fights an encounter; the rest are read on
 *  three times as many an act. */
export async function readList(
  list: ChangeList,
  ground: Ground,
  { n, seeds }: { n: number; seeds: readonly number[] },
  options: MeasureOptions,
): Promise<ListRead> {
  const whole = combined(list.rows.map((r) => r.patch));
  const several = list.rows.length > 1;
  const rows: RowRead[] = [];
  for (const row of list.rows) {
    const { of, instead = [] } = row;
    const patches = [row, ...instead].map((arm) => arm.patch);
    const encounter = of.kind === 'encounter';
    const how = { n: encounter ? n : 3 * n, bot: 'search' as const };
    const [before, alone, ...more] = await readUnder(
      ground,
      of,
      [...patches, ...(several ? [whole] : [])],
      how,
      options,
    );
    const drawn = encounter ? doorsOf(ground.supply.doors, of.act!, of.id, n) : null;
    const arms: ArmRead[] = [];
    for (const [i, arm] of instead.entries()) {
      const others = await othersUnder(ground, list, arm.patch, n, options);
      arms.push({ ...more[i]!, ...(others === null ? {} : { others }) });
    }
    rows.push({
      row,
      scale: scaleOf(of),
      before: before!,
      alone: alone!,
      ...(several ? { together: more.at(-1)! } : {}),
      instead: arms,
      ...(drawn === null
        ? {}
        : { fights: { own: drawn.own.length, borrowed: drawn.borrowed.length } }),
    });
  }
  const others = await othersUnder(ground, list, whole, n, options);
  const deep = deepPatch(SHIPPED_MAX);
  const sides = [[], whole, [deep], [deep, ...whole]];
  const [before, after, deepBefore, deepAfter] = await wholeRuns(
    sides,
    seeds,
    ground.chooser,
    options,
  );
  const moved = meanOf(deepAfter!.map((r, i) => r.paid - deepBefore![i]!.paid));
  return { list, rows, others, runs: { before: before!, after: after!, moved } };
}

const pm = (m: Mean): string => `${m.mean.toFixed(2)} ± ${m.se.toFixed(2)}`;
const wins = (runs: readonly Played[]): string =>
  `${((100 * runs.filter((r) => r.won).length) / runs.length).toFixed(1)} %`;

export function listText({ list, rows, others, runs }: ListRead): string {
  const line = (says: string, { reads, moved, shape }: Read): string =>
    `  ${says.padEnd(66)}${pm(reads).padStart(14)}  moved ${pm(moved).padStart(14)}` +
    (shape === undefined
      ? ''
      : `  ${shape.turns.toFixed(1)} turns, ${(100 * shape.free).toFixed(0)} % free, worst tenth ${shape.worst}+`);
  const [only, lost, p] = paired(runs.after, runs.before);
  return [
    list.title,
    ...rows.flatMap(({ row, scale, before, alone, together, instead }) => [
      `${row.of.kind} ${nameOf(row.of)}${row.of.act === undefined ? '' : `, act ${row.of.act}`}: ${scale.measures}, the aim ${scale.aim}, the band ${scale.band.join(' to ')}`,
      line('now', before),
      line(row.says, alone),
      ...instead.map((a, i) => line(`or ${row.instead![i]!.says}`, a)),
      ...(together === undefined ? [] : [line('with the whole list', together)]),
    ]),
    others === null
      ? 'no other encounter reads these numbers'
      : others
          .map((o) => `  act ${o.act} ${o.name}: ${pm(o.before)}, moved ${pm(o.moved)}`)
          .join('\n'),
    `whole runs, ${runs.before.length}: won ${wins(runs.before)} → ${wins(runs.after)}; won only after ${only}, only before ${lost}, p ${p.toFixed(3)}; a run's morale paid moved ${pm(runs.moved)}`,
  ].join('\n');
}
