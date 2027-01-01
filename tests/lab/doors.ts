/**
 * THE FIGHT LAB's supply (Round 15.5): the fights of cheap whole runs, each
 * kept as the save that opens it. A door is one of them: the run's save as
 * the move that led to the fight was about to be sent (a node entered, or an
 * event's option taken), and that move. Loading the save and sending the
 * move fights the fight again.
 *
 * `npm run lab -- supply` plays the runs (cli.ts); this file holds what one
 * run gives and how a supply is stored, under output/lab/supply/<name>/.
 */

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { getEncounter, type EncounterKind } from '../../src/config/encounters';
import { runOne, type Move } from '../fuzz/harness';
import { botOptions, PLAIN, type BotName } from './bots';
import type { Patch } from './patch';

/** What led to the fight: a node of its own kind, an event node that rolled
 *  a fight, or an event's option (`event:<id>`). */
export type OpenedBy = 'node' | 'event-node' | `event:${string}`;

export interface Door {
  /** `<seed>:<n>`, the run and the fight's place in it. */
  readonly id: string;
  readonly seed: number;
  /** From 1. */
  readonly act: number;
  /** From 1, an act's root being 1. */
  readonly hop: number;
  readonly encounter: string;
  readonly kind: EncounterKind;
  readonly openedBy: OpenedBy;
  readonly move: Move;
  /** The run's pool as the fight opened, and what each turn charged it. */
  readonly pool: number;
  readonly charges: readonly number[];
  /** The save's text, gzipped, in base64. */
  readonly save: string;
}

export interface SupplyRun {
  readonly seed: number;
  readonly outcome: string;
  /** Acts entered: the last act's boss isn't counted as cleared. */
  readonly acts: number;
}

/** A save's text, packed to the same bytes on every machine, since a supply's
 *  id is over them: gzip's tenth byte names the system it ran on. */
export function pack(text: string): string {
  const zipped = gzipSync(text);
  zipped[9] = 255; // "unknown"
  return zipped.toString('base64');
}
export const unpack = (door: Pick<Door, 'save'>): string =>
  gunzipSync(Buffer.from(door.save, 'base64')).toString('utf8');

/** Play one whole run and keep its doors. */
export function collect(seed: number, bot: BotName = 'plain'): { run: SupplyRun; doors: Door[] } {
  interface Open {
    readonly move: Move;
    readonly save: string;
    readonly openedBy: OpenedBy;
  }
  let sent: Open | null = null;
  const opened: { from: Open; battle: number; pool: number }[] = [];
  let battles = 0;
  const result = runOne(seed, PLAIN, {
    ...botOptions(bot),
    onMove: (run, move) => {
      const event = run.activeEvent;
      const onEvent =
        move.kind === 'enterNode' &&
        run.nodeMap.nodes.find((n) => n.id === move.nodeId)!.kind === 'event';
      sent = {
        move,
        save: JSON.stringify(run.toJSON()),
        openedBy: event !== null ? `event:${event.eventId}` : onEvent ? 'event-node' : 'node',
      };
    },
    observe: (bus) => {
      // The first gate after a move is the fight it opened.
      bus.on('turn:starting', ({ turn, playerHealth }) => {
        if (turn !== 1) return;
        opened.push({ from: sent!, battle: battles, pool: playerHealth });
      });
      bus.on('battle:started', () => battles++);
    },
  });
  const doors = opened.map(({ from, battle, pool }, i): Door => {
    const turns = result.battles.slice(battle, opened[i + 1]?.battle ?? result.battles.length);
    const first = turns[0]!;
    return {
      id: `${seed}:${i}`,
      seed,
      act: first.sector + 1,
      hop: first.hop + 1,
      encounter: first.encounterId,
      kind: getEncounter(first.encounterId)!.kind,
      openedBy: from.openedBy,
      move: from.move,
      pool,
      charges: turns.map((t) => t.playerCharge ?? 0),
      save: pack(from.save),
    };
  });
  return { run: { seed, outcome: result.outcome, acts: result.sectorsCleared + 1 }, doors };
}

/** What a supply is, beside its doors. */
export interface SupplyInfo {
  readonly name: string;
  /** A digest of the doors. */
  readonly id: string;
  readonly made: string;
  readonly commit: string;
  readonly bot: BotName;
  readonly from: number;
  readonly count: number;
  readonly runs: readonly SupplyRun[];
  /** What was changed in the game its runs were played on. */
  readonly patch?: readonly Patch[];
}

export interface Supply {
  readonly info: SupplyInfo;
  readonly doors: readonly Door[];
}

/** The commit checked out; the tree may hold more. */
export const headCommit = (): string => execSync('git rev-parse --short=8 HEAD').toString().trim();

export const SUPPLY_ROOT = join('output', 'lab', 'supply');

export function loadSupply(name: string): Supply {
  const dir = join(SUPPLY_ROOT, name);
  if (!existsSync(join(dir, 'supply.json'))) {
    throw new Error(`no supply '${name}' (npm run lab -- supply --name=${name})`);
  }
  const info = JSON.parse(readFileSync(join(dir, 'supply.json'), 'utf8')) as SupplyInfo;
  const doors = readdirSync(dir)
    .filter((f) => f.endsWith('.jsonl'))
    .flatMap((f) =>
      readFileSync(join(dir, f), 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l) as Door),
    );
  return { info, doors: inFixedOrder(doors) };
}

/** Doors in an order that has nothing to do with the run, the act or the
 *  hop, and is the same every time: the first `n` of any filter of them are
 *  a fair sample, and a longer reading adds to a shorter one. */
export const inFixedOrder = (doors: readonly Door[]): Door[] =>
  doors
    .map((door) => ({ door, at: createHash('sha1').update(`lab ${door.id}`).digest('hex') }))
    .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.door.id < b.door.id ? -1 : 1))
    .map(({ door }) => door);
