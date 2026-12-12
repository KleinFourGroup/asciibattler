/**
 * A headless stand-in for the game's side of a run, for the journal's tests:
 * it plays a whole run with the turn gates on, the way `Game` does, with a
 * `JournalRecorder` fed from the same two places (the dispatcher and the
 * bus), and returns the closed journal beside the Run it recorded.
 *
 * What a player would send in each phase comes from the pane kit's rows
 * (src/dev/probe/drive.ts), which are pure over the Run. The battles are
 * built and ticked as the fuzz harness and `replayTrace` build and tick them.
 * The `plants` put battle orders and mid-battle run commands at chosen ticks,
 * and can abandon the run, so a test decides what the journal should hold
 * without asking the recorder.
 */

import { expect } from 'vitest';
import { configHash } from '../src/config/configHash';
import { EventBus } from '../src/core/EventBus';
import type { GameEvents } from '../src/core/events';
import { PHASE_ROWS, pickerFor } from '../src/dev/probe/drive';
import { JournalRecorder } from '../src/journal/JournalRecorder';
import type { JournalStart, JournaledCommand, RunJournal } from '../src/journal/journal';
import { replayJournal, runFromStart as replayRunFromStart } from '../src/journal/replayJournal';
import { Run, type RunSnapshot } from '../src/run/Run';
import { parseRunConfig } from '../src/run/RunConfig';
import type { WorldCommand } from '../src/sim/Command';
import type { World } from '../src/sim/World';
import { MAX_TURN_TICKS, battleWorld, spawnEncounter, tickTurn } from '../src/sim/battleSetup';

export const TEST_BUILD = '0.0.0+test';

export interface Plants {
  /** Battle orders to enqueue before `tick` of battle `battle` (0-based) runs. */
  readonly orders?: (battle: number, tick: number, world: World) => readonly WorldCommand[];
  /** True to apply that tick's orders while the battle is parked (the live
   *  scene's countdown and pause), not in the tick's own drain. */
  readonly parked?: (battle: number, tick: number) => boolean;
  /** The answer to battle `battle`'s press-on offer. Without it the battles
   *  don't ask, as a bot's don't. */
  readonly press?: (battle: number, world: World) => 'pressOn' | 'withdraw';
  /** Run commands to send once `tick` ticks of battle `battle` have run. */
  readonly commands?: (battle: number, tick: number, run: Run) => readonly JournaledCommand[];
  /** Abandon the run once `tick` ticks of battle `battle` have run. */
  readonly abandonAt?: { readonly battle: number; readonly tick: number };
  /** Abandon the run between commands, asked before each one outside a
   *  battle with the battles fought so far. */
  readonly abandonWhen?: (run: Run, battles: number) => boolean;
  /** At a port, before the row's own leave: the next command to send on this
   *  visit (counted from 0) after `sent` of its own, or null when done. Asked
   *  again after each one, so a command can name what the last one changed
   *  (the cache index of a packet just bought). */
  readonly port?: (run: Run, visit: number, sent: number) => JournaledCommand | null;
}

export interface DriveOptions {
  readonly start: JournalStart;
  /** Seeds the choices a player makes (the node, the event option, the recruit). */
  readonly choiceSeed?: number;
  readonly plants?: Plants;
  /** False plays the same run with no recorder on the bus. */
  readonly record?: boolean;
  /** The recorder's clock; defaults to one that advances 250 ms per reading. */
  readonly now?: () => number;
  /** 115d — close the page and open it again at this gate (counted from 0,
   *  every step outside a battle): the save's journal and snapshot are kept,
   *  and a new page on `build` loads the run with its dials and resumes the
   *  journal, as `Game` will. Null goes on without a reload. */
  readonly reloadAt?: (gate: number, run: Run) => { readonly build: string } | null;
}

export interface DriveResult {
  /** The closed journal; null when `record` was false. */
  readonly journal: RunJournal | null;
  /** How many times the recorder reported a closed journal. */
  readonly closes: number;
  readonly run: Run;
  readonly battles: number;
  readonly abandoned: boolean;
}

/** The Run a journal's start describes, constructed as `Game` constructs it
 *  (the replay's own; a `resume` needs the Run before it). */
export function runFromStart(start: JournalStart, bus: EventBus<GameEvents>): Run {
  return replayRunFromStart(start, bus);
}

const MAX_COMMANDS = 5000;

export function driveRun(options: DriveOptions): DriveResult {
  const { start, plants = {} } = options;
  const dials = start.kind === 'snapshot' || start.kind === 'seed' ? start.dials : '';

  let journal: RunJournal | null = null;
  let closes = 0;
  let clock = 1_000_000;
  const now = options.now ?? (() => (clock += 250));
  let world: World | null = null;
  /** A page: a bus with the battle table, and the recorder, before the Run,
   *  as the recorder's header asks. */
  const page = (build: string): { bus: EventBus<GameEvents>; recorder: JournalRecorder | null } => {
    const bus = new EventBus<GameEvents>();
    const recorder =
      options.record === false
        ? null
        : new JournalRecorder(bus, { build, configHash: configHash() }, now, (closed) => {
            journal = closed;
            closes++;
          });
    bus.on('battle:started', ({ encounter }) => {
      world = battleWorld(bus, encounter);
      world.offersPressOn = plants.press !== undefined;
      spawnEncounter(world, encounter);
    });
    return { bus, recorder };
  };

  let { bus, recorder } = page(TEST_BUILD);
  let run = runFromStart(start, bus);
  recorder?.open(start, () => run.toJSON());
  /** Close the page at a gate and open it again: what survives is what a
   *  save keeps, the snapshot and the journal's saved copy. */
  const reload = (build: string): void => {
    const snapshot = JSON.parse(JSON.stringify(run.toJSON())) as RunSnapshot;
    const saved = recorder === null ? null : asFile(recorder.saved(snapshot));
    recorder?.dispose();
    run.dispose();
    ({ bus, recorder } = page(build));
    run = Run.fromJSON(snapshot, bus, parseRunConfig(new URLSearchParams(dials)));
    run.pauseAtTurnGates = true;
    const loaded = run;
    recorder?.resume(saved, snapshot, dials, () => loaded.toJSON());
  };
  let gates = 0;

  const send = (command: JournaledCommand): void => {
    recorder?.command(command);
    run.dispatch(command);
    recorder?.settle();
  };

  /** Fight the open battle to its end; false when the plants abandoned it. */
  const fight = (battle: number): boolean => {
    const w = world as World | null;
    if (w === null) throw new Error('driveRun: the battle phase with no World');
    for (let n = 0; !w.ended; n++) {
      if (n >= MAX_TURN_TICKS) throw new Error(`driveRun: battle ${battle} ran past its cap of ${MAX_TURN_TICKS} ticks`);
      const ran = w.currentTick;
      if (plants.abandonAt?.battle === battle && plants.abandonAt.tick === ran) return false;
      for (const command of plants.commands?.(battle, ran, run) ?? []) send(command);
      const next = ran + 1;
      for (const order of plants.orders?.(battle, next, w) ?? []) w.enqueueCommand(order);
      if (w.pressOffered) w.enqueueCommand({ kind: plants.press!(battle, w) });
      if (plants.parked?.(battle, next)) w.drainCommands();
      tickTurn(w);
    }
    return true;
  };

  const pick = pickerFor('seeded', options.choiceSeed ?? 1);
  let battles = 0;
  let abandoned = false;
  /** Ports entered so far, and whether this visit's plants were sent. */
  let portVisits = 0;
  let portPlanted = false;
  for (let sent = 0; ; sent++) {
    if (sent > MAX_COMMANDS) throw new Error(`driveRun: ${MAX_COMMANDS} steps without the run ending`);
    if (run.phase !== 'battle') {
      const reloadTo = options.reloadAt?.(gates++, run);
      if (reloadTo) reload(reloadTo.build);
    }
    if (run.phase !== 'port') portPlanted = false;
    else if (!portPlanted && plants.port) {
      portPlanted = true;
      const visit = portVisits++;
      for (let n = 0; ; n++) {
        if (n >= MAX_COMMANDS) throw new Error(`driveRun: the port plant sent ${MAX_COMMANDS} commands`);
        const command = plants.port(run, visit, n);
        if (command === null) break;
        send(command);
      }
    }
    const step = PHASE_ROWS[run.phase](run, pick);
    if (step === 'end') break;
    if (step === 'fight' ? !fight(battles++) : plants.abandonWhen?.(run, battles)) {
      abandoned = true;
      recorder?.abandon();
      break;
    }
    if (step !== 'fight') {
      send(step.command as JournaledCommand);
    }
  }
  return { journal, closes, run, battles, abandoned };
}

// ---- what the replay tests share (tests/integration/journal-replay*.test.ts) ----

const HOLD: WorldCommand = { kind: 'setObjective', team: 'player', objective: { mode: 'hold' } };
const CLEAR: WorldCommand = { kind: 'clearObjective', team: 'player' };

/** Orders at ticks 1 (parked), 6, 40 and 60 (a hold, then its release, twice:
 *  a hold left standing runs every battle to the turn cap), and a discard of
 *  the first held packet after tick 3 of every battle that starts with one. */
export function replayPlants(discards: { battle: number }[] = []): Plants {
  return {
    orders: (_battle, tick) => (tick === 1 || tick === 40 ? [HOLD] : tick === 6 || tick === 60 ? [CLEAR] : []),
    parked: (_battle, tick) => tick === 1,
    commands: (battle, tick, run) => {
      if (tick !== 3 || run.cache.length === 0) return [];
      discards.push({ battle });
      return [{ kind: 'discardPacket', cacheIndex: 0 }];
    },
  };
}

/** The journal as an exported file would hold it: through JSON text. */
export const asFile = (journal: RunJournal | null): RunJournal =>
  JSON.parse(JSON.stringify(journal)) as RunJournal;

/** A Run's whole saved state as text, for a byte comparison. */
export const bytes = (run: Run): string => JSON.stringify(run.toJSON());

/** Record a run to its end with `replayPlants`, replay its journal, and
 *  expect the same battles, hash and bytes. `setupOrders` counts the orders
 *  the journal holds for the enemy team: no plant sends one, so each is a
 *  battle setup's own (the camp pull). */
export function expectSameReplay(start: JournalStart): { battles: number; discards: number; setupOrders: number } {
  const discards: { battle: number }[] = [];
  const seed = start.kind === 'seed' ? start.seed : 1;
  const recorded = driveRun({ start, choiceSeed: seed, plants: replayPlants(discards) });
  expect(recorded.battles).toBeGreaterThan(1);
  expect(['defeat', 'complete']).toContain(recorded.run.phase);

  const replay = replayJournal(asFile(recorded.journal)).segments[0]!;
  expect(replay.open).toBe(false);
  expect(replay.battles).toBe(recorded.battles);
  expect(replay.hash).toBe(recorded.journal!.segments[0]!.end!.hash);
  expect(bytes(replay.run)).toBe(bytes(recorded.run));
  const setupOrders = recorded.journal!.segments[0]!.entries.filter(
    (e) => e.t === 'order' && e.command.kind === 'setObjective' && e.command.team === 'enemy',
  ).length;
  return { battles: recorded.battles, discards: discards.length, setupOrders };
}
