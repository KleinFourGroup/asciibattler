import { describe, expect, it } from 'vitest';
import { movesOf, newFlags, type Kept } from './blind';
import type { Level } from './levels';
import { PAYING_DAEMONS } from './payoffs';
import type { Mean } from './stats';
import type { ItemWorth, UnitWorth } from './worth';

const of = (mean: number, se = 0.1, n = 125): Mean => ({ n, mean, sd: NaN, se });
const unit = (id: string, mean: number): UnitWorth =>
  ({ unit: id, rarity: 'legendary', all: { overAverage: of(mean) } }) as unknown as UnitWorth;
const daemon = (item: string, price: number, mean: number): ItemWorth =>
  ({ item, kind: 'daemon', price, byAct: [1, 2, 3].map(() => of(mean)), all: of(mean) }) as never;
const level = (encounter: string, reads: Mean, verdict: Level['verdict']): Level =>
  ({ encounter, act: 1, kind: 'normal', search: reads, band: [2, 6], verdict }) as never;

/** Two units, two daemons and three encounters, one of them hardly met. */
const game = ({
  shaman = 0,
  price = 40,
  cats = of(4),
}: { shaman?: number; price?: number; cats?: Mean } = {}): Kept => ({
  commit: 'made up',
  levels: [
    level('cats', cats, cats.mean > 6.2 ? 'too hard' : 'in its band'),
    level('rats-nest', of(1), 'too easy'),
    level('bear', of(4, 0.1, 3), 'too few to tell'),
  ],
  units: [unit('shaman', shaman), unit('stormcaller', 0)],
  items: [daemon('mars', price, 0.5), daemon('diana', 40, 0.5)],
  payoffs: [
    ...PAYING_DAEMONS.flatMap((what) => [1, 2, 3].map((act) => ({ what, act, saved: of(4) }))),
    ...[1, 2, 3].map((act) => ({ what: 'mars', act, saved: of(4) })),
  ],
});
const far = (now: Kept): string[] =>
  movesOf(game(), now)
    .filter((m) => Math.abs(m.by) > 3)
    .map((m) => `${m.id} ${m.by > 0 ? 'up' : 'down'}`);

describe('what a copy of the game with other numbers shows', () => {
  it('nothing, where nothing was changed', () => {
    expect(far(game())).toEqual([]);
    expect(newFlags(game(), game())).toEqual([]);
  });

  it('a unit that changed, and not the one beside it in its rarity', () => {
    expect(far(game({ shaman: -1 }))).toEqual(['shaman down']);
  });

  it('a price that changed, and not the other daemon', () => {
    expect(far(game({ price: 120 }))).toEqual(['mars down']);
  });

  it('an encounter that changed, and its flag where today has none', () => {
    const now = game({ cats: of(9) });
    expect(far(now)).toEqual(['cats up']);
    expect(newFlags(game(), now).map((f) => f.id)).toEqual(['cats']);
    expect(newFlags(now, game())).toEqual([]);
  });

  it('nothing of an encounter met too seldom to say', () => {
    expect(movesOf(game(), game()).map((m) => m.id)).not.toContain('bear');
  });
});
