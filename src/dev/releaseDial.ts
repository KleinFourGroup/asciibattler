/**
 * The release dial, `?release=six`: a DEV page's trial of ranged weapons that
 * free their wielder 0.3 s after the shot. A `fill` recovery holds a shooter
 * until its weapon's cadence ends, so it stands still between shots; with a
 * fixed one it may step between them, as the warlock's jinx and the ice mage's
 * icicle already do, and the cadence still waits on the cooldown.
 *
 * - `six` — the weapons whose cadence frees a step: the bow, the halberd, the
 *   light ray, the vial, the molotov and the chain. The pistol and the bolt
 *   free less than a step, and the catapult's fixed phases nearly fill its
 *   cadence, so a fixed recovery would hold its shot past the cadence; those
 *   three keep `fill`.
 *
 * Set before the boot (the dev entry's `beforeBoot`), so every battle of the
 * page plays it. It edits the parsed catalog, which the sim reads at each
 * proposal (`resolvePhases`), and the raw file the config hash reads, so the
 * page's battle traces and run journals carry a hash no shipped tree has and
 * their replay refuses them. `release` is no run dial: alone it boots the
 * menu, and beside run dials the run. The page names the dial in a corner.
 */

import type { AbilityDef } from '../sim/effects/schema';

const RELEASE_PARAM = 'release';

/** The recovery a released weapon takes, in seconds. */
export const RELEASE_SECONDS = 0.3;

/** The sets the dial names, each a list of ability ids. */
export const RELEASE_SETS: Readonly<Record<string, readonly string[]>> = {
  six: ['bow', 'halberd', 'light_ray', 'vial', 'molotov', 'chain_lightning'],
};

/** What the query asks: a known set and its ids, or a name the dial lacks. */
export type ReleaseAsk = { readonly set: string; readonly ids: readonly string[] } | { readonly unknown: string };

/** The set `?release=` names; null when the query has no `release`. */
export function parseReleaseDial(search: string): ReleaseAsk | null {
  const asked = new URLSearchParams(search).get(RELEASE_PARAM);
  if (asked === null) return null;
  const ids = Object.hasOwn(RELEASE_SETS, asked) ? RELEASE_SETS[asked] : undefined;
  return ids === undefined ? { unknown: asked } : { set: asked, ids };
}

type RawTimeline = { timeline: { phase: string; seconds: number | 'fill' }[] };

/**
 * Gives each named ability a recovery of `RELEASE_SECONDS` in place of its
 * `fill`, in the parsed catalog and in the raw file both. Each def is edited
 * in place, so whatever holds it sees the edit. Throws, before it changes
 * anything, for an id either lacks or an ability with no single `fill`
 * recovery to release.
 */
export function applyReleaseDial(
  ids: readonly string[],
  defs: Record<string, AbilityDef>,
  raw: Record<string, unknown>,
): void {
  for (const id of ids) {
    const def = defs[id];
    const file = raw[id] as RawTimeline | undefined;
    if (def === undefined || file === undefined) throw new Error(`?release: no ability '${id}'`);
    for (const timeline of [def.timeline, file.timeline]) {
      const fills = timeline.filter((p) => p.phase === 'recovery' && p.seconds === 'fill');
      if (fills.length !== 1) throw new Error(`?release: '${id}' has no single fill recovery to release`);
    }
  }
  const release = <P extends { phase: string; seconds: number | 'fill' }>(p: P): P =>
    p.phase === 'recovery' && p.seconds === 'fill' ? { ...p, seconds: RELEASE_SECONDS } : p;
  for (const id of ids) {
    const def = defs[id]!;
    def.timeline = def.timeline.map(release);
    const file = raw[id] as RawTimeline;
    file.timeline = file.timeline.map(release);
  }
}

/** The corner's text for what was asked. */
export function releaseLabel(ask: ReleaseAsk): string {
  if ('unknown' in ask) {
    return `?release=${ask.unknown}: no such set (${Object.keys(RELEASE_SETS).join(', ')}); nothing released`;
  }
  return (
    `?release=${ask.set}: ${ask.ids.join(', ')} recover in ${RELEASE_SECONDS} s, not by fill. ` +
    `A dev dial: this page's traces and journals do not replay.`
  );
}

/** The corner that names the dial, for the page's life. */
export function mountReleaseLabel(ask: ReleaseAsk): void {
  const el = document.createElement('div');
  el.className = 'release-dial';
  el.style.cssText =
    'position:fixed;left:8px;top:8px;max-width:50%;z-index:60;pointer-events:none;padding:4px 8px;' +
    'background:rgba(0,0,0,0.85);border:1px solid var(--color-gray-66);font-family:var(--font-mono);' +
    'font-size:12px;color:var(--color-gray-88);';
  el.textContent = releaseLabel(ask);
  document.body.appendChild(el);
}
