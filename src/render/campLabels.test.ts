import { describe, expect, it } from 'vitest';
import { campLabelBearers, type CampMemberOnScreen } from './campLabels';

const m = (unitId: number, campId: number, screenY: number): CampMemberOnScreen => ({ unitId, campId, screenY });
const NONE = new Map<number, number>();
const ALL = { all: true, hovered: null };

describe('campLabelBearers', () => {
  const members = [m(10, 1, 300), m(11, 1, 200), m(12, 1, 400), m(20, 2, 500)];

  it('shows nothing with nothing pointed at', () => {
    expect(campLabelBearers(members, { all: false, hovered: null }, NONE).size).toBe(0);
  });

  it('on hover, labels the member pointed at and no other camp', () => {
    expect([...campLabelBearers(members, { all: false, hovered: 12 }, NONE)]).toEqual([[1, 12]]);
  });

  it('a pointer on something that is no camp member labels nothing', () => {
    expect(campLabelBearers(members, { all: false, hovered: 99 }, NONE).size).toBe(0);
  });

  it('with all, one label a camp, on its highest member', () => {
    expect(new Map(campLabelBearers(members, ALL, NONE))).toEqual(new Map([[1, 11], [2, 20]]));
  });

  it('holds its member while it lives, and picks again when it falls', () => {
    const held = new Map([[1, 12], [2, 20]]);
    expect(campLabelBearers(members, ALL, held).get(1)).toBe(12);
    const without12 = members.filter((x) => x.unitId !== 12);
    expect(campLabelBearers(without12, ALL, held).get(1)).toBe(11);
  });

  it('a camp with no member left has no label', () => {
    expect([...campLabelBearers([m(20, 2, 500)], ALL, new Map([[1, 11], [2, 20]]))]).toEqual([[2, 20]]);
  });
});
