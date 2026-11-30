/**
 * The stat sheet's model: a unit's expected stats at a level, and its
 * maximum damage a second against a target standing in range. Range and
 * movement are ignored, so every figure is a ceiling on what play gives.
 *
 * It calls the game's own functions wherever one exists, so the sheet
 * cannot drift from the sim: `scaledUnit` for an enemy's stats,
 * `resolveDamageScalars` for a strike's base and crit chance,
 * `resolveCadenceTicks` for its period. Two steps of a strike are written
 * inline in the sim and are written again here: the crit's multiplier
 * (`interpreter.ts`, the damage op) and the defense's subtraction with its
 * floor (`World.dealDamage`). `tests/tools/stat-sheet.test.ts` pins this
 * file against the raw config, and the stop's check measures it against
 * the sim's own swings.
 */

import { TICK_RATE } from '../../src/config';
import { abilityDef, damageOpOf, healOpOf } from '../../src/config/abilities';
import { STATS } from '../../src/config/stats';
import { UNIT_DEFS } from '../../src/config/units';
import { scaledUnit } from '../../src/sim/archetypes';
import { resolveCadenceTicks } from '../../src/sim/effects/timeline';
import { resolveDamageScalars, resolveHealAmount } from '../../src/sim/effects/resolveScalars';
import type { DamageOp, Dodge } from '../../src/sim/effects/schema';
import type { UnitStats } from '../../src/sim/Unit';

/** Which way a unit's level-ups are built. */
export type Side = 'player' | 'enemy';

const STAT_KEYS = [
  'constitution',
  'strength',
  'ranged',
  'magic',
  'luck',
  'defense',
  'speed',
  'mobility',
  'power',
] as const satisfies readonly (keyof UnitStats)[];

/**
 * A unit's stats at `level`. A player unit's level-up adds 1 to each stat
 * with its growth rate as the chance (`simulateLevelUps`), so its expected
 * stat is `base + growth × (level − 1)`, left unrounded. An enemy is built
 * on the rounded path the game fields it on (`scaledUnit`).
 */
export function statsAt(archetype: string, level: number, side: Side): UnitStats {
  const def = UNIT_DEFS[archetype];
  if (!def) throw new Error(`statsAt: no combatant '${archetype}'`);
  if (side === 'enemy') return { ...scaledUnit(archetype, level).stats };
  const n = Math.max(0, level - 1);
  const out = {} as Record<keyof UnitStats, number>;
  // Power has no growth rate (`config/units.ts`), so it stays at its base.
  for (const key of STAT_KEYS) out[key] = def.baseStats[key] + (key === 'power' ? 0 : def.growthRates[key] * n);
  return out;
}

/** Hit points: constitution times `hpPerConstitution`, at least 1. The game
 *  rounds the product (`deriveStats`); on whole stats at a rate of 1 that
 *  round changes nothing, and leaving it out keeps a player's expectation
 *  unrounded. */
export function maxHpOf(stats: UnitStats): number {
  return Math.max(1, STATS.hpPerConstitution * stats.constitution);
}

/** An ability's strike: its top-level damage op, or a chain's damage op,
 *  read at the chain's first target (its later jumps are left out). */
export function strikeOpOf(abilityId: string): DamageOp | undefined {
  const direct = damageOpOf(abilityId);
  if (direct) return direct;
  for (const e of abilityDef(abilityId).effects) {
    if (e.op.kind !== 'chain') continue;
    const inner = e.op.ops.find((o) => o.kind === 'damage');
    if (inner && inner.kind === 'damage') return inner;
  }
  return undefined;
}

/** The unit's weapon: its one ability with a strike, or undefined for a
 *  unit whose abilities have none: a healer, a summoner, a pure status. */
export function weaponOf(archetype: string): string | undefined {
  const def = UNIT_DEFS[archetype];
  if (!def) throw new Error(`weaponOf: no combatant '${archetype}'`);
  return def.abilities.find((id) => strikeOpOf(id) !== undefined);
}

/** The unit's dodge, the one its kit may hold, or undefined. */
export function dodgeOf(archetype: string): Dodge | undefined {
  const def = UNIT_DEFS[archetype];
  if (!def) throw new Error(`dodgeOf: no combatant '${archetype}'`);
  return def.abilities.map((id) => abilityDef(id).dodge).find((d) => d !== undefined);
}

/** A healer's heal a second: its heal ability's amount (`resolveHealAmount`)
 *  over its period; 0 for a unit with no heal. */
export function healPerSecond(archetype: string, stats: UnitStats): number {
  const id = UNIT_DEFS[archetype]?.abilities.find((a) => healOpOf(a) !== undefined);
  if (!id) return 0;
  return resolveHealAmount(healOpOf(id)!, stats) / strikePeriodSeconds(id, stats.speed);
}

/** Seconds between two strikes of `abilityId` at this speed. */
export function strikePeriodSeconds(abilityId: string, speed: number): number {
  return resolveCadenceTicks(abilityDef(abilityId), speed) / TICK_RATE;
}

/**
 * The expected damage of one strike of `abilityId` that lands on a target
 * with `targetDefense`: `(1 − p) · hit(B) + p · hit(B × critMult)`, where B
 * is the strike's base and p its crit chance, and `hit` takes the defense
 * off with the floor of `minDamage` unless the op bypasses defense. A
 * target's dodge is the duel's (`timeline`), not a factor here. The game
 * rounds `B × critMult`; with whole stats and a whole multiplier the round
 * changes nothing, so it is left out here too (the test guards the
 * multiplier).
 */
export function expectedStrike(attacker: UnitStats, abilityId: string, targetDefense: number): number {
  const op = strikeOpOf(abilityId);
  if (!op) return 0;
  const { baseDamage, critChance } = resolveDamageScalars(op, attacker);
  const hit = (raw: number): number =>
    op.bypassDefense ? raw : Math.max(STATS.minDamage, raw - targetDefense);
  return (1 - critChance) * hit(baseDamage) + critChance * hit(baseDamage * STATS.critMult);
}

/** Damage a second at the strike's cadence, standing in range. */
export function expectedDps(attacker: UnitStats, abilityId: string, targetDefense: number): number {
  return expectedStrike(attacker, abilityId, targetDefense) / strikePeriodSeconds(abilityId, attacker.speed);
}
