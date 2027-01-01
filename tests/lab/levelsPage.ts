/** The page of `npm run lab -- levels`: every encounter against the curve. */

import type { EncounterKind } from '../../src/config/encounters';
import { BOTS } from './bots';
import { TURNS } from './curve';
import { headCommit, type Supply } from './doors';
import { f1, KINDS, verdictOf, type ActAverage, type Level, type Verdict } from './levels';
import { bandPlot, esc, writePage } from './page';
import type { Mean } from './stats';

const pm = (m: Mean): string => `${f1(m.mean)} <span class="pm">± ${f1(m.se)}</span>`;
const KIND_NAMES = { normal: 'Normal fights', elite: 'Elites', boss: 'Bosses' } as const;
/** Morale at the right end of a kind's plots. */
const SCALE = { normal: 20, elite: 40, boss: 40 } as const;

const SIGNS: Record<Verdict, { sign: string; tone: 'over' | 'under' | 'within' }> = {
  'too hard': { sign: '▲', tone: 'over' },
  'too easy': { sign: '▼', tone: 'under' },
  'in its band': { sign: '', tone: 'within' },
  'on the line': { sign: '~', tone: 'within' },
  'too few to tell': { sign: '', tone: 'within' },
};

/** A kind's turns a fight, marked when they are surely outside its target. */
function turnsCell(kind: EncounterKind, turns: Mean): string {
  const verdict = verdictOf(turns, TURNS[kind]);
  const sign = verdict === 'too hard' ? '▲ ' : verdict === 'too easy' ? '▼ ' : '';
  return `<td class="num${sign === '' ? '' : ' verdict'}">${sign}${pm(turns)}</td>`;
}

function averagesTable(averages: readonly ActAverage[]): string {
  const row = (a: ActAverage): string => {
    const gap = a.asPaid.mean - a.aim;
    const near = Math.abs(gap) <= 2 * a.asPaid.se;
    return (
      `<tr><td>Act ${a.act}</td><td>${KIND_NAMES[a.kind]}</td><td class="num">${pm(a.asPaid)}</td>` +
      `<td class="num">${f1(a.aim)}</td><td class="${near ? 'quiet' : 'verdict'}">` +
      `${near ? 'at its aim' : `${f1(Math.abs(gap))} ${gap > 0 ? 'above' : 'below'}`}</td>` +
      `<td class="num">${pm(a.full)}</td><td class="num quiet">${pm(a.plain)}</td>` +
      `${turnsCell(a.kind, a.turns)}<td class="num quiet">${TURNS[a.kind].join(' to ')}</td></tr>`
    );
  };
  return (
    `<div class="card"><table><thead><tr><th>Act</th><th></th><th class="num">Morale a run pays</th><th class="num">Aim</th>` +
    `<th>Against the aim</th><th class="num">The whole fight</th><th class="num">Whole, plain bot</th><th class="num">Turns</th><th class="num">Target</th></tr></thead><tbody>` +
    averages.map(row).join('') +
    `</tbody></table></div>`
  );
}

function actTable(levels: readonly Level[]): string {
  const row = (l: Level): string => {
    const { sign, tone } = SIGNS[l.verdict];
    const more = [
      ...(l.fromEvents > 0 ? [`${l.fromEvents} from events`] : []),
      ...(l.borrowed > 0 ? [`${l.borrowed} borrowed`] : []),
    ];
    const fights = `${l.own + l.borrowed}${more.length > 0 ? ` (${more.join(', ')})` : ''}`;
    return (
      `<tr><td class="words">${esc(l.name)}${l.pooled ? '' : '<br><span class="quiet">from an event only</span>'}</td>` +
      `<td>${bandPlot(l.search, l.band, SCALE[l.kind], tone)}</td><td class="num">${pm(l.search)}</td>` +
      `<td class="num quiet">${l.band[0]} to ${l.band[1]}</td>` +
      `<td class="${tone === 'within' ? 'quiet' : 'verdict'}">${sign} ${l.verdict}</td>` +
      `<td class="num quiet">${pm(l.plain)}</td><td class="num quiet">${pm(l.turns)}</td>` +
      `<td class="quiet">${fights}</td></tr>`
    );
  };
  return (
    `<div class="card"><table><thead><tr><th>Encounter</th><th>Morale, on its band</th><th class="num">Whole fight</th><th class="num">Band</th>` +
    `<th>Reads as</th><th class="num">Plain bot</th><th class="num">Turns</th><th>Fights</th></tr></thead><tbody>` +
    KINDS.map((kind) => {
      const these = levels
        .filter((l) => l.kind === kind)
        .sort((a, b) => b.search.mean - a.search.mean);
      return `<tr class="group"><td colspan="8">${KIND_NAMES[kind]} <span class="quiet">(plots run from 0 to ${SCALE[kind]}; ${TURNS[kind].join(' to ')} turns)</span></td></tr>${these.map(row).join('')}`;
    }).join('') +
    `</tbody></table></div>`
  );
}

export function levelsPage(
  { info, doors }: Supply,
  {
    levels,
    averages,
  }: { readonly levels: readonly Level[]; readonly averages: readonly ActAverage[] },
  n: number,
): string {
  const other = levels.filter((l) => l.verdict !== verdictOf(l.asPaid, l.band)).length;
  const lead = `<p class="sub">The game as it is at ${headCommit()}, read on ${new Date().toISOString().slice(0, 10)}.</p>`;
  const body =
    `<h2>Each act's average fight</h2>` +
    `<p>What the searching bot's fights cost in morale, against the curve you signed. <em>A run pays</em> stops counting where the run's morale would have run out, which is how the curve was counted; <em>the whole fight</em> goes on to the end. ± is one standard error. <em>Turns</em> are a won fight's, against the average you signed for its kind, marked ▲ or ▼ when they are surely outside it.</p>` +
    averagesTable(averages) +
    `<h2>Every encounter</h2>` +
    `<p>The dot is the whole fight's average cost, its line two standard errors each way, and the bar behind it the band you signed for that act and kind. A fight is flagged only when the line clears the band; <em>on the line</em> means it can't be told yet. Counting only what a run pays, ${other === 0 ? 'no verdict' : `${other} verdicts`} would change.</p>` +
    [1, 2, 3]
      .map((act) => `<h2>Act ${act}</h2>${actTable(levels.filter((l) => l.act === act))}`)
      .join('');
  return writePage('levels.html', 'How hard every encounter is', lead, body, {
    fights:
      `Fights from ${info.count} whole runs of the plain bot (seeds ${info.from} to ${info.from + info.count - 1}, played at ${info.commit}), ${doors.length.toLocaleString('en-US')} in all, each opened again from the run's save. ` +
      `An encounter is read from up to ${n} of the fights its act's runs met, picked in an order that has nothing to do with the run; an event's fight is opened by the same choice in the same event. ` +
      `Where the runs met fewer than ${n}, the rest are <em>borrowed</em>: the encounter is fought in place of another of its act and kind. An act's average weighs each encounter by how often the runs met it.`,
    bot: `The level is ${esc(BOTS.search)}. The plain bot column is ${esc(BOTS.plain)}, on the same fights.`,
    paired:
      'Nothing here is a before and an after, so nothing is paired: there is one version of the game on this page.',
    differed:
      "Each unit's stats are rolled again from its type and level, and the morale is made too deep to run out. The decks are the plain bot's, drafted and bought by its weights, so a better drafter meets the same fights with a better deck.",
  });
}
