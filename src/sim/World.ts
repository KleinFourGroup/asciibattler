import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { RNG } from '../core/RNG';
import type { GridCoord } from '../core/types';
import { GRID_SIZE, secondsToTicks } from '../config';
import type { Unit, Archetype, Behavior, Team, UnitTemplate } from './Unit';
import { phasesBeginningAt, type Action, type ActionPhase, type ActiveAction } from './Action';
import type { WorldCommand } from './Command';
import type { ObjectiveTeam, TeamObjective } from './objective';
import type { StatusDef } from './effects/statusSchema';
import { TriggerDispatcher } from './triggers';
import type { TriggerContextMap, TriggerHandler, TriggerName } from './triggers';
import { assertBattleRules, registerBattleRules, type BattleRule } from './battleRules';
import { createAction } from './actions/registry';
import { processChainHops, type PendingChainHop } from './effects/interpreter';
import { updateTarget, validNeutralObjectiveTarget } from './Targeting';
import { GROUND, claimantOf, isFree, unitAt, type Claim, type OccupancyPlane } from './occupancy';
import { affectsMatch } from './effects/targeting';
import { SIM } from '../config/sim';
import { TILE_DEFS, TileGrid } from './TileGrid';
import { SPAWN_ACTION_ID } from './actions/SpawnAction';
import { SWAP_ACTION_ID, isReservedSwapPartner, preFlipSwap } from './actions/SwapAction';
import { MOVE_ACTION_ID } from './actions/MoveAction';
import { FORCED_MOVE_ACTION_ID, ForcedMoveAction, forcedMovePhases } from './actions/ForcedMoveAction';
import type { SpawnRegion } from './layouts';
import { Ledger, type LedgerHost } from './world/Ledger';
import { Objectives, type ObjectivesHost } from './world/Objectives';
import { Claims, type ClaimsHost } from './world/Claims';
import { ActionRunner, type ActionsHost } from './world/ActionRunner';
import { Spawns, type SpawnsHost } from './world/Spawns';
import { Camps, type CampsHost, type CampInstance } from './world/Camps';
import { PressOn, type PressOnHost } from './world/PressOn';
import { Strikes, type StrikesHost } from './world/Strikes';
import { Statuses, type StatusesHost } from './world/Statuses';
import {
  WORLD_SCHEMA_VERSION,
  savedUnit,
  snapshotUnit,
  type WorldSnapshot,
} from './world/WorldSnapshot';

export type { WorldSnapshot } from './world/WorldSnapshot';
export type { CampInstance, CampPendingUnit } from './world/Camps';

/**
 * A battle: the grid, the units, the tick. Its RNG is the caller's, seeded
 * from the encounter, so the battle's rolls don't move the run's stream.
 *
 * Serializable whole through `toJSON()` and `World.fromJSON()`. The bus is
 * not in the snapshot: the caller passes one when it rehydrates, so a
 * replay or a headless harness can attach its own recorder.
 *
 * The grid is `gridW × gridH`; the constructor's default is a square of
 * `GRID_SIZE` for the tests and harnesses that don't care about its size.
 */
export class World {
  readonly gridW: number;
  readonly gridH: number;
  readonly rng: RNG;
  /**
   * The stream every roll in the battle but a camp's draws on: a damage
   * op's hit and crit, a battle rule's chance, a confused unit's target and
   * step. Forked from `rng` unless the constructor is given one, which no
   * shipped construction does, so it is seeded by the encounter's world seed
   * and stays apart from the spawn setup's stream (`setupRngFor`).
   */
  readonly combatRng: RNG;
  private readonly unitList: Unit[] = [];
  /** Read-only outside, so a unit enters only through `placeUnits`, which indexes it. */
  readonly units: readonly Unit[] = this.unitList;
  /**
   * The id → unit index over `units`, kept by `placeUnits` and
   * `removeUnit`, read by `findUnit`. Looked up by id and never iterated, so
   * its insertion order can't reach the sim.
   */
  private readonly unitsById: Map<number, Unit> = new Map();
  /**
   * The per-cell tile kinds. All floor when the constructor is given none,
   * the open arena tests use; battle setup fills it (`applyTerrain`).
   */
  readonly tileGrid: TileGrid;

  /**
   * The chain jumps waiting to fire on a later tick, queued by a chain with a
   * hop delay. `processChainHops`, run once a tick, fires the due ones and
   * reassigns the array to the rest, so it is not `readonly`.
   */
  pendingChainHops: PendingChainHop[] = [];

  /**
   * The daemons' battle rules, as plain data (`battleRules.ts` says how they
   * fire). Set once a battle by `installBattleRules`, which also registers
   * their trigger handlers: the data is serialized, and `fromJSON` registers
   * the handlers again from it.
   */
  private battleRules: readonly BattleRule[] = [];

  /** What the battle has earned and cost so far (`Ledger.ts`). */
  private readonly ledger: Ledger;
  /** What each team is ordered to do (`Objectives.ts`). */
  private readonly objectives: Objectives;
  /** The cells moving units are headed to (`Claims.ts`). */
  private readonly cellClaims: Claims;
  /** Its claims by cell, the same map: `occupancy.ts` reads it for every step
   *  a unit weighs. */
  readonly claims: ReadonlyMap<string, Claim>;
  /** What the units are doing (`ActionRunner.ts`). */
  private readonly actions: ActionRunner;
  /** How units join the battle (`Spawns.ts`). */
  private readonly spawns: Spawns;
  /** The camps on the board (`Camps.ts`). */
  private readonly camps: Camps;
  /** The choice to press on against a camp (`PressOn.ts`). */
  private readonly press: PressOn;
  /** What a blow does (`Strikes.ts`). */
  private readonly strikes: Strikes;
  /** How a status comes and goes (`Statuses.ts`). */
  private readonly statuses: Statuses;

  private readonly bus: EventBus<GameEvents>;
  /** The ticks run so far. An object, so the parts share it as a plain field:
   *  a getter in a host's literal would leave the host in the engine's slow form,
   *  and the tick reads it for every unit. */
  private readonly clock = { tick: 0 };
  private _ended = false;
  /**
   * A one-way latch, set on the first tick both teams field a living
   * combatant or a queued spawn. It tells a mutual wipe (both teams fielded
   * units and both are gone: a draw at once) from a board that never had
   * both (no units yet, or walls only: no result). Not serialized: it sets
   * again on the first tick after a restore that sees both teams, which must
   * come before any mutual wipe.
   */
  private _combatBegan = false;
  /**
   * Commands waiting to be applied at the next tick boundary. UI and the
   * headless harness push via `enqueueCommand`; `tick()` drains the queue
   * before per-unit step so the apply-point is deterministic for replay.
   */
  private readonly commands: WorldCommand[] = [];
  /** Set by a `withdraw`, for the drain to end the battle on: after its
   *  `command:applied`, which a journal must record before the end. */
  private withdrawing = false;
  /**
   * The trigger dispatch: the World fires a trigger, and its handlers run in
   * registration order. The battle rules register for `dealHit` and `kill`
   * (`battleRules.ts`); the other combat triggers are fire points kept for
   * the content that will handle them (`triggers.ts`). Not serialized: a
   * handler is behaviour, and `fromJSON` installs the battle rules again.
   */
  private readonly triggers = new TriggerDispatcher<TriggerContextMap, World>();

  constructor(
    bus: EventBus<GameEvents>,
    rng: RNG,
    gridW: number = GRID_SIZE,
    gridH: number = GRID_SIZE,
    tileGrid?: TileGrid,
    combatRng?: RNG,
  ) {
    this.bus = bus;
    this.rng = rng;
    this.gridW = gridW;
    this.gridH = gridH;
    this.tileGrid = tileGrid ?? new TileGrid(gridW, gridH);
    this.combatRng = combatRng ?? rng.fork();
    this.ledger = new Ledger(World.ledgerHost(this));
    this.objectives = new Objectives(World.objectivesHost(this));
    this.cellClaims = new Claims(World.claimsHost(this));
    this.claims = this.cellClaims.byCell;
    this.actions = new ActionRunner(World.actionsHost(this));
    this.spawns = new Spawns(World.spawnsHost(this));
    this.camps = new Camps(World.campsHost(this));
    this.press = new PressOn(World.pressHost(this));
    this.strikes = new Strikes(World.strikesHost(this));
    this.statuses = new Statuses(World.statusesHost(this));
  }

  get currentTick(): number {
    return this.clock.tick;
  }

  get ended(): boolean {
    return this._ended;
  }

  /**
   * Behaviors and actions call this to publish sim events (unit:moved,
   * unit:attacked, etc.) without holding a reference to the bus.
   */
  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    this.press.notePressAct(event, payload);
    this.bus.emit(event, payload);
  }

  /**
   * Registers a handler for a trigger; handlers fire in registration order.
   * They are not serialized, so their owner registers them again on a
   * rehydrated World, as `installBattleRules` does.
   */
  registerTrigger<K extends TriggerName>(name: K, handler: TriggerHandler<K>): void {
    this.triggers.register(name, handler);
  }

  /**
   * Installs the battle's daemon rules: stores the data for the snapshot and
   * registers their trigger handlers. The rules are fixed for the battle, so
   * a call after rules are installed throws. Their status ids are checked
   * here, so a bad one fails at setup, not mid-tick. An empty list stores
   * nothing.
   */
  installBattleRules(rules: readonly BattleRule[]): void {
    if (this.battleRules.length > 0) {
      throw new Error('World.installBattleRules: rules already installed');
    }
    if (rules.length === 0) return;
    assertBattleRules(rules);
    this.battleRules = rules;
    registerBattleRules(this, rules);
  }

  /**
   * Fires a trigger to its handlers, in registration order. They run inside
   * the step that fired them and change state directly, so what they change
   * is seen from that point on.
   */
  private fireTrigger<K extends TriggerName>(name: K, ctx: TriggerContextMap[K]): void {
    this.triggers.fire(name, ctx, this);
  }

  /**
   * Queue a command for the next tick. Commands drain at the top of
   * `tick()`, before any per-unit step, so order is `tick N enqueued
   * commands → tick N per-unit step`. Calling this on an ended world is a
   * no-op (matches `tick()`'s short-circuit).
   */
  enqueueCommand(command: WorldCommand): void {
    if (this._ended) return;
    this.commands.push(command);
  }

  /**
   * Applies every queued command now, without advancing the sim. BattleScene
   * calls it while the sim is parked (the countdown before a battle, a pause),
   * so a player's order and its `objective:set` marker take effect at once
   * rather than after the resume. No unit acts while parked, so applying it
   * now or at the next tick's drain is the same to the sim.
   *
   * Each drained command emits `command:applied` stamped with its effective
   * tick, the first tick whose actions can see it: the current tick for the
   * drain inside `tick()`, which runs before the units step, and
   * the next one here, where the current one has already run. So a replay
   * injects every command stamped E before tick E runs, parked or not
   * (`replayTrace.ts`). The emit follows `applyCommand`, so a subscriber sees
   * the state after it, and any `objective:set` it produced comes first. A
   * `withdraw` ends the battle once the whole queue is applied.
   */
  drainCommands(): void {
    this.drain(this.clock.tick + 1);
  }

  private drain(effectiveTick: number): void {
    if (this._ended || this.commands.length === 0) return;
    const drained = this.commands.splice(0, this.commands.length);
    for (const cmd of drained) {
      this.applyCommand(cmd);
      this.bus.emit('command:applied', { tick: effectiveTick, command: cmd });
    }
    if (this.withdrawing) this.emitBattleEnded('player', 'decisive');
  }

  /**
   * Advances the battle one tick:
   *
   * 1. Drain the commands, so every unit sees them this tick, then revert
   *    the objectives whose target is resolved (`clearResolvedObjectives`).
   * 2. Step each unit, over a copy of `units` so a removal doesn't skip a
   *    neighbour:
   *    - reap it if it is dead;
   *    - decrement each action cooldown by one, to a floor of 0;
   *    - expire its timed statuses;
   *    - with an action in flight: re-check a move's destination before
   *      its flip, let the action hold fire, emit each phase that begins
   *      at this offset with `applyEffect` at `impact`, and clear the
   *      action at `finishTick`; a unit still busy stops here;
   *    - skip a unit reserved as a swap's partner;
   *    - refresh its target (`updateTarget`);
   *    - run the selector: poll every behaviour, drop the proposals still
   *      on cooldown, take the highest score, drop a move whose
   *      destination is blocked, then set the cooldown, seat the action,
   *      call `start` and emit its offset-0 phases.
   * 3. Seat the queued units and the camps' drip, fire the chain hops due,
   *    run the periodic statuses, the auras and the tiles, reap the dead,
   *    and check for the battle's end.
   *
   * Cooldowns decrement, then check: a proposal sets its cooldown to the
   * full cadence, not N−1, and the decrement runs before the selector
   * (gotchas #7, #8, #101).
   */
  tick(): void {
    if (this._ended) return;
    // An offer to press on stands: the clock doesn't move until it is
    // answered, and a driver that doesn't ask withdraws. A `pressOn` queued
    // for this tick answers it, and the tick runs.
    if (this.press.pressOffered) {
      if (!this.press.asks) {
        this.emitBattleEnded('player', 'decisive');
        return;
      }
      this.drainCommands();
      if (this._ended || this.press.pressOffered) return;
    }
    this.clock.tick++;
    this.bus.emit('tick', { tick: this.clock.tick });

    // The units step after this drain, so its effective tick is this one
    // (`drainCommands`).
    this.drain(this.clock.tick);

    // After the drain, so an objective set this tick at a target already gone
    // reverts too, and before the units step, so `updateTarget` targets by
    // default this same tick.
    this.objectives.clearResolvedObjectives();

    for (const unit of this.units.slice()) {
      if (unit.currentHp <= 0) {
        this.reapUnit(unit);
        continue;
      }

      for (const [actionId, cd] of unit.actionCooldowns) {
        if (cd > 0) unit.actionCooldowns.set(actionId, cd - 1);
      }

      this.statuses.expireStatuses(unit);

      if (unit.activeAction !== null && this.actions.walkAction(unit, unit.activeAction)) continue;

      // A unit reserved as the partner of a swap in flight is skipped for the
      // swap's whole window. Before the flip it must not start an action the
      // flip would spoil (a move would break the exchange; an attack would
      // leave it mid-action as it is moved, which the swap's gates forbid).
      // After the flip the swap is still its action: the renderer is
      // mid-slide, and releasing at the flip let a half-moved unit act or be
      // taken by a second swap. Asked per unit, since a unit earlier in the
      // order may have started the swap this tick. The partner pays no
      // cooldown; the reserve ends with the actor's action (at `finishTick`,
      // or the flip's abort).
      if (isReservedSwapPartner(unit.id, this)) continue;

      // Once per free unit, before the behaviours poll: `MovementBehavior`
      // and the abilities read `unit.targetId` through `currentTarget`, and
      // refreshing it here moves the re-target decision and `outOfLosTicks`
      // on exactly once a tick.
      updateTarget(unit, this);
      this.actions.startBest(unit);
    }

    // After the tick's deaths and moves, seat the queued units whose region
    // has a free tile; before `checkBattleEnd`, so a wiped team with units
    // queued reinforces before the battle ends.
    this.spawns.runOverflowScan();

    // Each camp tries to seat its next pending member on its anchor.
    this.camps.runCampDripScan();

    // The chain hops due this tick. A unit a hop kills is reaped by the
    // `reapDead()` below, on this tick, as a strike's victim would be.
    processChainHops(this);

    // The periodic statuses, the one pass for HP over time; the tiles feed it
    // through the statuses they sustain (`applyTileStatuses`). A unit a tick
    // kills is reaped below, on this tick.
    this.statuses.applyPeriodicEffects();

    // The auras, after the drip, so a member just dripped into an aura is
    // affected this tick, as a unit spawned onto a tile is below.
    this.statuses.applyAuraStatuses();

    // The tiles' statuses, after the queue is seated, so a unit spawned onto
    // fire or a healing tile is affected this tick. Then the reap, so a unit
    // killed this tick dies this tick.
    this.statuses.applyTileStatuses();
    this.reapDead();

    this.checkBattleEnd();
  }

  /**
   * A forced move's landing, as its slide ends (`ForcedMoveAction`). On a
   * tile that drops (a chasm, deep water) the unit falls: `unit:fell`, then
   * every HP it has is taken through `dealDamage`, defense bypassed, so the
   * pusher is credited as a blow's striker is (the XP ledger, a camp's
   * hostility and kill stamp), and the pusher's `kill` hooks fire; the
   * tick's reap removes it. No `unit:attacked` is emitted, so no hit is
   * drawn, and no `dealHit`, since nothing struck it. A pusher gone by now
   * is credited with nothing, as a status tick whose source died is; a
   * victim a blow killed during its slide has fallen to that blow, and
   * nothing more happens. On any other tile the enter effects run
   * (`applyTileEnterEffects`).
   */
  landForcedMove(unit: Unit, pusherId: number | null): void {
    const into = this.tileGrid.kindAt(unit.position);
    if (TILE_DEFS[into].drops !== true) {
      this.statuses.applyTileEnterEffects(unit);
      return;
    }
    if (unit.currentHp <= 0) return;
    const pusher = pusherId === null ? undefined : this.findUnit(pusherId);
    this.emit('unit:fell', { unitId: unit.id, into, pusherId: pusher?.id ?? null });
    this.strikes.dealDamage(pusher, unit, unit.currentHp, { bypassDefense: true });
    if (pusher) this.fireTrigger('kill', { attacker: pusher, victim: unit });
  }

  /**
   * Queues a chain hop for a later tick; the interpreter's chain pushes here
   * and `processChainHops` fires the due ones. The queue is plain data, and
   * the firing stays in the interpreter.
   */
  scheduleChainHop(hop: PendingChainHop): void {
    this.pendingChainHops.push(hop);
  }

  /**
   * Reaps every unit at 0 HP or below at the tick's end: a periodic status's
   * or a chain hop's kill, and a strike's victim that stepped before its
   * killer in the order. A sweep over every unit, which is simpler than a
   * reap at every source of damage.
   */
  private reapDead(): void {
    for (const unit of this.units.slice()) {
      if (unit.currentHp <= 0) {
        this.reapUnit(unit);
      }
    }
  }

  /**
   * A forced move, a push or a pull: puts `unit` on `to` at once and holds it
   * there while its glyph slides `cells` cells (`ForcedMoveAction`), at
   * `SIM.pushSecondsPerCell` a cell. The cell changes now, not at a flip, so a
   * victim pushed out of a cluster leaves its cell for the next one pushed
   * into it.
   *
   * What the unit was doing ends first, since a flip still to come would move
   * it again from wherever this leaves it:
   * - a step before its flip: `unit:moveAborted`, as the in-flight abort tells
   *   it; its cooldown reset, so it steps again from the landing;
   * - a swap before its exchange: `unit:swapAborted`, as `removeUnit` tells
   *   it, and its partner's reservation dropped; its cooldown reset;
   * - an ability: cleared with nothing more fired, its cooldown spent;
   * - a hold already on it (a spawn's lockout, an earlier push's): kept, the
   *   new hold lasting to whichever ends later.
   * Every claim it holds is released. The unit lands as the slide ends
   * (`landForcedMove`): the tile's enter effects run, or on a tile that
   * drops it falls, credited to `pusherId`. `unit:moved` draws the slide and
   * `unit:shoved` marks it as forced.
   *
   * The caller has found `to` with `pushLanding`: free and unclaimed, and
   * passable unless the landing drops.
   */
  forceMove(unit: Unit, to: GridCoord, cells: number, pusherId: number | null = null): void {
    const slideTicks = Math.max(1, secondsToTicks(cells * SIM.pushSecondsPerCell));
    let holdTicks = slideTicks;
    const aa = unit.activeAction;
    if (aa !== null) {
      const id = aa.action.id;
      if (id === SPAWN_ACTION_ID || id === FORCED_MOVE_ACTION_ID) {
        holdTicks = Math.max(slideTicks, aa.finishTick - this.clock.tick);
      } else if (id === MOVE_ACTION_ID) {
        const dest = aa.action.destinationCell?.();
        if (dest !== undefined && claimantOf(this, dest) === unit.id) {
          this.bus.emit('unit:moveAborted', { unitId: unit.id, from: unit.position, to: dest });
        }
        unit.actionCooldowns.set(id, 0);
      } else if (id === SWAP_ACTION_ID) {
        const swap = preFlipSwap(aa, this.clock.tick);
        if (swap !== null) {
          const d = swap.toData();
          this.bus.emit('unit:swapAborted', { unitA: unit.id, unitB: d.otherId, cellA: d.from, cellB: d.to });
        }
        unit.actionCooldowns.set(id, 0);
      }
      this.actions.clearActiveAction(unit);
    }
    this.cellClaims.releaseClaimsBy(unit.id);

    const from = unit.position;
    unit.position = { ...to };
    this.bus.emit('unit:moved', { unitId: unit.id, from, to: { ...to }, durationTicks: slideTicks });
    this.bus.emit('unit:shoved', { unitId: unit.id, from, to: { ...to }, durationTicks: slideTicks });
    const held = this.actions.seatAction(unit, new ForcedMoveAction(pusherId), forcedMovePhases(slideTicks, holdTicks));
    for (const phase of phasesBeginningAt(held.phases, 0)) this.actions.emitActionPhase(unit, held.action, phase);
  }

  /**
   * Applies a drained command, one case per kind. `setObjective` and
   * `clearObjective` change a team's objective; `noop` exercises the channel
   * in the snapshot tests. `setObjective` doesn't check its target: one
   * already gone is reverted by `clearResolvedObjectives`, which runs right
   * after the drain.
   */
  private applyCommand(command: WorldCommand): void {
    switch (command.kind) {
      case 'noop':
        return;
      case 'setObjective':
        this.objectives.setObjective(command.team, command.objective);
        return;
      case 'clearObjective':
        this.objectives.setObjectiveAtWill(command.team);
        return;
      case 'pressOn':
        if (this.press.pressOffered) this.press.beginPress();
        return;
      case 'withdraw':
        if (this.press.pressOffered) this.withdrawing = true;
        return;
    }
  }

  private checkBattleEnd(): void {
    let playerAlive = false;
    let enemyAlive = false;
    for (const u of this.units) {
      if (u.team === 'player') playerAlive = true;
      else if (u.team === 'enemy') enemyAlive = true;
      // Neutrals (walls, environment entities) don't count toward either
      // side — a battlefield of just walls + corpses isn't a victory.
      if (playerAlive && enemyAlive) {
        this._combatBegan = true;
        return;
      }
    }
    // A team with units queued isn't wiped: they are seated as tiles empty.
    if (this.spawns.queueLength('player') > 0) playerAlive = true;
    if (this.spawns.queueLength('enemy') > 0) enemyAlive = true;
    if (playerAlive && enemyAlive) {
      this._combatBegan = true;
      return;
    }
    // Neither team has a combatant. After combat began their last units died
    // together: a draw now, rather than a wait of a minute or more for the
    // driver's tick cap. A board that never had both teams (walls only, or
    // before the spawns) has no result. The `_combatBegan` latch tells them
    // apart.
    if (!playerAlive && !enemyAlive) {
      if (this._combatBegan) this.emitBattleEnded('draw', 'mutualWipe');
      return;
    }
    // A player's win waits while a camp stands and the squad is asked to
    // press on, or is pressing. An enemy's waits while it has a camp fight
    // open, so the camp it was pulled onto is cleared or the turn's limit
    // ends it. Checked here, not in the loop above, whose early return would
    // cut the scan short, and only on the decisive path: after a mutual wipe
    // nobody is left to fight the camp.
    if (playerAlive ? this.press.holdsForCamps() : this.camps.hasUnclearedHostileCamp('enemy')) return;
    this.emitBattleEnded(playerAlive ? 'player' : 'enemy', 'decisive');
  }

  /**
   * Ends a battle at the tick cap, as the capped draw it is, or as the
   * player's win when the enemies have all fallen and the squad was pressing
   * on: the cap's charge for who is left standing is for a fight nobody won.
   * The driver calls it (Run's per-turn tick budget, through BattleScene or a
   * harness); a mutual wipe ends earlier, in `checkBattleEnd`. Nothing once
   * ended.
   */
  resolveAtCap(): void {
    if (this.press.state !== null) this.emitBattleEnded('player', 'decisive');
    else this.emitBattleEnded('draw', 'cap');
  }

  /**
   * The one emit of `battle:ended`, for `checkBattleEnd`, a `withdraw` and
   * `resolveAtCap`. Nothing once ended, so a tick cap racing a natural end
   * can't emit twice.
   */
  private emitBattleEnded(
    winner: 'player' | 'enemy' | 'draw',
    reason: 'decisive' | 'mutualWipe' | 'cap',
  ): void {
    if (this._ended) return;
    this._ended = true;
    this.press.state = null;
    const campKills = this.camps.campKills();
    this.bus.emit('battle:ended', {
      winner,
      // Why it ended, beside who won: a draw is a mutual wipe
      // (`checkBattleEnd`) or the tick cap (`resolveAtCap`), and the chip
      // rule's survivors surcharge keys on the cap alone (a mutual wipe is
      // the heaviest casualty turn there is, never a stall).
      reason,
      xpAwards: this.ledger.xpAwards(),
      survivorPower: this.ledger.survivorPower(),
      // Copies, so the payload shares nothing with the live accumulators.
      fallenPower: { ...this.ledger.fallenPower },
      tallies: { ...this.ledger.tallies },
      // Left out when no camp was cleared.
      ...(campKills.length > 0 ? { campKills } : {}),
    });
  }

  /**
   * The one death path, for the step's check and `reapDead`: fires `death`
   * while the unit is still on the grid, so a handler can read its position
   * and team; books its fallen power (`recordFallen`); removes it; and puts
   * its identity and the power booked on `unit:died`, since nothing
   * downstream can look the unit up once it is spliced out.
   */
  private reapUnit(unit: Unit): void {
    this.fireTrigger('death', { unit, team: unit.team });
    const power = this.ledger.recordFallen(unit);
    this.removeUnit(unit.id);
    this.bus.emit('unit:died', {
      unitId: unit.id,
      team: unit.team,
      campId: unit.campId,
      archetype: unit.archetype,
      level: unit.level,
      power,
      summoned: unit.summonedBy != null,
      tick: this.clock.tick,
    });
  }

  removeUnit(id: number): void {
    const i = this.units.findIndex((u) => u.id === id);
    if (i >= 0) {
      this.actions.unitLeaves(this.units[i]!);
      this.unitList.splice(i, 1);
    }
    this.unitsById.delete(id);
    // A unit that dies mid-move leaves no block on the destination it never
    // reached.
    this.cellClaims.releaseClaimsBy(id);
  }

  /**
   * Puts built units in `units` and the index as they are, with no event or
   * trigger. A repeated id throws, since the index would keep only the last.
   */
  placeUnits(...units: Unit[]): void {
    for (const u of units) {
      if (this.unitsById.has(u.id)) {
        throw new Error(`World.placeUnits: unit id ${u.id} is already placed`);
      }
      this.unitsById.set(u.id, u);
    }
    this.unitList.push(...units);
  }

  findUnit(id: number): Unit | undefined {
    return this.unitsById.get(id);
  }

  /**
   * The whole state as plain JSON: everything that affects determinism, the
   * streams, the tick, each unit's HP, cooldowns and action, the queued
   * commands. The bus is left out; a rehydrate takes a fresh one.
   */
  toJSON(): WorldSnapshot {
    return {
      schemaVersion: WORLD_SCHEMA_VERSION,
      gridW: this.gridW,
      gridH: this.gridH,
      tickCount: this.clock.tick,
      ended: this._ended,
      nextUnitId: this.spawns.nextUnitId,
      rng: this.rng.toJSON(),
      combatRng: this.combatRng.toJSON(),
      units: this.units.map(snapshotUnit),
      pendingCommands: this.commands.slice(),
      tileGrid: this.tileGrid.toJSON(),
      ...this.spawns.save(),
      damageDealt: Array.from(this.ledger.damageDealt.entries()),
      playerRosterIds: Array.from(this.ledger.playerRosterIds.entries()),
      utilityDone: Array.from(this.ledger.utilityDone.entries()),
      // A copy of the record, whose slots are reassigned; the objectives
      // themselves are immutable, so they are shared.
      objectives: { player: this.objectives.byTeam.player, enemy: this.objectives.byTeam.enemy },
      // Each hop's mutable parts (`fromPos`, `hitIds`) are copied; `op` and
      // `resolution`, fixed at the cast, are shared.
      pendingChainHops: this.pendingChainHops.map((h) => ({
        ...h,
        fromPos: { ...h.fromPos },
        hitIds: h.hitIds.slice(),
      })),
      // A flat list, since the key is derived from `cell`; each cell is
      // copied.
      claims: Array.from(this.cellClaims.byCell.values()).map((c) => ({
        cell: { x: c.cell.x, y: c.cell.y },
        unitId: c.unitId,
        plane: c.plane,
      })),
      // The rules are fixed for the battle, so they are shared; the tally and
      // the fallen power are live, so they are copied.
      battleRules: this.battleRules.slice(),
      tallies: { ...this.ledger.tallies },
      fallenPower: { ...this.ledger.fallenPower },
      ...this.camps.save(),
      pressOn: this.press.state,
    };
  }

  /**
   * Rebuilds a World from a snapshot, in two phases: the units without their
   * actions, then the actions in flight, once every unit exists, since an
   * action may name another unit by id (a swap's partner, a strike's target).
   */
  static fromJSON(snap: WorldSnapshot, bus: EventBus<GameEvents>): World {
    if (snap.schemaVersion !== WORLD_SCHEMA_VERSION) {
      throw new Error(
        `World.fromJSON: unsupported schema version ${snap.schemaVersion}`,
      );
    }
    const rng = RNG.fromJSON(snap.rng);
    const combatRng = RNG.fromJSON(snap.combatRng);
    const world = new World(
      bus,
      rng,
      snap.gridW,
      snap.gridH,
      TileGrid.fromJSON(snap.tileGrid),
      combatRng,
    );
    world.clock.tick = snap.tickCount;
    world._ended = snap.ended;

    // Phase 1: bare units.
    for (const us of snap.units) world.placeUnits(savedUnit(us));

    // Phase 2: in-flight actions, now that every unit exists for id lookup.
    for (let i = 0; i < snap.units.length; i++) {
      const us = snap.units[i]!;
      const unit = world.units[i]!;
      if (us.activeAction) {
        // Through `seatActiveAction`, which rebuilds the reserved-partner
        // index.
        world.actions.seatActiveAction(unit, {
          action: createAction(us.activeAction.actionId, us.activeAction.actionData, world),
          startTick: us.activeAction.startTick,
          finishTick: us.activeAction.finishTick,
          phases: us.activeAction.phases.map((p) => ({ ...p })),
        });
      }
    }

    for (const cmd of snap.pendingCommands) world.commands.push(cmd);

    world.spawns.restore(snap);
    world.ledger.restore(snap);
    world.objectives.restore(snap);

    // Each hop's mutable parts are copied.
    for (const h of snap.pendingChainHops) {
      world.pendingChainHops.push({ ...h, fromPos: { ...h.fromPos }, hitIds: h.hitIds.slice() });
    }

    world.cellClaims.restore(snap);

    // Installing the rules registers their handlers again.
    world.installBattleRules(snap.battleRules);

    world.camps.restore(snap);
    world.press.state = snap.pressOn;

    return world;
  }

  // ── the ledger (`Ledger.ts`) ───────────────────────────────────────────────

  /** What the ledger may read of the battle. */
  private static ledgerHost(world: World): LedgerHost {
    return { units: world.units, findUnit: (id) => world.findUnit(id) };
  }

  tallyBits(amount: number): void {
    this.ledger.tallyBits(amount);
  }

  bitsTallied(): number {
    return this.ledger.bitsTallied();
  }

  recordDamage(attackerId: number, target: Unit, damage: number): void {
    this.ledger.recordDamage(attackerId, target, damage);
  }

  damageDealtBy(attackerId: number): number {
    return this.ledger.damageDealtBy(attackerId);
  }

  recordHealing(healerId: number, amount: number): void {
    this.ledger.recordHealing(healerId, amount);
  }

  utilityDoneBy(unitId: number): number {
    return this.ledger.utilityDoneBy(unitId);
  }

  survivorsByUnit(): { unitId: number; team: 'player' | 'enemy'; power: number }[] {
    return this.ledger.survivorsByUnit();
  }

  fallenPowerSoFar(): { player: number; enemy: number } {
    return this.ledger.fallenPowerSoFar();
  }

  powerAtStake(team: ObjectiveTeam): number {
    return this.ledger.powerAtStake(team);
  }

  // ── the objectives (`Objectives.ts`) ───────────────────────────────────────

  /** What the objectives may read of the battle. */
  private static objectivesHost(world: World): ObjectivesHost {
    return {
      bus: world.bus,
      clock: world.clock,
      findUnit: (id) => world.findUnit(id),
      validNeutralTarget: (unitId) => validNeutralObjectiveTarget(world, unitId),
    };
  }

  objectiveFor(team: Team): TeamObjective {
    return this.objectives.objectiveFor(team);
  }

  setInitialObjective(team: ObjectiveTeam, objective: TeamObjective): void {
    this.objectives.setInitialObjective(team, objective);
  }

  // ── the claims on cells (`Claims.ts`) ──────────────────────────────────────

  /** What the claims may read of the battle. */
  private static claimsHost(world: World): ClaimsHost {
    return {
      tileGrid: world.tileGrid,
      unitAt: (cell) => unitAt(world, cell),
      claimantOf: (cell) => claimantOf(world, cell),
    };
  }

  claimCell(cell: GridCoord, unitId: number, plane: OccupancyPlane = GROUND): void {
    this.cellClaims.claimCell(cell, unitId, plane);
  }

  releaseClaim(cell: GridCoord): void {
    this.cellClaims.releaseClaim(cell);
  }

  releaseClaimsBy(unitId: number): void {
    this.cellClaims.releaseClaimsBy(unitId);
  }

  // ── the actions (`ActionRunner.ts`) ────────────────────────────────────────

  /** What the actions may use of the battle. */
  private static actionsHost(world: World): ActionsHost {
    return {
      whole: world,
      bus: world.bus,
      clock: world.clock,
      claims: world.cellClaims,
    };
  }

  seatAction(unit: Unit, action: Action, phases: readonly ActionPhase[]): ActiveAction {
    return this.actions.seatAction(unit, action, phases);
  }

  seatActiveAction(unit: Unit, aa: ActiveAction): void {
    this.actions.seatActiveAction(unit, aa);
  }

  clearActiveAction(unit: Unit): void {
    this.actions.clearActiveAction(unit);
  }

  isSwapReservedPartner(unitId: number): boolean {
    return this.actions.isSwapReservedPartner(unitId);
  }

  get swapReservedPartnerIndex(): ReadonlyMap<number, number> {
    return this.actions.swapReservedPartnerIndex;
  }

  // ── spawning (`Spawns.ts`) ─────────────────────────────────────────────────

  /** What spawning may use of the battle. */
  private static spawnsHost(world: World): SpawnsHost {
    return {
      bus: world.bus,
      units: world.units,
      findUnit: (id) => world.findUnit(id),
      placeUnits: (...units) => world.placeUnits(...units),
      fireTrigger: (name, ctx) => world.fireTrigger(name, ctx),
      claimantOf: (cell) => claimantOf(world, cell),
      claims: world.cellClaims,
      actions: world.actions,
      ledger: world.ledger,
    };
  }

  setTeamSpawnRegion(team: Team, region: SpawnRegion): void {
    this.spawns.setTeamSpawnRegion(team, region);
  }

  queueUnit(team: Team, template: UnitTemplate): void {
    this.spawns.queueUnit(team, template);
  }

  queueLength(team: Team): number {
    return this.spawns.queueLength(team);
  }

  spawnUnit(template: UnitTemplate, team: Team, position: GridCoord, rosterIndex: number | null = null): Unit {
    return this.spawns.spawnUnit(template, team, position, rosterIndex);
  }

  spawnSummon(archetype: Archetype, level: number, team: Team, position: GridCoord, summonerId: number): Unit {
    return this.spawns.spawnSummon(archetype, level, team, position, summonerId);
  }

  spawnEnvironment(opts: {
    archetype: string;
    position: GridCoord;
    maxHp?: number;
  }): Unit {
    return this.spawns.spawnEnvironment(opts);
  }

  wireSpawned(unit: Unit, movement: Behavior, instant: boolean): Unit {
    return this.spawns.wireSpawned(unit, movement, instant);
  }

  liveSummonCount(summonerId: number): number {
    return this.spawns.liveSummonCount(summonerId);
  }

  // ── the camps (`Camps.ts`) ─────────────────────────────────────────────────

  /** What the camps may use of the battle. */
  private static campsHost(world: World): CampsHost {
    return {
      gridW: world.gridW,
      gridH: world.gridH,
      tileGrid: world.tileGrid,
      units: world.units,
      isFree: (cell) => isFree(world, cell),
      claimantOf: (cell) => claimantOf(world, cell),
      spawns: world.spawns,
    };
  }

  installCamps(camps: readonly CampInstance[], campRng: RNG): void {
    this.camps.installCamps(camps, campRng);
  }

  get campRng(): RNG | null {
    return this.camps.rng;
  }

  campById(id: number | null): CampInstance | undefined {
    return this.camps.campById(id);
  }

  campsList(): readonly CampInstance[] {
    return this.camps.campsList();
  }

  markCampHostile(campId: number, team: ObjectiveTeam): void {
    this.camps.markCampHostile(campId, team);
  }

  campHostileTo(campId: number | null, team: ObjectiveTeam): boolean {
    return this.camps.campHostileTo(campId, team);
  }

  primeCampSpawns(): void {
    this.camps.primeCampSpawns();
  }

  // ── pressing on (`PressOn.ts`) ─────────────────────────────────────────────

  /** What pressing on may use of the battle. */
  private static pressHost(world: World): PressOnHost {
    return {
      bus: world.bus,
      clock: world.clock,
      units: world.units,
      findUnit: (id) => world.findUnit(id),
      camps: world.camps,
      objectives: world.objectives,
    };
  }

  get offersPressOn(): boolean {
    return this.press.asks;
  }

  set offersPressOn(asks: boolean) {
    this.press.asks = asks;
  }

  get pressOffered(): boolean {
    return this.press.pressOffered;
  }

  // ── the strikes (`Strikes.ts`) ─────────────────────────────────────────────

  /** What a strike may use of the battle. */
  private static strikesHost(world: World): StrikesHost {
    return {
      emit: (event, payload) => world.emit(event, payload),
      fireTrigger: (name, ctx) => world.fireTrigger(name, ctx),
      findUnit: (id) => world.findUnit(id),
      ledger: world.ledger,
      camps: world.camps,
      press: world.press,
    };
  }

  applyDamage(attackerId: number, target: Unit, rawDamage: number, opts: { crit: boolean; evadable?: boolean; bypassDefense?: boolean }): number | null {
    return this.strikes.applyDamage(attackerId, target, rawDamage, opts);
  }

  stealHp(striker: Unit, fraction: number, removed: number, bled: readonly number[]): void {
    this.strikes.stealHp(striker, fraction, removed, bled);
  }

  // ── the statuses (`Statuses.ts`) ───────────────────────────────────────────

  /** What the statuses may use of the battle. */
  private static statusesHost(world: World): StatusesHost {
    return {
      bus: world.bus,
      clock: world.clock,
      units: world.units,
      tileGrid: world.tileGrid,
      findUnit: (id) => world.findUnit(id),
      admits: (affects, unit, carrier) => affectsMatch(affects, unit, carrier, world),
      strikes: world.strikes,
      ledger: world.ledger,
    };
  }

  applyStatusEffect(target: Unit, def: StatusDef, sourceUnitId: number | null, magnitude = 1, durationSecondsOverride?: number): void {
    this.statuses.applyStatusEffect(target, def, sourceUnitId, magnitude, durationSecondsOverride);
  }

  removeStatusEffect(target: Unit, statusId: string): void {
    this.statuses.removeStatusEffect(target, statusId);
  }

  applyTileEnterEffects(unit: Unit): void {
    this.statuses.applyTileEnterEffects(unit);
  }
}

