/**
 * The posed set. Whatever pose the dial names (fixtures.ts `placePose`: the
 * row, the three clumps, the edge units, the fake flyer) is stood on the
 * live board as render-only sprites: dev sprites through the public
 * `SpriteRenderer.addSprite`, and real overlay stacks through
 * `UnitOverlayLayer.add` and `addDestructible`, the production bar DOM and
 * CSS, so the bar-line read is honest. No sim unit exists for any of them:
 * they cannot be clicked, targeted or walked around (a live unit walks
 * through them, so read a pose on a parked board). That is what keeps the
 * explorer render-only, and why a fixture can never disturb the seeded
 * fight it stands in.
 *
 * Where things stand is fixtures.ts (pure, tested); this file only asks the
 * live board which tiles are clear and puts sprites on the answer.
 *
 * The flyer is the one member whose sprite moves per frame: it rides the
 * `lift` dial along camera-up (`aboveAnchor`, so it stays "straight up the
 * screen" under whatever camera the dials set), its bar rides above that,
 * and its ground point keeps its mark (index.ts puts it on the terrain's
 * table), which is the whole read: the glyph lands over the unit behind it
 * and only the ground says which tile.
 */

import * as THREE from 'three';
import { aboveAnchor } from '../../render/anchor';
import { gridToWorld } from '../../render/BattleRenderer';
import { spriteColorForUnit } from '../../render/spriteColor';
import type { SpriteHandle } from '../../render/SpriteRenderer';
import type { UnitOverlayHandle } from '../../render/UnitOverlayLayer';
import type { FontAtlas } from '../../render/FontAtlas';
import { footprintOf } from '../../sim/occupancy';
import { isCombatant } from '../../sim/Unit';
import { placePose, type PoseId, type PosedSpec } from './fixtures';
import type { GameInternals, LiveBattle } from './seams';
import type { SamplerRow } from './sampler';
import type { DialState } from './state';

interface PosedMember {
  readonly spec: PosedSpec;
  readonly cell: { readonly x: number; readonly y: number };
  readonly ground: THREE.Vector3;
  readonly flies: boolean;
  readonly sprite: SpriteHandle;
  /** Null for inert scenery, which carries no bar. */
  readonly overlay: UnitOverlayHandle | null;
}

export class PosedSet {
  private members: PosedMember[] = [];
  /** The scale the members' quads were last sized to (a fresh build starts
   *  at 1, the size `addSprite` writes). */
  private sizedAt = 1;
  private readonly scratch = new THREE.Vector3();
  private readonly lifted = new THREE.Vector3();
  /** Where the pose landed (one line per group), for the panel's readout. */
  where: string | null = null;

  constructor(
    private readonly internals: GameInternals,
    private readonly atlas: FontAtlas,
  ) {}

  get live(): readonly PosedMember[] {
    return this.members;
  }

  build(battle: LiveBattle, pose: PoseId, sampler: readonly SamplerRow[] = []): void {
    this.clear();
    const { world } = battle;
    const taken = new Set<string>();
    for (const unit of world.units) {
      if (unit.currentHp <= 0) continue;
      const n = footprintOf(unit);
      for (let dx = 0; dx < n; dx++) {
        for (let dy = 0; dy < n; dy++) taken.add(`${unit.position.x + dx},${unit.position.y + dy}`);
      }
    }
    const notes: string[] = [];
    const { placements, notes: landed } = placePose(
      pose,
      {
        gridW: world.gridW,
        gridH: world.gridH,
        isClear: (x, y) => {
          const cell = { x, y };
          return (
            world.tileGrid.defAt(cell).passable &&
            !world.tileGrid.kindAt(cell).includes('water') &&
            !taken.has(`${x},${y}`)
          );
        },
      },
      sampler,
    );
    notes.push(...landed);
    const { sprites, overlays, terrain } = this.internals;
    for (const { spec, cell, flies } of placements) {
      if (!this.inAtlas(spec.glyph)) {
        notes.push(`'${spec.glyph}' is not in the atlas - skipped`);
        continue;
      }
      const ground = gridToWorld(cell, world.gridW, world.gridH);
      ground.y = terrain.heightAt(cell.x, cell.y, world.tileGrid.kindAt(cell));
      const sprite = sprites.addSprite(spec.glyph, spriteColorForUnit(spec), ground, 'base');
      if (!isCombatant(spec.team)) sprites.updateSprite(sprite, { bloomIntensity: 0 });
      const overlay = spec.destructible
        ? overlays.addDestructible(1)
        : !isCombatant(spec.team)
          ? null
          : overlays.add(spec.team, 1, 1);
      if (overlay) overlays.updateHp(overlay, spec.hp);
      this.members.push({ spec, cell, ground, flies, sprite, overlay });
    }
    this.where = notes.join('\n');
  }

  /** `getGlyphUV` throws on a glyph the atlas lacks, and a pose names glyphs
   *  by hand, so it asks first and says what it skipped. */
  private inAtlas(glyph: string): boolean {
    try {
      this.atlas.getGlyphUV(glyph);
      return true;
    } catch {
      return false;
    }
  }

  /** Per frame: the bars follow the same lift the live units' bars do (the
   *  atlas's `inkTopLift`, which seams.ts scale-patches on this instance: a
   *  posed body is a unit body, so it wears the glyph scale too), and the
   *  flyer follows the lift dial along the current camera's up. */
  sync(dials: DialState): void {
    const { sprites, overlays, renderer } = this.internals;
    if (this.sizedAt !== dials.scale) {
      this.sizedAt = dials.scale;
      for (const m of this.members) sprites.updateSprite(m.sprite, { size: dials.scale });
    }
    for (const m of this.members) {
      const lift = this.atlas.inkTopLift(m.spec.glyph);
      const rise = m.flies ? dials.lift : 0;
      if (m.flies) {
        sprites.updateSprite(m.sprite, {
          position: aboveAnchor(m.ground, rise, renderer.camera, this.lifted),
        });
      }
      if (m.overlay) {
        overlays.updatePosition(
          m.overlay,
          aboveAnchor(m.ground, rise + lift, renderer.camera, this.scratch),
        );
      }
    }
  }

  /** Idempotent, and safe after the battle's own `overlays.clear()`. */
  clear(): void {
    const { sprites, overlays } = this.internals;
    for (const m of this.members) {
      sprites.removeSprite(m.sprite);
      if (m.overlay) overlays.remove(m.overlay);
    }
    this.members = [];
    this.sizedAt = 1;
    this.where = null;
  }
}
