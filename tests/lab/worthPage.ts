/** The page of `npm run lab -- worth`: what every unit, item and event is
 *  worth. */

import { EVENT_IDS, getEvent } from '../../src/config/events';
import { DAEMONS } from '../../src/config/daemons';
import { PACKETS } from '../../src/config/packets';
import { PRICES } from '../../src/config/prices';
import { RARITY_TIERS } from '../../src/config/units';
import { nameForArchetype } from '../../src/sim/archetypes';
import { BOTS } from './bots';
import { headCommit, type Supply } from './doors';
import { KINDS } from './levels';
import { esc, gapPlot, writePage } from './page';
import type { EventWay, Payoff } from './payoffs';
import type { Mean } from './stats';
import { ACTS, middles, type ItemWorth, type UnitWorth } from './worth';

const signed = (value: number, digits = 2): string =>
  `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(digits)}`;
const pm = ({ mean, se }: Mean, digits = 2): string =>
  `${signed(mean, digits)} <span class="pm">± ${se.toFixed(digits)}</span>`;
const itemName = (id: string): string =>
  [...DAEMONS, ...PACKETS].find((i) => i.id === id)?.name ?? id;
const table = (heads: readonly string[], rows: string): string =>
  `<div class="card"><table><thead><tr>${heads
    .map((h) => (h.startsWith('#') ? `<th class="num">${h.slice(1)}</th>` : `<th>${h}</th>`))
    .join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;

function unitsTable(units: readonly UnitWorth[]): string {
  const middle = middles(units);
  return table(
    [
      'Unit',
      'Against its rarity’s middle',
      '#All acts',
      '#From its middle',
      '#Act 1',
      '#Act 2',
      '#Act 3',
      '#Over no card',
    ],
    RARITY_TIERS.map((tier) => {
      const from = middle.get(tier)!;
      const mine = units
        .filter((u) => u.rarity === tier)
        .sort((a, b) => b.all.overAverage.mean - a.all.overAverage.mean);
      if (mine.length === 0) return '';
      return (
        `<tr class="group"><td colspan="8">${tier[0]!.toUpperCase()}${tier.slice(1)} <span class="quiet">(middle ${signed(from)})</span></td></tr>` +
        mine
          .map(
            (u) =>
              `<tr><td>${esc(nameForArchetype(u.unit))}</td><td>${gapPlot(u.all.overAverage, from, 2)}</td>` +
              `<td class="num">${pm(u.all.overAverage)}</td><td class="num">${signed(u.all.overAverage.mean - from)}</td>` +
              u.overAverage.map((m) => `<td class="num quiet">${signed(m.mean)}</td>`).join('') +
              `<td class="num quiet">${pm(u.all.overNothing)}</td></tr>`,
          )
          .join('')
      );
    }).join(''),
  );
}

/** Morale a daemon saves a run that owns it from the first fight to the last. */
export const overARun = (item: ItemWorth, fights: readonly number[]): number =>
  item.byAct.reduce((sum, m, a) => sum + m.mean * fights[a]!, 0);

function daemonsTable(items: readonly ItemWorth[], fights: readonly number[]): string {
  return table(
    [
      'Daemon',
      'A fight',
      '#A fight',
      '#Act 1',
      '#Act 2',
      '#Act 3',
      '#A whole run',
      '#Price',
      '#A run, for 10 bits',
    ],
    items
      .filter((i) => i.kind === 'daemon')
      .map((i) => ({ i, run: overARun(i, fights) }))
      .sort((a, b) => b.run / b.i.price - a.run / a.i.price)
      .map(
        ({ i, run }) =>
          `<tr><td>${esc(itemName(i.item))}</td><td>${gapPlot(i.all, 0, 3)}</td><td class="num">${pm(i.all)}</td>` +
          i.byAct.map((m) => `<td class="num quiet">${signed(m.mean)}</td>`).join('') +
          `<td class="num">${signed(run, 0)}</td><td class="num quiet">${i.price}</td><td class="num">${signed((10 * run) / i.price, 1)}</td></tr>`,
      )
      .join(''),
  );
}

function packetsTable(items: readonly ItemWorth[]): string {
  const best = (i: ItemWorth): number => Math.max(...KINDS.map((k) => i.byKind[k].mean));
  return table(
    [
      'Packet',
      '#In a normal fight',
      '#In an elite',
      '#In a boss',
      '#Price',
      '#At its best, for 10 bits',
    ],
    items
      .filter((i) => i.kind === 'packet')
      .sort((a, b) => best(b) / b.price - best(a) / a.price)
      .map(
        (i) =>
          `<tr><td>${esc(itemName(i.item))}</td>${KINDS.map((k) => `<td class="num">${pm(i.byKind[k])}</td>`).join('')}` +
          `<td class="num quiet">${i.price}</td><td class="num">${signed((10 * best(i)) / i.price, 1)}</td></tr>`,
      )
      .join(''),
  );
}

function payoffsTable(payoffs: readonly Payoff[]): string {
  const names = [...new Set(payoffs.map((p) => p.what))];
  const at = (what: string, act: number): Payoff =>
    payoffs.find((p) => p.what === what && p.act === act)!;
  return table(
    ['Owned from the act’s start', '#From act 1', '#From act 2', '#From act 3', '#Price'],
    names
      .sort((a, b) => at(b, 1).over.mean - at(a, 1).over.mean)
      .map((what) => {
        const daemon = DAEMONS.some((d) => d.id === what);
        const price = PRICES.daemons.byId[what] ?? PRICES.daemons.default;
        return (
          `<tr><td>${esc(daemon ? itemName(what) : what)}</td>` +
          ACTS.map((act) => `<td class="num">${pm(at(what, act).over, 1)}</td>`).join('') +
          `<td class="num quiet">${daemon ? price : ''}</td></tr>`
        );
      })
      .join(''),
  );
}

function eventsTable(ways: readonly EventWay[]): string {
  return table(
    ['Way through', 'Against its other ways', '#Over them', '#Runs won', '#Runs'],
    EVENT_IDS.map((event) => {
      const mine = ways
        .filter((w) => w.event === event && w.over.n > 0)
        .sort((a, b) => b.over.mean - a.over.mean);
      if (mine.length === 0) return '';
      return (
        `<tr class="group"><td colspan="5">${esc(getEvent(event)!.name)}</td></tr>` +
        mine
          .map(
            (w) =>
              `<tr><td class="words">${esc(w.labels.join(' → '))}</td><td>${gapPlot(w.over, 0, 15)}</td><td class="num">${pm(w.over, 1)}</td>` +
              `<td class="num quiet">${w.won.toFixed(0)} %</td><td class="num quiet">${w.over.n}</td></tr>`,
          )
          .join('')
      );
    }).join(''),
  );
}

export interface WorthReading {
  readonly units: readonly UnitWorth[];
  readonly items: readonly ItemWorth[];
  readonly payoffs: readonly Payoff[];
  readonly events: readonly EventWay[];
  /** Fights an act has in a run that finishes it. */
  readonly fights: readonly number[];
  readonly chooser: string;
}

export function worthPage(
  { info }: Supply,
  { units, items, payoffs, events, fights, chooser }: WorthReading,
): string {
  const lead = `<p class="sub">The game as it is at ${headCommit()}, read on ${new Date().toISOString().slice(0, 10)}. Everything here is morale saved, so more is better; ± is one standard error and a plot's line is two.</p>`;
  const body =
    `<h2>Units</h2><p>One more of the unit in the deck, against one more card drawn at random from the draft, in the same fights. The dashed mark is the middle unit of its rarity, and the dot is coloured where it is surely above (blue) or below (red) that.</p>` +
    unitsTable(units) +
    `<h2>Daemons that act in a fight</h2><p>The same fights with the daemon and without it. A whole run is its ${fights.map((f) => f.toFixed(1)).join(', ')} fights by act.</p>` +
    daemonsTable(items, fights) +
    `<h2>Packets</h2><p>Fired once, as the fight opens, on the best unit for it.</p>` +
    packetsTable(items) +
    `<h2>What pays in bits, or in what is on offer</h2><p>No single fight shows these, so whole runs are played on from the start of an act, with it and without it. The numbers are runs won, in points of a hundred. The last three also act in a fight and stand here to compare.</p>` +
    payoffsTable(payoffs) +
    `<h2>Events</h2><p>Each way through an event, from the same save, and the rest of the run after it: runs won, in points of a hundred, over the event's other ways.</p>` +
    eventsTable(events);
  return writePage('worth.html', 'What everything is worth', lead, body, {
    fights:
      `Units, daemons and packets: fights from ${info.count} whole runs (seeds ${info.from} to ${info.from + info.count - 1}, played at ${info.commit}), each opened again from the run's save. ` +
      `Bits, offers and events: the same seeds, played on from saves at an act's start or as the event opens.`,
    bot: `In a fight, ${esc(BOTS.plain)}: the searching one orders the units alike. Between fights, ${esc(chooser)}.`,
    paired:
      'Each number is a difference between two versions of the same fight, or of the same run, one with the thing and one without. The standard errors allow for one run giving several of the fights.',
    differed:
      "In the fights, each unit's stats are rolled again from its type and level on both sides, and the morale is made too deep to run out. An added unit comes at the level a recruit comes at on average.",
  });
}
