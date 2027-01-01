/**
 * Where the run is: the sector it walks and that sector's node map, the node
 * it stands on and the trail behind it, the boss ahead, and what the run's
 * script places on the hops. It enters each sector, the first at
 * construction and the next as a terminal is cleared, and builds the board
 * of any fight. `Run` makes one, at construction and on a load, and saves
 * it.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import type { RNG } from '../core/RNG';
import {
  generate as generateNodeMap,
  stampHopKind,
  stampRootKind,
  PRE_ROOT_NODE_ID,
  type NodeMap,
  type NodeKind,
} from './NodeMap';
import {
  addressOf,
  hopKind,
  placedEvents,
  scriptItem,
  scriptPort,
  scriptedEvent,
  type PortGood,
  type ScriptEntry,
  type ScriptItem,
} from './RunScript';
import { FORCE_PROCEDURAL, type RunConfig } from './RunConfig';
import { getSector, type SectorDef } from '../config/sectors';
import type { SectorMap } from '../config/sectorMap';
import { pickStartSector, pickNextSector, isSectorSink, remainingSectorHops } from './sectorWalk';
import type { Holdings } from './Holdings';
import { mapLevelsAt, type LevelPair } from '../config/enemyLevels';
import { TERRAIN } from '../config/terrain';
import { HEALTH } from '../config/health';
import { getEncounter } from '../config/encounters';
import { selectEncounter } from './encounters/selection';
import { getLayout, type Theme } from '../sim/layouts';
import { encounterKindOf, withoutFirstNode, type RunInputs } from './runInputs';
import type { RunPhase, ClearedSector, EncounterMap, RunSnapshot } from './RunSnapshot';
import type { Uses } from '../core/Uses';

/**
 * The procedural arena's side, uniform over `[TERRAIN.proceduralMinSize,
 * TERRAIN.proceduralMaxSize]`. One draw on every branch, a layout's that
 * ignores it included, so the stream's draw count does not depend on the
 * branch (gotcha #49).
 */
function rollProceduralSide(rng: RNG): number {
  return rng.int(TERRAIN.proceduralMinSize, TERRAIN.proceduralMaxSize);
}

function layoutDimensions(layoutId: string): { gridW: number; gridH: number } {
  const layout = getLayout(layoutId);
  if (!layout) {
    throw new Error(`RunMap.buildEncounterMap: unknown layoutId="${layoutId}"`);
  }
  return { gridW: layout.gridW, gridH: layout.gridH };
}

/** What the map needs from the run. `Run.mapHost` answers it. */
export interface RunMapHost {
  readonly bus: EventBus<GameEvents>;
  /** Written here: `sectorCleared` as the next sector is in place, `map` as
   *  its gate is left. */
  phase: RunPhase;
  /** The three streams a sector's entry draws on, each keyed by the sector's
   *  index. A fight's board draws on the stream its caller hands in. */
  streamRng(key: 'sector' | 'nodemap' | 'boss', sectorIndex: number): RNG;
  /** The pool, which the seam between two sectors heals to its floor. */
  readonly holdings: Uses<Holdings, 'playerHealth' | 'setPlayerHealth'>;
}

/** The map's half of a save. */
type SavedMap = Pick<
  RunSnapshot,
  | 'sectorIndex'
  | 'currentSectorId'
  | 'currentSectorNodeId'
  | 'nodeMap'
  | 'bossEncounterId'
  | 'bossEncounterMap'
  | 'currentNodeId'
  | 'visitedNodes'
  | 'clearedSector'
>;

export class RunMap {
  /** Sectors entered, 0 for the start (`RunSnapshot.sectorIndex`). */
  sectorIndex: number;
  /** The sector map the run walks: `RunConfig.sectorMap`, for tests, else
   *  the shipped `SECTOR_MAP`. */
  private sectorMap: SectorMap;
  /** The active sector, and the sector-map node it was chosen at; both
   *  change only when a sector's terminal is cleared (`advanceSector`). */
  currentSectorId: string;
  currentSectorNodeId: string;
  /** The active sector's node map, generated again at each sector. */
  nodeMap: NodeMap;
  /**
   * The sector's boss and its built battlefield (`RunSnapshot`), picked at
   * the sector's entry (`rollBossForSector`) and taken by the boss node's
   * `beginEncounter` in place of a draw, so the fight is the forewarned one.
   * Never null: every sector's terminal is a boss, and the selection
   * coverage guard holds a boss pool at every hop.
   */
  bossEncounterId: string;
  bossEncounterMap: EncounterMap;
  currentNodeId: number;
  /** Set in `advanceSector`, cleared at `dismissSectorCleared`; the
   *  `sector:cleared` payload is built from it (`ClearedSector`). */
  clearedSector: ClearedSector | null = null;
  /**
   * The nodes the player has left behind, which `MapScene` draws as the
   * trail. A node is added when the next is entered, the root among them;
   * the pre-root start never is.
   */
  readonly visitedNodes: Set<number>;
  /**
   * The run's script (`RunScript.ts`), the forcing dials among its entries,
   * checked at construction: what each act's hops are, which encounter, board
   * and event they hold. An item no entry sets is the sector's own draw.
   */
  private readonly script: readonly ScriptEntry[];
  /** The act the run starts in, from 1, where a bare numbered hop is. */
  private readonly startAct: number;
  /**
   * What the script will not do, one line each: the URL parse's drops, an
   * entry for an act the run never plays, and, from each act's entry, an
   * entry the act's map gives no place (`stampScript`). Not saved; a load
   * starts from its config's. Each line raised after construction is also
   * emitted as `script:warning`.
   */
  private scriptWarningLines: string[];
  /** Whether construction is over, so a new warning is emitted too. */
  private warningsLive = false;
  /**
   * The two run-shape dials; construction throws when both are set.
   * - `singleSectorRun` (`RunConfig.hopCount`) — the first sector's terminal
   *   is the run's, and the sector walk never advances: the bounded probe.
   * - `sectorHopsOverride` (`RunConfig.sectorHops`) — every sector's node
   *   map is exactly this many hops, while the sector walk still runs to a
   *   sink: a short full run.
   */
  private readonly singleSectorRun: boolean;
  private readonly sectorHopsOverride: number | undefined;
  /** The scatter dials, passed again at every sector advance
   *  (`sectorAdvanceConfig`, gotcha #121); `undefined` when none is set. */
  private readonly sectorScatterConfig: RunConfig | undefined;

  /**
   * A new run passes its config, which shapes the first sector's map; a load
   * passes its save, whose boss and cleared sector are checked against the
   * catalogs, an unknown id rejecting. The rest is `inputs`, the same for
   * both.
   */
  constructor(
    private readonly run: RunMapHost,
    inputs: RunInputs,
    start: { readonly config: RunConfig | undefined } | { readonly saved: SavedMap },
  ) {
    this.sectorMap = inputs.sectorMap;
    this.script = inputs.script;
    this.startAct = inputs.startAct;
    this.scriptWarningLines = [...inputs.scriptWarnings];
    this.singleSectorRun = inputs.singleSectorRun;
    this.sectorHopsOverride = inputs.sectorHopsOverride;
    this.sectorScatterConfig = inputs.sectorScatterConfig;
    if ('saved' in start) {
      const { saved } = start;
      this.sectorIndex = saved.sectorIndex;
      // Neither sector id is checked here, so a snapshot taken under a fixture
      // sector map and loaded without it stands on ids the shipped map does
      // not know; the game's own saves are all of `SECTOR_MAP`.
      this.currentSectorId = saved.currentSectorId;
      this.currentSectorNodeId = saved.currentSectorNodeId;
      this.nodeMap = saved.nodeMap;
      // The boss id is checked against the catalog and an unknown one
      // rejects: rolling again would contradict the warning the player has
      // seen. Its board restores as it is, its layout unchecked.
      if (getEncounter(saved.bossEncounterId) === undefined) {
        throw new Error(
          `Run.fromJSON: unknown boss encounter id '${saved.bossEncounterId}' (not in the catalog)`,
        );
      }
      this.bossEncounterId = saved.bossEncounterId;
      this.bossEncounterMap = saved.bossEncounterMap;
      this.currentNodeId = saved.currentNodeId;
      this.visitedNodes = new Set(saved.visitedNodes);
      // The cleared sector gives its title at the gate.
      if (saved.clearedSector !== null && getSector(saved.clearedSector.sectorId) === undefined) {
        throw new Error(
          `Run.fromJSON: cleared sector id '${saved.clearedSector.sectorId}' is not in the catalog`,
        );
      }
      this.clearedSector = saved.clearedSector === null ? null : { ...saved.clearedSector };
    } else {
      // The sector pick, the node map and the boss pick each draw on their
      // own sector-keyed stream, so a change to one's draws moves no other.
      // A starting act past the first walks the picks a full walk makes up to
      // it, each on its own index, and the run enters that sector at the index
      // a full walk has there, so the act is the one a full walk reaches.
      let first = pickStartSector(this.sectorMap, run.streamRng('sector', 0));
      for (let index = 1; index < this.startAct; index++) {
        first = pickNextSector(this.sectorMap, first.sectorNodeId, run.streamRng('sector', index));
      }
      this.sectorIndex = this.startAct - 1;
      this.currentSectorNodeId = first.sectorNodeId;
      this.currentSectorId = first.sectorId;
      // The first-node dial reaches the map through the script (`stampScript`),
      // so the generator takes the config without it.
      this.nodeMap = generateNodeMap(
        run.streamRng('nodemap', this.sectorIndex),
        withoutFirstNode(start.config),
        this.currentSectorLength(),
      );
      this.stampScript();
      // The sector's boss, picked now so it can be shown ahead.
      const bossRoll = this.rollBossForSector(run.streamRng('boss', this.sectorIndex));
      this.bossEncounterId = bossRoll.bossEncounterId;
      this.bossEncounterMap = bossRoll.bossEncounterMap;
      // The run begins at the pre-root position, with no node entered; the
      // root is the only frontier node, chosen like any other.
      this.currentNodeId = PRE_ROOT_NODE_ID;
      this.visitedNodes = new Set<number>();
    }
    // A warning from here on is emitted as it is raised; the ones before are
    // the caller's to read (`scriptWarnings`).
    this.warningsLive = true;
  }

  // ── where the run stands ──────────────────────────────────────────────────────

  /**
   * The current node's hop, for the battle HUD, the payloads, and the
   * encounter's and the event's picks. It throws before the first node is
   * entered (gotcha #110).
   */
  get currentHop(): number {
    return this.hopOf(this.currentNodeId);
  }

  /** The map's level where the run stands (`config/enemyLevels.ts`). */
  get mapLevels(): LevelPair {
    return mapLevelsAt(this.sectorIndex, this.currentHop, this.nodeMap.hops.length);
  }

  /**
   * The node entries still ahead of the run: the rest of the current
   * sector's map (each hop one entry, so before the root all L are ahead
   * and at hop h, L − 1 − h), read off the live map, so a `hopCount` dial's
   * shorter map counts as built; plus the shortest path left over the
   * sector graph, each sector at its length (`sectorHops` overrides every
   * one). Under `hopCount` the first sector's terminal ends the run, so
   * nothing is added. Derived, never saved, and safe before the root
   * (gotcha #110). The fuzz instruments record it with each decision and
   * divide a decision's margin by it, and a run-length rollout sizes its
   * hop bound from it.
   */
  get hopsRemaining(): number {
    const length = this.nodeMap.hops.length;
    const inSector =
      this.currentNodeId === PRE_ROOT_NODE_ID ? length : length - 1 - this.currentHop;
    if (this.singleSectorRun) return inSector;
    return (
      inSector +
      remainingSectorHops(this.sectorMap, this.currentSectorNodeId, (id) => {
        const sector = getSector(id);
        if (!sector) throw new Error(`RunMap.hopsRemaining: sector "${id}" not found`);
        return this.sectorHopsOverride ?? sector.length;
      })
    );
  }

  /** Whether the run stands on the sector's last node, the boss's. */
  get atTerminal(): boolean {
    return this.currentNodeId === this.nodeMap.terminalId;
  }

  /** Whether the active sector is the run's last: a sink of the sector graph,
   *  or under the `hopCount` dial the first. */
  get inLastSector(): boolean {
    return isSectorSink(this.sectorMap, this.currentSectorNodeId) || this.singleSectorRun;
  }

  /**
   * The active sector's definition. Throws on an id the catalog does not
   * hold: the sector map's loader checks the ids it names, but a load does
   * not check the saved one.
   */
  currentSector(): SectorDef {
    const sector = getSector(this.currentSectorId);
    if (!sector) throw new Error(`Run: active sector "${this.currentSectorId}" not found`);
    return sector;
  }

  /** The length the active sector's node map is generated at, at both
   *  sector entries: `sectorHops` when set, else the sector's `length`. A
   *  `hopCount` dial wins over both inside `NodeMap.generate`. */
  private currentSectorLength(): number {
    return this.sectorHopsOverride ?? this.currentSector().length;
  }

  /**
   * The active sector's title. Defined at the pre-root start too, where
   * `currentHop` throws, since a run always has a sector.
   */
  get currentSectorTitle(): string {
    return this.currentSector().title;
  }

  private hopOf(nodeId: number): number {
    const node = this.nodeMap.nodes.find((n) => n.id === nodeId);
    if (!node) throw new Error(`RunMap.hopOf: no node ${nodeId} in map`);
    return node.hop;
  }

  /** A node's kind, for the entry's dispatch, the encounter's pick and the
   *  promotion's return. */
  kindOf(nodeId: number): NodeKind {
    const node = this.nodeMap.nodes.find((n) => n.id === nodeId);
    if (!node) throw new Error(`RunMap.kindOf: no node ${nodeId} in map`);
    return node.kind;
  }

  isFrontier(nodeId: number): boolean {
    // Before the root the root alone is the frontier; after it, the current
    // node's outgoing edges (gotcha #110).
    if (this.currentNodeId === PRE_ROOT_NODE_ID) return nodeId === this.nodeMap.rootId;
    for (const e of this.nodeMap.edges) {
      if (e.from === this.currentNodeId && e.to === nodeId) return true;
    }
    return false;
  }

  /**
   * Stand on `nodeId`, the node left marked visited. A numbered hop's layout
   * is the board of the hop's fight; a rest or a port holds none, so a route
   * that takes the hop past its fight warns.
   */
  moveTo(nodeId: number): void {
    // The pre-root start is no node, so it is never marked (`visitedNodes`).
    if (this.currentNodeId !== PRE_ROOT_NODE_ID) {
      this.visitedNodes.add(this.currentNodeId);
    }
    this.currentNodeId = nodeId;
    const kind = this.kindOf(nodeId);
    if (kind !== 'rest' && kind !== 'port') return;
    const hop = this.currentHop + 1;
    const act = this.sectorIndex + 1;
    const layout = this.script.find(
      (e) => e.hop === hop && (e.act ?? this.startAct) === act && e.layout !== undefined,
    );
    if (layout !== undefined) {
      this.warnScript(
        `script: act ${act}, hop ${hop}: layout=${layout.layout} has no fight here (a ${kind})`,
      );
    }
  }

  // ── from one sector to the next ───────────────────────────────────────────────

  /**
   * Go on to the next sector after a terminal that is not a sink: raise the
   * pool to the seam's floor, pick the successor on the sector graph and a
   * sector there, build its map, roll its boss, and return to the pre-root
   * start, so its root is the next pick. The roster carries over; the deck
   * is built again at the next encounter, as at every one.
   *
   * It lands on the `sectorCleared` gate, not on `map`: the state swaps
   * first, so the screen shows a settled run, as at a defeat or a win, and
   * the gate holds until `dismissSectorCleared`. The cleared sector is
   * taken before the swap, since after it the run knows only the successor,
   * and kept in `clearedSector` for a resumed gate.
   */
  advanceSector(): void {
    const clearedSectorId = this.currentSectorId;
    // The seam's floor (`seamHealFloor` in `health.ts`), applied before the
    // emit so the payload has both sides: `poolBefore`, which the fuzz
    // harness records at each seam, and `poolAfter`, what the next sector
    // opens on.
    const poolBefore = this.run.holdings.playerHealth;
    this.run.holdings.setPlayerHealth(
      Math.max(this.run.holdings.playerHealth, HEALTH.seamHealFloor * HEALTH.playerHealthMax),
      'seam',
    );
    // The new sector takes the next index first: its `'sector'`,
    // `'nodemap'` and `'boss'` streams key on it, as the constructor's do on
    // index 0.
    this.sectorIndex++;
    const next = pickNextSector(
      this.sectorMap,
      this.currentSectorNodeId,
      this.run.streamRng('sector', this.sectorIndex),
    );
    this.currentSectorNodeId = next.sectorNodeId;
    this.currentSectorId = next.sectorId;
    this.nodeMap = generateNodeMap(
      this.run.streamRng('nodemap', this.sectorIndex),
      this.sectorScatterConfig,
      this.currentSectorLength(),
    );
    // The new map's kinds: the script's for this act, and the root's
    // `startingEvents` stamp where the script gives the root none. The
    // first-node dial is the starting act's, so it shapes only the first
    // sector's map, though its flag still sends a later root's event to the
    // regular pool (`enterEventNode`).
    this.stampScript();
    // The boss is the sector's, rolled again at each entry for its warning.
    const bossRoll = this.rollBossForSector(this.run.streamRng('boss', this.sectorIndex));
    this.bossEncounterId = bossRoll.bossEncounterId;
    this.bossEncounterMap = bossRoll.bossEncounterMap;
    // Back to the pre-root start, so the new root is picked like a first
    // encounter; the visited ids are the old map's, so they go.
    this.currentNodeId = PRE_ROOT_NODE_ID;
    this.visitedNodes.clear();
    this.run.phase = 'sectorCleared';
    this.clearedSector = { sectorId: clearedSectorId, poolBefore };
    this.run.bus.emit('sector:cleared', this.sectorClearedPayload());
  }

  /** The `sector:cleared` payload from the gate's saved facts. Nothing moves
   *  the pool while the gate holds (a packet fires only before a turn or at
   *  the map), so `poolAfter` is the live pool. */
  sectorClearedPayload(): GameEvents['sector:cleared'] {
    const cleared = this.clearedSector!;
    return {
      clearedSectorTitle: getSector(cleared.sectorId)!.title,
      nextSectorTitle: this.currentSectorTitle,
      poolBefore: cleared.poolBefore,
      poolAfter: this.run.holdings.playerHealth,
    };
  }

  /**
   * Release the sector-cleared gate to the new sector's map. The state
   * swapped in `advanceSector`; this only sets the phase, as `leavePort`
   * does, and `Game` swaps the scene on `map`. A no-op outside the gate
   * (`Command.ts`).
   */
  handleDismissSectorCleared(): void {
    if (this.run.phase !== 'sectorCleared') return;
    this.clearedSector = null;
    this.run.phase = 'map';
  }

  // ── the boss ahead, and a fight's board ───────────────────────────────────────

  /**
   * Pick the sector's boss and build its board at the sector's entry, so the
   * map can forewarn of both (`bossForewarning`). The pick is
   * `selectEncounter`'s, as a fight would make it, at the terminal hop
   * (`nodeMap.hops.length - 1`, which follows a `hopCount` dial where the
   * sector's `length` would not), and the board is `buildEncounterMap`'s,
   * the forced-layout dial included. `sectorRng` is the sector's `'boss'`
   * stream, which the two sector entries, the constructor and
   * `advanceSector`, pass. `forcedEncounterId` applies as at a fight: a
   * forced boss is taken, and one of another kind leaves the pool's draw.
   */
  private rollBossForSector(sectorRng: RNG): {
    bossEncounterId: string;
    bossEncounterMap: EncounterMap;
  } {
    const bossHop = this.nodeMap.hops.length - 1;
    const selection = selectEncounter(
      this.currentSector(),
      { hop: bossHop, nodeKind: 'boss' },
      sectorRng,
      getEncounter,
      this.scriptAt('encounter', bossHop),
    );
    return {
      bossEncounterId: selection.encounter.id,
      bossEncounterMap: this.buildEncounterMap(selection.layoutId, bossHop, sectorRng),
    };
  }

  /**
   * The sector's boss as the map forewarns of it: the boss's name and its
   * board's layout name, `null` for a procedural board, which the map labels
   * itself. Defined from the sector's entry, before any node is entered.
   * Read from the catalogs at each call: a boss id the catalog does not hold
   * throws, as in `beginEncounter`, while a layout id it does not hold shows
   * as the id here (the fight would throw building its terrain,
   * `generateTerrain`).
   */
  get bossForewarning(): { name: string; layoutName: string | null } {
    const boss = getEncounter(this.bossEncounterId);
    if (boss === undefined) {
      throw new Error(
        `RunMap.bossForewarning: pre-rolled boss "${this.bossEncounterId}" not in the catalog`,
      );
    }
    const layoutId = this.bossEncounterMap.layoutId;
    return {
      name: boss.name,
      layoutName: layoutId === null ? null : (getLayout(layoutId)?.name ?? layoutId),
    };
  }

  /**
   * Build the encounter's battlefield at `hop` for `selectedLayoutId`,
   * which `selectEncounter` picked from the sector's layout pool at the hop,
   * kept to the encounter's fit (`null` is procedural). The terrain seed and
   * the procedural side are drawn on every branch, a forced layout's
   * included (gotcha #49). A procedural board takes the script's theme at
   * the hop, else the sector's, and a hand-authored layout its own.
   */
  buildEncounterMap(selectedLayoutId: string | null, hop: number, mapRng: RNG): EncounterMap {
    const sector = this.currentSector();
    const terrainSeed = Math.floor(mapRng.next() * 0x1_0000_0000);
    // The script's layout, the `forcedLayoutId` dial's among them: none takes
    // the selection's, `FORCE_PROCEDURAL` a procedural board, and any other
    // id that layout.
    const forced = this.scriptAt('layout', hop);
    const layoutId =
      forced === undefined ? selectedLayoutId : forced === FORCE_PROCEDURAL ? null : forced;
    const proceduralSide = rollProceduralSide(mapRng);
    const { gridW, gridH } =
      layoutId === null
        ? { gridW: proceduralSide, gridH: proceduralSide }
        : layoutDimensions(layoutId);
    // `checkScript` refuses a theme outside `THEMES`, so the cast holds.
    const theme =
      layoutId === null
        ? ((this.scriptAt('theme', hop) as Theme | undefined) ?? sector.theme)
        : (getLayout(layoutId)?.theme ?? sector.theme);
    return { layoutId, gridW, gridH, terrainSeed, theme };
  }

  // ── the script ────────────────────────────────────────────────────────────────

  /**
   * The script's item at a hop of the active act (`RunScript.ts`), or
   * undefined for the sector's own draw. `hop` is the Run's, from 0 at the
   * root; the script counts acts and hops from 1, and the active act is the
   * count of sectors entered.
   */
  scriptAt(item: ScriptItem, hop: number): string | undefined {
    return scriptItem(this.script, item, this.sectorIndex + 1, hop + 1, this.startAct);
  }

  /** The stock the script gives the port at the current hop, or undefined
   *  for the port's own roll. */
  portScript(): readonly PortGood[] | undefined {
    return scriptPort(this.script, this.sectorIndex + 1, this.currentHop + 1, this.startAct);
  }

  /** What the script says of events at the current hop: the id a dial
   *  forces, whether a numbered hop scripts one, and every event the script
   *  places somewhere. */
  eventScript(): {
    readonly forcedId: string | undefined;
    readonly scripted: boolean;
    readonly placed: ReadonlySet<string>;
  } {
    return {
      forcedId: this.scriptAt('event', this.currentHop),
      scripted: scriptedEvent(
        this.script,
        this.sectorIndex + 1,
        this.currentHop + 1,
        this.startAct,
      ),
      placed: placedEvents(this.script),
    };
  }

  /**
   * Kind the active act's freshly drawn map, with no draw: each numbered
   * hop the script gives a kind (`hopKind`; the first-node dial's root among
   * them) has it stamped on every node, and a root it gives none takes the
   * sector's starting events' stamp. Both sector entries call it, the
   * constructor and `advanceSector`. Then the act's warnings: a kind on the
   * boss's hop, which keeps the boss, and a starred encounter or event this
   * map has no node for.
   */
  private stampScript(): void {
    const act = this.sectorIndex + 1;
    const last = this.nodeMap.hops.length;
    for (let hop = 1; hop <= last; hop++) {
      const kind = hopKind(this.script, act, hop, this.startAct, encounterKindOf);
      if (kind === undefined) {
        if (hop === 1) this.stampStartingEventRoot();
      } else if (hop === last) {
        this.warnScript(`script: act ${act}, hop ${hop}: the ${kind} is ignored on the boss's hop`);
      } else {
        this.nodeMap = stampHopKind(this.nodeMap, hop - 1, kind);
      }
    }
    for (const e of this.script) {
      if (e.hop !== 'all' || (e.act !== undefined && e.act !== act)) continue;
      const kinds = new Set(this.nodeMap.nodes.map((n) => n.kind));
      const fits = e.encounter === undefined ? undefined : encounterKindOf(e.encounter);
      const wants = fits === 'normal' ? 'battle' : fits;
      if (wants !== undefined && !kinds.has(wants)) {
        this.warnScript(
          `script: act ${act}: ${addressOf(e)}:encounter=${e.encounter} finds no ${wants} node`,
        );
      }
      if (e.event !== undefined && !kinds.has('event')) {
        this.warnScript(`script: act ${act}: ${addressOf(e)}:event=${e.event} finds no event node`);
      }
      if (e.port !== undefined && !kinds.has('port')) {
        this.warnScript(`script: act ${act}: ${addressOf(e)}:port= finds no port node`);
      }
    }
  }

  /**
   * Make the active sector's root an `event` node when the sector has
   * `startingEvents`, with no draw (`stampRootKind`). `stampScript` skips it
   * when the script kinds the root.
   */
  private stampStartingEventRoot(): void {
    if (this.currentSector().startingEvents.length > 0) {
      this.nodeMap = stampRootKind(this.nodeMap, 'event');
    }
  }

  /** A script warning: kept, and once construction is over emitted. */
  warnScript(text: string): void {
    this.scriptWarningLines.push(text);
    if (this.warningsLive) this.run.bus.emit('script:warning', { text });
  }

  /**
   * What the script will not do, one line each, from the URL parse's drops
   * on: `Game` prints them to the console after construction, and each one
   * raised later as its `script:warning`.
   */
  get scriptWarnings(): readonly string[] {
    return this.scriptWarningLines;
  }
}
