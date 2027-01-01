/**
 * A few versions of the game side by side, on the same fights and the same
 * runs: `npm run lab -- settings --of=<file>`, the file a list of settings
 * (`{ name, patch }`), the first the one the others are held against. Built
 * to ask what a level buys, so every part looks at a squad's lead: how far
 * its mean level stands over the average squad's at that place on the map.
 *
 * - *fights:* the fights as they came, by the searching bot and the plain
 *   one: what they cost by act and kind, by how far into the act, and by the
 *   squad's lead.
 * - *level:* the whole squad some levels up or down, against the same place.
 * - *units:* each draftable unit at a recruit's level and well over it.
 * - *runs:* whole runs, and the rest of a run with a rest's XP more.
 */

import { readFileSync } from 'node:fs';
import type { EncounterKind } from '../../src/config/encounters';
import { LEVELING } from '../../src/config/leveling';
import { avgTeamLevel } from '../../src/run/Recruitment';
import type { RunSnapshot } from '../../src/run/Run';
import type { BotName } from './bots';
import { aimOf } from './curve';
import { unpack, type Door, type Supply } from './doors';
import type { Change } from './fight';
import type { Stem } from './forks';
import { charged, KINDS } from './levels';
import { measureAll, type MeasureOptions } from './measure';
import type { Patch } from './patch';
import { collectStems, playForks } from './payoffs';
import type { Chooser, Played } from './play';
import { groupedMean, type Mean } from './stats';
import { ACTS, doorsByAct, RECRUIT_OVER, readUnits, type UnitWorth } from './worth';

export interface Setting {
  readonly name: string;
  readonly patch: readonly Patch[];
}
export const loadSettings = (path: string): Setting[] =>
  JSON.parse(readFileSync(path, 'utf8')) as Setting[];

/** The setting a command is asked to play under, by its name in the file. */
export function settingOf(path: string, name: string): Setting {
  const found = loadSettings(path).find((s) => s.name === name);
  if (found === undefined) throw new Error(`no setting '${name}' in ${path}`);
  return found;
}

// ---------------------------------------------------------------------------
// The average squad, by place
// ---------------------------------------------------------------------------

interface Squad {
  readonly mean: number;
  readonly highest: number;
}
export function squadOf(saved: Pick<Door, 'save'>): Squad {
  const { team } = JSON.parse(unpack(saved)) as RunSnapshot;
  return { mean: avgTeamLevel(team), highest: Math.max(...team.map((u) => u.level)) };
}

/** A straight line through points, by least squares. */
export function lineThrough(points: readonly (readonly [x: number, y: number])[]): {
  readonly at: (x: number) => number;
} {
  const n = points.length;
  const mx = points.reduce((sum, [x]) => sum + x, 0) / n;
  const my = points.reduce((sum, [, y]) => sum + y, 0) / n;
  const spread = points.reduce((sum, [x]) => sum + (x - mx) ** 2, 0);
  const slope =
    spread === 0 ? 0 : points.reduce((sum, [x, y]) => sum + (x - mx) * (y - my), 0) / spread;
  return { at: (x) => my + slope * (x - mx) };
}

/** Each act's line of the average squad's mean and highest level, over its
 *  hops from 1: what `config/enemy-levels.json` holds for the map. */
export function averageSquad(
  doors: readonly Door[],
  squads: ReadonlyMap<string, Squad>,
): { readonly mean: (hop: number) => number; readonly highest: (hop: number) => number }[] {
  return ACTS.map((act) => {
    const mine = doors.filter((d) => d.act === act);
    const line = (of: (squad: Squad) => number) =>
      lineThrough(mine.map((d) => [d.hop, of(squads.get(d.id)!)] as const)).at;
    return { mean: line((s) => s.mean), highest: line((s) => s.highest) };
  });
}

/** An act's boss stands on this hop, its root being 1. */
export const LAST_HOP = 11;

export function averageText(doors: readonly Door[]): string {
  const lines = averageSquad(doors, new Map(doors.map((d) => [d.id, squadOf(d)])));
  const r = (v: number): string => v.toFixed(1);
  return [
    "the average squad's level, a straight line over each act, first hop to boss",
    ...lines.map(
      ({ mean, highest }, a) =>
        `  act ${a + 1}   mean ${r(mean(1))} to ${r(mean(LAST_HOP))}   highest ${r(highest(1))} to ${r(highest(LAST_HOP))}`,
    ),
  ].join('\n');
}

// ---------------------------------------------------------------------------
// The fights as they came
// ---------------------------------------------------------------------------

/** How far into its act a fight stands. */
export const STAGES = ['hops 1 to 4', 'hops 5 to 7', 'hops 8 to 10', 'the boss'] as const;
const stageOf = (hop: number): number => (hop >= LAST_HOP ? 3 : hop >= 8 ? 2 : hop >= 5 ? 1 : 0);

/** One fight under one setting. */
interface Fought {
  readonly door: Door;
  readonly lead: number;
  /** The quarter of its act the squad's lead is in, the furthest behind 0. */
  readonly quarter: number;
  readonly search: number;
  readonly plain: number;
  readonly won: boolean;
  readonly turns: number;
}

export interface FightsRead {
  readonly setting: string;
  readonly fights: readonly Fought[];
}

/** Which of `parts` equal parts of `values` each one falls in. */
export function partsOf(values: readonly number[], parts: number): number[] {
  const order = values.map((v, i) => [v, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const out = new Array<number>(values.length);
  order.forEach(([, i], rank) => (out[i] = Math.floor((rank * parts) / values.length)));
  return out;
}

export async function readFights(
  settings: readonly Setting[],
  { info, doors }: Supply,
  n: number,
  options: MeasureOptions,
): Promise<FightsRead[]> {
  const squads = new Map(doors.map((d) => [d.id, squadOf(d)]));
  const average = averageSquad(doors, squads);
  const leadOf = (d: Door): number => squads.get(d.id)!.mean - average[d.act - 1]!.mean(d.hop);
  const sample = doorsByAct(doors, n);
  const all = ACTS.flatMap((act) => sample[act]);
  const quarters = ACTS.flatMap((act) => partsOf(sample[act].map(leadOf), 4));
  const bots: BotName[] = ['search', 'plain'];
  const answers = await measureAll(
    settings.flatMap(({ patch }) =>
      bots.map((bot) => ({ supply: info, patch, options: { bot }, doors: all })),
    ),
    options,
  );
  return settings.map(({ name }, s) => ({
    setting: name,
    fights: all.map((door, i): Fought => {
      const [search, plain] = [0, 1].map((b) => answers[2 * s + b]!.get(door.id)!);
      return {
        door,
        lead: leadOf(door),
        quarter: quarters[i]!,
        search: charged(search!),
        plain: charged(plain!),
        won: search!.won,
        turns: search!.charges.length,
      };
    }),
  }));
}

/** What `of` rises by for 1 more of `x`, inside cells that are alike, with
 *  the fights of one run counted together in its standard error. */
export function slopeWithin(
  rows: readonly {
    readonly cell: string;
    readonly group: number;
    readonly x: number;
    readonly y: number;
  }[],
): Mean {
  const cells = new Map<string, { n: number; x: number; y: number }>();
  for (const { cell, x, y } of rows) {
    const at = cells.get(cell) ?? { n: 0, x: 0, y: 0 };
    cells.set(cell, { n: at.n + 1, x: at.x + x, y: at.y + y });
  }
  const centred = rows.map(({ cell, group, x, y }) => {
    const at = cells.get(cell)!;
    return { group, x: x - at.x / at.n, y: y - at.y / at.n };
  });
  const spread = centred.reduce((sum, r) => sum + r.x * r.x, 0);
  const mean = centred.reduce((sum, r) => sum + r.x * r.y, 0) / spread;
  const scores = new Map<number, number>();
  for (const { group, x, y } of centred)
    scores.set(group, (scores.get(group) ?? 0) + x * (y - mean * x));
  const se = Math.sqrt([...scores.values()].reduce((sum, v) => sum + v * v, 0)) / spread;
  return { n: rows.length, mean, sd: NaN, se };
}

const averageOf = (fights: readonly Fought[], of: (f: Fought) => number): Mean =>
  groupedMean(fights.map((f) => ({ group: f.door.seed, value: of(f) })));
const both = ({ door }: Fought, act: number, kind: EncounterKind): boolean =>
  door.act === act && door.kind === kind;

const pm = ({ mean, se }: Mean, digits = 1): string =>
  `${mean.toFixed(digits)} ± ${se.toFixed(digits)}`.padStart(13);
const names = (settings: readonly { readonly setting: string }[], width = 13): string =>
  settings.map(({ setting }) => setting.slice(0, width - 1).padStart(width)).join('');

export function fightsText(reads: readonly FightsRead[]): string {
  const first = reads[0]!;
  const table = (
    title: string,
    rows: readonly { says: string; keep: (f: Fought) => boolean }[],
    of: (f: Fought) => number,
  ): string[] => [
    `${title.padEnd(26)}${names(reads)}   fights`,
    ...rows.map(({ says, keep }) => {
      const cells = reads.map((r) => pm(averageOf(r.fights.filter(keep), of))).join('');
      return `  ${says.padEnd(24)}${cells}   ${first.fights.filter(keep).length}`;
    }),
  ];
  const byKind = ACTS.flatMap((act) =>
    KINDS.map((kind) => ({
      says: `act ${act}, ${kind}, aim ${aimOf(act, kind)}`,
      keep: (f: Fought) => both(f, act, kind),
    })),
  );
  const byStage = ACTS.flatMap((act) =>
    STAGES.map((says, stage) => ({
      says: `act ${act}, ${says}`,
      keep: (f: Fought) => f.door.act === act && stageOf(f.door.hop) === stage,
    })),
  );
  const byQuarter = ACTS.flatMap((act) =>
    ['furthest behind', 'behind', 'ahead', 'furthest ahead'].map((says, quarter) => ({
      says: `act ${act}, ${says}`,
      keep: (f: Fought) => f.door.act === act && f.quarter === quarter,
    })),
  );
  const slope = (fights: readonly Fought[], of: (f: Fought) => number): Mean =>
    slopeWithin(
      fights.map((f) => ({
        cell: `${f.door.act} ${f.door.kind}`,
        group: f.door.seed,
        x: f.lead,
        y: of(f),
      })),
    );
  return [
    ...table('a fight costs, searching', byKind, (f) => f.search),
    ...table('the same, plain bot', byKind, (f) => f.plain),
    ...table('by the place, searching', byStage, (f) => f.search),
    ...table("by the squad's lead", byQuarter, (f) => f.search),
    `${'a level of lead goes with'.padEnd(26)}${names(reads)}`,
    ...(['search', 'plain'] as const).map(
      (bot) =>
        `  ${`the ${bot === 'search' ? 'searching' : 'plain'} bot`.padEnd(24)}${reads
          .map((r) =>
            pm(
              slope(r.fights, (f) => f[bot]),
              2,
            ),
          )
          .join('')}`,
    ),
  ].join('\n');
}

// ---------------------------------------------------------------------------
// The whole squad some levels up or down
// ---------------------------------------------------------------------------

const STEPS = [-2, -1, 1, 2, 4] as const;

export interface LevelRead {
  readonly setting: string;
  /** By the step in levels, then by act: morale a fight saved. */
  readonly saved: readonly { readonly step: number; readonly byAct: readonly Mean[] }[];
}

export async function readLevel(
  settings: readonly Setting[],
  { info, doors }: Supply,
  n: number,
  options: MeasureOptions,
): Promise<LevelRead[]> {
  const sample = doorsByAct(doors, n);
  const all = ACTS.flatMap((act) => sample[act]);
  const changes: (Change | undefined)[] = [undefined, ...STEPS.map((levels) => ({ levels }))];
  const answers = await measureAll(
    settings.flatMap(({ patch }) =>
      changes.map((change) => ({
        supply: info,
        patch,
        options: { bot: 'plain' as const, ...(change === undefined ? {} : { change }) },
        doors: all,
      })),
    ),
    options,
  );
  return settings.map(({ name }, s) => {
    const [base, ...stepped] = answers.slice(s * changes.length, (s + 1) * changes.length);
    return {
      setting: name,
      saved: STEPS.map((step, k) => ({
        step,
        byAct: ACTS.map((act) =>
          groupedMean(
            sample[act].map((d) => ({
              group: d.seed,
              value: base!.get(d.id)!.cost - stepped[k]!.get(d.id)!.cost,
            })),
          ),
        ),
      })),
    };
  });
}

export const levelText = (reads: readonly LevelRead[]): string =>
  reads
    .flatMap(({ setting, saved }) => [
      `the whole squad moved, ${setting}: morale a fight saves, by act`,
      ...saved.map(
        ({ step, byAct }) =>
          `  ${`${step > 0 ? '+' : ''}${step} levels`.padEnd(12)}${byAct.map((m) => pm(m, 2)).join('')}`,
      ),
    ])
    .join('\n');

// ---------------------------------------------------------------------------
// Each unit well over the squad's level
// ---------------------------------------------------------------------------

/** Levels over the squad's mean that the map's line gives a best unit. */
export const WELL_OVER = 5;

export interface UnitsRead {
  readonly setting: string;
  readonly recruit: readonly UnitWorth[];
  readonly over: readonly UnitWorth[];
}

export async function readUnitsOver(
  settings: readonly Setting[],
  supply: Supply,
  n: number,
  options: MeasureOptions,
): Promise<UnitsRead[]> {
  const out: UnitsRead[] = [];
  for (const { name, patch } of settings) {
    const at = (over: number): Promise<UnitWorth[]> =>
      readUnits(supply, n, 'plain', options, { patch, over });
    out.push({ setting: name, recruit: await at(RECRUIT_OVER), over: await at(WELL_OVER) });
  }
  return out;
}

export const unitsOverText = (reads: readonly UnitsRead[]): string =>
  reads
    .flatMap(({ setting, recruit, over }) => [
      `each unit over the average draftable, ${setting}: as a recruit, ${WELL_OVER} levels over the squad, and what it gains on the others`,
      ...over
        .map((high, i) => ({ high, low: recruit[i]! }))
        .map(({ high, low }) => ({
          high,
          low,
          gain: high.all.overAverage.mean - low.all.overAverage.mean,
          se: Math.hypot(high.all.overAverage.se, low.all.overAverage.se),
        }))
        .sort((a, b) => b.gain - a.gain)
        .map(
          ({ high, low, gain, se }) =>
            `  ${high.unit.padEnd(16)}${pm(low.all.overAverage, 2)}${pm(high.all.overAverage, 2)}${pm({ mean: gain, se, n: 0, sd: NaN }, 2)}` +
            `   by act, ${WELL_OVER} over:${high.overAverage.map((m) => pm(m, 2)).join('')}`,
        ),
    ])
    .join('\n');

// ---------------------------------------------------------------------------
// Whole runs, and a rest's XP
// ---------------------------------------------------------------------------

export interface RunsRead {
  readonly setting: string;
  readonly runs: readonly Played[];
  /** The squad's mean level as each act opens, by seed. */
  readonly levels: readonly ReadonlyMap<number, number>[];
  /** By act, what a rest's XP had as it opens saves the rest of the run. */
  readonly xp: readonly Mean[];
  /** By act, what the rest of a run pays from there, and its spread. */
  readonly rest: readonly Mean[];
}

export async function readRuns(
  settings: readonly Setting[],
  seeds: readonly number[],
  n: number,
  chooser: Chooser,
  options: MeasureOptions,
): Promise<RunsRead[]> {
  const out: RunsRead[] = [];
  // Every setting plays on from the first one's saves, so their rests of a
  // run compare.
  let starts: Stem[] | null = null;
  for (const { name, patch } of settings) {
    const { runs, stems } = await collectStems(seeds, chooser, options, patch);
    const opening = (act: number): Stem[] => stems.filter((s) => s.event === null && s.act === act);
    starts ??= ACTS.flatMap((act) => opening(act).slice(0, n));
    const change = { xp: LEVELING.restXp };
    const forks = [
      ...starts.map((stem) => ({ stem })),
      ...starts.map((stem) => ({ stem, change })),
    ];
    const paid = (await playForks(forks, chooser, true, options, patch)).map((f) => f!.paid);
    const by = (act: number, value: (i: number) => number): Mean =>
      groupedMean(
        starts!.flatMap((s, i) => (s.act === act ? [{ group: s.seed, value: value(i) }] : [])),
      );
    out.push({
      setting: name,
      runs,
      levels: ACTS.map(
        (act) => new Map(opening(act).map((s) => [s.seed, squadOf(s).mean] as const)),
      ),
      xp: ACTS.map((act) => by(act, (i) => paid[i]! - paid[i + starts!.length]!)),
      rest: ACTS.map((act) => by(act, (i) => paid[i]!)),
    });
  }
  return out;
}

export function runsText(reads: readonly RunsRead[]): string {
  const percent = (some: number, of: number): string =>
    (of === 0 ? '–' : `${((100 * some) / of).toFixed(0)} %`).padStart(13);
  const row = (says: string, cell: (r: RunsRead) => string): string =>
    `  ${says.padEnd(44)}${reads.map(cell).join('')}`;
  const spread = (values: readonly number[]): string => {
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const sd = Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1));
    return `${mean.toFixed(1)}, sd ${sd.toFixed(2)}`.padStart(13);
  };
  return [
    `${'whole runs'.padEnd(46)}${names(reads)}`,
    row('won', (r) => percent(r.runs.filter((p) => p.won).length, r.runs.length)),
    ...ACTS.map((act) =>
      row(`of those that reached act ${act}, cleared it`, ({ runs }) => {
        const at = runs.filter((p) => p.cleared >= act - 1);
        return percent(at.filter((p) => p.cleared >= act).length, at.length);
      }),
    ),
    ...ACTS.map((act) =>
      row(`the squad's level as act ${act} opens`, (r) => spread([...r.levels[act - 1]!.values()])),
    ),
    ...[2, 3].flatMap((act) =>
      ['the quarter furthest behind', 'the middle half', 'the quarter furthest ahead'].map(
        (says, part) =>
          row(`act ${act} cleared by ${says}`, ({ runs, levels }) => {
            const cleared = new Map(runs.map((p) => [p.seed, p.cleared >= act]));
            const at = [...levels[act - 1]!];
            const parts = partsOf(
              at.map(([, level]) => level),
              4,
            );
            const mine = at.filter((_, i) => [0, 1, 1, 2][parts[i]!] === part);
            return percent(mine.filter(([seed]) => cleared.get(seed)!).length, mine.length);
          }),
      ),
    ),
    ...ACTS.map((act) =>
      row(`morale the rest of a run pays from act ${act}`, (r) => pm(r.rest[act - 1]!)),
    ),
    ...ACTS.map((act) => row(`a rest's XP as act ${act} opens saves`, (r) => pm(r.xp[act - 1]!))),
  ].join('\n');
}
