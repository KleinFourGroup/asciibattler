/** What the readings flag, by the bars signed in round-15.5-spec.md (Open,
 *  calls 1 to 3): `npm run lab -- flags`. Every bar has to be passed surely,
 *  by two standard errors. */

import { aimOf } from './curve';
import type { Level } from './levels';
import type { Mean } from './stats';
import type { EventWay } from './ways';
import { middles, type UnitWorth } from './worth';
import type { Offer } from './worthPage';

/** Morale a fight a unit may lie from its rarity's middle. */
export const UNIT_BAR = 0.35;
/** How many times the middle of its kind an item may save for its price. */
export const ITEM_TIMES = 2;
/** The share of saves one way is best on, and the morale it leaves over the
 *  next way that differs, for an event to be one-sided. */
export const EVENT_SHARE = 0.9;
export const EVENT_MARGIN = 2;

export interface Flag {
  readonly kind: 'encounter' | 'unit' | 'item' | 'event';
  readonly id: string;
  /** An encounter's act, from 1. */
  readonly act?: number;
  /** Which way it has to go: an encounter to cost more, a unit or an item to
   *  save more. An event goes neither way. */
  readonly up?: boolean;
  /** What it reads against its bar. */
  readonly says: string;
}

export const encounterFlags = (levels: readonly Level[]): Flag[] =>
  levels
    .filter((l) => l.verdict === 'too hard' || l.verdict === 'too easy')
    .map((l) => ({
      kind: 'encounter',
      id: l.encounter,
      act: l.act,
      up: l.verdict === 'too easy',
      says: `${l.verdict}: ${l.search.mean.toFixed(1)} ± ${l.search.se.toFixed(1)} morale, its band ${l.band.join(' to ')}, its aim ${aimOf(l.act, l.kind)}`,
    }));

export function unitFlags(units: readonly UnitWorth[]): Flag[] {
  const middle = middles(units);
  return units.flatMap((u): Flag[] => {
    const { mean, se } = u.all.overAverage;
    const gap = mean - middle.get(u.rarity)!;
    if (Math.abs(gap) - 2 * se <= UNIT_BAR) return [];
    const says = `${Math.abs(gap).toFixed(2)} ± ${se.toFixed(2)} ${gap < 0 ? 'under' : 'over'} the ${u.rarity} middle`;
    return [{ kind: 'unit', id: u.unit, up: gap < 0, says }];
  });
}

export const median = (values: readonly number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
};

/** Daemons are held against daemons and packets against packets. */
export const sameKind = (a: Offer, b: Offer): boolean =>
  (a.group === 'packet') === (b.group === 'packet');

/** What an item saves for its price, as a multiple of its kind's middle. */
export function timesMiddle(offer: Offer, offers: readonly Offer[]): Pick<Mean, 'mean' | 'se'> {
  const middle = median(
    offers.filter((o) => sameKind(o, offer)).map((o) => o.saves.mean / o.price),
  );
  const per = middle * offer.price;
  return { mean: offer.saves.mean / per, se: offer.saves.se / per };
}

export const itemFlags = (offers: readonly Offer[]): Flag[] =>
  offers.flatMap((o): Flag[] => {
    const { mean, se } = timesMiddle(o, offers);
    const over = mean - 2 * se > ITEM_TIMES;
    if (!over && mean + 2 * se >= 1 / ITEM_TIMES) return [];
    const says = `${mean.toFixed(1)} ± ${se.toFixed(1)} times what its kind saves for the price`;
    return [{ kind: 'item', id: o.item, up: !over, says }];
  });

/** An event's best way, and how far it is over the next that differs. */
export function sidedness(ways: readonly EventWay[]): { best: EventWay; margin: number } {
  const [best, ...others] = [...ways].sort((a, b) => b.leaves.mean - a.leaves.mean);
  const next = others.find((w) => best!.leaves.mean - w.leaves.mean > 0.05);
  return { best: best!, margin: next === undefined ? 0 : best!.leaves.mean - next.leaves.mean };
}

export const eventFlags = (ways: readonly EventWay[]): Flag[] =>
  [...new Set(ways.map((w) => w.event))].flatMap((event): Flag[] => {
    const { best, margin } = sidedness(ways.filter((w) => w.event === event));
    if (best.best < EVENT_SHARE || margin < EVENT_MARGIN) return [];
    const says = `"${best.labels.join(' → ')}" is best on ${(100 * best.best).toFixed(0)} %, by ${margin.toFixed(1)} morale`;
    return [{ kind: 'event', id: event, says }];
  });
