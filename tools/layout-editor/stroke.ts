/**
 * Where one step of a paint stroke lands: the cells under the brush, and
 * their images under the chosen symmetry. Pure and free of the page, so it is
 * tested apart from it (tests/tools/layout-stroke.test.ts).
 */

export interface Coord {
  readonly x: number;
  readonly y: number;
}

export interface Board {
  readonly w: number;
  readonly h: number;
}

/** The symmetries by id, in the picker's order. A quarter turn maps the
 *  board onto itself only when it is square. */
export const SYMMETRIES = ['none', 'leftRight', 'topBottom', 'both', 'halfTurn', 'quarterTurn'] as const;
export type Symmetry = (typeof SYMMETRIES)[number];

export const fitsBoard = (symmetry: Symmetry, board: Board): boolean => symmetry !== 'quarterTurn' || board.w === board.h;

/**
 * The block of `size` cells a side whose min corner is `c`, and its images,
 * each as its min corner: `c` first, none twice. An image's min corner is
 * the image of another of the block's corners, so a single cell is a block
 * of size 1.
 */
export function blockImages(c: Coord, size: number, symmetry: Symmetry, board: Board): Coord[] {
  const left = (p: Coord): Coord => ({ x: board.w - size - p.x, y: p.y });
  const top = (p: Coord): Coord => ({ x: p.x, y: board.h - size - p.y });
  const quarter = (p: Coord): Coord => ({ x: p.y, y: board.w - size - p.x });
  const images: Coord[] = [c];
  switch (symmetry) {
    case 'none':
      break;
    case 'leftRight':
      images.push(left(c));
      break;
    case 'topBottom':
      images.push(top(c));
      break;
    case 'both':
      images.push(left(c), top(c), left(top(c)));
      break;
    case 'halfTurn':
      images.push(left(top(c)));
      break;
    case 'quarterTurn':
      if (!fitsBoard(symmetry, board)) throw new Error('a quarter turn needs a square board');
      images.push(quarter(c), quarter(quarter(c)), quarter(quarter(quarter(c))));
      break;
  }
  return images.filter((p, i) => images.findIndex((q) => q.x === p.x && q.y === p.y) === i);
}

/** `c` and its images, `c` first. */
export const images = (c: Coord, symmetry: Symmetry, board: Board): Coord[] => blockImages(c, 1, symmetry, board);

/** Whether two of the blocks at these min corners share a cell. */
export const blocksOverlap = (corners: readonly Coord[], size: number): boolean =>
  corners.some((p, i) => corners.slice(i + 1).some((q) => apart(p, q) < size));

/** The widest brush. */
export const BRUSH_MAX = 5;

/** The cells on the board under a square brush of `width` cells a side
 *  centred on `c`. An even width has no centre cell, and reaches one
 *  further toward +x and +y, the way a rubble block extends. */
export function brushCells(c: Coord, width: number, board: Board): Coord[] {
  const before = Math.floor((width - 1) / 2);
  const cells: Coord[] = [];
  for (let y = c.y - before; y < c.y - before + width; y++) {
    for (let x = c.x - before; x < c.x - before + width; x++) {
      if (x >= 0 && y >= 0 && x < board.w && y < board.h) cells.push({ x, y });
    }
  }
  return cells;
}

/** The steps between two cells when a diagonal is one. */
const apart = (p: Coord, q: Coord): number => Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y));

/**
 * The cells from `from` to `to`, without `from`. The browser reports a fast
 * drag at a few points of its path, so a stroke fills in the rest.
 */
export function cellsBetween(from: Coord, to: Coord): Coord[] {
  const steps = apart(from, to);
  return Array.from({ length: steps }, (_, i) => ({
    x: Math.round(from.x + ((to.x - from.x) * (i + 1)) / steps),
    y: Math.round(from.y + ((to.y - from.y) * (i + 1)) / steps),
  }));
}

/**
 * The spawn region that takes `image`, a mirror of `cell`, when `cell` is
 * painted into the region at `active`: whichever is nearest to it, the
 * others by their tiles and the active one by `cell` itself. So the tile
 * goes to the other side's region, and stays in the active one where that
 * one lies across the mirror line. The active region's own tiles count only
 * where they touch `image`: they may be the ones it is being moved away from.
 */
export function regionForImage(regions: readonly { readonly tiles: readonly Coord[] }[], active: number, cell: Coord, image: Coord): number {
  const nearest = (tiles: readonly Coord[]): number => Math.min(...tiles.map((t) => apart(t, image)));
  const own = nearest(regions[active]?.tiles ?? []);
  let best = active;
  let bestDistance = Math.min(apart(cell, image), own <= 1 ? own : Infinity);
  regions.forEach((region, i) => {
    const distance = i === active ? Infinity : nearest(region.tiles);
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}
