/**
 * How an aura shows its range, a setting (`aura`, src/settings):
 * - `track` — the default. Besides the idle motes on the boundary, a square
 *   wave of motes expands from the carrier and re-anchors to its live sprite
 *   every frame, so the waves glide with it and the range reads from where
 *   the carrier stands now.
 * - `fill` — no waves; the idle motes sample the whole area instead of its
 *   boundary.
 *
 * Module state, read by BattleRenderer each frame, so a change shows at
 * once. THREE-free, so it loads under Vitest.
 */

type AuraFxMode = 'track' | 'fill';

let mode: AuraFxMode = 'track';

export function auraFxMode(): AuraFxMode {
  return mode;
}

export function setAuraFxMode(next: AuraFxMode): void {
  mode = next;
}

/**
 * How an aura over the whole board shows. A dev switch while the totems'
 * look is read (the board explorer's `boardAura` dial), not a setting: the
 * read picks one arm, and the rest go. An aura with no edge has no ring, so
 * each arm says "this reaches the board" another way:
 * - `none` — nothing (the look before the read).
 * - `wave` — a slow square wave from the carrier out to the board's edge.
 * - `motes` — a mote from the carrier to each unit the aura reaches.
 * - `pulse` — a small wave on the carrier alone; the pips carry the reach.
 */
export type BoardAuraFxMode = 'none' | 'wave' | 'motes' | 'pulse';

let boardMode: BoardAuraFxMode = 'none';

export function boardAuraFxMode(): BoardAuraFxMode {
  return boardMode;
}

export function setBoardAuraFxMode(next: BoardAuraFxMode): void {
  boardMode = next;
}
