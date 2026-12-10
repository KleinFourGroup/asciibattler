import { describe, it, expect } from 'vitest';
import { onBoard } from './auraFx';

/**
 * The board's edge, as an aura's motes keep to it. The expectation is the
 * board's geometry, written out: a board of W × H cells centred on the
 * origin, one world unit a cell, so its edges stand at ±W/2 and ±H/2 (the
 * renderer's `gridToWorld` puts cell (0, 0)'s centre at (0.5 − W/2,
 * H/2 − 0.5)).
 */
describe('onBoard', () => {
  it('holds every cell centre and the edges of a 15 × 12 board', () => {
    for (let x = 0; x < 15; x++) {
      for (let y = 0; y < 12; y++) expect(onBoard(x + 0.5 - 7.5, 6 - y - 0.5, 15, 12), `${x},${y}`).toBe(true);
    }
    expect(onBoard(7.5, 6, 15, 12)).toBe(true);
    expect(onBoard(-7.5, -6, 15, 12)).toBe(true);
  });

  it('refuses a point past any edge, by as little as a hundredth', () => {
    expect(onBoard(7.51, 0, 15, 12)).toBe(false);
    expect(onBoard(-7.51, 0, 15, 12)).toBe(false);
    expect(onBoard(0, 6.01, 15, 12)).toBe(false);
    expect(onBoard(0, -6.01, 15, 12)).toBe(false);
    // A ring of radius 3 round a unit on the first row reaches 3.5 past its
    // centre: its far side is off the board.
    expect(onBoard(0, 6 - 0.5 + 3.5, 15, 12)).toBe(false);
  });
});
