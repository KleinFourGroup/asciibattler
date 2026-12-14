import { describe, expect, it } from 'vitest';
import { ObjectiveController } from './ObjectiveController';
import type { World } from '../sim/World';
import type { WorldCommand } from '../sim/Command';
import type { GridCoord } from '../core/types';
import type { PickCandidate, Renderer } from '../render/Renderer';
import type { TerrainRenderer } from '../render/TerrainRenderer';

/**
 * A click while the press-on offer stands. The renderer is a stand-in whose
 * two picks are the test's own: `glyphs` maps a click's x to the unit whose
 * glyph is drawn there, `cells` to the cell. It finds a glyph only among the
 * candidates it is handed, as the real hit-test does.
 */
const CAMP_UNIT = 7;
const CAMP_CELL: GridCoord = { x: 4, y: 2 };
const RUBBLE = 9;
const AT = { campGlyph: 10, campCell: 20, ground: 30, rubble: 40, offBoard: 50 };

function setup(opts: { offered?: boolean; ready?: boolean } = {}) {
  const sent: WorldCommand[] = [];
  let pressed = 0;
  const canvas = new EventTarget();
  const glyphs = new Map([[AT.campGlyph, CAMP_UNIT], [AT.rubble, RUBBLE]]);
  const cells = new Map<number, GridCoord>([
    [AT.campCell, CAMP_CELL],
    [AT.ground, { x: 0, y: 0 }],
    [AT.rubble, { x: 1, y: 1 }],
  ]);
  const unit = (id: number, position: GridCoord, campId: number | null) => ({
    id, position, campId, team: campId === null ? 'scenery' : 'camp', archetype: 'bandit', currentHp: 5,
  });
  const world = {
    pressOffered: opts.offered ?? true,
    units: [unit(CAMP_UNIT, CAMP_CELL, 1), unit(RUBBLE, { x: 1, y: 1 }, null)],
    findUnit: () => undefined,
    enqueueCommand: (c: WorldCommand) => sent.push(c),
  } as unknown as World;
  const renderer = {
    webgl: { domElement: canvas },
    pickInstance: (x: number, _y: number, among: readonly PickCandidate[]) => {
      const id = glyphs.get(x);
      return id !== undefined && among.some((c) => c.id === id) ? id : null;
    },
    pickCell: (x: number) => cells.get(x) ?? null,
  } as unknown as Renderer;
  const only = (...ids: number[]) => () => ids.map((id) => ({ id })) as unknown as PickCandidate[];
  const controller = new ObjectiveController(
    world,
    renderer,
    { mesh: null } as unknown as TerrainRenderer,
    only(),
    only(CAMP_UNIT, RUBBLE),
    only(CAMP_UNIT),
  );
  controller.pressReady = () => opts.ready ?? true;
  controller.onPress = () => pressed++;
  const click = (type: 'click' | 'contextmenu', x: number): void => {
    canvas.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: 0 }));
  };
  return { sent, click, controller, presses: () => pressed };
}

const orderOn = (unitId: number, mode: 'engage' | 'focus'): WorldCommand => ({
  kind: 'setObjective',
  team: 'player',
  objective: { mode, target: { kind: 'neutral', unitId } },
});

describe('a click while the press-on offer stands', () => {
  it('on a camp unit, by its glyph or its cell, orders the squad onto it and then presses on', () => {
    for (const x of [AT.campGlyph, AT.campCell]) {
      const s = setup();
      s.click('click', x);
      expect(s.sent).toEqual([orderOn(CAMP_UNIT, 'engage'), { kind: 'pressOn' }]);
      expect(s.presses()).toBe(1);
    }
  });

  it('with the right button, or Focus armed, orders a focus', () => {
    const right = setup();
    right.click('contextmenu', AT.campGlyph);
    expect(right.sent).toEqual([orderOn(CAMP_UNIT, 'focus'), { kind: 'pressOn' }]);
    const armed = setup();
    armed.controller.arm('focus');
    armed.click('click', AT.campGlyph);
    expect(armed.sent).toEqual([orderOn(CAMP_UNIT, 'focus'), { kind: 'pressOn' }]);
  });

  it('anywhere else is no answer: the ground, rubble, off the board', () => {
    const s = setup();
    for (const x of [AT.ground, AT.rubble, AT.offBoard]) {
      s.click('click', x);
      s.click('contextmenu', x);
    }
    expect(s.sent).toEqual([]);
    expect(s.presses()).toBe(0);
  });

  it('does nothing until the offer takes clicks', () => {
    const s = setup({ ready: false });
    s.click('click', AT.campGlyph);
    expect(s.sent).toEqual([]);
  });

  it('is an ordinary order with no offer standing', () => {
    const s = setup({ offered: false });
    s.click('click', AT.campGlyph);
    expect(s.sent).toEqual([orderOn(CAMP_UNIT, 'engage')]);
    s.click('click', AT.ground);
    expect(s.sent[1]).toMatchObject({ objective: { target: { kind: 'tile' } } });
    expect(s.presses()).toBe(0);
  });
});
