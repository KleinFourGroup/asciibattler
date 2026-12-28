/**
 * Which cells are spoken for: the claims a moving unit holds on the cell it
 * is headed to, and whether a cell can still be moved onto. `World` makes
 * one and saves it.
 */

import type { GridCoord } from '../../core/types';
import type { Unit } from '../Unit';
import { GROUND, cellKey, type Claim, type OccupancyPlane } from '../occupancy';
import type { TileGrid } from '../TileGrid';
import type { WorldSnapshot } from './WorldSnapshot';

/** What the claims need from the battle. `World.claimsHost` answers it. */
export interface ClaimsHost {
  readonly tileGrid: TileGrid;
  /** The unit standing on `cell`, if any (`occupancy.ts`). */
  unitAt(cell: GridCoord): Unit | undefined;
  /** The unit that claims `cell`, if any (`occupancy.ts`). */
  claimantOf(cell: GridCoord): number | undefined;
}

export class Claims {
  /**
   * The cell claims, keyed by `cellKey(cell)`. A moving unit claims its
   * destination from the move's start to its flip (`MoveAction`), and the
   * pathing predicate treats a claimed cell as blocked, so two units never
   * converge on one free cell. Changed only through `claimCell`,
   * `releaseClaim` and `releaseClaimsBy`; read through `occupancy.ts`'s
   * claim queries.
   */
  readonly byCell: Map<string, Claim> = new Map();

  constructor(private readonly world: ClaimsHost) {}

  /** The claims as a save has them, keyed again by cell. */
  restore(saved: Pick<WorldSnapshot, 'claims'>): void {
    for (const c of saved.claims) this.claimCell(c.cell, c.unitId, c.plane);
  }

  /** Whether a unit stands on `coord`. A claim alone doesn't count. */
  isOccupied(coord: GridCoord): boolean {
    return this.world.unitAt(coord) !== undefined;
  }

  /**
   * Whether a move's destination is invalid as it runs: untraversable (an
   * infinite-cost tile), occupied by another unit, or claimed by another
   * unit. The mover is never on `dest` yet, since it is still on `from`; its
   * id is excluded anyway.
   */
  destinationBlocked(unit: Unit, dest: GridCoord): boolean {
    if (!isFinite(this.world.tileGrid.costAt(dest))) return true;
    const occupant = this.world.unitAt(dest);
    if (occupant !== undefined && occupant.id !== unit.id) return true;
    // A proposal made stale by a peer's claim on its cell aborts.
    const claimant = this.world.claimantOf(dest);
    return claimant !== undefined && claimant !== unit.id;
  }

  /**
   * Claims `cell` for `unitId` as a move's destination (`MoveAction.start`).
   * Until it is released, at the flip or an abort, the pathing predicate
   * treats the cell as blocked for every other unit, so a second unit
   * routes around it rather than converging. One claim a cell: a second
   * write replaces the first.
   */
  claimCell(cell: GridCoord, unitId: number, plane: OccupancyPlane = GROUND): void {
    this.byCell.set(cellKey(cell), { cell: { x: cell.x, y: cell.y }, unitId, plane });
  }

  /** Releases the claim on `cell`, at the flip or an abort; nothing if unclaimed. */
  releaseClaim(cell: GridCoord): void {
    this.byCell.delete(cellKey(cell));
  }

  /**
   * Releases every claim `unitId` holds. The reap calls it, so a unit that
   * dies mid-move leaves no block on the destination it never reached.
   */
  releaseClaimsBy(unitId: number): void {
    for (const [key, claim] of this.byCell) {
      if (claim.unitId === unitId) this.byCell.delete(key);
    }
  }
}
