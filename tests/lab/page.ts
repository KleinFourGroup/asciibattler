/**
 * The form every page of the lab takes: a self-contained HTML file whose
 * tables carry their own small plots, and at its foot what stands behind the
 * numbers: which fights, by which bot, how many and paired with what, and
 * what differed besides the change.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const PAGES = join('output', 'lab', 'pages');

export interface Behind {
  readonly fights: string;
  readonly bot: string;
  readonly paired: string;
  readonly differed: string;
}

export const esc = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A mark on a row's scale: where the value lies, two standard errors each
 *  way, and the band it is read against. */
export function bandPlot(
  { mean, se }: { readonly mean: number; readonly se: number },
  [low, high]: readonly [number, number],
  max: number,
  tone: 'over' | 'under' | 'within',
  min = 0,
): string {
  const W = 200;
  const reach = Number.isNaN(se) ? 0 : 2 * se;
  const x = (value: number): number =>
    +(((Math.min(Math.max(value, min), max) - min) / (max - min)) * (W - 12) + 6).toFixed(1);
  return (
    `<svg class="plot" viewBox="0 0 ${W} 22" width="${W}" height="22" aria-hidden="true">` +
    `<line class="axis" x1="6" x2="${W - 6}" y1="11" y2="11"/>` +
    `<rect class="band" x="${x(low)}" y="3" width="${(x(high) - x(low)).toFixed(1)}" height="16" rx="3"/>` +
    `<line class="err ${tone}" x1="${x(mean - reach)}" x2="${x(mean + reach)}" y1="11" y2="11"/>` +
    `<circle class="dot ${tone}" cx="${x(mean)}" cy="11" r="4.5"/></svg>`
  );
}

/** A mark on a scale with zero in its middle. `from` is what the value is read
 *  against, a rarity's middle say: it gets a dashed mark, and the dot a
 *  colour where the value is surely above or below it. */
export function gapPlot(
  { mean, se }: { readonly mean: number; readonly se: number },
  from: number | null,
  reach: number,
): string {
  const W = 200;
  const x = (value: number): number =>
    +(((Math.min(Math.max(value, -reach), reach) + reach) / (2 * reach)) * (W - 12) + 6).toFixed(1);
  const tone =
    from !== null && mean - 2 * se > from
      ? 'under'
      : from !== null && mean + 2 * se < from
        ? 'over'
        : 'within';
  return (
    `<svg class="plot" viewBox="0 0 ${W} 22" width="${W}" height="22" aria-hidden="true">` +
    `<line class="axis" x1="6" x2="${W - 6}" y1="11" y2="11"/><line class="axis" x1="${x(0)}" x2="${x(0)}" y1="4" y2="18"/>` +
    (from === null ? '' : `<line class="from" x1="${x(from)}" x2="${x(from)}" y1="2" y2="20"/>`) +
    `<line class="err ${tone}" x1="${x(mean - 2 * se)}" x2="${x(mean + 2 * se)}" y1="11" y2="11"/>` +
    `<circle class="dot ${tone}" cx="${x(mean)}" cy="11" r="4.5"/></svg>`
  );
}

const CSS = `
:root { color-scheme: light; --plane:#f9f9f9; --surface:#ffffff; --ink:#191919; --ink2:#666666; --grid:#e7e7e7; --axis:#c2c2c2;
  --band:#e3e8ee; --over:#dc3c3d; --under:#257de0; --within:#666666; }
@media (prefers-color-scheme: dark) { :root { color-scheme: dark; --plane:#0b0b0b; --surface:#191919; --ink:#efefef; --ink2:#9c9c9c;
  --grid:#303030; --axis:#474747; --band:#2c333b; --over:#eb6263; --under:#338ced; --within:#9c9c9c; } }
* { box-sizing: border-box; }
body { margin: 0; background: var(--plane); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif; }
main { max-width: 1200px; margin: 0 auto; padding: 32px 20px 64px; }
h1 { font-size: 26px; line-height: 1.25; margin: 0 0 6px; }
h2 { font-size: 18px; margin: 36px 0 6px; }
p { margin: 6px 0; max-width: 72ch; }
.sub { color: var(--ink2); }
.card { background: var(--surface); border: 1px solid var(--grid); border-radius: 8px; padding: 4px 14px; margin: 12px 0; overflow-x: auto; }
table { border-collapse: collapse; width: 100%; }
th { text-align: left; font-weight: 600; font-size: 13px; color: var(--ink2); padding: 8px 11px 6px 0; vertical-align: bottom; }
td { padding: 5px 11px 5px 0; border-top: 1px solid var(--grid); white-space: nowrap; }
td.words { white-space: normal; min-width: 145px; }
tr.group td { border-top: 1px solid var(--axis); font-weight: 600; padding-top: 12px; }
tbody tr:hover td { background: color-mix(in srgb, var(--band) 35%, transparent); }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.pm { color: var(--ink2); }
.plot { display: block; }
.plot .axis { stroke: var(--grid); stroke-width: 1; }
.plot .band { fill: var(--band); } .plot .from { stroke: var(--axis); stroke-width: 2; stroke-dasharray: 3 2; }
.plot .err { stroke-width: 2; stroke-linecap: round; }
.plot .dot { stroke: var(--surface); stroke-width: 2; }
.over { stroke: var(--over); fill: var(--over); } .under { stroke: var(--under); fill: var(--under); } .within { stroke: var(--within); fill: var(--within); }
.verdict { font-weight: 600; } .quiet { color: var(--ink2); }
details > summary { cursor: pointer; font-weight: 600; padding: 12px 0; }
.note { border-left: 3px solid var(--axis); padding: 2px 0 2px 14px; margin: 18px 0; }
dl { margin: 8px 0; } dt { font-weight: 600; margin-top: 10px; } dd { margin: 0; max-width: 76ch; }
`;

/** Write the page and say where. */
export function writePage(
  file: string,
  title: string,
  lead: string,
  body: string,
  behind: Behind,
): string {
  mkdirSync(PAGES, { recursive: true });
  const path = join(PAGES, file);
  writeFileSync(
    path,
    `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">` +
      `<title>${esc(title)}</title><style>${CSS}</style></head><body><main><h1>${esc(title)}</h1>${lead}${body}` +
      `<h2>What stands behind the numbers</h2><dl>` +
      `<dt>Which fights</dt><dd>${behind.fights}</dd>` +
      `<dt>Which bot</dt><dd>${behind.bot}</dd>` +
      `<dt>How many, and paired with what</dt><dd>${behind.paired}</dd>` +
      `<dt>What differs from a real run</dt><dd>${behind.differed}</dd></dl></main></body></html>\n`,
  );
  return path;
}
