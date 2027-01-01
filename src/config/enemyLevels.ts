/**
 * Where enemies get their level: from the squad, from the place on the map,
 * or between the two. Source of truth at `config/enemy-levels.json`.
 *
 * Enemies that follow the squad's level alone take back whatever a level
 * buys, since a squad two levels up meets a wave two levels up. Enemies that
 * follow the map are as strong as the place, whoever comes.
 *
 * - `followMap` — how far enemies follow the map: 0 the squad alone, 1 the
 *   map alone, 0.5 halfway.
 * - `acts` — the map's level over each act, from its first hop to its boss,
 *   in a straight line. `mean` stands for a squad's mean level, the basis of
 *   a wave's level budget and of a camp's level; `highest` for its highest
 *   unit's, the basis of a wave's `roster` level cap, which is the level
 *   itself for a duellist, whose budget is more than one unit can take. An
 *   act past the list takes its last entry.
 *
 * Only enemies read this. A recruit, a port's unit and a reward's unit come
 * at the squad's level, so a squad that is ahead isn't held back by its
 * recruits.
 */

import { z } from 'zod';
import enemyLevelsJson from '../../config/enemy-levels.json';

const LineSchema = z.tuple([z.number().min(1), z.number().min(1)]);

const EnemyLevelsSchema = z.object({
  followMap: z.number().min(0).max(1),
  acts: z.array(z.object({ mean: LineSchema, highest: LineSchema })).min(1),
});

type EnemyLevelsConfig = z.infer<typeof EnemyLevelsSchema>;

export const ENEMY_LEVELS: EnemyLevelsConfig = EnemyLevelsSchema.parse(enemyLevelsJson);

/** A squad's mean and highest level, or what stands for them at a place. */
export interface LevelPair {
  readonly mean: number;
  readonly highest: number;
}

/** The map's level at a place: `act` and `hop` from 0, in an act of `hops`. */
export function mapLevelsAt(
  act: number,
  hop: number,
  hops: number,
  { acts }: Pick<EnemyLevelsConfig, 'acts'> = ENEMY_LEVELS,
): LevelPair {
  const lines = acts[Math.min(act, acts.length - 1)]!;
  const share = hops > 1 ? hop / (hops - 1) : 1;
  const on = ([first, last]: readonly [number, number]): number => first + share * (last - first);
  return { mean: on(lines.mean), highest: on(lines.highest) };
}

/** The level enemies are built on: the squad's, moved `share` of the way to
 *  the map's. */
export const towardMap = (squad: LevelPair, map: LevelPair, share: number): LevelPair => ({
  mean: squad.mean + share * (map.mean - squad.mean),
  highest: squad.highest + share * (map.highest - squad.highest),
});
