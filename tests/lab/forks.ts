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
import { pack, unpack } from './doors';
import { applyChange, type Change } from './fight';
import { follow, strategyOf, type Chooser, type Played } from './play';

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
class Barred extends Error {}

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

/** The rest of the run, or `null` where the fork's way was barred. */
export function playFork(
  { stem, change, bits = 0, morale = 0, way }: Fork,
  chooser: Chooser,
): Forked | null {
  const snap = JSON.parse(unpack(stem)) as RunSnapshot;
  if (change !== undefined) applyChange(snap, change);
  snap.bits = Math.max(0, snap.bits + bits);
  snap.playerHealth = Math.min(HEALTH.playerHealthMax, snap.playerHealth + morale);
  const base = strategyOf(chooser);
  try {
    const played = follow(stem.seed, way === undefined ? base : going(base, stem.event!, way), {
      start: JSON.stringify(snap),
    });
    // The harness counts the acts cleared from the save on.
    return { ...played, cleared: played.won ? 3 : stem.act - 1 + played.cleared, id: stem.id };
  } catch (error) {
    if (error instanceof Barred) return null;
    throw error;
  }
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
