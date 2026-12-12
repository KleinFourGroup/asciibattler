/**
 * The camp dial. DEV only: the dev entry (./devEntry.ts) calls it ahead of
 * the boot, and a production build carries neither this module nor its
 * queries. It edits the page's own camp catalog (`config/camps.json` as
 * loaded), so every camp the page spawns is the changed one and no sim code
 * knows of it:
 *
 * - `?campLevel=<n>` — every member's level, n higher (lower for a negative
 *   n), held between 1 and the level cap.
 * - `?campExtra=<n>` — n more of each camp's first-listed member, up to the
 *   catalog's own count limit.
 *
 * Neither is a run dial, so alone each boots the menu, and beside run dials
 * the page boots the run. A journal or a save made under one does not record
 * it: a replay, or a continue on a page without it, meets the shipped camps.
 */

import { CAMPS, CAMP_UNIT_MAX_COUNT, type CampDef } from '../config/camps';
import { LEVELING } from '../config/leveling';

/** The whole number a query asks for; 0 when absent or not one. */
function asked(search: string, param: string): number {
  const raw = new URLSearchParams(search).get(param);
  if (raw === null || raw.trim() === '') return 0;
  const n = Number(raw);
  return Number.isInteger(n) ? n : 0;
}

/** Writes both queries into `camps`, in place; says so on the console when
 *  either asks for anything. */
export function applyCampDial(search: string, camps: readonly CampDef[] = CAMPS): void {
  const level = asked(search, 'campLevel');
  const extra = Math.max(0, asked(search, 'campExtra'));
  if (level === 0 && extra === 0) return;
  for (const camp of camps) {
    const units = camp.units as unknown as { level?: number; count?: number }[];
    for (const unit of units) {
      unit.level = Math.min(LEVELING.levelCap, Math.max(1, (unit.level ?? 1) + level));
    }
    const first = units[0]!;
    first.count = Math.min(CAMP_UNIT_MAX_COUNT, (first.count ?? 1) + extra);
  }
  console.info(`[camp-dial] every camp member ${level} levels up, ${extra} more of each camp's first member`);
}
