/**
 * The settings: one modal, on the modal shell (src/ui/modal.ts), with two
 * openers. On the menu it is the Settings row. During a run it is a chip,
 * the first row of the control column in the top-right corner
 * (src/ui/chip.ts), at one place on every screen. Opened from a run, the
 * modal also holds Quit to menu.
 *
 * While it is open the battle behind it stands still and no hotkey fires:
 * the modal takes a hold on the playback (`PlaybackSpeed.hold`, which stops
 * the pre-battle countdown too and leaves the player's own pause alone) and
 * suspends the key registry (`Keybindings.suspend`), and gives both back
 * when it closes, by whichever route. A key pressed in the modal is the
 * modal's: Tab walks it, Esc closes it, Enter and Space press its buttons.
 *
 * The rows (DESIGN, UI idioms, "Fields"): a name on the left, with a line
 * under it where the name alone doesn't say what the row does, and the
 * control on the right. A choice is a group of toggle buttons, the chosen
 * one filled (a fill survives the grey read; a hue alone would not) and
 * mirrored as `aria-pressed`. A level is a native range input with a − and
 * a + beside it, so every value is a click away, and its value in a readout
 * of fixed width. Each control writes its setting as it changes, and the
 * setting reaches its consumer through `connectSettings`
 * (src/settings/apply.ts): nothing here touches the audio player's levels,
 * the motion gate or the renderer.
 *
 * A key is a button that shows an action's key. A click on it waits for a
 * key, and the next one pressed is the action's; `keySection` has the rest.
 *
 * The body is built once per open, from the settings as they are then, and
 * each control repaints itself. Nothing in it comes or goes while it is up.
 *
 * The palette is the one choice that does not apply as it is made:
 * `paletteRows` has why, and the reload it offers.
 *
 * The data rows are actions, not settings: `dataSection` has them.
 *
 * The text size is stored as it is chosen and drawn when the modal closes:
 * `open` takes a hold on it, and src/ui/textScale.ts has why.
 */

import type { AudioPlayer } from '../audio/AudioPlayer';
import type { KeybindAction } from '../config/keybindings';
import { t } from '../i18n/ui';
import { journalFileName, type RunJournal } from '../journal/journal';
import { chosenPalette } from '../render/palette';
import type { SettingsModel } from '../settings/model';
import {
  AURA_CHOICES,
  MOTION_CHOICES,
  PALETTE_CHOICES,
  SHAKE_CHOICES,
  type AuraChoice,
  type MotionChoice,
  type PaletteChoice,
  type ShakeChoice,
} from '../settings/settings';
import { BACKUP_MAX_BYTES, backupFileName, readBackup, type Backup } from '../store/backup';
import type { RestoreResult } from '../store/store';
import { button } from './button';
import { copyText } from './copyText';
import { downloadText } from './download';
import { captureVerdict, type Keybindings } from './Keybindings';
import { openModal, type ModalHandle } from './modal';
import type { PlaybackSpeed } from './PlaybackSpeed';
import { TEXT_SCALE_CHOICES, holdTextScale, nearestTextScale } from './textScale';

interface SettingsOverlayDeps {
  /** Whether a run is live, which is when the modal offers Quit to menu. */
  runLive(): boolean;
  /** Whether that run is in the slot, for Continue to find after a quit. */
  runSaved(): boolean;
  /** Leave the live run for the menu (`Game.quitToMenu`). */
  quitToMenu(): void;
  /** What the data rows read and write; `Game` holds the store. */
  data: SettingsData;
}

interface SettingsData {
  /** The whole store as a backup, as of now; null when it can't be read. */
  backup(): Backup | null;
  /** Why this page can't import: the saved run is another tab's
   *  (`elsewhere`), or the store can't save. Null when it can. */
  importBlocked(): 'elsewhere' | 'unavailable' | null;
  /** Put `backup` in the store's place (`Store.restore`). */
  restore(backup: Backup): Promise<RestoreResult>;
  /** The journal Export run hands over (`lastRunJournal`): the newest
   *  finished run's, or a rejected save's; null when there is neither. */
  lastRun(): RunJournal | null;
  /** The player's diagnostics as of now (src/diagnostics/report.ts):
   *  the text to copy, and the name of the file it is saved as where the
   *  browser refuses the clipboard. */
  diagnostics(): { readonly text: string; readonly fileName: string };
}

/** One click of a level's − or +, and one step of its slider, in percent. */
const LEVEL_STEP = 5;

// One literal key per choice, so a new choice fails to compile until it has
// its label (the rarity labels' shape).
const AURA_LABEL: Readonly<Record<AuraChoice, string>> = {
  track: t('settings.aura.track'),
  fill: t('settings.aura.fill'),
};
const MOTION_LABEL: Readonly<Record<MotionChoice, string>> = {
  system: t('settings.motion.system'),
  reduced: t('settings.motion.reduced'),
  full: t('settings.motion.full'),
};
const PALETTE_LABEL: Readonly<Record<PaletteChoice, string>> = {
  default: t('settings.palette.default'),
  colourblind: t('settings.palette.colourblind'),
};
const SHAKE_LABEL: Readonly<Record<ShakeChoice, string>> = {
  player: t('settings.shake.player'),
  enemy: t('settings.shake.enemy'),
  both: t('settings.shake.both'),
  none: t('settings.shake.none'),
};

// The key rows' names, in the order they are drawn: the time controls, the
// map and the tooltip key down the first column, the orders and the press-on
// offer's two answers down the second.
// One literal key per action, so a new action fails to compile until it has
// its row. Pause, the orders, the answers and the map take the words the HUD
// and the map chip use; the speeds and the tooltip key have their own.
const KEY_NAME: Readonly<Record<KeybindAction, string>> = {
  togglePause: t('hud.pause.pause'),
  speedHalf: t('settings.key.speed', { speed: 0.5 }),
  speed1: t('settings.key.speed', { speed: 1 }),
  speed2: t('settings.key.speed', { speed: 2 }),
  speed3: t('settings.key.speed', { speed: 3 }),
  toggleSectorMap: t('sectormap.chipTooltip'),
  showTooltip: t('settings.key.tooltip'),
  engageObjective: t('hud.objective.engage'),
  focusObjective: t('hud.objective.focus'),
  holdObjective: t('hud.objective.hold'),
  stopObjective: t('hud.objective.stop'),
  pressOn: t('hud.offer.press'),
  withdraw: t('hud.offer.withdraw'),
};
const KEY_ROWS = Object.keys(KEY_NAME) as KeybindAction[];

interface Choice<T> {
  readonly value: T;
  readonly label: string;
}

export class SettingsOverlay {
  private readonly chip: HTMLButtonElement;
  private modal: ModalHandle | null = null;
  /** What the open body has to give back when the modal closes. */
  private readonly closers: Array<() => void> = [];

  constructor(
    /** The page mount: the modal's host (it must not sit inside the chrome
     *  column's stacking context). */
    private readonly mount: HTMLElement,
    /** The control column the chip mounts into (src/ui/chip.ts). */
    column: HTMLElement,
    private readonly audio: AudioPlayer,
    private readonly settings: SettingsModel,
    private readonly playback: PlaybackSpeed,
    private readonly keybindings: Keybindings,
    private readonly deps: SettingsOverlayDeps,
  ) {
    // The glyph stays outside the locale value (DESIGN, UI idioms, Strings).
    this.chip = button(`⚙ ${t('settings.chip')}`, {
      className: 'chip settings-chip is-hidden',
      tooltip: t('settings.chipTooltip'),
      onClick: () => {
        this.audio.play('click');
        this.open();
      },
    });
    // First in the column and in the tree, ahead of the slot the screens
    // mount their control into, so what is drawn first is reached first.
    column.prepend(this.chip);
  }

  /** Game.swap pushes whether the chip shows: while a run is live and its
   *  end screen is not up. The menu has its own row. */
  setAvailable(available: boolean): void {
    this.chip.classList.toggle('is-hidden', !available);
  }

  /** Open the modal (idempotent). Focus returns to whatever had it, the chip
   *  or the menu's row, when the modal closes (the shell's rule). */
  open(): void {
    if (this.modal !== null) return;
    const releaseHold = this.playback.hold();
    const releaseKeys = this.keybindings.suspend();
    const releaseTextScale = holdTextScale();
    this.modal = openModal(this.mount, {
      title: t('settings.title'),
      panelClass: 'settings-modal',
      onCloseClick: () => this.audio.play('click'),
      onClose: () => {
        for (const undo of this.closers.splice(0)) undo();
        releaseHold();
        releaseKeys();
        this.modal = null;
        // Last, with the modal gone: the page under it takes the new size.
        releaseTextScale();
      },
    });
    this.modal.replaceBody(this.body());
  }

  close(): void {
    this.modal?.close(); // the shell's onClose releases the holds and the keys
  }

  private body(): HTMLDivElement {
    const now = this.settings.get();
    const body = document.createElement('div');
    body.className = 'settings-body';
    body.append(
      section(t('settings.section.sound')),
      this.levelRow('volumeMaster', t('settings.volumeMaster'), now.volumeMaster),
      this.levelRow('volumeSfx', t('settings.volumeSfx'), now.volumeSfx),
      section(t('settings.section.battle')),
      this.choiceRow(
        t('settings.speed'),
        t('settings.speed.hint'),
        this.playback.steps.map((value) => ({ value, label: `${value}×` })),
        now.speed,
        (value) => this.settings.set('speed', value),
      ),
      this.choiceRow(
        t('settings.aura'),
        t('settings.aura.hint'),
        AURA_CHOICES.map((value) => ({ value, label: AURA_LABEL[value] })),
        now.aura,
        (value) => this.settings.set('aura', value),
      ),
      section(t('settings.section.comfort')),
      this.choiceRow(
        t('settings.textScale'),
        t('settings.textScale.hint'),
        TEXT_SCALE_CHOICES.map((value) => ({ value, label: `${Math.round(value * 100)}%` })),
        nearestTextScale(now.textScale),
        (value) => this.settings.set('textScale', value),
      ),
      this.choiceRow(
        t('settings.motion'),
        t('settings.motion.hint'),
        MOTION_CHOICES.map((value) => ({ value, label: MOTION_LABEL[value] })),
        now.motion,
        (value) => this.settings.set('motion', value),
      ),
      this.choiceRow(
        t('settings.shake'),
        t('settings.shake.hint'),
        SHAKE_CHOICES.map((value) => ({ value, label: SHAKE_LABEL[value] })),
        now.shake,
        (value) => this.settings.set('shake', value),
      ),
      ...this.paletteRows(now.palette),
      section(t('settings.section.keys')),
      ...this.keySection(),
      section(t('settings.section.data')),
      ...this.dataSection(),
    );
    if (this.deps.runLive()) body.appendChild(this.quitRow());
    return body;
  }

  /**
   * The data rows: five rows, each an action.
   *
   * Backup hands the player the whole store as a file. Import a backup puts
   * such a file in the store's place, in two steps, as the palette is
   * applied in two: the first row picks the file, and the second, Chosen
   * file, says what was picked and what importing it costs, and holds the
   * button that does it. That button is live only while a file that reads
   * as a backup is chosen. A file that doesn't is refused in the row's line,
   * with nothing written. The line keeps its longest form's height, so no
   * row under it moves as it changes.
   *
   * An import replaces everything, the saved run included, and the page was
   * built from what was there before. So the store seals itself as it
   * restores (src/store/store.ts) and the page reloads at once. A second
   * tab can't import: the saved run is the first tab's (runSlot.ts).
   *
   * Last run downloads the journal the end screen's Export run did, for a
   * player who has left that screen.
   *
   * Diagnostics copies a short report to paste beside a bug report
   * (src/diagnostics/report.ts has what is in it, and what is not). The
   * line under its name says what the report holds, then what became of
   * the copy: where the browser refuses the clipboard both ways
   * (src/ui/copyText.ts), the report is saved as a file, so the click
   * always hands something over.
   */
  private dataSection(): HTMLElement[] {
    const data = this.deps.data;
    let open = true;
    this.closers.push(() => {
      open = false;
    });

    const exportAll = button(t('settings.data.backup.export'), {
      className: 'settings-action',
      onClick: () => {
        const backup = data.backup();
        if (backup === null) return;
        this.audio.play('click');
        downloadText(backupFileName(backup), JSON.stringify(backup));
      },
    });
    const readable = data.backup() !== null;
    exportAll.disabled = !readable;
    const backupRow = row(
      t('settings.data.backup'),
      readable ? t('settings.data.backup.hint') : t('settings.data.backup.none'),
      exportAll,
    );

    // The file dialog is the browser's, opened by a file input that is never
    // shown: the button beside it is the control, on the Tab walk and in the
    // modal's style.
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = '.json,application/json';
    picker.hidden = true;
    const blocked = data.importBlocked();
    const choose = button(t('settings.data.import.choose'), {
      className: 'settings-action',
      onClick: () => {
        this.audio.play('click');
        // Emptied first, so picking the same file again is a change.
        picker.value = '';
        picker.click();
      },
    });
    choose.disabled = blocked !== null;
    const chooser = document.createElement('div');
    chooser.append(choose, picker);
    const importRow = row(t('settings.data.import'), t('settings.data.import.hint'), chooser);

    let chosen: Backup | null = null;
    const apply = button(t('settings.data.chosen.apply'), {
      className: 'settings-action',
      onClick: () => {
        const backup = chosen;
        if (backup === null) return;
        this.audio.play('click');
        chosen = null;
        apply.disabled = true;
        choose.disabled = true;
        void data.restore(backup).then((result) => {
          // The store now holds the backup and this page does not: reload,
          // whether or not the modal is still up.
          if (result.ok) {
            window.location.reload();
            return;
          }
          console.warn('[settings] the import was not stored:', result.error); // i18n-ok: a dev console line
          if (!open) return;
          choose.disabled = false;
          state.textContent = result.putBack ? t('settings.data.chosen.failed') : t('settings.data.chosen.mixed');
        });
      },
    });
    apply.disabled = true;
    const chosenRow = row(t('settings.data.chosen'), '', apply);
    const state = chosenRow.querySelector<HTMLElement>('.settings-row__hint')!;
    state.classList.add('settings-data__state');
    state.setAttribute('aria-live', 'polite');
    state.textContent =
      blocked === 'elsewhere'
        ? t('settings.data.chosen.elsewhere')
        : blocked === 'unavailable'
          ? t('settings.data.chosen.unavailable')
          : t('settings.data.chosen.none');

    const refuse = (reason: 'not-a-backup' | 'other-version'): void => {
      chosen = null;
      apply.disabled = true;
      state.textContent =
        reason === 'other-version' ? t('settings.data.chosen.otherVersion') : t('settings.data.chosen.notBackup');
    };
    picker.addEventListener('change', () => {
      const file = picker.files?.[0];
      // A dialog closed with nothing picked leaves the row as it was.
      if (file === undefined) return;
      if (file.size > BACKUP_MAX_BYTES) {
        refuse('not-a-backup');
        return;
      }
      void file.text().then(
        (text) => {
          // Only the file picked last counts, and only while the modal is up.
          if (!open || picker.files?.[0] !== file) return;
          const read = readBackup(text);
          if (!read.ok) {
            refuse(read.reason);
            return;
          }
          chosen = read.backup;
          apply.disabled = false;
          state.textContent = t('settings.data.chosen.ready', {
            when: stamp(read.backup.exportedAt),
            build: read.backup.build,
          });
        },
        () => {
          if (open) refuse('not-a-backup');
        },
      );
    });

    const exportRun = button(t('gameover.export'), {
      className: 'settings-action',
      onClick: () => {
        const journal = data.lastRun();
        if (journal === null) return;
        this.audio.play('click');
        downloadText(journalFileName(journal), JSON.stringify(journal));
      },
    });
    const ended = data.lastRun() !== null;
    exportRun.disabled = !ended;
    const lastRunRow = row(
      t('settings.data.lastRun'),
      ended ? t('settings.data.lastRun.hint') : t('settings.data.lastRun.none'),
      exportRun,
    );

    const copyDiagnostics = button(t('settings.data.diagnostics.copy'), {
      className: 'settings-action',
      onClick: () => {
        this.audio.play('click');
        // Built and copied in the click's own task: a browser grants the
        // clipboard to a click, not to what comes after one.
        const report = data.diagnostics();
        void copyText(report.text, diagnosticsRow).then((copied) => {
          if (!copied) downloadText(report.fileName, report.text);
          if (!open) return;
          diagnosticsState.textContent = copied
            ? t('settings.data.diagnostics.copied')
            : t('settings.data.diagnostics.saved');
        });
      },
    });
    const diagnosticsRow = row(t('settings.data.diagnostics'), t('settings.data.diagnostics.hint'), copyDiagnostics);
    const diagnosticsState = diagnosticsRow.querySelector<HTMLElement>('.settings-row__hint')!;
    diagnosticsState.classList.add('settings-data__state');
    diagnosticsState.setAttribute('aria-live', 'polite');

    return [backupRow, importRow, chosenRow, lastRunRow, diagnosticsRow];
  }

  /**
   * The key rows: each action's name and a button that shows its key,
   * in two columns where the modal is wide enough, so a swap shows both of
   * its rows at once.
   *
   * A click on a key waits for the next keydown, read through
   * `captureVerdict` (src/ui/Keybindings.ts): a plain key becomes the
   * action's, by the swap rule; Enter, Escape or Tab calls the wait off, and
   * so does a second click, a click elsewhere or a lost focus. While a row
   * waits, the keydown is this section's alone: it is taken in the capture
   * phase and goes no further, so Escape ends the wait and leaves the modal
   * open. The registry is suspended for as long as the modal is up, so no
   * hotkey can fire on the key being chosen.
   *
   * A rebind is stored as the overrides (`keys`), and the rows repaint when
   * the registry takes them back, which is the route a stored set takes at
   * boot. The line under the rows says what the last change did, since a
   * swap moves a second row the player didn't click.
   */
  private keySection(): HTMLElement[] {
    const hint = document.createElement('div');
    hint.className = 'settings-row__hint';
    hint.textContent = t('settings.key.hint');

    // One line, kept while it has no words, so nothing moves when it gets some.
    const notice = document.createElement('div');
    notice.className = 'settings-keys__notice';
    notice.setAttribute('aria-live', 'polite');

    const rows = document.createElement('div');
    rows.className = 'settings-keys';

    const keys = new Map<KeybindAction, HTMLButtonElement>();
    let waiting: KeybindAction | null = null;
    // The key that ended a wait, until it is released: on its way up it can
    // press the focused button (Space does), and that click is not a new wait.
    let stillDown: string | null = null;

    const paint = (): void => {
      for (const [action, el] of keys) {
        const shown = action === waiting ? t('settings.key.press') : this.keybindings.labelFor(action);
        el.textContent = shown;
        el.classList.toggle('is-waiting', action === waiting);
        el.setAttribute('aria-label', t('settings.key.aria', { name: KEY_NAME[action], key: shown }));
      }
    };

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.code !== stillDown) return;
      e.preventDefault();
      window.removeEventListener('keyup', onKeyUp, true);
      // Cleared after the click the release would send, if it sends one.
      window.setTimeout(() => {
        stillDown = null;
      }, 0);
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      const action = waiting;
      if (action === null) return;
      const verdict = captureVerdict(e);
      if (verdict === 'pass') return;
      if (verdict === 'walk') {
        stop();
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      if (verdict === 'swallow') return;
      stillDown = e.code;
      window.addEventListener('keyup', onKeyUp, true);
      stop();
      if (verdict === 'bind') this.rebind(action, e.code, notice);
    };
    const stop = (): void => {
      if (waiting === null) return;
      waiting = null;
      window.removeEventListener('keydown', onKeyDown, true);
      paint();
    };
    const start = (action: KeybindAction): void => {
      stop();
      waiting = action;
      window.addEventListener('keydown', onKeyDown, true);
      paint();
    };

    for (const action of KEY_ROWS) {
      const key = button('', {
        className: 'settings-key',
        onClick: (ev) => {
          // A click a key made has no click count; a pointer's has.
          if (stillDown !== null && ev.detail === 0) return;
          this.audio.play('click');
          if (waiting === action) {
            stop();
            return;
          }
          // Not every browser focuses a button it clicks, and the wait ends
          // when focus leaves.
          key.focus();
          start(action);
        },
      });
      key.addEventListener('blur', () => {
        if (waiting === action) stop();
      });
      keys.set(action, key);
      rows.appendChild(row(KEY_NAME[action], null, key));
    }
    paint();

    const reset = button(t('settings.key.reset'), {
      className: 'settings-action',
      onClick: () => {
        stop();
        this.settings.set('keys', {});
        this.audio.play('click');
        notice.textContent = t('settings.key.resetDone');
      },
    });

    this.closers.push(this.keybindings.onChange(paint), stop, () => {
      window.removeEventListener('keyup', onKeyUp, true);
    });
    return [hint, rows, notice, row(t('settings.key.all'), null, reset)];
  }

  /** Put `action` on `code` and say what that did. */
  private rebind(action: KeybindAction, code: string, notice: HTMLElement): void {
    const holder = this.keybindings.actionFor(code);
    if (holder === action) return;
    const overrides = this.keybindings.overridesWith(action, code);
    if (overrides === null) return;
    this.settings.set('keys', overrides);
    this.audio.play('click');
    const name = KEY_NAME[action];
    const key = this.keybindings.labelFor(action);
    notice.textContent =
      holder === null
        ? t('settings.key.moved', { name, key })
        : t('settings.key.swapped', {
            name,
            key,
            other: KEY_NAME[holder],
            otherKey: this.keybindings.labelFor(holder),
          });
  }

  /**
   * The palette. A palette is chosen once, as the page boots, since
   * the render modules read their colours as they load
   * (src/render/palette.ts). So the first row stores the choice, and the
   * second offers the reload that draws it and says what a reload costs a
   * run in progress. Its button is live only while the stored choice is not
   * the palette the page is drawn in, and its line keeps two lines' height,
   * so nothing under it moves as the choice does.
   */
  private paletteRows(current: PaletteChoice): HTMLElement[] {
    const reload = button(t('settings.palette.reload'), {
      className: 'settings-action',
      onClick: () => {
        this.audio.play('click');
        window.location.reload();
      },
    });
    const apply = row(t('settings.palette.apply'), '', reload);
    const state = apply.querySelector<HTMLElement>('.settings-row__hint')!;
    state.classList.add('settings-palette__state');
    state.setAttribute('aria-live', 'polite');
    const paint = (choice: PaletteChoice): void => {
      const waits = choice !== chosenPalette();
      reload.disabled = !waits;
      state.textContent = !waits
        ? t('settings.palette.current')
        : !this.deps.runLive()
          ? t('settings.palette.waits')
          : this.deps.runSaved()
            ? t('settings.palette.waits.saved')
            : t('settings.palette.waits.unsaved');
    };
    const choice = this.choiceRow(
      t('settings.palette'),
      t('settings.palette.hint'),
      PALETTE_CHOICES.map((value) => ({ value, label: PALETTE_LABEL[value] })),
      current,
      (value) => {
        this.settings.set('palette', value);
        paint(value);
      },
    );
    paint(current);
    return [choice, apply];
  }

  /** A choice: one toggle per value, the chosen one filled. */
  private choiceRow<T>(
    name: string,
    hint: string,
    choices: ReadonlyArray<Choice<T>>,
    current: T,
    set: (value: T) => void,
  ): HTMLDivElement {
    const group = document.createElement('div');
    group.className = 'settings-choices';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', name);
    const toggles: Array<readonly [T, HTMLButtonElement]> = [];
    const paint = (chosen: T): void => {
      for (const [value, toggle] of toggles) {
        const on = value === chosen;
        toggle.classList.toggle('is-active', on);
        toggle.setAttribute('aria-pressed', String(on));
      }
    };
    for (const choice of choices) {
      const toggle = button(choice.label, {
        className: 'settings-choice',
        onClick: () => {
          set(choice.value);
          paint(choice.value);
          this.audio.play('click');
        },
      });
      toggles.push([choice.value, toggle]);
      group.appendChild(toggle);
    }
    paint(current);
    return row(name, hint, group);
  }

  /** A level, 0 to 1 stored and 0 to 100 % shown: −, the slider, +, the
   *  value. The setting follows the slider as it moves; the click that lets
   *  the player hear the new level plays when the move ends, and on each
   *  press of − or +. */
  private levelRow(key: 'volumeMaster' | 'volumeSfx', name: string, level: number): HTMLDivElement {
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'settings-level__slider';
    slider.min = '0';
    slider.max = '100';
    slider.step = String(LEVEL_STEP);
    slider.setAttribute('aria-label', name);
    // The input keeps what it is given inside its range and on its steps.
    slider.value = String(Math.round(level * 100));

    const readout = document.createElement('span');
    readout.className = 'settings-level__value';
    const show = (): void => {
      readout.textContent = `${slider.value}%`;
    };
    const store = (): void => {
      this.settings.set(key, Number(slider.value) / 100);
      show();
    };
    const nudge = (by: number): void => {
      slider.value = String(Number(slider.value) + by);
      store();
      this.audio.play('click');
    };
    slider.addEventListener('input', store);
    slider.addEventListener('change', () => this.audio.play('click'));

    const lower = button('−', { className: 'settings-step', onClick: () => nudge(-LEVEL_STEP) });
    lower.setAttribute('aria-label', t('settings.lower', { name }));
    const raise = button('+', { className: 'settings-step', onClick: () => nudge(LEVEL_STEP) });
    raise.setAttribute('aria-label', t('settings.raise', { name }));

    const control = document.createElement('div');
    control.className = 'settings-level';
    control.append(lower, slider, raise, readout);
    show();
    return row(name, null, control);
  }

  /** Quit to menu, with what becomes of the run said under it. */
  private quitRow(): HTMLDivElement {
    const wrap = document.createElement('div');
    wrap.className = 'settings-quit';
    wrap.appendChild(
      button(t('settings.quit'), {
        className: 'btn--primary',
        onClick: () => {
          this.audio.play('click');
          this.close();
          this.deps.quitToMenu();
        },
      }),
    );
    const hint = document.createElement('div');
    hint.className = 'settings-row__hint';
    hint.textContent = this.deps.runSaved() ? t('settings.quit.saved') : t('settings.quit.unsaved');
    wrap.appendChild(hint);
    return wrap;
  }
}

/** A time as `2026-10-07 08:30`, on the player's clock: plain digits in one
 *  order, so it needs no locale and no glyph outside the font's subset. */
function stamp(epochMs: number): string {
  const d = new Date(epochMs);
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

function section(title: string): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'settings-section';
  el.textContent = title;
  return el;
}

function row(name: string, hint: string | null, control: HTMLElement): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'settings-row';
  const label = document.createElement('div');
  label.className = 'settings-row__label';
  const nameEl = document.createElement('div');
  nameEl.className = 'settings-row__name';
  nameEl.textContent = name;
  label.appendChild(nameEl);
  if (hint !== null) {
    const hintEl = document.createElement('div');
    hintEl.className = 'settings-row__hint';
    hintEl.textContent = hint;
    label.appendChild(hintEl);
  }
  el.append(label, control);
  return el;
}
