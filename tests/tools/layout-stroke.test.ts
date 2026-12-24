import { describe, expect, it } from 'vitest';
import { LAYOUTS } from '../../src/config/layouts';
import { BRUSH_MAX, SYMMETRIES, blockImages, blocksOverlap, brushCells, cellsBetween, fitsBoard, images, regionForImage, type Board, type Coord, type Symmetry } from '../../tools/layout-editor/stroke';

// The layout editor's strokes, away from the page. The expected cells are
// written out by hand on small boards, or checked by a property a symmetry
// must have.

const key = (c: Coord): string => `${c.x},${c.y}`;
const keys = (cells: readonly Coord[]): string[] => cells.map(key);

describe('a cell and its images', () => {
  const board: Board = { w: 10, h: 8 };
  const square: Board = { w: 9, h: 9 };

  it('are these cells', () => {
    const c = { x: 1, y: 2 };
    expect(keys(images(c, 'none', board))).toEqual(['1,2']);
    expect(keys(images(c, 'leftRight', board))).toEqual(['1,2', '8,2']);
    expect(keys(images(c, 'topBottom', board))).toEqual(['1,2', '1,5']);
    expect(keys(images(c, 'both', board))).toEqual(['1,2', '8,2', '1,5', '8,5']);
    expect(keys(images(c, 'halfTurn', board))).toEqual(['1,2', '8,5']);
    // Turned a quarter at a time about the centre, 4,4.
    expect(keys(images(c, 'quarterTurn', square))).toEqual(['1,2', '2,7', '7,6', '6,1']);
  });

  it('names a cell on the mirror line, or the centre, once', () => {
    expect(keys(images({ x: 4, y: 1 }, 'leftRight', square))).toEqual(['4,1']);
    expect(keys(images({ x: 4, y: 1 }, 'both', square))).toEqual(['4,1', '4,7']);
    expect(keys(images({ x: 4, y: 4 }, 'quarterTurn', square))).toEqual(['4,4']);
  });

  it('are on the board, and each image has the same images', () => {
    for (const symmetry of SYMMETRIES) {
      for (const b of [board, square, { w: 8, h: 32 }]) {
        if (!fitsBoard(symmetry, b)) continue;
        for (let y = 0; y < b.h; y++) {
          for (let x = 0; x < b.w; x++) {
            const all = images({ x, y }, symmetry, b);
            for (const c of all) {
              expect(c.x >= 0 && c.y >= 0 && c.x < b.w && c.y < b.h).toBe(true);
              expect(keys(images(c, symmetry, b)).sort()).toEqual(keys(all).sort());
            }
          }
        }
      }
    }
  });

  it('refuses a quarter turn on a board that is not square', () => {
    expect(fitsBoard('quarterTurn', board)).toBe(false);
    expect(() => images({ x: 0, y: 0 }, 'quarterTurn', board)).toThrow(/square/);
  });
});

describe('a rubble block and its images', () => {
  const cellsOf = (corner: Coord, size: number): Coord[] =>
    Array.from({ length: size * size }, (_, i) => ({ x: corner.x + (i % size), y: corner.y + Math.floor(i / size) }));

  it('cover the images of the block’s cells', () => {
    const board: Board = { w: 11, h: 11 };
    const cases: [Symmetry, number][] = SYMMETRIES.flatMap((s) => [1, 2, 3].map((size): [Symmetry, number] => [s, size]));
    for (const [symmetry, size] of cases) {
      const corner = { x: 1, y: 3 };
      const covered = blockImages(corner, size, symmetry, board).flatMap((c) => cellsOf(c, size));
      const mirrored = cellsOf(corner, size).flatMap((c) => images(c, symmetry, board));
      expect([...new Set(keys(covered))].sort()).toEqual([...new Set(keys(mirrored))].sort());
    }
  });

  it('overlap when the block lies across the line off centre, and not when it is centred on it', () => {
    const board: Board = { w: 11, h: 11 };
    expect(blocksOverlap(blockImages({ x: 4, y: 0 }, 2, 'leftRight', board), 2)).toBe(true);
    expect(blockImages({ x: 4, y: 0 }, 3, 'leftRight', board)).toEqual([{ x: 4, y: 0 }]);
    expect(blocksOverlap(blockImages({ x: 3, y: 0 }, 2, 'leftRight', board), 2)).toBe(false);
  });
});

describe('the cells under the brush', () => {
  const board: Board = { w: 10, h: 8 };

  it('are a square about the cell, an even width reaching one further right and up', () => {
    expect(keys(brushCells({ x: 4, y: 4 }, 1, board))).toEqual(['4,4']);
    expect(keys(brushCells({ x: 4, y: 4 }, 2, board))).toEqual(['4,4', '5,4', '4,5', '5,5']);
    expect(keys(brushCells({ x: 4, y: 4 }, 3, board))).toEqual(['3,3', '4,3', '5,3', '3,4', '4,4', '5,4', '3,5', '4,5', '5,5']);
    const span = (width: number): [number, number] => {
      const xs = brushCells({ x: 4, y: 4 }, width, board).map((c) => c.x);
      return [Math.min(...xs), Math.max(...xs)];
    };
    expect([span(4), span(5)]).toEqual([[3, 6], [2, 6]]);
  });

  it('stop at the board’s edge', () => {
    expect(keys(brushCells({ x: 0, y: 0 }, 5, board))).toEqual(['0,0', '1,0', '2,0', '0,1', '1,1', '2,1', '0,2', '1,2', '2,2']);
    for (let width = 1; width <= BRUSH_MAX; width++) {
      for (const c of [{ x: 9, y: 7 }, { x: 0, y: 7 }, { x: 9, y: 0 }]) {
        const cells = brushCells(c, width, board);
        expect(cells).toContainEqual(c);
        expect(cells.every((p) => p.x >= 0 && p.y >= 0 && p.x < 10 && p.y < 8)).toBe(true);
      }
    }
  });
});

describe('the cells a fast drag passed over', () => {
  it('step one cell at a time from the last one seen, and end on the new one', () => {
    expect(cellsBetween({ x: 2, y: 2 }, { x: 2, y: 2 })).toEqual([]);
    expect(keys(cellsBetween({ x: 0, y: 0 }, { x: 3, y: 0 }))).toEqual(['1,0', '2,0', '3,0']);
    for (const to of [{ x: 9, y: 4 }, { x: 1, y: 7 }, { x: 0, y: 0 }]) {
      const path = [{ x: 5, y: 5 }, ...cellsBetween({ x: 5, y: 5 }, to)];
      expect(path.at(-1)).toEqual(to);
      path.slice(1).forEach((c, i) => expect(Math.max(Math.abs(c.x - path[i]!.x), Math.abs(c.y - path[i]!.y))).toBe(1));
    }
  });
});

describe('the spawn region a mirrored tile goes to', () => {
  const row = (y: number, from: number): Coord[] => Array.from({ length: 8 }, (_, i) => ({ x: from + i, y }));
  const board: Board = { w: 24, h: 24 };
  // The editor's own start: a region along the bottom and one along the top.
  const bands = [{ tiles: row(0, 8) }, { tiles: row(23, 8) }];
  const goesTo = (regions: { tiles: Coord[] }[], active: number, cell: Coord, symmetry: Symmetry, b = board): number =>
    regionForImage(regions, active, cell, images(cell, symmetry, b)[1]!);

  it('is the other one across the line, and the same one where it spans the line', () => {
    expect(goesTo(bands, 0, { x: 9, y: 1 }, 'topBottom')).toBe(1);
    expect(goesTo(bands, 1, { x: 9, y: 22 }, 'topBottom')).toBe(0);
    expect(goesTo(bands, 0, { x: 9, y: 1 }, 'halfTurn')).toBe(1);
    expect(goesTo(bands, 0, { x: 8, y: 1 }, 'leftRight')).toBe(0);
  });

  it('is the other one when a region is moved off the line to one side', () => {
    expect(goesTo(bands, 0, { x: 0, y: 11 }, 'leftRight')).toBe(1);
  });

  it('is the same on the smallest board, where the bands fill the width', () => {
    const small = [{ tiles: row(0, 0) }, { tiles: row(7, 0) }];
    const b: Board = { w: 8, h: 8 };
    for (let x = 0; x < 8; x++) {
      expect(goesTo(small, 0, { x, y: 0 }, 'topBottom', b)).toBe(1);
      if (x !== 7 - x) expect(goesTo(small, 0, { x, y: 0 }, 'leftRight', b)).toBe(0);
    }
  });

  it('is the active one when no other region has a tile', () => {
    expect(goesTo([{ tiles: [] }, { tiles: [] }], 1, { x: 0, y: 0 }, 'leftRight')).toBe(1);
  });

  it('gives back each shipped layout’s own regions, for every symmetry its regions have', () => {
    let checked = 0;
    for (const layout of LAYOUTS) {
      const b: Board = { w: layout.gridW, h: layout.gridH };
      for (const symmetry of SYMMETRIES) {
        if (symmetry === 'none' || symmetry === 'both' || !fitsBoard(symmetry, b)) continue;
        layout.spawns.forEach((region, active) => {
          const mirrored = keys(region.tiles.map((t) => images(t, symmetry, b)[1] ?? t));
          const partner = layout.spawns.findIndex((r) => mirrored.every((k) => keys(r.tiles).includes(k)));
          if (partner < 0) return;
          for (const cell of region.tiles) {
            const image = images(cell, symmetry, b)[1];
            if (image === undefined) continue;
            expect([layout.id, symmetry, regionForImage(layout.spawns, active, cell, image)]).toEqual([layout.id, symmetry, partner]);
            checked++;
          }
        });
      }
    }
    expect(checked).toBeGreaterThan(100);
  });
});
