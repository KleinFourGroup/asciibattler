// The deck on its own: what its tests through `Run` (Run.test.ts, "the card
// deck") leave open. A deck through a run is always larger than its hand, so
// no run shows one dealt out.
import { describe, expect, it } from 'vitest';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { deriveRng } from '../core/RNG';
import { Deck, type DeckHost } from './Deck';

const host = (): DeckHost => ({
  bus: new EventBus<GameEvents>(),
  deckRng: (shuffle) => deriveRng(7, 'deck', shuffle),
});
const ascending = (cards: readonly number[]): number[] => [...cards].sort((a, b) => a - b);
const everyCard = (deck: Deck): number[] =>
  ascending([...deck.hand, ...deck.drawPile, ...deck.discardPile]);

describe('Deck', () => {
  it('starts an encounter with every card in the draw pile and none elsewhere', () => {
    const deck = new Deck(host());
    deck.start(6);
    deck.deal(2);
    deck.deal(2);
    expect(deck.discardPile.length).toBeGreaterThan(0);
    deck.start(5);
    expect(deck.hand).toEqual([]);
    expect(deck.discardPile).toEqual([]);
    expect(ascending(deck.drawPile)).toEqual([0, 1, 2, 3, 4]);
  });

  it('deals everyone when there are fewer cards than the draw, and then draws nothing', () => {
    const run = host();
    let drawn = 0;
    run.bus.on('deck:cardDrawn', () => drawn++);
    const deck = new Deck(run);
    deck.start(3);
    deck.deal(5);
    expect(ascending(deck.hand)).toEqual([0, 1, 2]);
    expect(deck.drawOne()).toBe(false);
    expect(ascending(deck.hand)).toEqual([0, 1, 2]);
    // Nothing left to draw is no draw and no shuffle.
    expect(drawn).toBe(3);
    expect(deck.deckShuffleIndex).toBe(1);
    // The next turn deals the same three again, off the reshuffled discard.
    deck.deal(5);
    expect(ascending(deck.hand)).toEqual([0, 1, 2]);
  });

  it('forgets a slot in whichever pile holds it, and keeps every other card', () => {
    const held = { hand: 0, drawPile: 0, discardPile: 0 };
    for (let slot = 0; slot < 6; slot++) {
      const deck = new Deck(host());
      deck.start(6);
      deck.deal(2);
      deck.deal(2);
      for (const pile of ['hand', 'drawPile', 'discardPile'] as const) {
        if (deck[pile].includes(slot)) held[pile]++;
      }
      deck.forget(slot);
      expect(everyCard(deck)).toEqual([0, 1, 2, 3, 4]);
    }
    // The control: the slots tried stood in all three.
    expect(held).toEqual({ hand: 2, drawPile: 2, discardPile: 2 });
  });

  it('shares nothing with the save it is made from', () => {
    const saved = { hand: [0, 1], drawPile: [2, 3], discardPile: [4], deckShuffleIndex: 1 };
    const deck = new Deck(host(), saved);
    deck.discard(0);
    deck.drawOne();
    expect(saved).toEqual({
      hand: [0, 1],
      drawPile: [2, 3],
      discardPile: [4],
      deckShuffleIndex: 1,
    });
  });
});
