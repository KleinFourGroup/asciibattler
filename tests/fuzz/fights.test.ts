/**
 * `fights.csv` against the two surfaces that already read a fight's cost: the
 * telemetry's chips, through `pacingStats`, and the pool the next turn starts
 * from. Costs are summed here from the file's text, as a reader would.
 */
import { describe, expect, it } from 'vitest';
import { renderFightsCsv } from './fights';
import { runOne, type RunResult } from './harness';
import { pacingStats } from './reporters';
import { SHORT } from './shortRun';
import { makeStrategy } from './strategies/registry';

type Row = Record<string, string>;

function parse(csv: string): Row[] {
  const [head, ...lines] = csv.trim().split('\n');
  const cols = head!.split(',');
  return lines.map((l) => {
    const cells = l.split(',');
    expect(cells.length).toBe(cols.length);
    return Object.fromEntries(cols.map((c, i) => [c, cells[i]!]));
  });
}

/** Encounter → [instances, won instances, the pool they cost in all]. */
function costByEncounter(rows: readonly Row[]): Record<string, [number, number, number]> {
  const visits = new Map<string, Row[]>();
  for (const r of rows) {
    const key = [r.seed, r.strategy, r.sector, r.hop].join('|');
    visits.set(key, [...(visits.get(key) ?? []), r]);
  }
  const out: Record<string, [number, number, number]> = {};
  for (const turns of visits.values()) {
    const acc = (out[turns[0]!.encounter!] ??= [0, 0, 0]);
    acc[0]++;
    acc[1] += Number(turns[turns.length - 1]!.enemyPoolAfter) === 0 ? 1 : 0;
    acc[2] += turns.reduce((s, t) => s + Number(t.playerCharge), 0);
  }
  return out;
}

function pacingByEncounter(results: readonly RunResult[]): Record<string, [number, number, number]> {
  return Object.fromEntries(
    pacingStats(results).byEncounter.map((p) => [
      p.key,
      [p.instances, p.wonInstances, Math.round(p.playerCostPerInstance * p.instances)],
    ]),
  );
}

const play = (telemetry: boolean): RunResult[] =>
  [1, 2, 3].map((seed) =>
    runOne(seed, makeStrategy('greedy')!, { ...SHORT, telemetry }),
  );

describe('fights.csv', () => {
  const measured = play(true);
  const rows = parse(renderFightsCsv(measured, 'soldier'));

  it('sums to the cost an encounter that pacing.csv reports', () => {
    expect(rows.length).toBe(measured.reduce((s, r) => s + r.battles.length, 0));
    expect(costByEncounter(rows)).toEqual(pacingByEncounter(measured));
    // The control: with one turn that cost something dropped, it doesn't.
    const i = rows.findIndex((r) => Number(r.playerCharge) > 0);
    expect(i).toBeGreaterThanOrEqual(0);
    expect(costByEncounter(rows.filter((_, j) => j !== i))).not.toEqual(
      pacingByEncounter(measured),
    );
  });

  it('charges each turn what the pool then lacks, within one encounter', () => {
    let checked = 0;
    for (const [i, r] of rows.entries()) {
      const next = rows[i + 1];
      if (!next || next.seed !== r.seed || next.hop !== r.hop) continue;
      expect(Number(next.playerPoolBefore)).toBe(
        Math.max(0, Number(r.playerPoolBefore) - Number(r.playerCharge)),
      );
      checked++;
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('is the same file with telemetry off, as the act 1 board rows run', () => {
    expect(renderFightsCsv(play(false), 'soldier')).toBe(renderFightsCsv(measured, 'soldier'));
  });
});
