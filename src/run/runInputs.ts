/**
 * What a `RunConfig` asks for, checked and resolved once: the inputs a run
 * reads after construction (`RunInputs`), the same for a new run and a load.
 * An id no catalog holds, or a script that contradicts itself, throws here,
 * at the run's start. No state, and nothing drawn.
 */

import { ALL_ARCHETYPES } from '../sim/archetypes';
import {
  dialEntries,
  entryToString,
  scriptConflicts,
  type EncounterKindOf,
  type ScriptEntry,
} from './RunScript';
import { FORCE_PROCEDURAL, sectorAdvanceConfig, type RunConfig } from './RunConfig';
import { getSector } from '../config/sectors';
import { SECTOR_MAP, type SectorMap } from '../config/sectorMap';
import { sectorsAtAct } from './sectorWalk';
import { DECK } from '../config/deck';
import { resolveDifficultyMultipliers, type DifficultyMultipliers } from '../config/difficulty';
import { getEncounter } from '../config/encounters';
import { daemonById } from '../config/daemons';
import { packetById } from '../config/packets';
import { EVENTS, type EventDef } from '../config/events';
import { PRICES } from '../config/prices';
import { LAYOUT_IDS, THEMES } from '../sim/layouts';

/**
 * Check a `RunConfig.forcedLayoutId` against the layout library when the
 * inputs resolve, at construction and on a load, so a mistyped id throws at
 * the run's start rather than at its first battle. Absent passes (the
 * normal roll), and so does `FORCE_PROCEDURAL`, a procedural map every
 * battle.
 */
function checkForcedLayoutId(id: string | undefined): void {
  if (id === undefined || id === FORCE_PROCEDURAL) return;
  if (!LAYOUT_IDS.includes(id)) {
    throw new Error(`Run: unknown forcedLayoutId="${id}" (not in LAYOUT_IDS)`);
  }
}

/**
 * Check a `RunConfig.forcedEncounterId` against the encounter catalog when
 * the inputs resolve, so a mistyped id throws at the run's start rather
 * than inside a selection. Absent passes (the sector's pools). The fuzz
 * harness's `--encounter=<id>` and the URL dial set it, to fight one
 * encounter at every node of its kind.
 */
function checkForcedEncounterId(id: string | undefined): void {
  if (id === undefined) return;
  if (getEncounter(id) === undefined) {
    throw new Error(`Run: unknown forcedEncounterId="${id}" (not in the encounter catalog)`);
  }
}

/**
 * Check a `RunConfig.forcedEventId` against the run's event catalog when
 * the inputs resolve. The run's catalog, not the shipped one, so a test
 * with a bespoke `eventCatalog` can force its own events.
 */
function checkForcedEventId(id: string | undefined, catalog: readonly EventDef[]): void {
  if (id === undefined) return;
  if (!catalog.some((e) => e.id === id)) {
    throw new Error(`Run: unknown forcedEventId="${id}" (not in the event catalog)`);
  }
}

/**
 * A config for the node-map generator with `firstNodeKind` taken out, since
 * the first-node dial reaches the map through the script (`RunMap.stampScript`).
 */
export function withoutFirstNode(config: RunConfig | undefined): RunConfig | undefined {
  if (config?.firstNodeKind === undefined) return config;
  const { firstNodeKind: _stamped, ...rest } = config;
  return rest;
}

/** An encounter's kind from the catalog, as the script's rules ask it. */
export const encounterKindOf: EncounterKindOf = (id) => getEncounter(id)?.kind;

/**
 * The lengths an act can have, in hops: under `hopCount` the starting act's
 * alone, since the probe plays no other; otherwise `sectorHops`, or the own
 * length of each sector a walk can be in there (`sectorsAtAct`). Empty for an
 * act the run never plays.
 */
function actLengths(
  config: RunConfig | undefined,
  sectorMap: SectorMap,
  startAct: number,
  act: number,
): number[] {
  if (act < startAct) return [];
  if (config?.hopCount !== undefined) return act === startAct ? [config.hopCount] : [];
  const sectors = sectorsAtAct(sectorMap, act);
  return [...new Set(sectors.map((id) => config?.sectorHops ?? getSector(id)?.length ?? 0))];
}

/**
 * Check the script against the catalogs and the run's acts, as the forcing
 * dials are checked: an unknown id, a contradiction (`scriptConflicts`), a
 * numbered hop past every length its act can have, or a boss encounter away
 * from its act's last hop throws. An entry for an act the run never plays
 * only warns; the warnings come back.
 */
function checkScript(
  script: readonly ScriptEntry[],
  config: RunConfig | undefined,
  sectorMap: SectorMap,
  startAct: number,
  eventCatalog: readonly EventDef[],
): string[] {
  for (const e of script) {
    checkForcedLayoutId(e.layout);
    checkForcedEncounterId(e.encounter);
    checkForcedEventId(e.event, eventCatalog);
    if (e.theme !== undefined && !THEMES.includes(e.theme)) {
      throw new Error(`Run: unknown script theme="${e.theme}" (not in THEMES)`);
    }
    if (e.port !== undefined) checkPortGoods(e);
  }
  const problems = scriptConflicts(script, startAct, encounterKindOf);
  if (problems.length > 0)
    throw new Error(`Run: the script contradicts itself: ${problems.join('; ')}`);
  const warnings: string[] = [];
  for (const e of script) {
    if (e.hop === 'all' && e.act === undefined) continue;
    const act = e.act ?? startAct;
    const lengths = actLengths(config, sectorMap, startAct, act);
    if (lengths.length === 0) {
      warnings.push(`script: ${entryToString(e)} never applies: the run does not play act ${act}`);
      continue;
    }
    if (e.hop === 'all') continue;
    const longest = Math.max(...lengths);
    if (e.hop > longest) {
      throw new Error(
        `Run: script entry ${entryToString(e)} is past act ${act}'s end (${longest} hops)`,
      );
    }
    if (
      e.encounter !== undefined &&
      encounterKindOf(e.encounter) === 'boss' &&
      !lengths.includes(e.hop)
    ) {
      throw new Error(
        `Run: script entry ${entryToString(e)}: a boss encounter goes only on its act's last hop (${lengths.join(' or ')})`,
      );
    }
  }
  return warnings;
}

/**
 * Check a script's port stock as the URL parse does (`parsePortGoods`): each
 * good in its catalog, a unit's level at least 1, and no more goods of a
 * kind than the shipped slots (`PRICES.portStock`), else throw.
 */
function checkPortGoods(e: ScriptEntry): void {
  const slots = {
    unit: PRICES.portStock.units,
    packet: PRICES.portStock.packets,
    daemon: PRICES.portStock.daemons,
  };
  const count = { unit: 0, packet: 0, daemon: 0 };
  for (const good of e.port ?? []) {
    const known =
      good.kind === 'unit'
        ? (ALL_ARCHETYPES as readonly string[]).includes(good.archetype) &&
          (good.level === undefined || (Number.isInteger(good.level) && good.level >= 1))
        : good.kind === 'packet'
          ? packetById(good.id) !== undefined
          : daemonById(good.id) !== undefined;
    if (!known) throw new Error(`Run: script entry ${entryToString(e)}: no such ${good.kind} good`);
    if (++count[good.kind] > slots[good.kind]) {
      throw new Error(
        `Run: script entry ${entryToString(e)}: a port holds ${slots[good.kind]} goods of the ${good.kind} kind`,
      );
    }
  }
}

/** The config inputs a Run reads after construction. A snapshot does not
 *  carry them, so a load takes them from the config it is passed, which the
 *  run slot builds from the save's dials. */
export interface RunInputs {
  readonly sectorMap: SectorMap;
  readonly script: readonly ScriptEntry[];
  readonly startAct: number;
  readonly scriptWarnings: readonly string[];
  readonly eventCatalog: readonly EventDef[];
  readonly singleSectorRun: boolean;
  readonly sectorHopsOverride: number | undefined;
  readonly sectorScatterConfig: RunConfig | undefined;
  readonly rootStampedByDial: boolean;
  readonly passIsFinal: boolean;
  readonly drawAmountAdd: number;
  readonly difficultyMultipliers: DifficultyMultipliers;
}

/**
 * Resolve a RunConfig into the inputs the constructor and `fromJSON` both
 * assign, so a run loaded with its config reads what the live run read. No
 * config gives the shipped defaults. Draws nothing. Throws on a forced id
 * the catalogs do not hold, and on `hopCount` with `sectorHops`: one is a
 * single sector's probe, the other the whole sector walk on shortened
 * sectors, so together they contradict.
 */
export function resolveRunInputs(config: RunConfig | undefined): RunInputs {
  const eventCatalog = config?.eventCatalog ?? EVENTS;
  const sectorMap = config?.sectorMap ?? SECTOR_MAP;
  // The forcing dials are checked as they always were, then enter the script
  // as its cases, before its own entries. The starting act must be one a
  // walk of the map reaches.
  checkForcedLayoutId(config?.forcedLayoutId);
  checkForcedEncounterId(config?.forcedEncounterId);
  checkForcedEventId(config?.forcedEventId, eventCatalog);
  const startAct = config?.startAct ?? 1;
  if (
    !Number.isInteger(startAct) ||
    startAct < 1 ||
    sectorsAtAct(sectorMap, startAct).length === 0
  ) {
    throw new Error(`Run: startAct=${String(startAct)} is past the sector map's end`);
  }
  const script = [...dialEntries(config), ...(config?.script ?? [])];
  const unplayed = checkScript(script, config, sectorMap, startAct, eventCatalog);
  const inputs: RunInputs = {
    sectorMap,
    script,
    startAct,
    scriptWarnings: [...(config?.scriptWarnings ?? []), ...unplayed],
    eventCatalog,
    singleSectorRun: config?.hopCount !== undefined,
    sectorHopsOverride: config?.sectorHops,
    sectorScatterConfig: sectorAdvanceConfig(config),
    // The dial's own stamp, a root given the bare kind; a root holding a
    // named event opens it whatever pool it would draw from.
    rootStampedByDial: script.some(
      (e) => e.hop === 1 && (e.act ?? startAct) === startAct && e.kind === 'event',
    ),
    passIsFinal: config?.passIsFinal ?? DECK.grantQueue.passIsFinal,
    drawAmountAdd: config?.drawAmountAdd ?? 0,
    difficultyMultipliers: resolveDifficultyMultipliers({
      waveSize: config?.waveSizeMultiplier,
      levelBudget: config?.levelBudgetMultiplier,
      bits: config?.bitsMultiplier,
      enemyMorale: config?.enemyMoraleMultiplier,
    }),
  };
  if (config?.hopCount !== undefined && config.sectorHops !== undefined) {
    throw new Error(
      'Run: hopCount (single-sector probe) and sectorHops (shortened full walk) are mutually exclusive',
    );
  }
  return inputs;
}
