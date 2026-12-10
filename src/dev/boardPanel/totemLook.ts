/**
 * A totem's look, as the board explorer's totem dials say: each frame, onto
 * every standing totem (a scenery unit carrying an aura), its colour and
 * bloom onto its sprite and its ground mark onto BattleRenderer's mark table
 * (`markSpecs`, private, reached as `handles` is in ./seams.ts). The
 * defaults are the look a totem has without the panel, written through the
 * same helpers BattleRenderer uses, so an untouched panel writes nothing;
 * once a dial has moved, every frame writes, so a dial set back restores
 * that look. Each frame's write wins over a hit's flash on a totem.
 */

import * as THREE from 'three';
import type { SpriteRenderer } from '../../render/SpriteRenderer';
import { colorForTeam, spriteColorForUnit } from '../../render/spriteColor';
import { statusColor } from '../../render/statusDisplay';
import { isDashedPlate, markShapeOf, type MarkShape } from '../../render/groundMarks';
import type { Unit } from '../../sim/Unit';
import { DIALS, type DialState } from './state';
import { seamMoved, type LiveBattle } from './seams';

/** BattleRenderer's `MarkSpec`, restated: the panel replaces an entry whole. */
interface MarkSpecLike {
  readonly shape: MarkShape;
  readonly dashed: boolean;
  readonly footprint: number;
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly fixed: { readonly x: number; readonly z: number } | null;
}

const LOOK_DIALS = ['totemColor', 'totemBloom', 'totemMark'] as const;

/** The scenery's bloom BattleRenderer writes at spawn. */
const SCENERY_BLOOM = 0;

export class TotemLook {
  private moved = false;
  private warned = false;
  /** Marks the `none` arm took off the table, put back when it moves. */
  private readonly lifted = new Map<number, MarkSpecLike>();
  private readonly colour = new THREE.Color();

  constructor(private readonly sprites: SpriteRenderer) {}

  sync(battle: LiveBattle, dials: DialState): void {
    if (!this.moved && LOOK_DIALS.every((key) => dials[key] === DIALS[key].def)) return;
    this.moved = true;
    const specs = (battle.battleRenderer as unknown as { markSpecs?: unknown }).markSpecs;
    if (!(specs instanceof Map)) {
      if (!this.warned) seamMoved('BattleRenderer.markSpecs');
      this.warned = true;
      return;
    }
    const marks = specs as Map<number, MarkSpecLike>;
    for (const unit of battle.world.units) {
      if (unit.team !== 'scenery' || unit.currentHp <= 0) continue;
      const aura = unit.abilities.find((a) => a.aura)?.aura;
      const handle = battle.handles.get(unit.id);
      if (!aura || !handle) continue;
      const color = this.colourOf(unit, aura.statusId, dials.totemColor);
      this.sprites.updateSprite(handle, {
        color,
        bloomIntensity: dials.totemBloom === DIALS.totemBloom.def ? SCENERY_BLOOM : dials.totemBloom,
      });
      const base = marks.get(unit.id) ?? this.lifted.get(unit.id);
      if (!base) continue;
      if (dials.totemMark === 'none') {
        this.lifted.set(unit.id, base);
        marks.delete(unit.id);
        continue;
      }
      this.lifted.delete(unit.id);
      this.colour.set(color);
      marks.set(unit.id, {
        ...base,
        shape: dials.totemMark === 'diamond' ? 'diamond' : markShapeOf(unit),
        dashed: dials.totemMark === 'dashed' ? isDashedPlate(unit) : false,
        r: this.colour.r,
        g: this.colour.g,
        b: this.colour.b,
      });
    }
  }

  private colourOf(unit: Unit, statusId: string, arm: DialState['totemColor']): string {
    switch (arm) {
      case 'stone':
        return spriteColorForUnit(unit);
      case 'red':
        return colorForTeam('enemy');
      case 'status':
        return statusColor(statusId);
    }
  }
}
