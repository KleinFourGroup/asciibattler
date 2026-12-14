/**
 * The press-on offer: the strip over the held board once the last enemy has
 * fallen and a camp still stands (`World.pressOffered`). The camps are on the
 * board under their names, so pressing on is a click on one of their units
 * (ObjectiveController); the strip says so, holds the other answer, Withdraw,
 * with its key, and says what pressing on can cost, the run included.
 *
 * The offer comes up unasked, in the middle of a fight the player may be
 * clicking on, so neither answer takes a click until `GUARD_MS` after it
 * shows: neither can be taken back. Only its button takes the pointer, so a
 * camp's unit behind the words can still be clicked.
 */

import type { PressCost } from '../run/chipRule';
import type { ScreenBox } from '../render/BattleRenderer';
import { t } from '../i18n/ui';
import { button } from './button';
import { keyedTooltip } from './tooltip';

const GUARD_MS = 400;

export class PressOffer {
  readonly el: HTMLElement;
  private readonly withdraw: HTMLButtonElement;
  private readonly risk: HTMLElement;
  private readonly ends: HTMLElement;
  private guard: number | null = null;

  /** `withdrawKey` is the answer's live key name, for its words and its
   *  tooltip. */
  constructor(onWithdraw: () => void, private readonly withdrawKey: () => string) {
    this.el = document.createElement('div');
    this.el.className = 'press-offer screen-fade';
    const answers = document.createElement('div');
    answers.className = 'press-offer__answers';
    const pick = document.createElement('span');
    pick.textContent = t('hud.offer.pick');
    this.withdraw = button('', {
      className: 'btn--primary',
      onClick: onWithdraw,
      tooltip: keyedTooltip(t('hud.offer.withdraw.tooltip'), withdrawKey),
    });
    answers.append(pick, this.withdraw);
    this.risk = document.createElement('div');
    this.ends = document.createElement('div');
    this.ends.className = 'press-offer__ends';
    this.ends.textContent = `⚠ ${t('hud.offer.endsRun')}`;
    this.el.append(answers, this.risk, this.ends);
    this.paintKeys();
  }

  /** Whether the offer has stood long enough to be answered by a click. */
  get ready(): boolean {
    return this.el.classList.contains('is-ready');
  }

  /** The button's words carry its key; a rebind repaints them. */
  paintKeys(): void {
    this.withdraw.textContent = `${t('hud.offer.withdraw')} (${this.withdrawKey()})`;
  }

  show(cost: PressCost): void {
    this.risk.textContent = t('hud.offer.risk', { n: cost.atRisk });
    this.ends.hidden = !cost.endsRun;
    this.el.classList.add('is-visible');
    this.clearGuard();
    this.guard = window.setTimeout(() => this.el.classList.add('is-ready'), GUARD_MS);
  }

  hide(): void {
    this.clearGuard();
    this.el.classList.remove('is-visible', 'is-ready');
  }

  private clearGuard(): void {
    if (this.guard !== null) window.clearTimeout(this.guard);
    this.guard = null;
  }
}

/**
 * Where the strip goes: the first of `tops` at which it covers none of
 * `avoid`, or the one that covers least of them.
 */
export function clearTop(
  strip: { readonly left: number; readonly right: number; readonly height: number },
  tops: readonly number[],
  avoid: readonly ScreenBox[],
): number {
  const covered = (top: number): number =>
    avoid.reduce((sum, box) => {
      const w = Math.min(strip.right, box.right) - Math.max(strip.left, box.left);
      const h = Math.min(top + strip.height, box.bottom) - Math.max(top, box.top);
      return w > 0 && h > 0 ? sum + w * h : sum;
    }, 0);
  return tops.reduce((best, top) => (covered(top) < covered(best) ? top : best));
}
