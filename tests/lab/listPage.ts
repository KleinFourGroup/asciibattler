/** The page of `npm run lab -- list`: changes to sign, row by row. */

import { BOTS } from './bots';
import { headCommit } from './doors';
import { placeOf } from './ladders';
import { f1 } from './levels';
import { nameOf, type ListRead, type Other, type RowRead } from './list';
import { bandPlot, esc, writePage } from './page';
import { paired, type Played } from './play';
import type { Ground, Read } from './reads';
import type { Mean } from './stats';

const minus = (value: number | string): string => String(value).replace('-', '−');
const pm = (m: Mean, digits = 1): string =>
  `${minus(m.mean.toFixed(digits))} <span class="pm">± ${m.se.toFixed(digits)}</span>`;
const signed = (m: Mean, digits = 1): string =>
  `${Number(m.mean.toFixed(digits)) > 0 ? '+' : ''}${pm(m, digits)}`;
const share = (part: number): string => `${(100 * part).toFixed(0)} %`;
const word = (n: number): string =>
  ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? String(n);
const capital = (text: string): string => text[0]!.toUpperCase() + text.slice(1);

/** Where a cost lies in its band, said as surely as it was read. */
export function landing({ mean, se }: Mean, band: readonly [number, number]): string {
  const [low, high] = band;
  const side = mean > (low + high) / 2 ? high : low;
  const name = side === high ? 'top' : 'bottom';
  switch (placeOf({ mean, se }, band)) {
    case 'in its band':
      return 'surely inside its band';
    case 'on the line':
      return mean >= low && mean <= high
        ? `inside its band, too near the ${name} to be sure`
        : `just past the ${name} of its band, too near to be sure`;
    case 'out':
      return `surely ${side === high ? 'above' : 'below'} its band`;
  }
}

/** A row's readings on one scale, wide enough for them all. */
function plotOf({ scale, before, alone, together, instead }: RowRead): {
  range: readonly [number, number];
  plot: (m: Mean) => string;
} {
  const all = [before, alone, ...(together === undefined ? [] : [together]), ...instead];
  const ends = all.flatMap(({ reads: m }) => [m.mean - 2 * m.se, m.mean + 2 * m.se]);
  const [low, high] = scale.band;
  const span = Math.max(high, ...ends) - Math.min(low, ...ends);
  const step = span > 8 ? 5 : span > 3 ? 1 : 0.5;
  const min = Math.min(0, Math.floor(Math.min(low, ...ends) / step) * step);
  const max = Math.ceil((Math.max(high, ...ends) + step / 5) / step) * step;
  return {
    range: [min, max],
    plot: (m) => {
      const tone = placeOf(m, scale.band) !== 'out' ? 'within' : m.mean > high ? 'over' : 'under';
      return bandPlot(m, scale.band, max, tone, min);
    },
  };
}

function rowCard(read: RowRead, k: number): string {
  const { row, scale, before, alone, together, instead } = read;
  const { range, plot } = plotOf(read);
  const digits = row.of.kind === 'encounter' ? 1 : 2;
  const encounter = row.of.kind === 'encounter';
  const line = (says: string, quiet: string, { reads, moved, shape }: Read, now = false): string =>
    `<tr><td class="words">${esc(says)}${quiet === '' ? '' : `<br><span class="quiet">${quiet}</span>`}</td>` +
    `<td>${plot(reads)}</td><td class="num">${pm(reads, digits)}</td>` +
    `<td class="num">${now ? '' : signed(moved, digits)}</td>` +
    (shape === undefined
      ? ''
      : `<td class="num">${f1(shape.turns)}</td><td class="num">${share(shape.free)}</td><td class="num">${shape.worst} or more</td>`) +
    `</tr>`;
  const act = row.of.act === undefined ? '' : `, act ${row.of.act}`;
  const lands = `${landing(alone.reads, scale.band)}`;
  const does = encounter
    ? `The average fight costs ${pm(alone.reads, digits)} morale where it cost ${pm(before.reads, digits)}, against an aim of ${scale.aim} and a band of ${scale.band.join(' to ')}: ${lands}.`
    : `It reads ${pm(alone.reads, digits)} where it read ${pm(before.reads, digits)}, in ${scale.measures}, with a band of ${scale.band.map(minus).join(' to ')}: ${lands}.`;
  return (
    `<h2>${k}. ${esc(nameOf(row.of))}${act}: ${esc(row.says)}</h2>` +
    `<p>${esc(row.why)}</p><p><strong>What it does.</strong> ${does}</p>` +
    `<div class="card"><table><thead><tr><th></th><th>On its band <span class="quiet">(${range.map(minus).join(' to ')})</span></th>` +
    `<th class="num">${encounter ? 'A fight costs' : 'Reads'}</th><th class="num">Moves by</th>` +
    (encounter
      ? `<th class="num">Turns</th><th class="num">Free fights</th><th class="num">Worst in ten</th>`
      : '') +
    `</tr></thead><tbody>${line('As it is now', '', before, true)}${line(row.says, 'this row', alone)}` +
    (together === undefined ? '' : line('With the whole list', '', together)) +
    instead
      .map((a, i) => {
        const also = a.others === undefined ? '' : `; moves ${encounters(surely(a.others).length)}`;
        return line(row.instead![i]!.says, `instead of it${also}`, a);
      })
      .join('') +
    `</tbody></table></div>`
  );
}

const encounters = (n: number): string => `${word(n)} other encounter${n === 1 ? '' : 's'}`;
const surely = (others: readonly Other[]): Other[] =>
  others.filter((o) => Math.abs(o.moved.mean) > 2 * o.moved.se);

function othersPart(others: readonly Other[] | null): string {
  if (others === null)
    return `<p>No other encounter: every number on this list belongs to the encounters named above.</p>`;
  const moved = surely(others);
  const table = (these: readonly Other[]): string =>
    `<div class="card"><table><thead><tr><th>Act</th><th>Encounter</th><th class="num">A fight costs</th><th class="num">Moves by</th></tr></thead><tbody>` +
    these
      .map(
        (o) =>
          `<tr><td>${o.act}</td><td class="words">${esc(o.name)}</td><td class="num">${pm(o.before)}</td><td class="num">${signed(o.moved, 2)}</td></tr>`,
      )
      .join('') +
    `</tbody></table></div>`;
  return (
    `<p>${capital(word(moved.length))} of the ${others.length} other encounters surely moved, by the plain bot. By chance alone about one in twenty would.</p>` +
    (moved.length > 0 ? table(moved) : '') +
    `<details><summary>All ${others.length} other encounters</summary>${table(others)}</details>`
  );
}

const winRate = (runs: readonly Played[]): Mean => {
  const p = runs.filter((r) => r.won).length / runs.length;
  return {
    n: runs.length,
    mean: 100 * p,
    sd: NaN,
    se: 100 * Math.sqrt((p * (1 - p)) / runs.length),
  };
};

function runsPart({ before, after, moved }: ListRead['runs']): string {
  const [only, lost, p] = paired(after, before);
  const cleared = (runs: readonly Played[], act: number): string =>
    share(runs.filter((r) => r.cleared >= act).length / runs.length);
  const row = (name: string, runs: readonly Played[]): string =>
    `<tr><td>${name}</td>${[1, 2].map((act) => `<td class="num">${cleared(runs, act)}</td>`).join('')}<td class="num">${pm(winRate(runs))} %</td></tr>`;
  const sure = Math.abs(moved.mean) > 2 * moved.se;
  return (
    `<div class="card"><table><thead><tr><th>${before.length} runs</th><th class="num">Past act 1</th><th class="num">Past act 2</th><th class="num">Won</th></tr></thead><tbody>` +
    row('As it is now', before) +
    row('With the list', after) +
    `</tbody></table></div>` +
    `<p>On the same seeds, ${only} runs are won only with the list and ${lost} only without it${p < 0.05 ? ', which is more than chance would give' : `: ${p < 0.2 ? 'a lean, not a proof' : 'chance alone gives a gap like that'} (p ${p.toFixed(2)})`}. ` +
    `Counting morale instead, in a pool too deep to run out, a whole run pays ${pm({ ...moved, mean: Math.abs(moved.mean) })} ${moved.mean <= 0 ? 'less' : 'more'} with the list${sure ? '' : ', which can’t be told from nothing'}.</p>`
  );
}

export function listPage(
  file: string,
  read: ListRead,
  { supply: { info }, chooser }: Pick<Ground, 'supply' | 'chooser'>,
  { n, seeds }: { n: number; seeds: readonly number[] },
): string {
  const { list, rows, others, runs } = read;
  const lead =
    `<p class="sub">Read on the game at ${headCommit()}, ${new Date().toISOString().slice(0, 10)}. Nothing here has been changed in the game.</p>` +
    `<p>${esc(list.lead)}</p>`;
  const met = rows.filter((r) => r.fights !== undefined);
  const borrowed = met.filter((r) => r.fights!.borrowed > 0);
  const kinds = new Set(rows.map((r) => r.row.of.kind));
  const body =
    rows.map((r, i) => rowCard(r, i + 1)).join('') +
    `<p class="quiet"><em>Free fights</em> are those that cost no morale, and <em>worst in ten</em> is what the hardest tenth of the fights cost. ± is one standard error: the true number is within two of them nineteen times in twenty. The bar behind each dot is the band you signed, and the line through it two standard errors each way.</p>` +
    `<h2>What else moves</h2>${othersPart(others)}` +
    rows
      .flatMap((r) =>
        r.instead.flatMap(({ others: moved }, i) =>
          moved === undefined
            ? []
            : `<p>And with <strong>${esc(r.row.instead![i]!.says)}</strong> instead:</p>${othersPart(moved)}`,
        ),
      )
      .join('') +
    `<h2>Whole runs</h2>${runsPart(runs)}`;
  return writePage(file, list.title, lead, body, {
    fights:
      `Fights from ${info.count} runs of the plain bot (seeds ${info.from} to ${info.from + info.count - 1}) that were made for this check: no reading and no ladder had used them, so the change wasn't picked by them. ` +
      `Up to ${n} fights for an encounter${kinds.size > 1 || !kinds.has('encounter') ? `, and up to ${3 * n} an act for anything else` : ''}. ` +
      (borrowed.length === 0
        ? ''
        : `Where the runs met an encounter too seldom, it is fought in place of another of its act and kind: ${borrowed.map((r) => `${r.fights!.borrowed} of ${r.fights!.own + r.fights!.borrowed} for ${esc(nameOf(r.row.of))}`).join(', ')}.`),
    bot:
      `An encounter's row is ${esc(BOTS.search)}. ${kinds.size > 1 || !kinds.has('encounter') ? 'A unit, an item and an event are read by the plain bot. ' : ''}` +
      `The whole runs are fought by the plain bot, which fights worse and so loses more runs than you would; it ${typeof chooser === 'string' ? 'drafts and buys by its old weights' : 'drafts, buys and takes events by what the lab found things to be worth'}.`,
    paired: `Every change is fought from the same saves as the game as it is, with the same dice, and <em>moves by</em> is the average difference save by save. The runs are paired by seed: ${seeds.length} seeds, ${seeds[0]} to ${seeds.at(-1)}, before and after.`,
    differed:
      "Each unit's stats are rolled again from its type and level, and in the fights the morale is made too deep to run out, so a fight's cost counts to its end. The decks are the plain bot's, not yours.",
  });
}
