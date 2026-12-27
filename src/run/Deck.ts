/**
 * The card deck of an encounter: this turn's hand and the two piles behind
 * it, every card a roster index. The deck alone moves a card, shuffles, and
 * cues each move for the screen and the sound. Whether a redraw or a packet
 * may be used, what it costs, and the screen's repaint are its callers'.
 * `Run` makes one, at construction and on a load, and saves it.
 */

import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import type { RNG } from '../core/RNG';
import type { RunSnapshot } from './RunSnapshot';

/** What the deck needs from the run. `Run.deckHost` answers it. */
export interface DeckHost {
  readonly bus: EventBus<GameEvents>;
  /** The `'deck'` stream for one shuffle, keyed by the count before it. */
  deckRng(shuffle: number): RNG;
}

export class Deck {
  /** This turn's cards: only the hand fights. */
  hand: number[] = [];
  /** The shuffled draw stack, drawn from its end. */
  drawPile: number[] = [];
  /** The hands already fought, shuffled back in when the draw pile runs
   *  out. */
  discardPile: number[] = [];
  /** The `'deck'` stream's occurrence counter (`RunSnapshot`). */
  deckShuffleIndex = 0;

  /** A new run's deck is empty: the piles mean nothing between encounters,
   *  and each encounter builds them from the roster (`start`). */
  constructor(
    private readonly run: DeckHost,
    saved?: Pick<RunSnapshot, 'hand' | 'drawPile' | 'discardPile' | 'deckShuffleIndex'>,
  ) {
    if (saved === undefined) return;
    this.hand = saved.hand.slice();
    this.drawPile = saved.drawPile.slice();
    this.discardPile = saved.discardPile.slice();
    this.deckShuffleIndex = saved.deckShuffleIndex;
  }

  /** A new encounter's deck: a card for each of the roster's `size` slots,
   *  shuffled, with the hand and the discard empty. No cue: the screen has
   *  no deck yet. */
  start(size: number): void {
    this.drawPile = Array.from({ length: size }, (_, slot) => slot);
    this.shuffleDrawPile();
    this.discardPile = [];
    this.hand = [];
  }

  /**
   * The turn's deal, once a turn: discard the last hand and draw `count`
   * cards. It stops early only when both piles are empty, so a roster
   * smaller than the draw fields everyone.
   */
  deal(count: number): void {
    for (const card of this.hand) this.toDiscard(card);
    const hand: number[] = [];
    while (hand.length < count) {
      const card = this.draw();
      if (card === undefined) break;
      hand.push(card);
    }
    this.hand = hand;
  }

  /**
   * Swap the cards at these hand positions for new ones in the same places
   * (a redraw). Positions are taken in ascending order, so the order they
   * were chosen in never changes the outcome. The cards are discarded before
   * any draw, so the piles always hold enough to refill every position and
   * the hand keeps its size; when the draw pile runs dry the reshuffle may
   * hand a discarded card straight back.
   */
  swap(positions: readonly number[]): void {
    const ascending = [...positions].sort((a, b) => a - b);
    for (const at of ascending) this.toDiscard(this.hand[at]!);
    for (const at of ascending) this.hand[at] = this.draw()!;
  }

  /** Draw one card into the hand. False when both piles are empty. */
  drawOne(): boolean {
    const card = this.draw();
    if (card === undefined) return false;
    this.hand.push(card);
    return true;
  }

  /** Discard the card at a hand position. The hand shrinks, with no refill
   *  as a swap has. */
  discard(position: number): void {
    this.toDiscard(this.hand[position]!);
    this.hand.splice(position, 1);
  }

  /**
   * A roster slot is gone: its card goes, and every higher card drops by
   * one. Always, though away from an encounter the piles are dead until
   * `start` builds them again, since the saved rule (every card below the
   * roster's size) must not depend on when a unit leaves.
   */
  forget(slot: number): void {
    const without = (pile: readonly number[]): number[] =>
      pile.filter((card) => card !== slot).map((card) => (card > slot ? card - 1 : card));
    this.hand = without(this.hand);
    this.drawPile = without(this.drawPile);
    this.discardPile = without(this.discardPile);
  }

  /** The one discard, with its cue: presentation, not state (`events.ts`). */
  private toDiscard(card: number): void {
    this.discardPile.push(card);
    this.run.bus.emit('deck:cardDiscarded', {
      drawPile: this.drawPile.length,
      discardPile: this.discardPile.length,
    });
  }

  /** The one draw, with its cue. An empty draw pile takes the discard back,
   *  shuffled. `undefined` only when both are empty. */
  private draw(): number | undefined {
    if (this.drawPile.length === 0) {
      if (this.discardPile.length === 0) return undefined;
      this.drawPile = this.discardPile;
      this.discardPile = [];
      this.shuffleDrawPile();
      // One cue for the whole shuffle, with the counts after it and before
      // the card leaves.
      this.run.bus.emit('deck:reshuffled', { drawPile: this.drawPile.length, discardPile: 0 });
    }
    const card = this.drawPile.pop()!;
    this.run.bus.emit('deck:cardDrawn', {
      drawPile: this.drawPile.length,
      discardPile: this.discardPile.length,
    });
    return card;
  }

  /** The deck's one use of chance, on a stream of its own for each shuffle,
   *  so when a hand is drawn moves no other draw of the run. */
  private shuffleDrawPile(): void {
    this.run.deckRng(this.deckShuffleIndex++).shuffle(this.drawPile);
  }
}
