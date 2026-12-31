/**
 * The rest of a run, played from a save of it more than once: with a daemon
 * more, with bits more, or by one way through an event or another. What pays
 * in bits, or changes what is on offer, shows only over the fights to come.
 */

import { getEvent } from '../../src/config/events';
import { HEALTH } from '../../src/config/health';
import { PRE_ROOT_NODE_ID } from '../../src/run/NodeMap';
import type { RunSnapshot } from '../../src/run/Run';
import type { FuzzStrategy } from '../fuzz/Strategy';
import { runOne } from '../fuzz/harness';
import { botOptions } from './bots';
import { pack, unpack } from './doors';
import { applyChange, DEEP, type Change } from './fight';
import { follow, strategyOf, type Chooser, type Played } from './play';
import { loadWorths, toCome, type ByAct } from './valued';

/** A save a run can be forked from: the first map of an act, or an event as
 *  it opens. */
export interface Stem {
  /** `<seed>:act<n>` or `<seed>:<event>`. */
  readonly id: string;
  readonly seed: number;
  /** From 1. */
  readonly act: number;
  readonly event: string | null;
  readonly bits: number;
  readonly save: string;
}

export interface Fork {
  readonly stem: Stem;
  readonly change?: Change;
  readonly bits?: number;
  readonly morale?: number;
  /** The choice to take on each page of the stem's event, by the choice's id. */
  readonly way?: Readonly<Record<string, string>>;
}

/** The pool as the game has it, whether this process was given a deep one. */
const SHIPPED_MAX =
  HEALTH.playerHealthMax > DEEP ? HEALTH.playerHealthMax - DEEP : HEALTH.playerHealthMax;

export interface Forked extends Played {
  readonly id: string;
}

/** One whole run and its stems. */
export function stemsOf(seed: number, chooser: Chooser): { run: Played; stems: Stem[] } {
  const stems = new Map<string, Stem>();
  let acts = 0;
  const run = follow(seed, strategyOf(chooser), {
    onMove: (at) => {
      const event = at.activeEvent;
      const opened = event !== null && getEvent(event.eventId)!.entry === event.pageId;
      const start = event === null && at.currentNodeId === PRE_ROOT_NODE_ID;
      if (start) acts++;
      const id = `${seed}:${start ? `act${acts}` : event?.eventId}`;
      if ((!opened && !start) || stems.has(id)) return;
      stems.set(id, {
        id,
        seed,
        act: acts,
        event: event?.eventId ?? null,
        bits: at.bits,
        save: pack(JSON.stringify(at.toJSON())),
      });
    },
  });
  return { run, stems: [...stems.values()] };
}

/** A choice the run couldn't take there, for want of bits or morale. */
export class Barred extends Error {}

/** Take the choices of `way` on the pages of `event`, and `base`'s own way
 *  through every other. */
function going(
  base: FuzzStrategy,
  event: string,
  way: Readonly<Record<string, string>>,
): FuzzStrategy {
  // The first visit only: an event that comes round again is `base`'s to play.
  let visits = 0;
  return {
    ...base,
    pickEventChoice: (run, rng) => {
      const enabled = run.enabledEventChoices();
      const { eventId, pageId } = run.activeEvent!;
      const def = getEvent(eventId)!;
      if (eventId !== event || pageId === def.entry) visits++;
      if (visits > 1)
        return base.pickEventChoice?.(run, rng) ?? enabled[rng.int(0, enabled.length - 1)]!;
      const wanted = way[pageId];
      const at =
        wanted === undefined
          ? enabled[0]!
          : def.pages[pageId]!.choices.findIndex((c) => c.id === wanted);
      if (!enabled.includes(at))
        throw new Barred(`${event}, ${pageId}: '${wanted}' can't be taken`);
      return at;
    },
  };
}

/** The save a fork starts from. */
export function startOf({ stem, change, bits = 0, morale = 0 }: Fork): string {
  const snap = JSON.parse(unpack(stem)) as RunSnapshot;
  if (change !== undefined) applyChange(snap, change);
  snap.bits = Math.max(0, snap.bits + bits);
  snap.playerHealth = Math.min(SHIPPED_MAX, snap.playerHealth + morale);
  // In a pool made deep (payoffs.ts) the morale missing stays what it was.
  snap.playerHealth += HEALTH.playerHealthMax - SHIPPED_MAX;
  return JSON.stringify(snap);
}

/** The chooser, by the fork's way through its event where it has one. */
export function strategyOn({ stem, way }: Fork, chooser: Chooser): FuzzStrategy {
  const base = strategyOf(chooser);
  return way === undefined ? base : going(base, stem.event!, way);
}

/** The rest of the run, or `null` where the fork's way was barred. */
export function playFork(fork: Fork, chooser: Chooser): Forked | null {
  const { stem } = fork;
  try {
    const played = follow(stem.seed, strategyOn(fork, chooser), { start: startOf(fork) });
    // The harness counts the acts cleared from the save on.
    return { ...played, cleared: played.won ? 3 : stem.act - 1 + played.cleared, id: stem.id };
  } catch (error) {
    if (error instanceof Barred) return null;
    throw error;
  }
}

/** What a run holds, and the morale it has paid since the save. */
export interface Held {
  readonly bits: number;
  readonly packets: readonly string[];
  readonly daemons: readonly string[];
  readonly units: readonly string[];
  readonly paid: number;
}
export interface Taken {
  readonly before: Held;
  readonly after: Held;
  /** Fights still to come as the event opened, by act. */
  readonly fights: ByAct;
}

/** Play a stem's event by the fork's way and stop at the next step on the
 *  map; `null` where the way was barred. */
export function takeWay(fork: Fork, chooser: Chooser): Taken | null {
  const worths = loadWorths();
  let paid = 0;
  let before: Held | undefined;
  let after: Held | undefined;
  let fights: ByAct | undefined;
  try {
    runOne(fork.stem.seed, strategyOn(fork, chooser), {
      ...botOptions('plain'),
      start: startOf(fork),
      observe: (bus) => {
        bus.on('run:poolChanged', (change) => (paid += change.before - change.after));
      },
      onMove: (run) => {
        const held: Held = {
          bits: run.bits,
          packets: [...run.cache],
          daemons: run.daemons.map((d) => d.id),
          units: run.team.map((u) => u.archetype),
          paid,
        };
        before ??= held;
        fights ??= toCome(worths, run);
        if (run.activeEvent !== null) return;
        after = held;
        return 'stop';
      },
    });
  } catch (error) {
    if (error instanceof Barred) return null;
    throw error;
  }
  if (after === undefined) throw new Error(`${fork.stem.id}: the event never led back to the map`);
  return { before: before!, after, fights: fights! };
}

/** Every way through an event: a choice for each page it can come to, the
 *  pages with one choice left out. */
export function waysThrough(event: string): Record<string, string>[] {
  const def = getEvent(event)!;
  const from = (pageId: string, seen: readonly string[]): Record<string, string>[] => {
    if (seen.includes(pageId)) return [{}];
    const { choices } = def.pages[pageId]!;
    return choices.flatMap((choice) => {
      const next = [
        ...new Set(choice.outcomes.map((o) => o.next).filter((n) => typeof n === 'string')),
      ];
      let ways: Record<string, string>[] = [choices.length > 1 ? { [pageId]: choice.id! } : {}];
      for (const page of next)
        ways = ways.flatMap((w) =>
          from(page, [...seen, pageId]).map((more) => ({ ...w, ...more })),
        );
      return ways;
    });
  };
  const ways = from(def.entry, []);
  return [...new Map(ways.map((w) => [JSON.stringify(w), w])).values()];
}
