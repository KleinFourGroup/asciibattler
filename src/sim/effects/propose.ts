/**
 * The propose step: an `AbilityDef` and its caster become an `EffectAction` and
 * its `ActionProposal`, or null when the ability abstains. It resolves the
 * target, applies the range, line-of-sight and minimum-range gates (and a
 * single-target pull's room, `pullHasRoom`), and captures the cast-time
 * scalars.
 *
 * The scalars (the base damage, the crit chance, a heal's amount, a status's
 * magnitude and duration, a summon's level) are captured here off the caster's
 * stats as they are now, and carried on the `OpResolution` to impact, so a
 * charged spell lands with its cast-time stats, not its impact-time ones. The
 * op's structural params (the move mode, the area's shape) are read off
 * the def when it fires.
 */

import { sameSide, type Unit } from '../Unit';
import type { World } from '../World';
import type { ActionProposal } from '../Action';
import { currentTarget, hostileCandidate, lowestWoundedAlly } from '../Targeting';
import { resolveAreaVictims, resolveBoardVictims, type AreaVictim } from './targeting';
import { collectLosBlockers, firingBandCell } from '../positioning';
import { cellUnitDistance, unitDistance } from '../occupancy';
import { leapLanding } from '../movement';
import { blinkJump, blinkLanding } from '../blink';
import { behaviorFlags } from '../statusBehavior';
import { chargeWalk } from '../charge';
import { SIM } from '../../config/sim';
import { secondsToTicks } from '../../config';
import { pushLanding } from '../push';
import type { GridCoord } from '../../core/types';
import { isPassive, type AbilityDef, type EffectOp, type SummonOp } from './schema';
import { EffectAction } from './EffectAction';
import type { OpResolution } from './interpreter';
import { evalScaled, resolveDamageScalars, resolveHealAmount } from './resolveScalars';
import { resolveCadenceTicks, resolvePhases } from './timeline';

/**
 * `def`'s proposal for `unit` this tick, or null when it abstains (no target,
 * out of range, no line of sight). Dispatches on the target selector.
 */
export function proposeEffectAbility(
  def: AbilityDef,
  unit: Unit,
  world: World,
): ActionProposal | null {
  // A passive never proposes: `World` runs an aura (`applyAuraStatuses`) and
  // a dodge (`applyDamage`) outside the ability pipeline, so the carrier stays
  // free to move or strike on the same tick. Without this, an op-less `self`
  // def would fall into `proposeSelfMove` and spend the action on a leap that
  // does nothing. A def with ops and an aura proposes normally; the aura still
  // radiates.
  if (isPassive(def)) return null;
  switch (def.target.kind) {
    case 'enemyInRange':
      return isCharge(def) ? proposeCharge(def, unit, world) : proposeSingleTargetAttack(def, unit, world);
    case 'lowestHpAlly':
      return proposeHeal(def, def.target.rangeCells, unit, world);
    case 'self':
      return proposeSelfAbility(def, unit, world);
    case 'aoe':
      return proposeAreaBlast(def, def.target, unit, world);
    case 'board':
      return proposeBurst(def, resolveBoardVictims(world, unit, def.target.affects), unit, world);
  }
}

/**
 * A single-target strike (the `enemyInRange` selector): the `currentTarget`
 * pick, the `[minRange, range]` band and line-of-sight gate, a pull's room,
 * and the cast-time capture.
 */
function proposeSingleTargetAttack(
  def: AbilityDef,
  unit: Unit,
  world: World,
): ActionProposal | null {
  const target = currentTarget(unit, world);
  if (target === null) return null;

  // The band and line-of-sight gate (`firingBandCell`): in band of, and with a
  // clear line to, any of the target's body cells; an ability that
  // `ignoresLineOfSight` passes no blockers and is gated on the band alone. The
  // positioning protocol's hold (`positioning.ts`) runs the same predicate, and
  // changing one without the other brings back a freeze: the hold says in band
  // while the strike says out of range.
  const aim = firingBandCell(
    unit.position,
    target,
    target.position,
    def.minRangeCells,
    def.rangeCells,
    def.ignoresLineOfSight ? null : collectLosBlockers(world),
  );
  if (aim === undefined) return null;
  if (!pullHasRoom(def, unit, target, world)) return null;

  const speed = unit.effectiveStats.speed;
  // `retreatAnchor` is the struck cell, for a `move` op in `retreat` mode; the
  // other ops ignore it. `resolveOp` copies it.
  const ops = def.effects.map((e) => resolveOp(e.op, { unit, retreatAnchor: target.position }));

  // A shot that fizzles when its target is gone captures the cast cell: the
  // interpreter's fizzle branch and `phaseTarget` draw the dud there if the
  // locked target dies in flight. Other strikes carry no cell.
  const targetCell = def.orphanPolicy === 'fizzle' ? { ...target.position } : undefined;

  return {
    action: new EffectAction(def, { targetId: target.id, targetCell, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/** Whether `def` charges: a `move` op in `charge` mode. */
export function isCharge(def: AbilityDef): boolean {
  return def.effects.some((e) => e.op.kind === 'move' && e.op.mode === 'charge');
}

/**
 * A charge (an `enemyInRange` def with a `move` op in `charge` mode): the
 * `currentTarget` pick, within `[minRangeCells, rangeCells]` body to body,
 * and the walk along the straight line toward it (`chargeWalk`). It
 * proposes only when the walk is two cells or more and ends against a foe:
 * the target, or a hostile in the way (the first body, which takes the hit),
 * never an ally, scenery or a passive camp, so it never rushes into a wall.
 * The foe met is the action's target. The landing and the cells walked are
 * captured, the cells adding each damage op's `mightPerCell`, and the
 * `travel` phase is sized to the cells at `SIM.pushSecondsPerCell`, a
 * forced move's rate.
 */
function proposeCharge(def: AbilityDef, unit: Unit, world: World): ActionProposal | null {
  const target = currentTarget(unit, world);
  if (target === null) return null;
  const distance = unitDistance(unit, target);
  if (distance < def.minRangeCells || distance > def.rangeCells) return null;
  const walk = chargeWalk(world, unit, target.position);
  if (walk === null || walk.cells < 2 || walk.met === null) return null;
  const met = walk.met;
  if (met.id !== target.id && !hostileCandidate(unit, met, world)) return null;

  const speed = unit.effectiveStats.speed;
  const ops = def.effects.map((e) =>
    resolveOp(e.op, { unit, advanceLanding: walk.landing, chargeCells: walk.cells }),
  );
  const travelTicks = Math.max(1, secondsToTicks(walk.cells * SIM.pushSecondsPerCell));
  const phases = resolvePhases(def, speed).map((p) => (p.phase === 'travel' ? { ...p, ticks: travelTicks } : p));
  return {
    action: new EffectAction(def, { targetId: met.id, targetCell: undefined, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases,
    cooldownKey: def.id,
  };
}

/**
 * Whether every pull on `def` (a `push` `toward` its caster) would move
 * `target` at least one cell from where it stands now, by the walk the op
 * runs at impact (`pushLanding`, from the caster's cell). A pull that would
 * move nothing abstains, so the unit strikes or steps instead of spending the
 * pull's recharge on a hit that drags nothing. The board can still change
 * during the wind-up. A knockback is not gated: it rides on its hit. Safe
 * against the positioning hold because a pull sets no reach
 * (`engagementReach`), so the hold never waits on it.
 */
function pullHasRoom(def: AbilityDef, unit: Unit, target: Unit, world: World): boolean {
  for (const e of def.effects) {
    if (e.op.kind !== 'push' || e.op.direction !== 'toward') continue;
    // A drop counts as room: a pull into a gap fires.
    if (pushLanding(world, target, unit.position, 'toward', e.op.cells, { drops: !target.boss }) === null) return false;
  }
  return true;
}

/**
 * A heal (the `lowestHpAlly` selector): `lowestWoundedAlly`'s pick within
 * `rangeCells`, the caster included, with the heal amount captured at cast.
 * There is no line-of-sight gate; a heal is not a shot.
 */
function proposeHeal(
  def: AbilityDef,
  rangeCells: number,
  unit: Unit,
  world: World,
): ActionProposal | null {
  const target = lowestWoundedAlly(unit, world, rangeCells);
  if (target === null) return null;

  const speed = unit.effectiveStats.speed;
  const ops = def.effects.map((e) => resolveOp(e.op, { unit }));

  return {
    action: new EffectAction(def, { targetId: target.id, targetCell: undefined, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/**
 * A leap (a `self` def whose op is a `move` in `advance` mode: the dash, a
 * pounce) or a blink (`blink` mode). The enemy places the landing, and the
 * action keeps its id, so a damage op after the move hits it
 * (`executeDamage`, within the caster's reach as it fires). The def abstains
 * when the enemy is already within strike reach, or nearer than its
 * `minRangeCells`, and captures the landing for the op: `leapLanding`'s,
 * up to `rangeCells` along the route, or `blinkLanding`'s beside the enemy,
 * proposed only with the enemy within `rangeCells`. A def that carries a
 * hit also abstains unless its landing puts the enemy within strike reach,
 * so a pounce never leaps to fall short; with no cooldown in effect it fires
 * again only when the gap reopens. A blink with no enemy within its range,
 * or none at all, may jump toward where its unit is walking instead
 * (`proposeBlinkJump`).
 */
function proposeSelfMove(def: AbilityDef, unit: Unit, world: World): ActionProposal | null {
  const blinks = def.effects.some((e) => e.op.kind === 'move' && e.op.mode === 'blink');
  const target = currentTarget(unit, world);
  if (target === null) return blinks ? proposeBlinkJump(def, unit, world, null) : null;
  // Within strike reach: abstain, so the strike proposes instead. The distance
  // is to the target's body, so standing beside a large rubble counts as in
  // reach.
  const distance = unitDistance(unit, target);
  if (distance <= unit.derived.attackRange) return null;
  if (distance < def.minRangeCells) return null;

  if (blinks && distance > def.rangeCells) return proposeBlinkJump(def, unit, world, target);
  const landing = blinks
    ? blinkLanding(world, unit, target)
    : leapLanding(unit, world, { goals: [target.position], approachToward: target.position }, def.rangeCells);
  if (landing === null) return null;
  const hits = def.effects.some((e) => e.op.kind === 'damage');
  if (hits && cellUnitDistance(landing, target) > unit.derived.attackRange) return null;

  const speed = unit.effectiveStats.speed;
  const ops = def.effects.map((e) =>
    resolveOp(e.op, { unit, advanceLanding: landing }),
  );

  // The enemy's id rides on the action for a hit after the move; a `self`
  // def's `phaseTarget` still surfaces nothing.
  return {
    action: new EffectAction(def, { targetId: target.id, targetCell: undefined, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/**
 * A blink's jump (`blinkJump`): with no enemy within its range, a ready
 * blink carries its unit toward where it is walking, when that walk costs
 * more than the jump's landing's by more than the blink's range, so the
 * blink crosses a chasm or a wall it would otherwise walk round, and on open
 * ground it waits for a foe. Where the unit is walking mirrors
 * `MovementBehavior`: with `target` null, the rally cell of a tile order
 * (an `engage` or `focus` objective on a tile); with a target out of
 * range, every walkable cell from which the target is within the blink's
 * range, so the jump never preempts walking to the near bank to blink at the
 * foe. None while a status drives or stops the unit's movement, and none for
 * a def that carries a hit, since a jump lands beside no one. The target's
 * id rides on the action (`-1` with none), as a leap's does.
 */
function proposeBlinkJump(def: AbilityDef, unit: Unit, world: World, target: Unit | null): ActionProposal | null {
  if (def.effects.some((e) => e.op.kind === 'damage')) return null;
  const behavior = behaviorFlags(unit.effects);
  if (behavior.preventsMove || behavior.movement !== null) return null;

  const seeds: GridCoord[] = [];
  if (target === null) {
    const objective = world.objectiveFor(unit.team);
    if ((objective.mode !== 'engage' && objective.mode !== 'focus') || objective.target.kind !== 'tile') return null;
    seeds.push(objective.target.cell);
  } else {
    const reach = def.rangeCells;
    for (let y = 0; y < world.gridH; y++) {
      for (let x = 0; x < world.gridW; x++) {
        const c = { x, y };
        if (!isFinite(world.tileGrid.costAt(c))) continue;
        if (cellUnitDistance(c, target) <= reach) seeds.push(c);
      }
    }
  }
  const landing = blinkJump(world, unit, seeds, def.rangeCells);
  if (landing === null) return null;

  const speed = unit.effectiveStats.speed;
  const ops = def.effects.map((e) => resolveOp(e.op, { unit, advanceLanding: landing }));
  return {
    action: new EffectAction(def, { targetId: target?.id ?? -1, targetCell: undefined, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/**
 * A `self` def proposes by its op: a `summon` op places minions around an
 * anchor, and anything else is a leap. Both act on the caster or its
 * surroundings rather than an enemy, which is why they share the selector.
 */
function proposeSelfAbility(def: AbilityDef, unit: Unit, world: World): ActionProposal | null {
  const summon = def.effects.find((e) => e.op.kind === 'summon');
  if (summon && summon.op.kind === 'summon') return proposeSummon(def, summon.op, unit, world);
  return proposeSelfMove(def, unit, world);
}

/**
 * A summon (a `self` def whose op is `summon`). Gated only on the caster's
 * `maxLive` cap: at the cap it abstains, so the unit does something else, and it
 * proposes again once a minion dies. No enemy or range gate. An anchor other
 * than `self` captures the committed target's cell, so the interpreter can
 * resolve the anchor when it fires; `at: self` captures nothing (`targetId`
 * −1).
 */
function proposeSummon(
  def: AbilityDef,
  op: SummonOp,
  unit: Unit,
  world: World,
): ActionProposal | null {
  if (world.liveSummonCount(unit.id) >= op.summon.maxLive) return null; // at the cap

  let targetId = -1;
  let targetCell: GridCoord | undefined;
  if (op.at.kind !== 'self') {
    // The anchor is the committed target; abstain without one.
    const anchor = currentTarget(unit, world);
    if (anchor === null) return null;
    targetId = anchor.id;
    targetCell = { ...anchor.position };
  }

  const speed = unit.effectiveStats.speed;
  const ops = def.effects.map((e) => resolveOp(e.op, { unit }));
  return {
    action: new EffectAction(def, { targetId, targetCell, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/**
 * An area blast aimed at a cell (an `aoe` selector anchored on the target):
 * the `currentTarget` pick, the band gate and a line-of-sight gate, with the
 * aimed cell captured as the blast's centre. `targetId` is −1, since the blast
 * hits whoever stands in its cells at impact rather than a locked unit, so
 * `phaseTarget` surfaces only the cell. One that only heals abstains with no
 * hurt ally in the blast (`mendsSomeone`). The interpreter's area branches do
 * the rest.
 */
function proposeAreaBlast(
  def: AbilityDef,
  sel: Extract<AbilityDef['target'], { kind: 'aoe' }>,
  unit: Unit,
  world: World,
): ActionProposal | null {
  // Anchored on the caster: no aim, no target, no line of sight.
  if (sel.anchor === 'caster') return proposeCasterAnchoredBlast(def, sel, unit, world);

  const target = currentTarget(unit, world);
  if (target === null) return null;

  // The strike's band and line-of-sight gate, which the hold shares as well.
  // The blast's centre is the cell the gate passed on: `target.position` for a
  // 1×1 target, and against a larger body a cell the caster can reach, which
  // the area's multiplier still reads as a direct hit.
  const aim = firingBandCell(
    unit.position,
    target,
    target.position,
    def.minRangeCells,
    def.rangeCells,
    collectLosBlockers(world),
  );
  if (aim === undefined) return null;
  if (onlyHeals(def) && !mendsSomeone(resolveAreaVictims(world, unit, aim, sel), unit)) return null;

  const speed = unit.effectiveStats.speed;
  // No target unit: a blast is dodged by leaving its cells. The centre is
  // captured at cast.
  const ops = def.effects.map((e) => resolveOp(e.op, { unit }));

  return {
    action: new EffectAction(def, { targetId: -1, targetCell: { ...aim }, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/**
 * Whether a victim of a burst on its caster is reason to cast it: one of the
 * caster's own side (the blast holds `allies` or `self`), a hostile (`hostileCandidate`:
 * a foe, or a camp turned hostile), or the caster's own target
 * (`currentTarget`: the rubble the overlay chose, an ordered focus on a
 * passive camp). Destructible scenery and a passive camp's members otherwise
 * ride along, so a caster beside rubble walks on toward its foe instead of
 * standing there blasting it.
 */
function burstIsFor(victim: Unit, caster: Unit, world: World): boolean {
  if (sameSide(victim.team, caster.team)) return true;
  if (hostileCandidate(caster, victim, world)) return true;
  return currentTarget(caster, world)?.id === victim.id;
}

/** Whether an ability's ops are all heals, so that it is for a hurt body alone
 *  (`mendsSomeone`). */
function onlyHeals(def: AbilityDef): boolean {
  return def.effects.every((e) => e.op.kind === 'heal');
}

/** Whether a heal on these victims would be for one of them: a hurt body of the
 *  caster's own side, as the healer's target is (`lowestWoundedAlly`). Scenery
 *  is not mended (`executeHeal`), and a foe an `all` heal would mend is no
 *  reason to cast it. */
function mendsSomeone(victims: readonly AreaVictim[], caster: Unit): boolean {
  return victims.some(
    ({ unit }) => sameSide(unit.team, caster.team) && unit.team !== 'scenery' && unit.currentHp < unit.derived.maxHp,
  );
}

/**
 * A blast anchored on the caster (an `aoe` selector with `anchor: 'caster'`).
 * No target, no band and no line of sight; the one gate is whether the blast
 * would touch someone it is for now (`proposeBurst`), among the
 * `resolveAreaVictims` the interpreter runs when it fires. A blast whose
 * `affects` holds `self` always finds the caster, whose footprint covers the
 * centre, so unless it only heals it fires on every cooldown.
 * Nothing is captured as the centre: the interpreter's `aoeCenter` reads the
 * caster's live cell when it fires, so a push during the wind-up moves the
 * blast with the body.
 */
function proposeCasterAnchoredBlast(
  def: AbilityDef,
  sel: Extract<AbilityDef['target'], { kind: 'aoe' }>,
  unit: Unit,
  world: World,
): ActionProposal | null {
  const victims = resolveAreaVictims(world, unit, unit.position, {
    shape: sel.shape,
    radius: sel.radius,
    ringMultiplier: sel.ringMultiplier,
    affects: sel.affects,
  });
  return proposeBurst(def, victims, unit, world);
}

/**
 * A burst with no aim, over the victims it would take now: a blast on its
 * caster, or a `board` ability, whose victims stand anywhere. It proposes when
 * one of them is someone it is for (`burstIsFor`): scenery and a passive camp
 * take it when it fires but never set it off, as an aimed blast takes them only
 * beside its target. One that only heals proposes with a hurt body to mend
 * (`mendsSomeone`). `targetId` −1 and no cell, so `phaseTarget` surfaces
 * nothing.
 */
function proposeBurst(
  def: AbilityDef,
  victims: readonly AreaVictim[],
  unit: Unit,
  world: World,
): ActionProposal | null {
  const isFor = onlyHeals(def)
    ? mendsSomeone(victims, unit)
    : victims.some((v) => burstIsFor(v.unit, unit, world));
  if (!isFor) return null;

  const speed = unit.effectiveStats.speed;
  const ops = def.effects.map((e) => resolveOp(e.op, { unit }));
  return {
    action: new EffectAction(def, { targetId: -1, targetCell: undefined, ops }),
    score: def.priority,
    cooldown: resolveCadenceTicks(def, speed),
    phases: resolvePhases(def, speed),
    cooldownKey: def.id,
  };
}

/** The cast-time inputs an op may need, from the propose function. */
interface OpResolveContext {
  unit: Unit;
  /** A `retreat` move's anchor: the struck target's cell at cast, which the
   *  caster steps away from. */
  retreatAnchor?: GridCoord;
  /** An `advance`, `blink` or `charge` move's landing cell. */
  advanceLanding?: GridCoord;
  /** A charge's cells walked, for each damage op's `mightPerCell`. */
  chargeCells?: number;
}

/** One op's cast-time scalars, carried unchanged to impact. */
function resolveOp(op: EffectOp, c: OpResolveContext): OpResolution {
  switch (op.kind) {
    case 'damage': {
      // The kernel the editors' previews share (`resolveScalars.ts`).
      const { baseDamage, critChance } = resolveDamageScalars(op, c.unit.effectiveStats);
      // A charge's bonus: `mightPerCell` for each cell it walked.
      return { baseDamage: baseDamage + (op.mightPerCell ?? 0) * (c.chargeCells ?? 0), critChance };
    }
    case 'heal': {
      // The shared kernel too; a heal never rolls to hit or to crit.
      const healAmount = resolveHealAmount(op, c.unit.effectiveStats);
      return { healAmount };
    }
    case 'move': {
      // `retreat`: the struck cell, which the interpreter steps away from
      // (`retreatCell`). `advance`, `blink` and `charge`: the landing, where
      // it puts the caster.
      if (op.mode === 'retreat') {
        return c.retreatAnchor ? { moveDest: { ...c.retreatAnchor } } : {};
      }
      return c.advanceLanding ? { moveDest: { ...c.advanceLanding } } : {};
    }
    case 'applyStatus': {
      // The magnitude and duration, scaled or not, frozen off the caster's stats
      // now. A field the def leaves out is left off the resolution
      // (`exactOptionalPropertyTypes`), so the interpreter's default (a
      // magnitude of 1, the def's duration) governs. The `statusId` is read
      // when it fires; only the scalars freeze here.
      const res: OpResolution = {};
      const magnitude = evalScaled(op.magnitude, c.unit);
      if (magnitude !== undefined) res.statusMagnitude = magnitude;
      const durationSeconds = evalScaled(op.durationSeconds, c.unit);
      if (durationSeconds !== undefined) res.statusDurationSeconds = durationSeconds;
      return res;
    }
    case 'chain':
      // Each inner op's scalars, index for index with `op.ops`, through this same
      // function, so a chained `damage` captures as a top-level one does; the
      // interpreter applies `falloff` per hop when it fires. An inner op is a
      // `damage` or an `applyStatus`, never a chain, so this recursion is one
      // level deep.
      return { chainOps: op.ops.map((inner) => resolveOp(inner, c)) };
    case 'summon': {
      // The minions' level, frozen now and rounded to a whole level of at least
      // 1, since `scaledUnit` needs one. The count, the cap and the radius are
      // read off the op when it fires, as `applyStatus`'s `statusId` is.
      const level = evalScaled(op.summon.level, c.unit) ?? 1;
      return { summonLevel: Math.max(1, Math.round(level)) };
    }
    case 'push':
      // Nothing: the cells, the sense and the origin are read off the op when
      // it fires, where the victims stand then.
      return {};
    case 'lifesteal':
      // Nothing: the fraction is read off the op when it fires.
      return {};
  }
}
