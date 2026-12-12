/**
 * The press-on offer: the panel that stands over the held board once the last
 * enemy has fallen and a camp still stands (`World.pressOffered`). It holds
 * the whole wager: a line per camp with what it pays, the two buttons with
 * their keys, and what pressing on can cost, the run included. The camps wear
 * the same lines on the board, but one that stands high on the screen wears
 * them under this panel. The squad's HP is on its cards.
 *
 * The board still takes orders under it, so the player can point the squad at
 * a camp before pressing on. The offer comes up unasked, in the middle of a
 * fight the player may be clicking on, so its buttons take no click until
 * `GUARD_MS` after it shows: neither answer can be taken back.
 */

import type { PressCost } from '../run/chipRule';
import type { CampText } from './campText';
import { t } from '../i18n/ui';
import { button } from './button';
import { keyedTooltip } from './tooltip';

const GUARD_MS = 400;

export interface PressOfferHandlers {
  readonly onPress: () => void;
  readonly onWithdraw: () => void;
}

/** Each answer's live key name, for the buttons' words and tooltips. */
export interface PressOfferKeys {
  readonly press: () => string;
  readonly withdraw: () => string;
}

export class PressOffer {
  readonly el: HTMLElement;
  private readonly press: HTMLButtonElement;
  private readonly withdraw: HTMLButtonElement;
  private readonly camps: HTMLElement;
  private readonly risk: HTMLElement;
  private readonly ends: HTMLElement;
  private guard: number | null = null;

  constructor(handlers: PressOfferHandlers, private readonly keys: PressOfferKeys) {
    this.el = document.createElement('div');
    this.el.className = 'press-offer screen-fade';
    const title = document.createElement('div');
    title.className = 'press-offer__title';
    title.textContent = t('hud.offer.title');
    this.camps = document.createElement('div');
    this.press = button('', {
      className: 'btn--primary',
      onClick: handlers.onPress,
      tooltip: keyedTooltip(t('hud.offer.press.tooltip'), keys.press),
    });
    this.withdraw = button('', {
      className: 'btn--primary',
      onClick: handlers.onWithdraw,
      tooltip: keyedTooltip(t('hud.offer.withdraw.tooltip'), keys.withdraw),
    });
    const answers = document.createElement('div');
    answers.className = 'press-offer__answers';
    answers.append(this.press, this.withdraw);
    this.risk = document.createElement('div');
    this.risk.className = 'press-offer__risk';
    this.ends = document.createElement('div');
    this.ends.className = 'press-offer__ends';
    this.ends.textContent = `⚠ ${t('hud.offer.endsRun')}`;
    this.el.append(title, this.camps, answers, this.risk, this.ends);
    this.paintKeys();
  }

  /** The buttons' words carry their keys; a rebind repaints them. */
  paintKeys(): void {
    this.press.textContent = `${t('hud.offer.press')} (${this.keys.press()})`;
    this.withdraw.textContent = `${t('hud.offer.withdraw')} (${this.keys.withdraw()})`;
  }

  show(camps: readonly CampText[], cost: PressCost): void {
    this.camps.replaceChildren(
      ...camps.map(({ name, prize }) => {
        const line = document.createElement('div');
        const lead = document.createElement('b');
        lead.textContent = name;
        line.append(lead, ` · ${prize}`);
        return line;
      }),
    );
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
