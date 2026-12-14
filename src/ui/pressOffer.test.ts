import { describe, expect, it } from 'vitest';
import { clearTop } from './pressOffer';

describe('clearTop, where the press-on strip goes', () => {
  const STRIP = { left: 400, right: 800, height: 70 };
  const box = (left: number, top: number) => ({ left, right: left + 60, top, bottom: top + 80 });

  it('takes the first place when no camp is behind it', () => {
    expect(clearTop(STRIP, [110, 450], [box(100, 120), box(900, 120)])).toBe(110);
    expect(clearTop(STRIP, [110, 450], [])).toBe(110);
  });

  it('takes the next when one is, and a box that only touches its edge is not behind it', () => {
    expect(clearTop(STRIP, [110, 450], [box(500, 150)])).toBe(450);
    expect(clearTop(STRIP, [110, 450], [box(500, 180)])).toBe(110);
    expect(clearTop(STRIP, [110, 450], [box(800, 120)])).toBe(110);
  });

  it('covers as little as it can when both are taken', () => {
    expect(clearTop(STRIP, [110, 450], [box(500, 110), box(600, 110), box(500, 450)])).toBe(450);
    expect(clearTop(STRIP, [110, 450], [box(500, 110), box(500, 450)])).toBe(110);
  });
});
