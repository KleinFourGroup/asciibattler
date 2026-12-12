/**
 * Which camp member wears its camp's label (the name and the prize, over its
 * bars). A camp has no card, so the board is where it says what it is.
 *
 * With `all`, every camp with a living member has one label, on the member
 * highest on the screen when it was picked, so the label covers none of the
 * others. The pick holds while that member lives, so a label doesn't hop
 * from member to member as they wander. Without it, only the camp under the
 * pointer has one, on the member pointed at.
 */

/** A camp member with a sprite, and its sprite's height on the screen in CSS
 *  pixels from the top. */
export interface CampMemberOnScreen {
  readonly unitId: number;
  readonly campId: number;
  readonly screenY: number;
}

/** The label's bearer per camp id. `held` is the last frame's answer. */
export function campLabelBearers(
  members: readonly CampMemberOnScreen[],
  show: { readonly all: boolean; readonly hovered: number | null },
  held: ReadonlyMap<number, number>,
): Map<number, number> {
  const bearers = new Map<number, number>();
  const pointed = members.find((m) => m.unitId === show.hovered);
  if (!show.all) {
    if (pointed !== undefined) bearers.set(pointed.campId, pointed.unitId);
    return bearers;
  }
  const top = new Map<number, CampMemberOnScreen>();
  for (const m of members) {
    if (held.get(m.campId) === m.unitId) bearers.set(m.campId, m.unitId);
    const best = top.get(m.campId);
    if (best === undefined || m.screenY < best.screenY) top.set(m.campId, m);
  }
  for (const [campId, m] of top) if (!bearers.has(campId)) bearers.set(campId, m.unitId);
  return bearers;
}
