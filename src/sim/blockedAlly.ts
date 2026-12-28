import type { GridCoord } from '../core/types';
import { sameSide, type Unit } from './Unit';
import type { World } from './World';
import { currentTarget } from './Targeting';
import { NEIGHBORS, passable } from './positioning';
import { GROUND, cellIndex, cellsOccupiedBy, occupiedCells } from './occupancy';
import { key, chebyshev } from './movement';

/**
 * The "strictly blocking a boxed ally" detector, the blocker's half of the
 * swap: is a teammate boxed behind me? The role half of the decision is an
 * `eligible` filter each caller passes:
 *
 *   - the healer's yield (`SupportMovementBehavior`): any swappable ally;
 *   - the ranged yield (`MovementBehavior`): a swappable one-cell melee ally
 *     only, by the role order (ranged yields to melee, never the reverse).
 *
 * The question is answered from the world as it stands, which is what keeps
 * the swap stateless: a busy blocker needs no stored request from the
 * mover, since at its next poll it asks again and finds the same boxed
 * teammate.
 */

/**
 * The living ally (if any) for whom `unit` is the *only* cell it can advance
 * through — i.e. the ally to swap places with. An adjacent ally `a` qualifies
 * when the unit's cell `h` is `a`'s single forward step toward its target:
 * stepping onto `h` brings `a` closer (in real path distance) to its enemy,
 * and every other available neighbour of `a` does not. That is the strict
 * block: it fires at a real choke, not in the open, where `a` always has
 * another forward cell. Returns the first such ally in `world.units` order,
 * or null when the unit strictly blocks no one `eligible`.
 *
 * Forward is measured by path distance on the grid to the target, not
 * Chebyshev: in a funnel the route to an enemy can run away from it in a
 * straight line (back through a gap, then round), and a Chebyshev test reads
 * the gap cell as a retreat and never fires. A distance field from the
 * ally's target, over scenery's topology and built once per
 * target, answers "does stepping here bring me closer" for `h` and every
 * neighbour in one sweep.
 *
 * The field is anchored on `currentTarget(a)`, where `a` paths; an ally with
 * no target is skipped. The "other forward cell" test reads the occupancy
 * set with neutrals in it: walls and half cover are units, not tiles, so
 * `passable` rejects them only through `occupied`.
 */
export function blockedAlly(
  unit: Unit,
  world: World,
  eligible: (a: Unit) => boolean,
): Unit | null {
  const h = unit.position;
  const { gridW } = world;
  // Every cell of a body, so a rubble's body never reads as an open forward
  // cell.
  const occupied = occupiedCells(world, GROUND, { excludeId: unit.id });
  const walls = sceneryMask(world);
  const fields = new Map<number, Int32Array>(); // target id → dist field

  for (const a of world.units) {
    if (!sameSide(a.team, unit.team)) continue;
    if (a.id === unit.id) continue;
    if (a.currentHp <= 0) continue;
    if (chebyshev(a.position, h) !== 1) continue;
    if (!eligible(a)) continue;

    const enemy = currentTarget(a, world);
    if (enemy === null) continue;
    let dist = fields.get(enemy.id);
    if (dist === undefined) {
      dist = distanceField(cellsOccupiedBy(enemy), world, walls);
      fields.set(enemy.id, dist);
    }

    const aDist = dist[cellIndex(a.position, gridW)]!;
    if (aDist < 0) continue; // `a` can't reach its target at all
    const hDist = dist[cellIndex(h, gridW)]!;
    // `h` must be a forward cell for `a` (stepping onto it advances it).
    if (hDist < 0 || hDist >= aDist) continue;

    // Does `a` have any OTHER available forward cell? If so, `h` isn't its
    // only way through → the unit isn't strictly blocking it.
    let hasOtherForward = false;
    for (const [dx, dy] of NEIGHBORS) {
      const n: GridCoord = { x: a.position.x + dx, y: a.position.y + dy };
      if (n.x === h.x && n.y === h.y) continue;
      if (!passable(n, world, occupied)) continue;
      const nDist = dist[cellIndex(n, gridW)]!;
      if (nDist >= 0 && nDist < aDist) {
        hasOtherForward = true;
        break;
      }
    }
    if (!hasOtherForward) return a;
  }
  return null;
}

/**
 * The step distance from a target's body (`starts`) to every cell reachable
 * over the static graph (in bounds, of finite tile cost, not scenery's cell):
 * eight-way, uniform cost, in the fixed `NEIGHBORS` order, so the field is
 * deterministic. Units other than scenery count as passable: this is the
 * board's topology (does a route pass this cell), not live occupancy, which
 * the caller tests on top. Indexed by `cellIndex`, -1 for a cell walled off
 * from the target: numbers and not text keys, as in `findPath`, because the
 * healers and the ranged flood the board often. The body itself is never
 * tested: rubble a unit is sent to break is scenery, so a test would leave
 * the field empty, and a healer in a gap would never yield to the column
 * behind it.
 */
export function distanceField(
  starts: readonly GridCoord[],
  world: World,
  walls: Uint8Array,
): Int32Array {
  const { gridW, gridH, tileGrid } = world;
  const dist = new Int32Array(gridW * gridH).fill(-1);
  const queue: number[] = [];
  for (const c of starts) {
    if (!onGrid(c, world)) continue;
    const i = cellIndex(c, gridW);
    dist[i] = 0;
    queue.push(i);
  }
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!;
    const x = i % gridW;
    const y = (i - x) / gridW;
    const d = dist[i]! + 1;
    for (const [dx, dy] of NEIGHBORS) {
      const nx = x + dx;
      const ny = y + dy;
      const n = ny * gridW + nx;
      // Off the grid `costAtXY` is infinite, so an aliased `n` is never written.
      if (dist[n] !== -1 || walls[n] === 1 || !isFinite(tileGrid.costAtXY(nx, ny))) continue;
      dist[n] = d;
      queue.push(n);
    }
  }
  return dist;
}

/** `neutralCells` as a mask over the grid, 1 on a scenery cell, for
 *  `distanceField`. */
export function sceneryMask(world: World): Uint8Array {
  const mask = new Uint8Array(world.gridW * world.gridH);
  for (const u of world.units) {
    if (u.team !== 'scenery') continue;
    for (const c of cellsOccupiedBy(u)) if (onGrid(c, world)) mask[cellIndex(c, world.gridW)] = 1;
  }
  return mask;
}

/** The cell keys of all scenery (walls, half cover, rubble), whole
 *  bodies: the static blockers. A camp member is a mobile body, not
 *  topology, and stays out, as a combatant does. Whole bodies, so the
 *  healer's snap to a navigable cell (`SupportMovementBehavior`) never takes
 *  a rubble's body cell as its anchor. */
export function neutralCells(world: World): Set<string> {
  const cells = new Set<string>();
  for (const u of world.units) {
    if (u.team === 'scenery') for (const c of cellsOccupiedBy(u)) cells.add(key(c));
  }
  return cells;
}

/** In bounds, of finite tile cost (no chasm or deep water), and not an inert
 *  neutral's cell. */
export function isNavigable(c: GridCoord, world: World, walls: ReadonlySet<string>): boolean {
  if (!onGrid(c, world)) return false;
  if (!isFinite(world.tileGrid.costAt(c))) return false;
  return !walls.has(key(c));
}

/** Tested on each axis, because an off-grid cell's `cellIndex` is some other
 *  cell's. */
function onGrid(c: GridCoord, world: World): boolean {
  return c.x >= 0 && c.y >= 0 && c.x < world.gridW && c.y < world.gridH;
}
