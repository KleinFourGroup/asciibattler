/**
 * The numbers that can be turned on anything the lab flags, each with a few
 * doses: what `npm run lab -- ladders` tries. They are read off the game's
 * own files, so a new unit or encounter has its dials without a line here.
 *
 * A dose is a value the game's file could hold: whole bodies in a wave at a
 * full hand, whole points of a stat. The nearest dose to today's comes first.
 */

import { readFileSync } from 'node:fs';
import { DECK } from '../../src/config/deck';
import { UNIT_DEFS } from '../../src/config/units';
import type { Flag } from './flags';
import type { Patch } from './patch';

export interface Dial {
  readonly name: string;
  readonly now: number;
  readonly doses: readonly number[];
  readonly patch: (value: number) => Patch[];
  /** Set where the number is not the thing's own: what else uses it. */
  readonly shared?: string;
}

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Path = readonly (string | number)[];
const load = <T>(file: string): T => JSON.parse(readFileSync(`config/${file}`, 'utf8')) as T;
const round = (value: number, digits = 4): number => Number(value.toFixed(digits));

type Way = 'up' | 'down';

const TIMES: Readonly<Record<'up' | 'down', readonly number[]>> = {
  up: [1.15, 1.35, 1.6, 2],
  down: [0.85, 0.7, 0.55, 0.4],
};

interface Count {
  kind: 'hand' | 'fixed';
  factor?: number;
  value?: number;
}
interface WaveUnit {
  archetype: string;
  count: { kind: 'fixed' | 'weight'; value?: number; weight?: number };
  power?: number;
}
interface Spec {
  levelBudget: { kind: string; factor?: number; value?: number };
  count: Count;
  /** The most levels one body may take: over the roster's highest, or fixed. */
  levelCap?: { kind: 'roster'; delta: number } | { kind: 'fixed'; value: number };
  units: WaveUnit[];
}

/** Every wave of an encounter, and every weighted choice among waves. */
function wavesOf(waves: Json): { specs: { path: Path; spec: Spec }[]; picks: Path[] } {
  const specs: { path: Path; spec: Spec }[] = [];
  const picks: Path[] = [];
  const walk = (at: Json, path: Path): void => {
    if (Array.isArray(at)) at.forEach((v, i) => walk(v, [...path, i]));
    else if (at !== null && typeof at === 'object') {
      if ('levelBudget' in at) specs.push({ path, spec: at as unknown as Spec });
      if ('options' in at) picks.push([...path, 'options']);
      for (const [key, v] of Object.entries(at)) walk(v, [...path, key]);
    }
  };
  walk(waves, ['waves']);
  return { specs, picks };
}

function encounterDials(id: string, up: boolean): Dial[] {
  const entry = load<({ id: string; healthPool: number } & Record<string, Json>)[]>(
    'encounters.json',
  ).find((e) => e.id === id)!;
  const { specs, picks } = wavesOf(entry['waves']!);
  const way = up ? 'up' : 'down';
  const at = (path: Path, value: unknown): Patch => ['encounters.json', [id, ...path], value];
  const hand = DECK.handSize;
  const dials: Dial[] = [
    {
      name: "the enemy's morale",
      now: entry.healthPool,
      doses: TIMES[way].map((t) => Math.round(entry.healthPool * t)),
      patch: (value) => [at(['healthPool'], value)],
    },
  ];
  for (const { path, spec } of specs) {
    const kinds = spec.units.map((u) => u.archetype);
    const called = specs.length > 1 ? `in the ${kinds.join(' and ')} wave` : 'in a wave';
    const bodies = Math.round(
      spec.count.kind === 'hand' ? spec.count.factor! * hand : spec.count.value!,
    );
    const field = spec.levelBudget.factor === undefined ? 'value' : 'factor';
    const budget = spec.levelBudget[field]!;
    const levels = (times: number): Patch =>
      at([...path, 'levelBudget', field], round(budget * times));
    const least = Math.max(
      1,
      spec.units.reduce((sum, u) => sum + (u.count.kind === 'fixed' ? u.count.value! : 0), 0),
    );
    dials.push({
      name: `bodies ${called}, their levels held`,
      now: bodies,
      doses: [1, 2, 3, 4].map((k) => bodies + (up ? k : -k)).filter((k) => k >= least),
      patch: (value) => [
        spec.count.kind === 'hand'
          ? at([...path, 'count', 'factor'], round(value / hand))
          : at([...path, 'count', 'value'], value),
        levels(value / bodies),
      ],
    });
    // As the squad's own average level is counted: 1 is a wave at its level.
    const each = round((budget * (field === 'factor' ? hand : 1)) / bodies, 2);
    dials.push({
      name: `levels ${called}, against the squad's`,
      now: each,
      doses: TIMES[way].map((t) => round(each * t, 2)),
      patch: (value) => [levels(value / each)],
    });
    if (spec.levelCap?.kind === 'roster')
      dials.push({
        name: `the cap on levels ${called}, over the squad's highest`,
        now: spec.levelCap.delta,
        doses: [1, 2, 4, 6]
          .map((k) => (spec.levelCap as { delta: number }).delta + (up ? k : -k))
          .filter((v) => v >= 0),
        patch: (value) => [at([...path, 'levelCap', 'delta'], value)],
      });
    spec.units.forEach((unit, u) => {
      const mine = [...path, 'units', u];
      if (unit.count.kind === 'fixed' && spec.units.length > 1)
        dials.push({
          name: `how many of a wave's ${bodies} are ${unit.archetype}`,
          now: unit.count.value!,
          doses: [-1, 1, -2, 2].map((k) => unit.count.value! + k).filter((k) => k >= 0),
          patch: (value) => [at([...mine, 'count', 'value'], value)],
        });
      // One dial fewer than there are kinds: the last one's share is the rest.
      const weighed = spec.units.filter((o) => o.count.kind === 'weight');
      if (unit.count.kind === 'weight' && weighed.indexOf(unit) < weighed.length - 1)
        dials.push({
          name: `the ${unit.archetype}'s weight in the mix`,
          now: unit.count.weight!,
          doses: [0.5, 2, 0.25, 4].map((t) => round(unit.count.weight! * t)),
          patch: (value) => [at([...mine, 'count', 'weight'], value)],
        });
      if (unit.power !== undefined)
        dials.push({
          // Its fall takes its power off the enemy's morale, so more of it
          // ends the fight sooner.
          name: `the ${unit.archetype}'s power`,
          now: unit.power,
          doses: [1, 2].map((k) => unit.power! + (up ? -k : k)).filter((p) => p >= 1),
          patch: (value) => [at([...mine, 'power'], value)],
        });
    });
  }
  for (const path of picks) {
    const options = path.reduce<Json>(
      (value, key) => (value as Record<string | number, Json>)[key]!,
      entry as Json,
    ) as { weight: number; entry: Json }[];
    options.slice(0, -1).forEach((option, k) => {
      const { specs: inside } = wavesOf(option.entry);
      dials.push({
        name: `how often the ${inside.flatMap((s) => s.spec.units.map((u) => u.archetype)).join(' and ')} wave comes, against ${options.length - 1} other`,
        now: option.weight,
        doses: [0.5, 2, 0.25, 4].map((t) => round(option.weight * t)),
        patch: (value) => [at([...path, k, 'weight'], value)],
      });
    });
  }
  return dials;
}

/** Numbers of an ability that say how much it does. The rest of its fields
 *  are its shape: phases, priorities, the order of things. */
const ABILITY = new Set([
  'cooldownSeconds',
  'rangeCells',
  'minRangeCells',
  'radius',
  'might',
  'mightPerCell',
  'critBase',
  'cells',
  'fraction',
  'seconds',
]);
/** Less of these is more. */
const LESS_IS_MORE = new Set(['cooldownSeconds', 'minRangeCells', 'seconds']);

/** Every number under `at` that isn't zero, with its path. */
function numbersIn(at: Json, path: Path = []): { path: Path; value: number }[] {
  if (typeof at === 'number') return at === 0 ? [] : [{ path, value: at }];
  if (at === null || typeof at !== 'object') return [];
  return Object.entries(at).flatMap(([key, v]) =>
    numbersIn(v, [...path, Array.isArray(at) ? Number(key) : key]),
  );
}

/** Doses of a number the game's files give, by quarters of it: a quarter and a
 *  half, in whole steps where it counts something. */
function doses(
  value: number,
  way: Way,
  counts = Number.isInteger(value),
  quarters: readonly number[] = [1, 2],
): number[] {
  const step = counts ? Math.max(1, Math.round(Math.abs(value) / 4)) : Math.abs(value) / 4;
  return quarters
    .map((k) => round(value + (way === 'up' ? k : -k) * step, 3))
    .filter((v) => value < 0 || v > 0);
}

function unitDials(id: string, up: boolean): Dial[] {
  const raw =
    load<Record<string, { baseStats?: Record<string, number>; extends?: string }>>('units.json');
  const unit = UNIT_DEFS[id]!;
  const abilities = load<Record<string, Json>>('abilities.json');
  const like = (uses: (other: string) => boolean): { shared?: string } => {
    const others = Object.keys(UNIT_DEFS).filter((other) => other !== id && uses(other));
    return others.length === 0 ? {} : { shared: others.join(', ') };
  };
  const stats = Object.entries(unit.baseStats)
    // A stat at zero is one the unit doesn't use, except its defense.
    .filter(([stat, value]) => value !== 0 || stat === 'defense')
    .map(([stat, now]): Dial => {
      // A fallen unit costs its side its power, and that is all power does.
      const more = stat === 'power' ? !up : up;
      return {
        name: stat,
        now,
        doses: doses(now, more ? 'up' : 'down').filter((v) => stat !== 'power' || v >= 1),
        // A unit that extends another has only the stats that differ.
        patch: (value) => [
          ['units.json', [id, 'baseStats'], { ...raw[id]!.baseStats, [stat]: value }],
        ],
        ...like((other) => raw[other]!.extends === id),
      };
    });
  return [
    ...stats,
    ...unit.abilities.flatMap((ability) => {
      const def = abilities[ability] as unknown as {
        timeline: { phase: string }[];
        target: Record<string, Json>;
      };
      return numbersIn(def as unknown as Json)
        .filter(({ path }) => ABILITY.has(String(path.at(-1))))
        .filter(({ path }) => path.join(' ') !== 'target rangeCells')
        .map(({ path, value: now }): Dial => {
          const key = String(path.at(-1));
          const seconds = key === 'seconds' || key === 'cooldownSeconds';
          return {
            name: `${ability}: ${path[0] === 'timeline' ? `${def.timeline[Number(path[1])]!.phase} ` : ''}${key}`,
            now,
            doses: doses(
              now,
              up !== LESS_IS_MORE.has(key) ? 'up' : 'down',
              !seconds && key !== 'fraction' && Number.isInteger(now),
            ).filter((v) => key !== 'fraction' || v <= 1),
            patch: (value) => [
              ['abilities.json', [ability, ...path], value],
              // An ability that picks its own target says its reach twice.
              ...(path.join() === 'rangeCells' && 'rangeCells' in def.target
                ? [['abilities.json', [ability, 'target', 'rangeCells'], value] as Patch]
                : []),
            ],
            ...like((other) => UNIT_DEFS[other]!.abilities.some((a) => a === ability)),
          };
        });
    }),
  ];
}

/** An item's one number has all of the way to go. */
const FURTHER = [1, 2, 3];

/** What an item's effect does, and the status it puts on. Its price is a dial
 *  too, one that needs no fight (ladders.ts). */
function itemDials(id: string, up: boolean): Dial[] {
  const statuses = load<Record<string, Json>>('statuses.json');
  for (const [file, list] of [
    ['daemons.json', 'daemons'],
    ['packets.json', 'packets'],
  ] as const) {
    const entry = load<Record<string, ({ id: string } & Record<string, Json>)[]>>(file)[list]!.find(
      (e) => e.id === id,
    );
    if (entry === undefined) continue;
    const { name: _name, description: _description, ...effect } = entry;
    const status = /"statusId":"(\w+)"/.exec(JSON.stringify(effect))?.[1];
    const way = up ? 'up' : 'down';
    return [
      ...numbersIn(effect).map(({ path, value: now }): Dial => ({
        name: path
          .filter((k) => typeof k === 'string' && k !== 'effect' && k !== 'rules')
          .join(' '),
        now,
        doses: doses(now, way, Number.isInteger(now), FURTHER),
        patch: (value) => [[file, [list, id, ...path], value]],
      })),
      ...(status === undefined
        ? []
        : numbersIn(statuses[status]!)
            .filter(({ path }) => ['durationSeconds', 'might', 'add'].includes(String(path.at(-1))))
            .map(({ path, value: now }): Dial => ({
              name: `${status}: ${String(path.at(-1))}`,
              now,
              doses: doses(now, way, path.at(-1) !== 'durationSeconds', FURTHER),
              patch: (value) => [['statuses.json', [status, ...path], value]],
              shared: `all ${status}`,
            }))),
    ];
  }
  throw new Error(`no item '${id}'`);
}

/** What an event's choices give and take, in bits and in morale. */
function eventDials(id: string): Dial[] {
  const event = load<({ id: string } & Record<string, Json>)[]>('events.json').find(
    (e) => e.id === id,
  )! as { id: string } & Record<string, Json>;
  const at = (path: Path): Json =>
    path.reduce<Json>((value, key) => (value as Record<string | number, Json>)[key]!, event);
  return numbersIn(event['pages']!, ['pages'])
    .filter(({ path }) => path.at(-1) === 'amount' && path.at(-3) === 'effects')
    .map(({ path, value: now }) => {
      const { op } = at(path.slice(0, -1)) as { op: string };
      const choice = path.slice(0, 4);
      // A price is asked for before it is taken.
      const asks = op === 'spendBits' && 'condition' in (at(choice) as object);
      return {
        name: `${op}, page "${String(path[1])}", "${(at(choice) as { label: string }).label}"`,
        now,
        doses: [0.5, 1.5, 0.25, 2, 3].map((t) => Math.max(1, Math.round(now * t))),
        patch: (value: number): Patch[] => [
          ['events.json', [id, ...path], value],
          ...(asks
            ? [['events.json', [id, ...choice, 'condition', 'amount'], value] as Patch]
            : []),
        ],
      };
    });
}

/** Every dial of a flagged thing that has a dose to try. */
export function dialsOf(flag: Flag): Dial[] {
  const { kind, id, up = true } = flag;
  const all =
    kind === 'encounter'
      ? encounterDials(id, up)
      : kind === 'unit'
        ? unitDials(id, up)
        : kind === 'item'
          ? itemDials(id, up)
          : eventDials(id);
  return all
    .map((dial) => ({ ...dial, doses: [...new Set(dial.doses)].filter((v) => v !== dial.now) }))
    .filter((dial) => dial.doses.length > 0);
}
