/**
 * The per-turn sidecar, `fights.csv`: a row a battle, in every batch, with
 * what the fight was (encounter, layout), who entered it (the squad's size
 * and mean level), and what it cost (the rule's charge to the player's
 * pool). The aggregates answer one question each and keep no row, so a
 * question asked after the batch (a layout's weight, an encounter's cost by
 * the squad's level) had nothing to read.
 *
 * An encounter spans several turns, and every row of one node visit shares
 * (seed, strategy, sector, hop), so a reader sums `playerCharge` over that
 * key for the cost an instance, the unit the per-kind bands compare, and
 * reads the last row's `enemyPoolAfter` for whether it was won (0 = won).
 * `playerCharge` is the uncapped charge, as `pacing.csv` sums it.
 *
 * Deterministic, so `--jobs` and `--merge-stages` reproduce it byte for
 * byte by the summary's regroup (`parallelRun.test.ts`,
 * `mergeStages.test.ts`).
 */

import type { BattleResult, RunResult } from './harness';

export const FIGHTS_FILE = 'fights.csv';

const HEADER = [
  'seed',
  'strategy',
  'character',
  'sector',
  'hop',
  'encounter',
  'layout',
  'squadSize',
  'squadMeanLevel',
  'winner',
  'reason',
  'ticks',
  'playerDeaths',
  'playerCharge',
  'playerPoolBefore',
  'enemyPoolAfter',
  'campsSpawned',
  'campKillsPlayer',
  'campKillsEnemy',
];

/** A battle's columns after its run's. The three pool columns are blank only
 *  on the hang guard's record, which never reaches the chip rule. */
function fightCells(b: BattleResult): (string | number)[] {
  const meanLevel = b.playerLevels.reduce((s, l) => s + l, 0) / b.playerLevels.length;
  return [
    b.sector,
    b.hop,
    b.encounterId,
    b.layoutId ?? 'procedural',
    b.playerTeamSize,
    meanLevel.toFixed(3),
    b.winner,
    b.reason ?? '',
    b.ticks,
    b.playerDeaths,
    b.playerCharge ?? '',
    b.poolAtStart,
    b.enemyPoolAfter ?? '',
    b.campsSpawned,
    b.campKillsPlayer,
    b.campKillsEnemy,
  ];
}

export function renderFightsCsv(results: readonly RunResult[], character: string): string {
  const rows = results.flatMap((r) =>
    r.battles.map((b) => [r.seed, r.strategyName, character, ...fightCells(b)].join(',')),
  );
  return [HEADER.join(','), ...rows].join('\n') + '\n';
}
