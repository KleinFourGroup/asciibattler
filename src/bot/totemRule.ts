/**
 * The bots' totem rule: while a totem that works against the player stands,
 * the player's team focuses one, the nearest to the team's centroid first.
 * It is a layer ahead of the traffic scripts and the rollout searcher, not
 * a script among them: the searcher's rollouts look 8 s ahead, which sees a
 * totem focus's cost (the walk, the hits taken) and little of its payoff
 * (the heals or the frailty denied over the fight), so it would rarely
 * nominate one. "Always first" is a guess at a player, kept simple so a
 * later balancer can replace the layer whole.
 *
 * Not wired: the harness and the walker leave totems alone, so the bots
 * play a board with totems as they play one without. A probe that wants
 * the totems broken calls it per tick, ahead of its driver.
 *
 * `decideTotemFocus` answers null when no such totem stands, and a caller
 * then runs its driver as before, so a board without a totem is
 * driven byte for byte as it was. While one stands the driver is not asked
 * at all: the searcher trusts its own record of the order it issued, and
 * would take the rule's focus for its own and replace it. After the last
 * totem falls, the sim reverts the focus to `atWill`, which clears both
 * drivers' records, and the driver takes over.
 *
 * The rule replaces any standing order, a camp raid's included; no layout
 * with a totem has a camp today.
 *
 * Every totem in the config works against the player, so the list below is
 * all of them, and a test fails when a totem is added, so a totem that
 * helps the player isn't focused by default. Statuses carry no
 * help-or-harm marker, so the list can't be derived.
 */

import { isTotemArchetype } from '../config/units';
import type { WorldCommand } from '../sim/Command';
import type { Unit } from '../sim/Unit';
import type { World } from '../sim/World';
import { livingUnits } from './sensors';

/** The totems the rule breaks: every totem in the config today. */
export const TOTEMS_AGAINST_PLAYER: readonly string[] = [
  'totem_healing',
  'totem_wellspring',
  'totem_frailty',
];

/** The living totems the rule breaks, in unit order. */
export function standingTotems(world: World): Unit[] {
  return world.units.filter(
    (u) =>
      u.team === 'scenery' &&
      u.currentHp > 0 &&
      isTotemArchetype(u.archetype) &&
      TOTEMS_AGAINST_PLAYER.includes(u.archetype),
  );
}

/**
 * The player's order while a totem stands: null when none stands (the
 * driver decides), nothing while a focus on a standing totem already
 * stands, else a focus on the totem nearest the centroid of the player's
 * living units, by the larger of the two axis distances, ties to the
 * earlier in unit order. With no living unit of the player's, nothing.
 */
export function decideTotemFocus(world: World): WorldCommand[] | null {
  const totems = standingTotems(world);
  if (totems.length === 0) return null;
  const current = world.objectiveFor('player');
  const target = current.mode === 'focus' ? current.target : null;
  if (target !== null && target.kind === 'neutral') {
    const focusedId = target.unitId;
    if (totems.some((t) => t.id === focusedId)) return [];
  }
  const team = livingUnits(world, 'player');
  if (team.length === 0) return [];
  const cx = team.reduce((s, u) => s + u.position.x, 0) / team.length;
  const cy = team.reduce((s, u) => s + u.position.y, 0) / team.length;
  let nearest = totems[0]!;
  let best = Infinity;
  for (const t of totems) {
    const d = Math.max(Math.abs(t.position.x - cx), Math.abs(t.position.y - cy));
    if (d < best) {
      best = d;
      nearest = t;
    }
  }
  return [
    {
      kind: 'setObjective',
      team: 'player',
      objective: { mode: 'focus', target: { kind: 'neutral', unitId: nearest.id } },
    },
  ];
}
