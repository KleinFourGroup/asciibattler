/**
 * The run as it is saved, and the types it shares with the screens, the
 * battle and the bots: where it stands (`RunPhase`), a turn's battle
 * (`BattleEncounter`), a port's stock, the fallen. No state and no rules:
 * `Run.toJSON` writes a `RunSnapshot`, and `Run.fromJSON` checks and
 * restores one.
 */

import type { PromotionInfo } from '../core/events';
import type { UnitTemplate } from '../sim/Unit';
import type { NodeMap } from './NodeMap';
import type { TurnEndReason } from './chipRule';
import type { TurnGrants } from './daemon';
import type { BattleRule } from '../sim/battleRules';
import type { StatusEffect } from '../sim/statusEffects';
import type { EncounterKind } from '../config/encounters';
import type { WaveCursor } from './encounters/sequencer';
import type { EncounterRewardRef } from '../config/rewards';
import type { EventFlagValue } from '../config/events';
import type { RewardPortion } from './rewards';
import type { Theme } from '../sim/layouts';

/**
 * Where the run stands, saved with it. Every full-screen beat is a phase, so
 * `Game` routes on the phase and a save restores the screen (`resume`).
 * - `map` — choosing the next node from the frontier; a run and each new
 *   sector start here.
 * - `port` — docked at a port node, its stock rolled on entry; `leavePort`
 *   returns to `map`.
 * - `event` — an event node's page; an outcome returns to `map`, opens a
 *   fight (`battle`), or ends the run (`defeat`).
 * - `rest` — a rest node's gate; `chooseRestOption` applies the rest, then
 *   `promotion` if a unit leveled, else `map`.
 * - `turn-intro` — the pre-turn gate, entered only with `pauseAtTurnGates`;
 *   `advanceTurn` starts the battle. The headless loop goes straight to
 *   `battle`.
 * - `battle` — a turn being fought.
 * - `turn-outcome` — the post-turn gate, entered only with
 *   `pauseAtTurnGates`; `advanceTurn` runs the gate chain.
 * - `reward` — an offer from a turn that did not lose the run: its bits
 *   tally, a wiped camp's loot, a won encounter's loot.
 * - `promotion` — units leveled, at a turn's end or a rest.
 * - `recruit` — the offer after a won encounter that was not the sector's
 *   terminal; `chooseRecruit` or `passRecruit` returns to `map`.
 * - `sectorCleared` — a sector's terminal won with the sector map going on;
 *   the next sector is already in place, and `dismissSectorCleared` returns
 *   to its `map`.
 * - `defeat`, `complete` — the run's ends.
 *
 * After a turn the gate chain is reward, then promotion, then the next turn
 * or the encounter's end (`AfterFight.continueFromTurnGate`), on the gated and
 * the headless path alike.
 */
export type RunPhase =
  | 'map'
  | 'port'
  | 'event'
  | 'rest'
  | 'turn-intro'
  | 'battle'
  | 'turn-outcome'
  | 'reward'
  | 'promotion'
  | 'recruit'
  | 'sectorCleared'
  | 'defeat'
  | 'complete';

/**
 * A port's stock: rolled once on docking (`rollPortStock`), saved while
 * docked so a save keeps it, and dropped on `leavePort`, since a port is
 * never re-entered. A slot is marked `sold` rather than spliced out, so the
 * buy commands' indices stay put and the port screen shows the slot sold.
 *
 * A unit slot holds the whole rolled template, as a recruit offer does, at a
 * jittered price; a packet or daemon slot holds a catalog id at the price
 * book's price.
 */
export interface PortUnitSlot {
  readonly template: UnitTemplate;
  readonly price: number;
  sold: boolean;
}

export interface PortPacketSlot {
  readonly packetId: string;
  readonly price: number;
  sold: boolean;
}

export interface PortDaemonSlot {
  readonly daemonId: string;
  readonly price: number;
  sold: boolean;
}

export interface PortStock {
  readonly units: PortUnitSlot[];
  readonly packets: PortPacketSlot[];
  readonly daemons: PortDaemonSlot[];
}

export interface BattleEncounter {
  readonly worldSeed: number;
  /**
   * The board generator's seed (`generateTerrain`, `src/sim/terrainGen.ts`),
   * apart from `worldSeed` so the board's draws and the units' never shift
   * each other.
   */
  readonly terrainSeed: number;
  /** A hand-authored layout's id, which `generateTerrain` loads in place of
   *  a procedural board; `null` for a procedural one. */
  readonly layoutId: string | null;
  /**
   * The board's size: a procedural board is square, its side drawn in
   * `[TERRAIN.proceduralMinSize, TERRAIN.proceduralMaxSize]` off the
   * encounter's map stream; a layout gives its own `gridW` and `gridH`.
   */
  readonly gridW: number;
  readonly gridH: number;
  /**
   * The terrain palette, cosmetic only. A layout gives its own theme; a
   * procedural board takes the current sector's, so a sector reads as one
   * place.
   */
  readonly theme: Theme;
  readonly playerTeam: readonly UnitTemplate[];
  readonly enemyTeam: readonly UnitTemplate[];
  /**
   * The battle rules the World installs at construction: the owned daemons'
   * battle hooks (`battleRulesFor`), then the packets' injected rules, as
   * plain data (their meaning is in `src/sim/battleRules.ts`). Riding the
   * encounter, they reach every place that builds a World from one: the
   * battle scene, the fuzz harness, the replays. Optional so a test's
   * hand-built encounter can leave it out (none); `beginTurn` always sets it.
   */
  readonly battleRules?: readonly BattleRule[];
  /**
   * The authored encounter's kind. Battle setup reads it for the camp pull,
   * which a boss board goes without: the boss's wave defends the pool rather
   * than detour onto a camp (`spawnCamps`). Optional so a test's hand-built
   * encounter can leave it out (no boss); `beginTurn` always sets it.
   */
  readonly kind?: EncounterKind;
  /** The camps cleared on this encounter's earlier turns, by their number
   *  on the board, which battle setup leaves out (`spawnCamps`). Left out
   *  when there are none. */
  readonly clearedCamps?: readonly number[];
  /** The level the camps stand on in place of the hand's mean, where enemies
   *  follow the map (`config/enemyLevels.ts`). Left out where they follow the
   *  squad alone. */
  readonly campLevel?: number;
}

/**
 * The save format's version. A save at any other version is rejected, with
 * no migration: the store's run slot is stamped with this number and
 * refuses a save at another before `fromJSON` sees it
 * (`src/store/runSlot.ts`), and `fromJSON` refuses one too. A change to
 * `RunSnapshot`'s structure, a new member of a union it saves such as
 * `RunPhase` included, fails `npm test` until this number moves
 * (`tests/save-fingerprint.test.ts`, then `npm run save:fingerprint`).
 */
export const RUN_SCHEMA_VERSION = 54;

/**
 * One row of the fallen ledger: a combatant that fell, where and when.
 * `sector` and `node` name the encounter's instance, since an encounter id
 * can recur across sectors; `turn` is 1-based, the turn being fought when
 * the unit fell; `power` is what the casualty rule booked
 * (`unit:died.power`), so a side's rows over a battle sum to its
 * `battle:ended.fallenPower`.
 */
export interface FallenRecord {
  readonly sector: number;
  readonly node: number;
  readonly hop: number;
  readonly encounterId: string;
  readonly turn: number;
  readonly side: 'player' | 'enemy';
  readonly archetype: string;
  readonly level: number;
  readonly power: number;
  readonly tick: number;
}

/** The sector-cleared gate's two facts that the Run can't re-derive
 *  once the next sector has replaced the cleared one: which sector was
 *  cleared (by id; its title resolves from the catalog) and the pool before
 *  the seam's heal. */
export interface ClearedSector {
  readonly sectorId: string;
  readonly poolBefore: number;
}

/** The active encounter's last resolved turn, as `turn:resolved`
 *  reported it. Who fell in it is already in the fallen ledger. */
export interface LastTurn {
  readonly winner: 'player' | 'enemy' | 'draw';
  readonly reason: TurnEndReason;
}

/** One packet-injected battle rule and the packet it came from. The sim
 *  never sees the wrapper, since the battle compile strips it to the rule,
 *  but the run keeps the source so a rule's earnings can be credited (the
 *  bits tally's label). No shipped packet injects a run-duration rule
 *  (`src/config/packets.test.ts`); `venom` injects an encounter-duration
 *  one. */
export interface InjectedRule {
  rule: BattleRule;
  sourceId: string;
}

/**
 * An encounter's battlefield, built once for the whole encounter: in
 * `beginEncounter`, or for a boss at the sector's entry with the boss's
 * pick. One board an encounter, so the pre-turn redraw is chosen knowing
 * the field, and an encounter reads as one fight on one field; what changes
 * a turn is the enemy wave and the world seed. `gridW` and `gridH` are kept
 * because a procedural board's side can't be recovered from `layoutId:
 * null`.
 */
export interface EncounterMap {
  readonly layoutId: string | null;
  readonly gridW: number;
  readonly gridH: number;
  readonly terrainSeed: number;
  readonly theme: Theme;
}

export interface RunSnapshot {
  schemaVersion: typeof RUN_SCHEMA_VERSION;
  /** The run's randomness root. Every stream derives per occurrence as
   *  `deriveRng(streamRoot, key, ...stableIds)` (`src/core/rngStreams.ts`
   *  holds the keys), so no stream's state is saved: each occurrence
   *  finishes between saves and derives again from this root and the ids
   *  and counters below. A live run's is its seed as an unsigned integer; a
   *  rollout clone replaces it (`cloneRunForRollout`), so every occurrence
   *  after the clone differs and the rollout cannot see the real run's
   *  draws. */
  streamRoot: number;
  /** Sectors entered so far, 0 for the starting sector: the first stable id
   *  of every sector-scoped stream key. */
  sectorIndex: number;
  /** Pile shuffles so far, the `'deck'` stream's occurrence counter, since a
   *  shuffle has no node of its own: the encounter-start shuffle and a
   *  mid-encounter reshuffle of the discards both count. */
  deckShuffleIndex: number;
  /** Event occurrences resolved so far (a node's entry, or one choice), the
   *  `'event'` stream's occurrence counter, since a page can be visited
   *  again and has no id to key on. */
  eventStep: number;
  /** The docked port's stock, `null` when not docked; a save restores the
   *  stock, prices and sold flags. Its packet and daemon ids are checked
   *  against the catalogs on load, an unknown one rejected. */
  portStock: PortStock | null;
  /** The open event and page, `null` outside the `event` phase; a save
   *  restores the page. Both ids are checked on load against the catalog the
   *  load passes (`RunConfig.eventCatalog`, else the shipped one), an unknown
   *  one rejected. */
  activeEvent: { eventId: string; pageId: string } | null;
  /** The event flags, for the run's whole life: written by `setFlag` ops and
   *  by a page opening (its event's visited flag, `visitedFlagFor`), read by
   *  `flagSet` and `flagIs` conditions and the event pool's filter. A sector
   *  advance leaves them, so a chain of events can span sectors. */
  eventFlags: Record<string, EventFlagValue>;
  /** A start-encounter outcome's reward refs, which replace the fought
   *  encounter's own at its won turn; each ref's table is checked on load.
   *  `null` for none, and cleared when the encounter ends either way, so it
   *  applies only to the fight the event opened. */
  pendingRewardOverride: readonly EncounterRewardRef[] | null;
  /** The owned daemons by id, in the order gained, each resolved from the
   *  catalog on load; an unknown id rejects. A daemon built in memory for a
   *  test does not survive a save. Empty, the run holds no daemon, so no
   *  pre-turn grant comes from one. */
  daemonIds: string[];
  /** The run's character by id, resolved from the catalog on load; an
   *  unknown id rejects. Its pools and weights are read from the def, never
   *  saved. */
  characterId: string;
  /** The run's Escalation level, 0 (off) to `ESCALATION_MAX`
   *  (`config/escalation.ts`); a level off the ladder rejects on load. The
   *  difficulty multipliers are derived from it, never saved. It is saved,
   *  and not only among the run's dials, because a rollout clone loads the
   *  snapshot with no config. */
  escalation: number;
  /** The current turn's grant queue (`resolveTurnGrants`, with each entry's
   *  `used` and `passed`), saved so a save at the gate restores the same
   *  chance flips and the same cursor. */
  turnGrants: TurnGrants;
  /** The run's place on the sector map: the chosen sector, whose length,
   *  theme and pools drive the active node map, and the sector-map node it
   *  was chosen at, which the walk advances from when the sector's terminal
   *  is cleared. The `SectorMap` itself is not saved (`RunConfig.sectorMap`;
   *  a load falls back to the shipped map). */
  currentSectorId: string;
  currentSectorNodeId: string;
  nodeMap: NodeMap;
  /** The sector's boss, picked at the sector's entry so it can be shown
   *  ahead: the encounter by id, resolved on load (an unknown id rejects),
   *  and its built battlefield. Drawn on its own stream, keyed to the
   *  sector (`'boss'`); never null, since every sector's terminal is a boss. */
  bossEncounterId: string;
  bossEncounterMap: EncounterMap;
  team: UnitTemplate[];
  /** Each roster slot's deployment count, parallel to `team`. */
  deploymentCounts: number[];
  /** Each roster slot's encounter-scoped status effects, parallel to `team`:
   *  added by `addEncounterEffect` (an empower, a drained out-of-battle
   *  buff), put on the unit at each turn's deploy, and cleared at an
   *  encounter's start. */
  encounterEffects: StatusEffect[][];
  /** The encounter's card deck, as roster indices in three piles: `drawPile`
   *  is the shuffled draw stack, drawn from its end; `discardPile` collects
   *  fought hands; `hand` is this turn's cards. Rebuilt from the roster at
   *  each encounter's start. */
  drawPile: number[];
  discardPile: number[];
  hand: number[];
  /** The run's bits, an integer floored at 0, kept for the whole run. */
  bits: number;
  /** The cache: owned packet ids in the order gained, each checked against
   *  the catalog on load (an unknown id rejects). It may hold more than the
   *  derived `cacheSize`, when a daemon shrinks the cache under what it
   *  holds; the overflow is derived, never saved (`Run.cacheOverflow`). */
  cache: string[];
  /** Out-of-battle `applyBuff` fires (overclock), per roster slot like
   *  `encounterEffects`, held until the next encounter's start and moved
   *  into `encounterEffects` right after that store is cleared. */
  pendingEncounterEffects: StatusEffect[][];
  /** Packet-injected battle rules with their sources, in fire order.
   *  `encounter`-duration ones are dropped at the next encounter's start;
   *  `run`-duration ones last the run. Both join each turn's `battleRules`
   *  after the daemon rules. */
  injectedEncounterRules: InjectedRule[];
  injectedRunRules: InjectedRule[];
  /** The player's pool, kept for the whole run. */
  playerHealth: number;
  /** The active encounter's enemy pool, filled at each encounter's start. */
  enemyHealth: number;
  /** Turns resolved in the active encounter; the max-turns cap reads it. */
  turnIndex: number;
  /** As on `Run`: the active encounter's cleared camps. */
  clearedCamps: number[];
  /** The active encounter's catalog id, `null` outside an encounter;
   *  `fromJSON` resolves the encounter from it. */
  selectedEncounterId: string | null;
  /** The wave sequencer's cursor, `null` before the encounter's first wave;
   *  saved so a resumed encounter continues the same waves. */
  waveCursor: WaveCursor | null;
  /** The active encounter's battlefield, which every turn fights on; `null`
   *  outside an encounter. */
  encounterMap: EncounterMap | null;
  currentNodeId: number;
  phase: RunPhase;
  currentEncounter: BattleEncounter | null;
  /** The run's fallen ledger, in death order. */
  fallenLedger: FallenRecord[];
  currentOffer: UnitTemplate[] | null;
  visitedNodes: number[];
  /** The promotions waiting to be shown: set at the turn boundary or rest
   *  that leveled a unit, through the `reward` phase that may come first,
   *  until `dismissPromotion`. Saved so a resumed `promotion` shows the same
   *  deltas. */
  pendingPromotions: PromotionInfo[] | null;
  /** The reward offer not yet resolved, as `currentOffer` is for a recruit:
   *  built once at the turn boundary (the bits tally first at any turn that
   *  did not lose the run, then a wiped camp's loot, then a won encounter's
   *  roll), each accept or decline removing its portion. Saved so a resumed
   *  offer is the same offer. */
  pendingRewards: RewardPortion[] | null;
  /** Set only in the `sectorCleared` phase; the cleared sector's id is
   *  checked against the catalog on load. */
  clearedSector: ClearedSector | null;
  /** The active encounter's last resolved turn; `null` before its first
   *  turn resolves and outside an encounter. */
  lastTurn: LastTurn | null;
}
