/**
 * The detail line of a unit card's ability row, pure so that what an
 * ability does is tested headless: it maps an `AbilityDef`'s effect ops to
 * the terse ` · `-joined parts shown under the ability's name, and the
 * cadence beside it (`abilityCadence`). `UnitCard.abilityRow` owns the DOM
 * (the name and cadence columns, the styled AoE tag); this owns the wording.
 *
 * It must cover every op an archetype's ability fields, `applyStatus`,
 * `summon`, `push`, `lifesteal` and `chain` (whose damage is nested in the
 * chain's inner ops) among them, or that ability's row is blank.
 */

import type { UnitStats } from '../sim/Unit';
import { isPassive, type AbilityDef, type EffectOp } from '../sim/effects/schema';
import { abilityDef } from '../config/abilities';
import { ticksToSeconds } from '../config';
import { attackCooldownTicksFor, critChanceFor } from '../sim/stats';
import { resolveDamageScalars, resolveHealAmount } from '../sim/effects/resolveScalars';
import { t } from '../i18n/ui';

export function abilityDetailParts(id: string, stats: UnitStats): string[] {
  return abilityDetailPartsForDef(abilityDef(id), stats);
}

/** The op of `kind` from a def's effects, or undefined. The builder takes
 *  the def rather than an id, so a def outside the catalog (a test's
 *  synthetic one) is coverable headless. */
function opOf<K extends EffectOp['kind']>(
  def: AbilityDef,
  kind: K,
): Extract<EffectOp, { kind: K }> | undefined {
  const entry = def.effects.find((e) => e.op.kind === kind);
  return entry?.op as Extract<EffectOp, { kind: K }> | undefined;
}

export function abilityDetailPartsForDef(def: AbilityDef, stats: UnitStats): string[] {
  const parts: string[] = [];

  const healOp = opOf(def, 'heal');
  const damageOp = opOf(def, 'damage');
  const chainOp = opOf(def, 'chain');
  const summonOp = opOf(def, 'summon');
  const statusOp = opOf(def, 'applyStatus');
  const pushOp = opOf(def, 'push');
  const lifestealOp = opOf(def, 'lifesteal');

  if (healOp) {
    parts.push(`${resolveHealAmount(healOp, stats)} heal`, reachPart(def));
  } else if (damageOp) {
    parts.push(`${resolveDamageScalars(damageOp, stats).baseDamage} dmg`, reachPart(def));
    // The weapon's crit, derived as the damage number is (the op's base and
    // the unit's stat): `critChanceFor` with its luck, which is exact, having
    // no target term, and keeps the sim's cap.
    pushCrit(parts, damageOp, stats);
    // A charge strikes harder for each cell it ran: the base above is a
    // standing hit, and the bonus rides beside it.
    if (damageOp.mightPerCell !== undefined) parts.push(t('card.ability.perCell', { n: damageOp.mightPerCell }));
  } else if (chainOp) {
    // A chain's damage is nested in its inner ops (the chain arcs and
    // applies them per hop), so `opOf(def, 'damage')` finds none; the inner
    // damage is read out and shown with the jump count.
    const inner = chainOp.ops.find((o) => o.kind === 'damage');
    if (inner && inner.kind === 'damage') {
      parts.push(`${resolveDamageScalars(inner, stats).baseDamage} dmg`);
      // The inner strike's crit, derived the same way (gated on its flag).
      pushCrit(parts, inner, stats);
    }
    parts.push(`chains ${chainOp.maxJumps}`, reachPart(def));
  } else if (summonOp) {
    // A summoner (the Shaman's `raise_dead`): what it raises. It targets
    // `self`, so it must come before the dash branch.
    const { count, archetype: minion } = summonOp.summon;
    parts.push(count > 1 ? `summons ${count}×${minion}` : `summons ${minion}`, reachPart(def));
  } else if (statusOp) {
    // A pure afflicter (the Warlock's `hex`, the Banshee's `wail`): no
    // damage, only the status it lays. A damage afflicter takes the rider
    // below instead.
    parts.push(`applies ${statusOp.statusId}`, reachPart(def));
  } else if (pushOp) {
    // A pure push or pull: how far it moves what it hits.
    parts.push(pushPart(pushOp), reachPart(def));
  } else if (def.aura) {
    // A pure aura (no ops; the schema makes it target `self`): the status
    // it radiates and the aura's own radius, not `rangeCells`, which is the
    // engagement reach. It must come before the dash branch, which would
    // otherwise label it a dash.
    const { statusId, radius } = def.aura;
    parts.push(`aura ${statusId}`, radius === 'board' ? t('card.ability.board') : `reach ${radius}`);
  } else if (def.dodge) {
    // A dodge (no ops; the schema makes it target `self`): its share, as the
    // fraction it is written in. It must come before the dash branch too.
    parts.push(t('card.ability.dodges', { n: def.dodge.dodges, d: def.dodge.strikes }));
  } else if (def.target.kind === 'self') {
    // A pure reposition (the dash, the blink): no damage or heal, only its
    // distance (its recharge shows in the card's cadence column).
    const blinks = def.effects.some((e) => e.op.kind === 'move' && e.op.mode === 'blink');
    parts.push(`${blinks ? 'blink' : 'dash'} ${def.rangeCells}`);
  }

  // A damage afflicter lays a status on top of its hit; the rider shows it.
  if (statusOp && (damageOp || chainOp)) parts.push(`+${statusOp.statusId}`);

  // A push on top of another op rides as a rider: the Snag's hit, then its pull.
  if (pushOp && (healOp || damageOp || chainOp || summonOp || statusOp)) parts.push(`+${pushPart(pushOp)}`);

  // A lifesteal always rides a hit (the schema's refine): the share of the
  // HP its hit removes that it gives back.
  if (lifestealOp) parts.push(t('card.ability.drains', { n: Math.round(lifestealOp.fraction * 100) }));

  // An ability with ops that also radiates an aura: the aura is a rider, so
  // the passive shows on the card.
  if (def.aura && (healOp || damageOp || chainOp || summonOp || statusOp)) {
    parts.push(`+aura ${def.aura.statusId}`);
  }

  return parts;
}

/**
 * The card's cadence column: the seconds between two casts at `speed`. A
 * speed-scaled ability's is the attack cadence; any other's is its flat
 * cooldown (the dash). A passive casts nothing, so its column is blank: the
 * cooldown the schema requires of it means nothing.
 */
export function abilityCadence(def: AbilityDef, speed: number): string {
  if (isPassive(def)) return '';
  const seconds = def.speedScaled
    ? ticksToSeconds(attackCooldownTicksFor(def.cooldownSeconds, speed))
    : def.cooldownSeconds;
  return `${seconds.toFixed(2)}s`;
}

/** The reach: a board ability's is the whole board, and any other's is the
 *  farthest cell the ability fires at, and where it has a floor (`minRangeCells`), the nearest as well, as the band the sim fires in
 *  (`firingBandCell`: at least the floor, at most the reach), so a bow reads
 *  "reach 2–3" and the card never says it can hit a foe it can't. A leap
 *  that strikes (the pounce) lands a cell short of its foe and strikes
 *  from there, so it reaches a cell past its leap: the pounce's leap of 3
 *  from a floor of 3 reads "reach 3–4". */
function reachPart(def: AbilityDef): string {
  if (def.target.kind === 'board') return t('card.ability.board');
  const leaps = def.target.kind === 'self' && def.effects.some((e) => e.op.kind === 'move' && e.op.mode === 'advance');
  const far = leaps ? def.rangeCells + 1 : def.rangeCells;
  return def.minRangeCells > 0 ? `reach ${def.minRangeCells}–${far}` : `reach ${far}`;
}

/** A push's cells and sense: `pull 2` toward its caster, `knockback 2` away. */
function pushPart(op: Extract<EffectOp, { kind: 'push' }>): string {
  return `${op.direction === 'toward' ? 'pull' : 'knockback'} ${op.cells}`;
}

/** The derived crit chance of one damage op. */
function pushCrit(parts: string[], op: { critable: boolean; critBase: number }, stats: UnitStats): void {
  if (op.critable) {
    parts.push(`${Math.round(critChanceFor(op.critBase, stats.luck) * 100)}% crit`);
  }
}
