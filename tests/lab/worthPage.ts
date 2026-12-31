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
import { bandPlot, esc, gapPlot, writePage } from './page';
import { BITS, PAYING_DAEMONS, type Payoff } from './payoffs';
import type { Mean } from './stats';
import type { EventWay } from './ways';
import { ACTS, middles, type ItemWorth, type UnitWorth } from './worth';

const signed = (value: number, digits = 2): string => {
  const size = Math.abs(value).toFixed(digits);
  return Number(size) === 0 ? size : `${value < 0 ? '−' : '+'}${size}`;
};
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

/** One thing for sale: the morale it saves a run that has it from the start
 *  of act 1 on, or in the one fight a packet is kept for. */
export interface Offer {
  readonly item: string;
  readonly group: 'fight' | 'pays' | 'packet';
  readonly price: number;
  readonly saves: Mean;
}

export function offers(
  items: readonly ItemWorth[],
  payoffs: readonly Payoff[],
  fights: readonly number[],
  scale: number,
): Offer[] {
  const kept = (i: ItemWorth): Mean =>
    KINDS.map((k) => i.byKind[k]).reduce((a, b) => (b.mean > a.mean ? b : a));
  return [
    ...items.map((i): Offer => ({
      item: i.item,
      group: i.kind === 'daemon' ? 'fight' : 'packet',
      price: i.price,
      saves:
        i.kind === 'packet'
          ? kept(i)
          : {
              n: i.all.n,
              sd: NaN,
              mean: scale * i.byAct.reduce((sum, m, a) => sum + m.mean * fights[a]!, 0),
              se:
                scale * Math.sqrt(i.byAct.reduce((sum, m, a) => sum + (m.se * fights[a]!) ** 2, 0)),
            },
    })),
    ...PACKETS.flatMap((p): Offer[] =>
      p.effect.op === 'healPool'
        ? [
            {
              item: p.id,
              group: 'packet',
              price: PRICES.packets.byId[p.id] ?? PRICES.packets.default,
              saves: { n: NaN, sd: NaN, mean: p.effect.amount, se: 0 },
            },
          ]
        : [],
    ),
    ...PAYING_DAEMONS.map((id): Offer => ({
      item: id,
      group: 'pays',
      price: PRICES.daemons.byId[id] ?? PRICES.daemons.default,
      saves: payoffs.find((p) => p.what === id && p.act === 1)!.saved,
    })),
  ];
}

const GROUPS = {
  fight: 'Daemons that act in a fight',
  pays: 'Daemons that pay in bits, or change what is on offer',
  packet: 'Packets',
} as const;

function offersTable(list: readonly Offer[]): string {
  const for10 = (o: Offer): number => (10 * o.saves.mean) / o.price;
  return table(
    ['', '#Price', '#Morale it saves', 'For every 10 bits', '#'],
    (['fight', 'pays', 'packet'] as const)
      .map((group) => {
        const mine = list.filter((o) => o.group === group).sort((a, b) => for10(b) - for10(a));
        const reach = group === 'packet' ? 10 : 20;
        return (
          `<tr class="group"><td colspan="5">${GROUPS[group]} <span class="quiet">(${group === 'packet' ? 'in the one fight it does most in' : 'over a whole run'}; plots run to ${reach})</span></td></tr>` +
          mine
            .map((o) => {
              const each = { mean: for10(o), se: (10 * o.saves.se) / o.price };
              return (
                `<tr><td>${esc(itemName(o.item))}</td><td class="num quiet">${o.price}</td><td class="num">${pm(o.saves, 1)}</td>` +
                `<td>${bandPlot(each, [0, 0], reach, 'within')}</td><td class="num">${signed(each.mean, 1)}</td></tr>`
              );
            })
            .join('')
        );
      })
      .join(''),
  );
}

function itemsTable(items: readonly ItemWorth[]): string {
  return table(
    ['', '#Act 1', '#Act 2', '#Act 3', '#Normal', '#Elite', '#Boss'],
    (['daemon', 'packet'] as const)
      .map(
        (kind) =>
          `<tr class="group"><td colspan="7">${kind === 'daemon' ? 'Daemons, a fight' : 'Packets, fired once'}</td></tr>` +
          items
            .filter((i) => i.kind === kind)
            .sort((a, b) => b.all.mean - a.all.mean)
            .map(
              (i) =>
                `<tr><td>${esc(itemName(i.item))}</td>${[...i.byAct, ...KINDS.map((k) => i.byKind[k])].map((m) => `<td class="num">${pm(m)}</td>`).join('')}</tr>`,
            )
            .join(''),
      )
      .join(''),
  );
}

function payoffsTable(payoffs: readonly Payoff[]): string {
  const at = (what: string, act: number): Mean =>
    payoffs.find((p) => p.what === what && p.act === act)!.saved;
  return table(
    ['Had from the start of', '#Act 1', '#Act 2', '#Act 3'],
    [...new Set(payoffs.map((p) => p.what))]
      .sort((a, b) => at(b, 1).mean - at(a, 1).mean)
      .map(
        (what) =>
          `<tr><td>${esc(itemName(what))}</td>${ACTS.map((act) => `<td class="num">${pm(at(what, act), 1)}</td>`).join('')}</tr>`,
      )
      .join(''),
  );
}

/** Whether the two readings of a way lie over three standard errors apart: of
 *  some 45 ways, chance alone would do that to one in eight pages. */
const disagree = ({ over, overByRun }: EventWay): boolean =>
  Math.abs(over.mean - overByRun.mean) > 3 * Math.hypot(over.se, overByRun.se);

function eventsTable(ways: readonly EventWay[]): string {
  return table(
    [
      'Way through',
      'What it leaves the run',
      '#Better off by',
      '#Best on',
      '#Over its other ways',
      '#The same, by the rest of the run',
    ],
    EVENT_IDS.map((event) => {
      const mine = ways
        .filter((w) => w.event === event)
        .sort((a, b) => b.leaves.mean - a.leaves.mean);
      return (
        `<tr class="group"><td colspan="6">${esc(getEvent(event)!.name)} <span class="quiet">(${mine[0]!.leaves.n} saves)</span></td></tr>` +
        mine
          .map(
            (w) =>
              `<tr><td class="words">${esc(w.labels.join(' → '))}</td><td>${gapPlot(w.leaves, null, 15)}</td><td class="num">${pm(w.leaves, 1)}</td>` +
              `<td class="num">${(100 * w.best).toFixed(0)} %</td><td class="num quiet">${pm(w.over, 1)}</td><td class="num quiet">${pm(w.overByRun, 1)}${disagree(w) ? ' <strong>≠</strong>' : ''}</td></tr>`,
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
  /** `runScale` (ways.ts). */
  readonly scale: number;
  readonly chooser: string;
}

export function worthPage(
  { info }: Supply,
  { units, items, payoffs, events, fights, scale, chooser }: WorthReading,
): string {
  const bit = payoffs.find((p) => p.what === `${BITS} bits` && p.act === 1)!.saved;
  const lead = `<p class="sub">The game as it is at ${headCommit()}, read on ${new Date().toISOString().slice(0, 10)}. Everything here is morale saved, so more is better. ± is one standard error, and a plot's line is two each way.</p>`;
  const body =
    `<h2>Units</h2><p>A fight with one more of the unit in the deck, against the same fight with one more card drawn at random from the draft. The dashed mark is the middle unit of its rarity; the dot is blue where the unit is surely above that and red where it is surely below.</p>` +
    unitsTable(units) +
    `<h2>What each item saves for its price</h2><p>A daemon that acts in a fight is read in single fights, added up over a run's ${fights.map((f) => f.toFixed(1)).join(', ')} fights by act, and multiplied by ${scale.toFixed(2)}, which is what Mars and the Leech Jar save a whole run over what they save its fights. One that pays in bits is read over whole runs. For scale: ${BITS} bits in hand at the start save a run ${pm(bit, 1)} morale.</p>` +
    offersTable(offers(items, payoffs, fights, scale)) +
    `<h2>Where an item does its work</h2><p>The same fights with it and without it.</p>` +
    itemsTable(items) +
    `<h2>Over the rest of a run</h2><p>Runs played on from the start of an act, with it and without it, to the end. The Leech Jar and Mars are in both tables, to hold one against the other.</p>` +
    payoffsTable(payoffs) +
    `<h2>Events</h2><p>Each way through an event, from the same saves. <em>Better off by</em> prices what the run holds on its next step on the map, against what it held as the event opened: morale, bits, packets, daemons and units, each at its worth in the tables above. It can't see what a way sets up for a later event. The last column plays those runs to their ends instead, which sees everything and is much noisier; ≠ marks a way whose two readings lie over three standard errors apart, so neither settles it.</p>` +
    eventsTable(events);
  return writePage('worth.html', 'What everything is worth', lead, body, {
    fights:
      `Units, daemons and packets: fights from ${info.count} whole runs (seeds ${info.from} to ${info.from + info.count - 1}, played at ${info.commit}), each opened again from the run's save. ` +
      `Bits, offers and events: runs played on from saves of ${esc(chooser)}, taken at an act's start or as the event opens.`,
    bot: `In a fight, ${esc(BOTS.plain)}. The searching bot orders the units and the items alike, loses about a third less, and gets less out of most items. Between fights, ${esc(chooser)}.`,
    paired:
      'Each number is a difference between two versions of the same fight, or of the same run, one with the thing and one without. The standard errors allow for one run giving several of the fights.',
    differed:
      "In single fights, each unit's stats are rolled again from its type and level on both sides. An added unit comes at the level a recruit comes at on average. Everywhere here the morale is made too deep to run out, so a run that would have died plays on, and what it pays counts.",
  });
}
