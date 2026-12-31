/**
 * What each way through an event is worth, read twice.
 *
 * - *By what it leaves.* The event is played from its save by that way, with
 *   the fight it may start, up to the next step on the map. What the run then
 *   holds is priced, against what it held, by the lab's other readings. There
 *   is little noise in it, but it is blind to what a way sets up for a later
 *   event.
 * - *By the rest of the run* (payoffs.ts), which sees everything and is very
 *   noisy: it checks the first.
 */

import { EVENT_IDS, getEvent } from '../../src/config/events';
import { waysThrough, type Held, type Stem } from './forks';
import type { MeasureOptions } from './measure';
import type { Patch } from './patch';
import { BITS, playForks, playWays, type Payoff } from './payoffs';
import type { Chooser } from './play';
import { groupedMean, meanOf, type Mean } from './stats';
import { healsUnder } from './under';
import { loadWorths, total, type ByAct, type Worths } from './valued';

/** What bits and the paying daemons save from here to the run's end: read at
 *  the acts' starts, and between them by the fights still to come. */
export function payoffAt(
  payoffs: readonly Payoff[],
  what: string,
  worths: Worths,
  fights: ByAct,
): number {
  const sum = (list: readonly number[]): number => list.reduce((s, f) => s + f, 0);
  const left = sum(fights);
  const starts = [1, 2, 3, 4].map((act) => ({
    left: sum(worths.fights.slice(act - 1)),
    saved: act === 4 ? 0 : payoffs.find((p) => p.what === what && p.act === act)!.saved.mean,
  }));
  const next = starts.findIndex((s) => s.left < left);
  if (next <= 0) return starts[next === 0 ? 0 : 3]!.saved;
  const [from, to] = [starts[next - 1]!, starts[next]!];
  return to.saved + ((from.saved - to.saved) * (left - to.left)) / (from.left - to.left);
}

/** What a daemon saves a whole run over the sum of what it saves its fights,
 *  by the ones read both ways. Under one, since the runs are the better
 *  chooser's, whose fights cost less, and a run without a daemon may come by
 *  it later. */
export function runScale(worths: Worths, payoffs: readonly Payoff[]): number {
  const from = (act: number): ByAct =>
    worths.fights.map((f, a) => (a < act - 1 ? 0 : f)) as unknown as ByAct;
  const both = payoffs.filter((p) => worths.daemons[p.what] !== undefined);
  const sum = (value: (p: Payoff) => number): number => both.reduce((s, p) => s + value(p), 0);
  return sum((p) => p.saved.mean) / sum((p) => total(worths.daemons[p.what], from(p.act)));
}

/** What a run holds, in morale over the fights to come. */
export function priceOf(
  held: Held,
  fights: ByAct,
  worths: Worths,
  payoffs: readonly Payoff[],
  heals: ReadonlyMap<string, number> = healsUnder([]),
): number {
  const scale = runScale(worths, payoffs);
  const sum = (ids: readonly string[], value: (id: string) => number): number =>
    ids.reduce((s, id) => s + value(id), 0);
  return (
    -held.paid +
    (held.bits / BITS) * payoffAt(payoffs, `${BITS} bits`, worths, fights) +
    sum(
      held.packets,
      (id) => heals.get(id) ?? scale * Math.max(0, ...Object.values(worths.packets[id]!)),
    ) +
    sum(held.daemons, (id) =>
      worths.daemons[id] !== undefined
        ? scale * total(worths.daemons[id], fights)
        : payoffAt(payoffs, id, worths, fights),
    ) +
    scale * sum(held.units, (id) => total(worths.units[id] ?? worths.granted[id], fights))
  );
}

export interface EventWay {
  readonly event: string;
  readonly way: Readonly<Record<string, string>>;
  /** The labels chosen, page by page. */
  readonly labels: readonly string[];
  /** Morale the run is better off by, for having come here and gone this way. */
  readonly leaves: Mean;
  /** The same less the mean of the event's other ways, by what each leaves
   *  and by the rest of the run. */
  readonly over: Mean;
  readonly overByRun: Mean;
  /** Of those saves, the share on which no other way leaves more. */
  readonly best: number;
  /** Of all the event's saves, the share where the way could be taken. */
  readonly open: number;
}

export interface EventsAsked {
  readonly only?: readonly string[];
  /** The game's data changed. */
  readonly patch?: readonly Patch[];
  /** What the things the ways leave are worth, if not the lab's own reading. */
  readonly worths?: Worths;
  /** What each healing packet heals, under a change to one. */
  readonly heals?: ReadonlyMap<string, number>;
}

/** Every way through every event: by what it leaves on up to `n` saves of the
 *  event, and by the rest of the run on up to `runs` of them. */
export async function readEvents(
  stems: readonly Stem[],
  payoffs: readonly Payoff[],
  { n, runs }: { n: number; runs: number },
  chooser: Chooser,
  options: MeasureOptions,
  { only = EVENT_IDS, patch = [], worths = loadWorths(), heals = healsUnder([]) }: EventsAsked = {},
): Promise<EventWay[]> {
  const plan = only.flatMap((event) => {
    const mine = stems.filter((s) => s.event === event).slice(0, n);
    return waysThrough(event).map((way) => ({ event, way, mine }));
  });
  const taken = await playWays(
    plan.flatMap(({ way, mine }) => mine.map((stem) => ({ stem, way }))),
    chooser,
    options,
    patch,
  );
  let at = 0;
  const sides = plan.map((side) => ({
    ...side,
    left: taken
      .slice(at, (at += side.mine.length))
      .map((t) =>
        t === null
          ? null
          : priceOf(t.after, t.fights, worths, payoffs, heals) -
            priceOf(t.before, t.fights, worths, payoffs, heals),
      ),
  }));
  // The rest of the run, only on the saves where every way can be taken.
  const open = new Map(
    only.map((event) => {
      const ways = sides.filter((s) => s.event === event);
      const all = ways[0]!.mine
        .map((_, i) => i)
        .filter((i) => ways.every((s) => s.left[i] !== null));
      return [event, all];
    }),
  );
  const forks = sides.flatMap((side, s) =>
    open
      .get(side.event)!
      .slice(0, runs)
      .map((i) => ({ s, i, fork: { stem: side.mine[i]!, way: side.way } })),
  );
  const rest = await playForks(
    forks.map(({ fork }) => fork),
    chooser,
    true,
    options,
  );
  const paid = new Map(forks.map(({ s, i }, k) => [`${s} ${i}`, rest[k]!.paid]));
  return sides.map((side, s): EventWay => {
    const others = sides.flatMap((o, k) => (o.event === side.event && k !== s ? [k] : []));
    const both = open.get(side.event)!;
    const grouped = (some: readonly number[], value: (i: number) => number): Mean =>
      groupedMean(some.map((i) => ({ group: side.mine[i]!.seed, value: value(i) })));
    return {
      event: side.event,
      way: side.way,
      labels: Object.entries(side.way).map(
        ([page, id]) => getEvent(side.event)!.pages[page]!.choices.find((c) => c.id === id)!.label,
      ),
      leaves: grouped(both, (i) => side.left[i]!),
      over: grouped(
        both,
        (i) => side.left[i]! - meanOf(others.map((k) => sides[k]!.left[i]!)).mean,
      ),
      overByRun: grouped(
        both.slice(0, runs),
        (i) => meanOf(others.map((k) => paid.get(`${k} ${i}`)!)).mean - paid.get(`${s} ${i}`)!,
      ),
      best:
        both.filter((i) => others.every((k) => side.left[i]! >= sides[k]!.left[i]!)).length /
        both.length,
      open: side.left.filter((l) => l !== null).length / side.left.length,
    };
  });
}

const pm = ({ mean, se }: Mean): string =>
  `${mean < 0 ? '−' : '+'}${Math.abs(mean).toFixed(1)} ± ${se.toFixed(1)}`.padStart(13);

export const eventsText = (ways: readonly EventWay[]): string =>
  [
    'morale a run is better off for going this way: what it leaves, that over the other ways, the same by the rest of the run, and the saves it is best on',
    ...EVENT_IDS.flatMap((event) => {
      const mine = ways.filter((w) => w.event === event);
      return [
        `${event}, ${mine[0]!.leaves.n} saves, ${mine[0]!.overByRun.n} runs a way`,
        ...mine.map(
          (w) =>
            `  ${pm(w.leaves)} ${pm(w.over)} ${pm(w.overByRun)} ${(100 * w.best).toFixed(0).padStart(4)} %   ${w.labels.join(' > ')}`,
        ),
      ];
    }),
  ].join('\n');
