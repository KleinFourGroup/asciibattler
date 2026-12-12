import * as THREE from 'three';
import type { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import type { GridCoord } from '../core/types';
import { explosionPlacement, SPIN_SPARKS, spinSparkOffset } from './burstPlacement';
import { FALL_SECONDS, fallPose, type FallInto } from './fallMotion';
import { BLINK_SECONDS, blinkPose, CHARGE_HIT_SHAKE, chargeRush, DASH_TRAIL, trailFractions, type TrailSpec } from './moveLooks';
import { SIDESTEP_SECONDS, SIDESTEP_TILES, sidestepAt, sidestepDirection } from './dodgeLooks';
import { MOTES_A_FOE, MOTE_BLOOM, MOTE_SIZE_FROM, MOTE_SIZE_TO, stealMote } from './stealLooks';
import { RING_LIFT, RING_MOTES, RING_MOTE_BLOOM, RING_MOTE_SIZE, ringMote } from './healRing';
import type { AbilityDef } from '../sim/effects/schema';
import type { World } from '../sim/World';
import type { ObjectiveTarget } from '../sim/objective';
import type { Unit } from '../sim/Unit';
import type { SpriteHandle, SpriteRenderer } from './SpriteRenderer';
import { t } from '../i18n/ui';
import { aboveAnchor } from './anchor';
import { BASE_ANCHOR_Y } from './glyphs';
import type { PickCandidate } from './pick';
import type { CampLabelText, UnitOverlayHandle, UnitOverlayLayer } from './UnitOverlayLayer';
import { campLabelBearers, type CampMemberOnScreen } from './campLabels';
import type { TerrainRenderer } from './TerrainRenderer';
import type { Renderer } from './Renderer';
import type { AudioPlayer } from '../audio/AudioPlayer';
import { COLORS } from './palette';
import { colorForTeam, spriteColorForUnit } from './spriteColor';
import { SpriteAnimator, type GroundEase } from './animation/SpriteAnimator';
import {
  assertFxKeysResolve,
  assertStatusFxKeysResolve,
  fxDescriptor,
  hitsplatText,
  type FxBurst,
  type FxProjectile,
  type FxShove,
  type FxTracer,
  type HitsplatKind,
} from './fxRegistry';
import { reducedMotion } from './motion';
import { TICK_RATE, ticksToSeconds } from '../config';
import { ABILITY_DEFS } from '../config/abilities';
import { STATUS_DEFS } from '../config/statuses';
import { MOVE_ACTION_ID } from '../sim/actions/MoveAction';
import { SPAWN_ACTION_ID } from '../sim/actions/SpawnAction';
import { FORCED_MOVE_ACTION_ID } from '../sim/actions/ForcedMoveAction';
import { footprintOf } from '../sim/occupancy';
import { validNeutralObjectiveTarget } from '../sim/Targeting';
import { affectsMatch } from '../sim/effects/targeting';
import type { Affects } from '../sim/effects/schema';
import { isDestructibleNeutral } from '../config/units';
import { readUnitStatuses } from '../sim/statusReadout';
import { SIM } from '../config/sim';
import { statusColor } from './statusDisplay';
import { auraFxMode, onBoard } from './auraFx';
import { footprintCentre, slabAnchor, slabGroundOf, slabViewOf } from './slabAnchor';
import { isDashedPlate, markExtent, markShapeOf, type MarkShape } from './groundMarks';

/**
 * The simulation/render seam. Subscribes to sim events and turns them into
 * SpriteRenderer and UnitOverlayLayer calls; the sim never imports from
 * render. A new event gets a handler here, and the renderers stay plain
 * instance-buffer and DOM managers.
 *
 * Owns the SpriteAnimator that turns `unit:moved` into slides. BattleScene
 * calls `update(dt)` once per render frame, which drives the slides, the
 * overlays' follow and the action bars' fill.
 */

/** An in-flight action's start, so its bar fills smoothly between sim ticks. */
interface ActiveProgress {
  /** The action's `startTick`; a different one re-anchors the bar. */
  startTick: number;
  /** `renderClockMs` when the render loop first saw this action. The render
   *  clock advances by the same speed-scaled `dt` the sim sees and freezes at
   *  pause, so the fill keeps to the game's speed. */
  startedAtMs: number;
  /** The action's length in ms, `(finishTick - startTick) / TICK_RATE`. */
  durationMs: number;
}

interface OverlayFade {
  elapsed: number;
  readonly duration: number;
  readonly handle: UnitOverlayHandle;
}

/** A mid-battle spawn's overlay fade-in: opacity 0 → 1 over `duration`. The
 *  action bar stays hidden through the spawn lockout (`updateProgressFill`
 *  filters SpawnAction beside MoveAction). */
interface OverlayFadeIn {
  elapsed: number;
  readonly duration: number;
  readonly handle: UnitOverlayHandle;
}

/**
 * One particle of the burst lane: an explosion's flash or spark, a dud's, a
 * sparkle's mote or an aura ring's. A standalone sprite (not a unit, not in
 * `handles`) driven per render frame: it eases `from → to` while its size
 * goes `sizeFrom → sizeTo` and its alpha fades to 0, then removes itself.
 * Swept by `detach` like the projectiles.
 */
interface ExplosionParticle {
  readonly handle: SpriteHandle;
  elapsed: number;
  readonly duration: number;
  readonly from: THREE.Vector3;
  readonly to: THREE.Vector3;
  readonly sizeFrom: number;
  readonly sizeTo: number;
  /** The fade's peak alpha (1 by default), so the aura ring rides the lane
   *  at a whisper without dimming the bursts. */
  readonly alphaScale: number;
  /** A spin's spark: it circles `from` at `radius` (`spinSparkOffset`)
   *  instead of easing to `to`. */
  readonly orbit?: { readonly index: number; readonly radius: number };
  /** Moves at one speed to `to`, where a burst eases out. */
  readonly linear?: true;
}

/**
 * A fallen unit's own sprite, leaving the board through the tile it fell
 * into (`fallPose`), driven per render frame in place of a death's fade;
 * removed with its handle at the end, as the fade's callback does.
 */
interface FallingSprite {
  readonly unitId: number;
  readonly handle: SpriteHandle;
  readonly from: THREE.Vector3;
  readonly into: FallInto;
  readonly duration: number;
  elapsed: number;
}

/**
 * A blinking unit's own sprite, on one of its two cells and never between
 * (`blinkPose`), driven per render frame; its slide was cancelled.
 */
interface BlinkingSprite {
  readonly unitId: number;
  readonly handle: SpriteHandle;
  readonly from: THREE.Vector3;
  readonly to: THREE.Vector3;
  elapsed: number;
  /** Set once the pose reaches the landing, where the position is set once,
   *  so a lunge that starts before the pose ends moves the sprite freely. */
  landed: boolean;
}

/**
 * A unit's trail as it leaps or charges: marks dropped where its sprite
 * stands as it passes even steps of its path (`TrailSpec`), read by the
 * sprite's progress along the path rather than the clock, so a gallop's
 * dust falls a puff a cell.
 */
interface Trail {
  readonly handle: SpriteHandle;
  readonly glyph: string;
  readonly color: string;
  readonly spec: TrailSpec;
  readonly fractions: readonly number[];
  readonly start: THREE.Vector3;
  readonly end: THREE.Vector3;
  /** A unit vector in XZ pointing back along the path. */
  readonly back: THREE.Vector3;
  readonly size: number;
  /** The slide's length plus a frame's slack, after which the trail ends. */
  readonly duration: number;
  elapsed: number;
  dropped: number;
}

/**
 * One mote of a `track`-mode aura pulse (the modes are in ./auraFx.ts): it
 * re-anchors to its carrier's live sprite every frame, so the wave glides
 * with the carrier.
 */
interface AuraPulseParticle {
  readonly handle: SpriteHandle;
  elapsed: number;
  readonly duration: number;
  /** The carrier this wave re-anchors to each frame. */
  readonly unitId: number;
  /** Full boundary offset (world units, XZ) — position lerps along it. */
  readonly dx: number;
  readonly dz: number;
}

/**
 * A body's ground mark, fixed at spawn: its side's shape, its colour
 * (linear RGB of `spriteColorForUnit`, which no held tint reaches) and, for an
 * N×N body, where it lies. Recorded then because a dying body leaves
 * `world.units` at once while its sprite, and so its mark, fades.
 */
interface MarkSpec {
  readonly shape: MarkShape;
  readonly dashed: boolean;
  readonly footprint: number;
  readonly r: number;
  readonly g: number;
  readonly b: number;
  /** An N×N body's footprint centre (its sprite is slid by the slab rule);
   *  null = the mark follows the sprite's ground point. */
  readonly fixed: { readonly x: number; readonly z: number } | null;
}

export class BattleRenderer {
  private readonly handles = new Map<number, SpriteHandle>();
  /** unitId → its ground mark, for every body in `handles`. */
  private readonly markSpecs = new Map<number, MarkSpec>();
  private readonly markColour = new THREE.Color();
  private readonly overlayHandles = new Map<number, UnitOverlayHandle>();
  /**
   * Each unit's held status tints, `unitId → (statusId → tint hex)`. A
   * behavior status's `fx.active` overlay recolors the unit's glyph from
   * apply to expiry; the inner Map's insertion order decides which tint shows
   * when several are held (the latest applied) and when the team color
   * returns (at the last expiry). Cleared on death and by `detach`.
   */
  private readonly statusOverlays = new Map<number, Map<string, string>>();
  private readonly subscriptions: Array<() => void> = [];
  private readonly animator: SpriteAnimator;
  /** In-flight projectile sprites (the tracers, the flights, the chain's
   *  arcs). They live in the shared SpriteRenderer but not in `handles`
   *  (they're not units), so `detach` sweeps them separately. */
  private readonly projectiles = new Set<SpriteHandle>();
  /** The burst lane's live particles. Like `projectiles`, they live in the
   *  shared SpriteRenderer but not in `handles`, and `detach` sweeps them. */
  private readonly explosions: ExplosionParticle[] = [];
  /** The tile each unit that fell this tick fell into (`unit:fell`), read by
   *  the `unit:died` the tick's reap emits next, to draw the fall. */
  private readonly fellInto = new Map<number, FallInto>();
  private readonly falls: FallingSprite[] = [];
  private readonly blinks: BlinkingSprite[] = [];
  private readonly trails: Trail[] = [];
  /** Gates the aura ring's mote shed, in speed-scaled dt, so the ring slows
   *  with playback and freezes at pause. */
  private auraRingClock = 0;
  /** Gates the aura's pulse (the expanding wavefront), apart from the ring's
   *  clock so the two cadences tune separately. */
  private auraPulseClock = 0;
  /** The board aura's shed clock, its own since its motes shed at their
   *  own interval. */
  private boardAuraClock = 0;
  /** The `track` mode's carrier-tracked pulse motes: each frame's position
   *  comes from the live sprite, so they can't live in `explosions`, whose
   *  from and to are fixed at spawn. Swept by `detach`. */
  private readonly auraPulses: AuraPulseParticle[] = [];
  /** Scratch for the tracked pulse's carrier-center read, apart from
   *  `scratchPos`, which holds each mote's position in the same loop. */
  private readonly auraScratch = new THREE.Vector3();
  /** unitId → in-flight action timing for the progress bar. */
  private readonly progress = new Map<number, ActiveProgress>();
  /** unitId → the re-aim drain window (`unit:actionHeld`). An entry expires
   *  by render-clock time in `updateProgressFill`, or the moment a real
   *  action bar claims the element. */
  private readonly reaims = new Map<number, { startedAtMs: number; durationMs: number }>();
  /** Render time in ms, advanced by the speed-scaled `dt` each frame (the
   *  `dt` BattleScene feeds the sim). The action bar fills against this, not
   *  `performance.now()`, so it keeps to the game's speed and freezes at
   *  pause (`dt === 0`). */
  private renderClockMs = 0;
  /** Camp id → the member wearing its label, as the last frame left it. */
  private campLabelOn: ReadonlyMap<number, number> = new Map();
  /** unitId → ongoing post-death overlay fade. */
  private readonly overlayFades = new Map<number, OverlayFade>();
  /** unitId → a mid-battle spawn's overlay fade-in. */
  private readonly overlayFadeIns = new Map<number, OverlayFadeIn>();
  /** Scratch vector to avoid per-frame allocation when reading sprite positions. */
  private readonly scratchPos = new THREE.Vector3();
  /** Scratch for a homing projectile's per-frame target read, apart from
   *  `scratchPos` so the two can't alias mid-frame. */
  private readonly homingScratch = new THREE.Vector3();
  /**
   * The player's objective target and its marker sprite, an `X` billboard
   * (`!` for focus) that `updateObjectiveMarker` places every frame: a tile
   * stays put, an enemy mark tracks the target's live position. Driven by
   * `objective:set` / `objective:cleared` alone, so the marker is right
   * however the objective was set (mouse, hotkey, AI, fuzz). Only the
   * player's objective draws one, and only one with a target (`engage` or
   * `focus`).
   */
  private objective: ObjectiveTarget | null = null;
  private objectiveMarker: SpriteHandle | null = null;
  /** The marker's glyph ('X' engage, '!' focus), so the placement can
   *  subtract that glyph's own ink-bottom lift (the terminal cell's room) and
   *  stand the ink, not the anchor, at the designed gap. */
  private objectiveMarkerGlyph: string = OBJECTIVE_MARKER_GLYPH;
  /**
   * The currently-attached battle World. Null when no battle is running (map
   * screen, defeat state). Set by `attach`, cleared by `detach`.
   */
  private world: World | null = null;

  constructor(
    private readonly sprites: SpriteRenderer,
    private readonly overlays: UnitOverlayLayer,
    /** Queried at sprite spawn and at move endpoints, so units stand on the
     *  tile top instead of floating at a fixed plane. */
    private readonly terrain: TerrainRenderer,
    /** The render host: the FX driver kicks its `shakeCamera`, and every
     *  camera-up lift (`aboveAnchor`) reads its camera, so a lift doesn't
     *  skew off-axis the way a world-Y lift does under pitch. */
    private readonly renderer: Renderer,
    /** The FX driver plays a cue's sound (one key, its visual and its
     *  sound). The renderer plays every keyed combat cue; the cues with no key
     *  (a death, the ability heal, the dash's leap) are rows of
     *  src/audio/eventSounds.ts, which Game attaches. */
    private readonly audio: AudioPlayer,
    bus: EventBus<GameEvents>,
  ) {
    // Every `fx` key the ability and status catalogs name must resolve in the
    // registry, so a typo throws here, at battle start, not silently on screen.
    assertFxKeysResolve(ABILITY_DEFS);
    assertStatusFxKeysResolve(STATUS_DEFS);
    this.animator = new SpriteAnimator(this.sprites);
    this.subscriptions.push(bus.on('unit:spawned', this.onUnitSpawned));
    this.subscriptions.push(bus.on('unit:moved', this.onUnitMoved));
    this.subscriptions.push(bus.on('unit:shoved', this.onUnitShoved));
    this.subscriptions.push(bus.on('unit:dashed', this.onUnitDashed));
    this.subscriptions.push(bus.on('unit:moveAborted', this.onUnitMoveAborted));
    // A release-gate hold: the amber drain bar over the re-aim window, the
    // tell that the unit is re-aiming, not idle (`updateProgressFill`).
    this.subscriptions.push(bus.on('unit:actionHeld', this.onUnitActionHeld));
    this.subscriptions.push(bus.on('unit:swapped', this.onUnitSwapped));
    this.subscriptions.push(bus.on('unit:swapAborted', this.onUnitSwapAborted));
    this.subscriptions.push(bus.on('unit:attacked', this.onUnitAttacked));
    this.subscriptions.push(bus.on('unit:attacked', this.onChargeHit));
    // A dodged strike: "Dodge" floats instead of a number. The
    // swing rides `action:phase`, which fires on a miss too.
    this.subscriptions.push(bus.on('unit:missed', this.onUnitMissed));
    this.subscriptions.push(bus.on('unit:fell', this.onUnitFell));
    this.subscriptions.push(bus.on('unit:died', this.onUnitDied));
    // The FX driver: every keyed combat cue resolves off the action's phase
    // boundaries (`actionId → AbilityDef.fx[phase] → FX_REGISTRY →
    // descriptor`), then drives the named channels and the sound. The mage
    // bolt and the catapult launch on `release` and fly through the `travel`
    // phase, so they land on the impact tick, and detonate on `impact`.
    this.subscriptions.push(bus.on('action:phase', this.onActionPhase));
    // The chain lightning's arc, drawn once a hop off `unit:chained`: each
    // event fires on the tick its hop's damage lands, so the tracer travels
    // jump by jump. The hop's number rides its own `unit:attacked`; this draws
    // only the connecting arc.
    this.subscriptions.push(bus.on('unit:chained', this.onUnitChained));
    // The status cues, resolved through the FX registry like `action:phase`
    // (the status def's `fx[moment]` → key → descriptor → channels). Only
    // `ticked` is wired: each tick puffs a recolored mote burst, floats the
    // amount, plays the status's sound and keeps the HP bar in sync. There is
    // no cue on `applied`: a unit's position flips onto its new tile mid-slide
    // (`MoveAction`), so an apply cue would show a burn before the sprite
    // arrives; the first tick, one interval later, is the first cue.
    this.subscriptions.push(bus.on('status:ticked', this.onStatusTicked));
    // The held `active` tint: a behavior status recolors the unit's glyph for
    // its whole lifetime, its one cue on the body (it has no per-tick pulse;
    // the pip strip shows it too). Apply tints; expiry restores the latest
    // tint still held, or the team color.
    this.subscriptions.push(bus.on('status:applied', this.onStatusApplied));
    this.subscriptions.push(bus.on('status:expired', this.onStatusExpired));
    // An ability's heal or a steal: keep the HP bar in sync and float a cyan
    // `+N`. A heal onto a full unit emits `amount: 0` (gotcha #80), so skip
    // amount <= 0.
    this.subscriptions.push(
      bus.on('unit:healed', ({ unitId, amount, healerId, stolenFrom }) => {
        this.refreshHpBar(unitId);
        if (amount > 0) {
          this.spawnHitsplat(unitId, `+${amount}`, 'heal');
          // A steal draws its motes from the foes it struck, where an ability's
          // heal twinkles cyan, which needs a healer. A status's heal never
          // reaches this event: it ticks on `status:ticked`, with its own
          // sparkle.
          if (stolenFrom !== undefined) this.spawnStolenMotes(stolenFrom, unitId);
          else if (healerId !== null) this.spawnSparkle(unitId, COLORS.FLOURESCENT_BLUE);
        }
      }),
    );
    // The objective marker: `set` spawns or repoints it, `cleared` removes it.
    this.subscriptions.push(bus.on('objective:set', this.onObjectiveSet));
    this.subscriptions.push(bus.on('objective:cleared', this.onObjectiveCleared));
  }

  /** Per-render-frame tick. Drives sprite lerps + overlay position-follow + progress fill. */
  update(dt: number): void {
    // Advance the render clock by the speed-scaled `dt` (0 at pause), so the
    // action bar that anchors on it keeps to the game's speed.
    this.renderClockMs += dt * 1000;
    this.animator.update(dt);
    this.updateExplosions(dt);
    this.updateFalls(dt);
    this.updateBlinks(dt);
    this.updateTrails(dt);
    this.updateAuraFx(dt);
    this.updateAuraPulseParticles(dt);
    this.updateOverlays(dt);
    // After overlays so an enemy mark reads the target's already-lerped position
    // this frame (no one-frame lag behind the unit it's pinned to).
    this.updateObjectiveMarker();
    // After every sprite has moved and faded for this frame.
    this.updateGroundMarks();
  }

  /**
   * This frame's ground marks: one per body with a sprite, the dying included
   * at their fading alpha, handed to the terrain, which draws the marks
   * itself and bins and uploads them at its next draw. A 1×1 body's mark
   * follows its sprite's ground point through every slide and shove; an N×N
   * body's lies on its footprint.
   */
  private updateGroundMarks(): void {
    const world = this.world;
    if (!world || !this.terrain.groundMarksOn) return;
    this.terrain.beginMarks(world.gridW, world.gridH);
    const style = this.terrain.markStyle;
    for (const [unitId, handle] of this.handles) {
      const spec = this.markSpecs.get(unitId);
      const alpha = this.sprites.getAlpha(handle);
      if (!spec || alpha === null || alpha <= 0) continue;
      const at = spec.fixed ?? this.sprites.getPosition(handle, this.scratchPos);
      if (!at) continue;
      this.terrain.addMark({
        x: at.x,
        z: at.z,
        shape: spec.shape,
        extent: markExtent(spec.shape, spec.footprint, style),
        dashed: spec.dashed,
        r: spec.r,
        g: spec.g,
        b: spec.b,
        alpha,
      });
    }
  }

  /**
   * Advance every live particle of the burst lane: ease its position toward
   * `to`, grow its size, fade its alpha, and remove it once its life ends.
   * Iterates back to front so removal in place is safe.
   */
  private updateExplosions(dt: number): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const p = this.explosions[i]!;
      p.elapsed += dt;
      const t = p.elapsed >= p.duration ? 1 : p.elapsed / p.duration;
      // Ease-out: sparks shoot out fast then settle, which reads more
      // explosive than a linear drift.
      const eased = 1 - (1 - t) * (1 - t);
      const pos = this.scratchPos.copy(p.from);
      if (p.orbit) {
        const { dx, dz } = spinSparkOffset(p.orbit.index, t, p.orbit.radius);
        pos.x += dx;
        pos.z += dz;
      } else {
        pos.lerp(p.to, p.linear ? t : eased);
      }
      const size = p.sizeFrom + (p.sizeTo - p.sizeFrom) * t;
      this.sprites.updateSprite(p.handle, { position: pos, size, alpha: (1 - t) * p.alphaScale });
      if (t >= 1) {
        this.sprites.removeSprite(p.handle);
        this.explosions.splice(i, 1);
      }
    }
  }

  /**
   * The aura's range: the recipients' pips show the buff applies, and this
   * shows the radius. Two layers, both on the burst lane, both anchored to
   * the carrier's live sprite (half a cell off during a slide reads better
   * than a ring that snaps cell to cell) and colored by the aura status's
   * pip color (`statusColor`), so ring, pulse and pips read as one system:
   *
   * - the ring: every AURA_RING_INTERVAL_SECONDS each live carrier sheds a
   *   few faint motes at random points on the aura's Chebyshev boundary, the
   *   square at `radius + AURA_RING_EDGE`, the affected cells' outer edge
   *   (the sim's `unitDistance ≤ radius` gate for a 1×1 carrier). The idle
   *   layer, there when looked for.
   * - the pulse: every AURA_PULSE_INTERVAL_SECONDS a square wavefront of
   *   motes expands from the carrier to that boundary and fades as it
   *   arrives, a sonar ping that says "this radiates". The square is the
   *   true wavefront of the aura's Chebyshev distance, not an approximate
   *   circle, and the lane's ease-out is a wave losing energy at its edge.
   *
   * In `fill` mode the ring samples the whole area and there is no pulse. An
   * aura over the whole board has no edge, so it draws neither: on its own
   * clock it sends a mote from the carrier to each unit it reaches
   * (`shedBoardMotes`). No mote of a ring, a fill or a wave is drawn off
   * the board (`onBoard`), so an aura at the board's edge stops there.
   * Y hugs the carrier's own ground plane, with no terrain sampling per
   * mote, so on a slope the far edge floats or sinks a touch. Both clocks
   * advance by the speed-scaled `dt`: faster at fast-forward, frozen at
   * pause, at real `dt` during the pre-battle countdown (BattleScene's
   * countdown branch feeds it unscaled).
   *
   * The mode is a setting, read each frame (./auraFx.ts), so a change shows
   * mid-battle.
   */
  private updateAuraFx(dt: number): void {
    if (!this.world) return;
    const mode = auraFxMode();
    this.auraRingClock += dt;
    this.auraPulseClock += dt;
    const shedRing = this.auraRingClock >= AURA_RING_INTERVAL_SECONDS;
    // 'fill' mode has no pulse — the area-sampled shed carries the whole read.
    const shedPulse =
      mode !== 'fill' && this.auraPulseClock >= AURA_PULSE_INTERVAL_SECONDS;
    if (shedRing) this.auraRingClock %= AURA_RING_INTERVAL_SECONDS;
    if (this.auraPulseClock >= AURA_PULSE_INTERVAL_SECONDS) {
      this.auraPulseClock %= AURA_PULSE_INTERVAL_SECONDS;
    }
    this.boardAuraClock += dt;
    const shedBoard = this.boardAuraClock >= BOARD_AURA_MOTE_INTERVAL_SECONDS;
    if (shedBoard) this.boardAuraClock %= BOARD_AURA_MOTE_INTERVAL_SECONDS;
    if (!shedRing && !shedPulse && !shedBoard) return;
    for (const carrier of this.world.units) {
      if (carrier.currentHp <= 0) continue;
      for (const ability of carrier.abilities) {
        const aura = ability.aura;
        if (!aura) continue;
        if (aura.radius === 'board' && !shedBoard) continue;
        const handle = this.handles.get(carrier.id);
        if (!handle) continue;
        const center = this.sprites.getPosition(handle, this.scratchPos);
        if (!center) continue;
        const color = statusColor(aura.statusId);
        if (aura.radius === 'board') {
          this.shedBoardMotes(carrier, aura.affects, center, color);
          continue;
        }
        const reach = aura.radius + AURA_RING_EDGE;
        if (shedRing) {
          if (mode === 'fill') this.shedAuraFill(center, reach, color);
          else this.shedAuraRing(center, reach, color);
        }
        if (shedPulse) this.shedAuraPulseTracked(carrier.id, center, reach, color);
      }
    }
  }

  /**
   * An aura over the whole board: a mote from the carrier to each unit it
   * reaches, by the aura pass's own rule (`World.applyAuraStatuses`: alive,
   * not scenery, its `affects`), so the board's reach reads as the units it
   * touches.
   */
  private shedBoardMotes(carrier: Unit, affects: Affects, center: THREE.Vector3, color: string): void {
    const world = this.world!;
    const from = center.clone();
    from.y += AURA_RING_Y_OFFSET;
    for (const unit of world.units) {
      if (unit.currentHp <= 0 || unit.team === 'scenery') continue;
      if (!affectsMatch(affects, unit, carrier, world)) continue;
      const handle = this.handles.get(unit.id);
      const at = handle ? this.sprites.getPosition(handle, this.auraScratch) : null;
      if (!at) continue;
      const to = at.clone();
      to.y += AURA_RING_Y_OFFSET;
      this.addExplosionParticle(
        from,
        to,
        AURA_RING_GLYPH,
        color,
        AURA_PULSE_SIZE,
        AURA_PULSE_SIZE,
        BOARD_AURA_MOTE_SECONDS,
        AURA_PULSE_BLOOM,
        AURA_PULSE_ALPHA,
      );
    }
  }

  /** The `fill` mode's shed: like the ring, but the motes sample the whole
   *  aura square uniformly, and the boundary shows where they stop. */
  private shedAuraFill(center: THREE.Vector3, reach: number, color: string): void {
    for (let i = 0; i < AURA_FILL_MOTES; i++) {
      const dx = (Math.random() * 2 - 1) * reach;
      const dz = (Math.random() * 2 - 1) * reach;
      const from = center.clone();
      from.x += dx;
      from.z += dz;
      if (!onBoard(from.x, from.z, this.world!.gridW, this.world!.gridH)) continue;
      from.y += AURA_RING_Y_OFFSET;
      const to = from.clone();
      to.y += AURA_RING_RISE;
      this.addExplosionParticle(
        from,
        to,
        AURA_RING_GLYPH,
        color,
        AURA_RING_SIZE,
        AURA_RING_SIZE,
        AURA_RING_SECONDS,
        AURA_RING_BLOOM,
        AURA_RING_ALPHA,
      );
    }
  }

  /** The `track` mode's pulse: one square wavefront of evenly spaced motes
   *  (AURA_PULSE_SAMPLES_PER_SIDE a side, offset half a step from the corners
   *  so adjacent sides interleave instead of doubling the corner motes), flat
   *  on the ground. Each mote stores its offset and its carrier's id, and
   *  `updateAuraPulseParticles` re-derives its position from the live sprite
   *  every frame, so the wave glides with the carrier. */
  private shedAuraPulseTracked(
    unitId: number,
    center: THREE.Vector3,
    reach: number,
    color: string,
  ): void {
    const n = AURA_PULSE_SAMPLES_PER_SIDE;
    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) / n - 0.5) * 2 * reach;
        const dx = side < 2 ? t : side === 2 ? reach : -reach;
        const dz = side === 0 ? reach : side === 1 ? -reach : t;
        const pos = this.auraScratch.copy(center);
        pos.x += dx * AURA_PULSE_START_FRAC;
        pos.z += dz * AURA_PULSE_START_FRAC;
        pos.y += AURA_RING_Y_OFFSET;
        const handle = this.sprites.addSprite(AURA_RING_GLYPH, color, pos);
        this.sprites.updateSprite(handle, {
          size: AURA_PULSE_SIZE,
          bloomIntensity: AURA_PULSE_BLOOM,
          alpha: AURA_PULSE_ALPHA,
        });
        this.auraPulses.push({
          handle,
          elapsed: 0,
          duration: AURA_PULSE_SECONDS,
          unitId,
          dx,
          dz,
        });
      }
    }
  }

  /** Advance the carrier-tracked pulse motes: the live carrier center plus
   *  the offset × eased(t) (the burst lane's ease-out: a fast start, settling
   *  at the edge), alpha fading over the life. A mote whose carrier sprite is
   *  gone (its death fade done, or a detach) is removed on the spot. */
  private updateAuraPulseParticles(dt: number): void {
    if (this.auraPulses.length === 0) return;
    for (let i = this.auraPulses.length - 1; i >= 0; i--) {
      const p = this.auraPulses[i]!;
      p.elapsed += dt;
      const carrierHandle = this.handles.get(p.unitId);
      const center = carrierHandle
        ? this.sprites.getPosition(carrierHandle, this.auraScratch)
        : null;
      const t = p.elapsed >= p.duration ? 1 : p.elapsed / p.duration;
      if (t >= 1 || !center) {
        this.sprites.removeSprite(p.handle);
        this.auraPulses.splice(i, 1);
        continue;
      }
      const eased = 1 - (1 - t) * (1 - t);
      const scale = AURA_PULSE_START_FRAC + (1 - AURA_PULSE_START_FRAC) * eased;
      const pos = this.scratchPos.set(
        center.x + p.dx * scale,
        center.y + AURA_RING_Y_OFFSET,
        center.z + p.dz * scale,
      );
      if (!this.world || !onBoard(pos.x, pos.z, this.world.gridW, this.world.gridH)) {
        this.sprites.removeSprite(p.handle);
        this.auraPulses.splice(i, 1);
        continue;
      }
      this.sprites.updateSprite(p.handle, {
        position: pos,
        alpha: (1 - t) * AURA_PULSE_ALPHA,
      });
    }
  }

  /** The ring's shed: AURA_RING_MOTES faint motes at random points on the
   *  square perimeter, rising gently and fading in place. */
  private shedAuraRing(center: THREE.Vector3, reach: number, color: string): void {
    for (let i = 0; i < AURA_RING_MOTES; i++) {
      // A random point on the square perimeter: pick a side, then a spot
      // along it. (Math.random is fine here — render-only, never sim.)
      const side = Math.floor(Math.random() * 4);
      const t = (Math.random() * 2 - 1) * reach;
      const dx = side < 2 ? t : side === 2 ? reach : -reach;
      const dz = side === 0 ? reach : side === 1 ? -reach : t;
      const from = center.clone();
      from.x += dx;
      from.z += dz;
      if (!onBoard(from.x, from.z, this.world!.gridW, this.world!.gridH)) continue;
      from.y += AURA_RING_Y_OFFSET;
      const to = from.clone();
      to.y += AURA_RING_RISE;
      this.addExplosionParticle(
        from,
        to,
        AURA_RING_GLYPH,
        color,
        AURA_RING_SIZE,
        AURA_RING_SIZE,
        AURA_RING_SECONDS,
        AURA_RING_BLOOM,
        AURA_RING_ALPHA,
      );
    }
  }

  /** Record the new objective target, spawning the marker sprite if there is
   *  none (one a battle, reused across re-sets); `updateObjectiveMarker`
   *  places it. Only the player's objective draws a marker, and an objective
   *  with no target (`atWill`, `hold`) drops it like a clear. */
  private onObjectiveSet = ({ team, objective }: GameEvents['objective:set']): void => {
    if (team !== 'player') return;
    if (objective.mode !== 'engage' && objective.mode !== 'focus') {
      this.dropObjectiveMarker();
      return;
    }
    this.objective = objective.target;
    // The glyph reads the mode: 'X' for engage, '!' for focus. The one marker
    // sprite is reused across re-sets, so the glyph swaps in place when the
    // mode flips rather than the sprite being made again.
    const glyph = objective.mode === 'focus' ? OBJECTIVE_MARKER_FOCUS_GLYPH : OBJECTIVE_MARKER_GLYPH;
    this.objectiveMarkerGlyph = glyph;
    if (!this.objectiveMarker) {
      // Seed at the origin; `updateObjectiveMarker`, at this handler's end,
      // moves it before it is drawn. Base-anchored: the X or ! stands on the
      // marker position (its ink's own lift is subtracted there, per glyph, so
      // the glyph swap below needs nothing more).
      this.objectiveMarker = this.sprites.addSprite(
        glyph,
        OBJECTIVE_MARKER_COLOR,
        this.scratchPos.set(0, 0, 0),
        'base',
      );
      this.sprites.updateSprite(this.objectiveMarker, { bloomIntensity: OBJECTIVE_MARKER_BLOOM });
    } else {
      this.sprites.updateSprite(this.objectiveMarker, { glyph });
    }
    this.updateObjectiveMarker();
  };

  /** The objective is gone (the player reverted it to at-will, or an enemy
   *  mark reverted on the target's death): drop the marker. An enemy team's
   *  objective never draws one. */
  private onObjectiveCleared = ({ team }: GameEvents['objective:cleared']): void => {
    if (team !== 'player') return;
    this.dropObjectiveMarker();
  };

  /** Clear the player's objective marker, its state and its sprite. */
  private dropObjectiveMarker(): void {
    this.objective = null;
    if (this.objectiveMarker) {
      this.sprites.removeSprite(this.objectiveMarker);
      this.objectiveMarker = null;
    }
  }

  /**
   * Place the objective marker for this frame. A tile objective's marker
   * sits, larger, on its rally cell; an enemy's rides above the target's
   * glyph, tracking its live position. A target with no sprite hides the
   * marker rather than strand it at a stale spot.
   */
  private updateObjectiveMarker(): void {
    const marker = this.objectiveMarker;
    const obj = this.objective;
    if (!marker || !obj || !this.world) return;

    if (obj.kind === 'tile') {
      // The marker is base-anchored, and its INK must stand
      // OBJECTIVE_MARKER_TILE_LIFT above the cell's ground point (camera-up, so
      // it hugs its cell at the screen edges too). The X's ink starts at the
      // font baseline, `inkBottomLift` above its quad bottom, so the anchor
      // drops by that much × the marker's size; without it the X floats a
      // quarter-cell up.
      const pos = aboveAnchor(
        this.tileGroundPos(obj.cell),
        OBJECTIVE_MARKER_TILE_LIFT -
          this.sprites.atlas.inkBottomLift(this.objectiveMarkerGlyph) * OBJECTIVE_MARKER_TILE_SIZE,
        this.renderer.camera,
        this.scratchPos,
      );
      this.sprites.updateSprite(marker, {
        position: pos,
        size: OBJECTIVE_MARKER_TILE_SIZE,
        alpha: 1,
      });
      return;
    }

    const handle = this.handles.get(obj.unitId);
    const anchor = handle ? this.sprites.getPosition(handle, this.scratchPos) : null;
    if (!anchor) {
      this.sprites.updateSprite(marker, { alpha: 0 });
      return;
    }
    // The mark's ink stands OBJECTIVE_MARKER_ENEMY_LIFT above the target
    // glyph's visible ink top, lifted along camera-up (`aboveAnchor`). The
    // target's ground anchor is live (it tracks the slide). Both ends are
    // ink-true: the target's ink top by `inkTopLift`, and the mark's own
    // `inkBottomLift` subtracted so its ink, not its quad's bottom, sits the
    // gap above.
    const target = this.world.findUnit(obj.unitId);
    const inkTop = target
      ? this.sprites.atlas.inkTopLift(target.glyph) * footprintOf(target)
      : 2 * GLYPH_HALF_HEIGHT;
    const pos = aboveAnchor(
      anchor,
      inkTop +
        OBJECTIVE_MARKER_ENEMY_LIFT -
        this.sprites.atlas.inkBottomLift(this.objectiveMarkerGlyph) * OBJECTIVE_MARKER_ENEMY_SIZE,
      this.renderer.camera,
      anchor,
    );
    this.sprites.updateSprite(marker, {
      position: pos,
      size: OBJECTIVE_MARKER_ENEMY_SIZE,
      alpha: 1,
    });
  }

  /**
   * Living enemy units as click candidates for the billboard hit-test
   * (`Renderer.pickInstance`), at each sprite's live position (the billboard
   * the player sees, mid-slide included) rather than the logical cell, so a
   * click on a moving enemy's glyph selects it. The ObjectiveController calls
   * this to resolve an objective click, either button, armed or not, onto
   * the unit clicked, before it falls back to the terrain cell.
   */
  enemyBillboards(): PickCandidate[] {
    return this.billboards((_world, unit) => unit.team === 'enemy' && unit.currentHp > 0);
  }

  /**
   * The neutrals an order may name (`validNeutralObjectiveTarget`) as click
   * candidates for the objective hit-test, beside `enemyBillboards`: the
   * player can order an attack on one (`focus` or `engage`). The
   * ObjectiveController's cell fallback covers the footprint tiles a big
   * body's one glyph doesn't overlap.
   */
  destructibleBillboards(): PickCandidate[] {
    return this.billboards((world, unit) => validNeutralObjectiveTarget(world, unit.id) !== null);
  }

  /** The living camp members as pick candidates: which one the pointer is
   *  on, for its camp's label. */
  campBillboards(): PickCandidate[] {
    return this.billboards((_world, unit) => unit.campId !== null && unit.currentHp > 0);
  }

  private billboards(accept: (world: World, unit: Unit) => boolean): PickCandidate[] {
    const world = this.world;
    if (!world) return [];
    const out: PickCandidate[] = [];
    for (const [unitId, handle] of this.handles) {
      const unit = world.findUnit(unitId);
      if (!unit || !accept(world, unit)) continue;
      const pos = this.sprites.getPosition(handle, this.scratchPos);
      if (!pos) continue;
      out.push({
        id: unitId,
        position: pos.clone(),
        // A 2×2 or 3×3 body draws one glyph at `size = N`, and its pick quad
        // scales with it.
        size: UNIT_PICK_SIZE * footprintOf(unit),
        // The atlas's ink box, padded for click feel, from the same
        // rasterization as the screen.
        ink: this.sprites.atlas.getPaddedGlyphInk(unit.glyph),
        // Unit sprites stand on their quad's bottom; the clickbox mirrors the
        // same anchor exactly.
        anchor: { x: 0, y: BASE_ANCHOR_Y },
      });
    }
    return out;
  }

  /**
   * Put each camp's label where `campLabelBearers` says, and take the last
   * frame's off where it no longer goes. `textOf` words a camp def; a label
   * is worded once, when it goes up, and the one of the camp pointed at
   * paints over the HUD. A member that dies wearing one keeps it through its
   * fade.
   */
  updateCampLabels(
    show: { readonly all: boolean; readonly hovered: number | null },
    textOf: (campDefId: string) => CampLabelText,
  ): void {
    const world = this.world;
    if (!world) return;
    const members: CampMemberOnScreen[] = [];
    for (const [unitId, handle] of this.handles) {
      const unit = world.findUnit(unitId);
      if (!unit || unit.campId === null || unit.currentHp <= 0) continue;
      const pos = this.sprites.getPosition(handle, this.scratchPos);
      const onScreen = pos && this.overlays.projectToCss(pos);
      if (onScreen) members.push({ unitId, campId: unit.campId, screenY: onScreen.y });
    }
    const bearers = campLabelBearers(members, show, this.campLabelOn);
    for (const [campId, unitId] of this.campLabelOn) {
      if (bearers.get(campId) === unitId) continue;
      const overlay = this.overlayHandles.get(unitId);
      if (!overlay) continue;
      this.overlays.setCampLabel(overlay, null);
      this.overlays.setRaised(overlay, false);
    }
    const pointedCamp = members.find((m) => m.unitId === show.hovered)?.campId;
    for (const [campId, unitId] of bearers) {
      const overlay = this.overlayHandles.get(unitId);
      const camp = world.campById(campId);
      if (!overlay || !camp) continue;
      if (overlay.campLabel === null) this.overlays.setCampLabel(overlay, textOf(camp.defId));
      this.overlays.setRaised(overlay, campId === pointedCamp);
    }
    this.campLabelOn = bearers;
  }

  /**
   * Bind the renderer to a freshly-built World for the next battle. Must be
   * called before any unit:spawned event fires on that world.
   */
  attach(world: World): void {
    this.world = world;
  }

  /**
   * End-of-battle teardown. Drops every sprite + overlay handle and clears
   * all animation state so the next battle starts clean. Bus subscriptions
   * stay live — only the World reference and the per-battle state are reset.
   *
   * Side effect: any in-flight death fades (started in the same tick
   * battle:ended fired) get cut short. Acceptable: the screens after hide
   * the cut-short visual (gotcha #15).
   */
  detach(): void {
    this.animator.clear();
    for (const handle of this.handles.values()) {
      this.sprites.removeSprite(handle);
    }
    this.handles.clear();
    // The marks go with the bodies; the terrain draws none until the next
    // battle's first frame.
    this.markSpecs.clear();
    this.terrain.beginMarks(0, 0);
    // animator.clear() drops the projectile lerps without firing their
    // onComplete (the despawn callback), so sweep the projectile sprites
    // here. removeSprite is idempotent, so a late callback is harmless.
    for (const proj of this.projectiles) this.sprites.removeSprite(proj);
    this.projectiles.clear();
    // The burst lane's particles too: the animator doesn't own them.
    for (const p of this.explosions) this.sprites.removeSprite(p.handle);
    this.explosions.length = 0;
    // A fall's sprite is its unit's handle, swept with `handles` above.
    this.falls.length = 0;
    // A blink's sprite is its unit's handle; a trail's marks are burst-lane
    // particles, swept above.
    this.blinks.length = 0;
    this.trails.length = 0;
    this.fellInto.clear();
    // The ring's motes live in `explosions` (swept above); rewind the shed
    // clocks so the next battle starts on fresh intervals.
    this.auraRingClock = 0;
    this.auraPulseClock = 0;
    this.boardAuraClock = 0;
    // The tracked pulse's motes have their own lane; sweep it.
    for (const p of this.auraPulses) this.sprites.removeSprite(p.handle);
    this.auraPulses.length = 0;
    // overlays.clear() drops every <div> the overlay layer owns in a single
    // sweep — covers both live overlays (this.overlayHandles) and any that
    // were mid-fade when the battle ended (typically the killing-blow
    // victim — its onUnitDied fired in the same synchronous burst as
    // battle:ended). Without the sweep, those DOM nodes would linger into
    // the next scene.
    this.overlays.clear();
    this.overlayHandles.clear();
    this.overlayFades.clear();
    this.overlayFadeIns.clear();
    this.statusOverlays.clear();
    this.campLabelOn = new Map();
    this.progress.clear();
    this.reaims.clear();
    this.renderClockMs = 0;
    // Drop the objective marker and its state so the next battle starts clean.
    this.dropObjectiveMarker();
    this.world = null;
  }

  dispose(): void {
    for (const unsub of this.subscriptions) unsub();
    this.subscriptions.length = 0;
  }

  private onUnitSpawned = ({ unitId, instant }: GameEvents['unit:spawned']): void => {
    if (!this.world) return;
    const unit = this.world.findUnit(unitId);
    if (!unit) return;
    const footprint = footprintOf(unit);
    const spritePos = this.unitAnchorPos(unit.position, footprint);
    // A destructible wall or cover wears CRACKED_STONE, its tell; every other
    // unit its team's or the stone's color, through the same helper.
    // Base-anchored: the glyph stands on its ground anchor and rises
    // screen-up (`SpriteAnchor`).
    const handle = this.sprites.addSprite(unit.glyph, spriteColorForUnit(unit), spritePos, 'base');
    this.handles.set(unit.id, handle);
    // Its ground mark: the side's shape, or scenery's plate.
    const colour = this.markColour.set(spriteColorForUnit(unit));
    const centre =
      footprint > 1
        ? footprintCentre(unit.position.x, unit.position.y, footprint, this.world.gridW, this.world.gridH, () => 0)
        : null;
    this.markSpecs.set(unit.id, {
      shape: markShapeOf(unit),
      dashed: isDashedPlate(unit),
      footprint,
      r: colour.r,
      g: colour.g,
      b: colour.b,
      fixed: centre && { x: centre.x, z: centre.z },
    });
    // A multi-tile body draws as one glyph scaled to its footprint (the
    // per-instance `size`); a 1×1 keeps the default.
    if (footprint !== 1) this.sprites.updateSprite(handle, { size: footprint });

    // Scenery (walls, cover, rubble) is background: no halo. An
    // indestructible wall gets no overlay either, since an HP bar it could
    // never move would be noise. A destructible neutral (rubble, a breakable
    // wall or cover) gets one, so its chipping shows; its bar hides until
    // damaged and scales to the footprint (`UnitOverlayLayer.addDestructible`).
    // Registered in `overlayHandles`, it is filled by `unit:attacked`'s HP
    // refresh and moved by the per-frame loop like any overlay. An active
    // neutral (a camp member) skips this return and takes the combatant path
    // below: natural bloom, the level badge and HP bar, and the fade-in, since
    // the portal drip spawns with `instant: false`.
    if (unit.team === 'scenery') {
      // Scenery takes no bloom, a totem included: its wood would bloom
      // toward the camp's amber, and its aura's ring and motes say it acts.
      this.sprites.updateSprite(handle, { bloomIntensity: 0 });
      if (isDestructibleNeutral(unit.archetype)) {
        const overlay = this.overlays.addDestructible(footprint);
        this.overlays.updateHp(overlay, Math.max(0, unit.currentHp) / unit.derived.maxHp);
        // Overlays anchor on the glyph's visible ink top (`inkTopLiftFor`);
        // the per-frame follow recomputes the same point.
        this.overlays.updatePosition(
          overlay,
          aboveAnchor(spritePos, this.inkTopLiftFor(unit), this.renderer.camera, this.scratchPos),
        );
        this.overlayHandles.set(unit.id, overlay);
      }
      return;
    }

    // A unit placed at battle start (`instant: true`) appears at once; the
    // pre-battle countdown is the reaction window. A mid-battle spawn
    // (`instant: false`: an overflow spawn, a summon, a camp's portal drip)
    // fades alpha 0 → 1 over the SpawnAction lockout, so the fade and the
    // lockout end together. Walls and other scenery returned above, and
    // pop.
    const overlay = this.overlays.add(unit.team, unit.level, instant ? 1 : 0);
    const pct = Math.max(0, unit.currentHp) / unit.derived.maxHp;
    this.overlays.updateHp(overlay, pct);
    this.overlays.updatePosition(
      overlay,
      aboveAnchor(spritePos, this.inkTopLiftFor(unit), this.renderer.camera, this.scratchPos),
    );
    this.overlayHandles.set(unit.id, overlay);

    if (instant) {
      this.sprites.updateSprite(handle, { alpha: 1 });
    } else {
      // The fade spans the spawn lockout's ticks, so the two end together.
      const fadeSeconds = ticksToSeconds(SIM.spawnDurationTicks);
      this.animator.startFadeIn(handle, fadeSeconds);
      this.overlayFadeIns.set(unit.id, {
        elapsed: 0,
        duration: fadeSeconds,
        handle: overlay,
      });
    }
  };

  private onUnitMoved = ({
    unitId,
    from,
    to,
    durationTicks,
  }: GameEvents['unit:moved']): void => {
    this.animateStep(unitId, from, to, durationTicks);
  };

  /**
   * A forced move, a push or a pull, or a charger's own rush, which the sim
   * draws through the same event. Its `unit:moved` started the slide on the
   * same tick, so this re-times it: a yank (`out`), off the mark fast and
   * skidding to a stop on the landing, where a step glides; a charge at the
   * gallop's pace with its dust (`chargeRush`). Each plays its cue here, since
   * only the world tells a charge from a push: the charger is still in its
   * charge's action as it moves, and a pushed unit's action has ended.
   */
  private onUnitShoved = ({
    unitId,
    from,
    to,
    durationTicks,
  }: GameEvents['unit:shoved']): void => {
    if (this.isCharging(unitId)) {
      this.audio.play('charge');
      const cells = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
      const rush = chargeRush(cells);
      this.animateStep(unitId, from, to, durationTicks, rush.ease);
      this.startTrail(unitId, from, to, ticksToSeconds(durationTicks), rush.trail);
      return;
    }
    this.audio.play('shove');
    this.animateStep(unitId, from, to, durationTicks, 'out');
  };

  /** Whether `unitId` is in a charge's action: its own move is the rush. */
  private isCharging(unitId: number): boolean {
    const id = this.world?.findUnit(unitId)?.activeAction?.action.id;
    const def = id === undefined ? undefined : ABILITY_DEFS[id];
    return def?.effects.some((e) => e.op.kind === 'move' && e.op.mode === 'charge') ?? false;
  }

  /**
   * A leap or a blink (`unit:dashed`), after the `unit:moved` that started
   * its slide on the same tick. A leap keeps the slide and leaves its trail
   * (`DASH_TRAIL`). A blink never slides: the slide is cancelled and the
   * sprite goes out on its cell and comes in on its landing (`blinkPose`,
   * `updateBlinks`), with its cue and its puffs; under reduced motion it is
   * on its landing at once.
   */
  private onUnitDashed = ({ unitId, from, to, durationTicks, blink }: GameEvents['unit:dashed']): void => {
    if (!this.world) return;
    const handle = this.handles.get(unitId);
    const unit = this.world.findUnit(unitId);
    if (!handle || !unit) return;
    if (!blink) {
      this.startTrail(unitId, from, to, ticksToSeconds(durationTicks), DASH_TRAIL);
      return;
    }
    this.audio.play('blink');
    const footprint = footprintOf(unit);
    const start = (this.sprites.getPosition(handle, this.scratchPos) ?? this.unitAnchorPos(from, footprint)).clone();
    const end = this.unitAnchorPos(to, footprint);
    this.animator.cancel(handle);
    if (reducedMotion()) {
      this.sprites.updateSprite(handle, { position: end });
      return;
    }
    this.sprites.updateSprite(handle, { position: start });
    this.blinks.push({ unitId, handle, from: start, to: end, elapsed: 0, landed: false });
    this.spawnBlinkPuffs(start, end, spriteColorForUnit(unit));
  };

  /** Each blink's pose this frame; at its end the entry goes. */
  private updateBlinks(dt: number): void {
    for (let i = this.blinks.length - 1; i >= 0; i--) {
      const b = this.blinks[i]!;
      b.elapsed += dt;
      const t = b.elapsed >= BLINK_SECONDS ? 1 : b.elapsed / BLINK_SECONDS;
      const pose = blinkPose(t);
      if (pose.at === 'from') {
        this.sprites.updateSprite(b.handle, { position: b.from, alpha: pose.alpha });
      } else if (!b.landed) {
        b.landed = true;
        this.sprites.updateSprite(b.handle, { position: b.to, alpha: pose.alpha });
      } else {
        this.sprites.updateSprite(b.handle, { alpha: pose.alpha });
      }
      if (t >= 1) this.blinks.splice(i, 1);
    }
  }

  /**
   * A blink's puffs at its two cells, in the unit's colour, both at once, so
   * the landing shows where it will appear: eight motes bursting out of where
   * it stood, and eight drawing into its landing.
   */
  private spawnBlinkPuffs(from: THREE.Vector3, to: THREE.Vector3, color: string): void {
    const fromC = aboveAnchor(from, GLYPH_HALF_HEIGHT, this.renderer.camera, new THREE.Vector3());
    const toC = aboveAnchor(to, GLYPH_HALF_HEIGHT, this.renderer.camera, new THREE.Vector3());
    for (const [dx, dz] of EXPLOSION_RING_DIRS) {
      const out = fromC.clone();
      out.x += dx * BLINK_PUFF_SPREAD;
      out.z += dz * BLINK_PUFF_SPREAD;
      this.addExplosionParticle(fromC, out, PROJECTILE_GLYPH, color, EXPLOSION_SPARK_SIZE, 0.2, BLINK_PUFF_SECONDS);
      const ring = toC.clone();
      ring.x += dx * BLINK_PUFF_SPREAD;
      ring.z += dz * BLINK_PUFF_SPREAD;
      this.addExplosionParticle(ring, toC, PROJECTILE_GLYPH, color, 0.2, EXPLOSION_SPARK_SIZE, BLINK_PUFF_SECONDS);
    }
  }

  /** Starts a unit's trail along its path from `from` to `to`; none under
   *  reduced motion, or for a move of no length. */
  private startTrail(unitId: number, from: GridCoord, to: GridCoord, seconds: number, spec: TrailSpec): void {
    if (reducedMotion() || seconds <= 0 || !this.world) return;
    const handle = this.handles.get(unitId);
    const unit = this.world.findUnit(unitId);
    if (!handle || !unit) return;
    const footprint = footprintOf(unit);
    const start = this.unitAnchorPos(from, footprint);
    const end = this.unitAnchorPos(to, footprint);
    const back = start.clone().sub(end).setY(0);
    if (back.lengthSq() === 0) return;
    back.normalize();
    this.trails.push({
      handle,
      glyph: unit.glyph,
      color: spriteColorForUnit(unit),
      spec,
      fractions: trailFractions(spec.count),
      start,
      end,
      back,
      size: footprint,
      duration: seconds + TRAIL_SLACK_SECONDS,
      elapsed: 0,
      dropped: 0,
    });
  }

  /** Each trail's marks, dropped as its sprite passes their steps of the
   *  path; the trail ends when all are down or its slide is over. */
  private updateTrails(dt: number): void {
    for (let i = this.trails.length - 1; i >= 0; i--) {
      const tr = this.trails[i]!;
      tr.elapsed += dt;
      const at = this.sprites.getPosition(tr.handle, new THREE.Vector3());
      if (at) {
        const total = Math.hypot(tr.end.x - tr.start.x, tr.end.z - tr.start.z);
        const progress = total === 0 ? 1 : Math.hypot(at.x - tr.start.x, at.z - tr.start.z) / total;
        while (tr.dropped < tr.fractions.length && progress >= tr.fractions[tr.dropped]!) {
          this.dropTrailMark(tr, at);
          tr.dropped++;
        }
      }
      if (!at || tr.dropped >= tr.fractions.length || tr.elapsed >= tr.duration) this.trails.splice(i, 1);
    }
  }

  /** One mark of a trail at the sprite's ground anchor `at` (`TrailMark`). */
  private dropTrailMark(tr: Trail, at: THREE.Vector3): void {
    if (tr.spec.mark === 'ghost') {
      // A copy of the glyph, standing as the unit stands, fading where it was.
      const handle = this.sprites.addSprite(tr.glyph, tr.color, at, 'base');
      this.sprites.updateSprite(handle, { size: tr.size, bloomIntensity: TRAIL_GHOST_BLOOM, alpha: TRAIL_GHOST_ALPHA });
      this.explosions.push({
        handle,
        elapsed: 0,
        duration: TRAIL_GHOST_SECONDS,
        from: at.clone(),
        to: at.clone(),
        sizeFrom: tr.size,
        sizeTo: tr.size,
        alphaScale: TRAIL_GHOST_ALPHA,
      });
      return;
    }
    // Dust: a grey puff kicked up and back off the ground.
    const kick = at.clone().addScaledVector(tr.back, TRAIL_DUST_DRIFT);
    kick.y += TRAIL_DUST_LIFT;
    this.addExplosionParticle(at, kick, EXPLOSION_FLASH_GLYPH, CATAPULT_DUD_COLOR, 0.35, 1.1, TRAIL_DUST_SECONDS, CATAPULT_DUD_BLOOM, 0.8);
  }

  /**
   * The charge's hit, as its blow lands on the foe (`unit:attacked` from a
   * charger still in its charge's action): a ring of sparks off the foe and
   * a small shake (`CHARGE_HIT_SHAKE`); none under reduced motion. A charge that
   * met no foe lands no blow, and shows nothing.
   */
  private onChargeHit = ({ attackerId, targetId }: GameEvents['unit:attacked']): void => {
    if (reducedMotion() || !this.world || !this.isCharging(attackerId)) return;
    const attacker = this.world.findUnit(attackerId);
    const target = this.world.findUnit(targetId);
    const handle = this.handles.get(targetId);
    if (!attacker || !target || !handle) return;
    const center = this.unitVisualCenter(handle, target, new THREE.Vector3());
    if (!center) return;
    const color = spriteColorForUnit(attacker);
    for (const [dx, dz] of EXPLOSION_RING_DIRS) {
      const dest = center.clone();
      dest.x += dx * CHARGE_SPARK_SPREAD;
      dest.z += dz * CHARGE_SPARK_SPREAD;
      this.addExplosionParticle(center, dest, PROJECTILE_GLYPH, color, EXPLOSION_SPARK_SIZE, EXPLOSION_SPARK_SIZE, EXPLOSION_RING_SECONDS);
    }
    this.renderer.shakeCamera(CHARGE_HIT_SHAKE.intensity, CHARGE_HIT_SHAKE.durationSeconds);
  };

  /**
   * The settle-back. A deferred move aborted mid-flight (its destination went
   * invalid while the sprite slid toward it): ease the sprite from wherever it
   * reached back to `from`, its logical cell, since a unit doesn't leave it
   * before the flip. It lerps from the sprite's live position (like
   * `animateStep`), so the reversal continues from the slide's current point
   * and replaces the move's lerp (one lerp per handle). A short, fixed
   * duration keeps the recoil from lingering into a concurrent melee hit. An
   * abort at selection time never started a slide, so the sprite is already
   * on `from` and this lerps in place, a no-op. Nothing in play aborts a
   * slide today: every placement skips a claimed cell and no tile changes
   * mid-battle (World's in-flight abort names what could).
   */
  private onUnitMoveAborted = ({ unitId, from }: GameEvents['unit:moveAborted']): void => {
    this.settleSpriteTo(unitId, from);
  };

  /**
   * A release-gate hold (the catapult's locked target left the firing band,
   * or died, during the wind-up): anchor the re-aim drain window on the render clock, which
   * freezes at pause and keeps to the game's speed, as the fill bar does.
   * `updateProgressFill` draws it full to empty in TERMINAL_AMBER while no
   * real action bar claims the element. The length is the event's tick
   * count, already scaled by the unit's speed.
   */
  private onUnitActionHeld = ({ unitId, reaimTicks }: GameEvents['unit:actionHeld']): void => {
    this.reaims.set(unitId, {
      startedAtMs: this.renderClockMs,
      durationMs: (reaimTicks * 1000) / TICK_RATE,
    });
  };

  /**
   * A swap ended without its flip (aborted at the impact boundary, or a
   * participant removed before the flip). Both sprites began the paired
   * slide at the swap's start, so both settle back to their true cells;
   * settling only one would leave the partner resting on a slide the sim
   * never made, and a melee unit would then attack from a tile it isn't on.
   * `onUnitDied` keeps a dead unit's handle until its fade ends, so a dead
   * participant's sprite settles as it fades; once the fade has ended,
   * `settleSpriteTo` finds no handle and skips it.
   */
  private onUnitSwapAborted = ({
    unitA,
    unitB,
    cellA,
    cellB,
  }: GameEvents['unit:swapAborted']): void => {
    this.settleSpriteTo(unitA, cellA);
    this.settleSpriteTo(unitB, cellB);
  };

  /** The settle: ease the sprite from its live position to `cell`'s rest
   *  position (one lerp per handle, replacing any slide in flight). */
  private settleSpriteTo(unitId: number, cell: GridCoord): void {
    if (!this.world) return;
    const handle = this.handles.get(unitId);
    if (!handle) return;
    const footprint = this.footprintFor(unitId);
    const restPos = this.unitAnchorPos(cell, footprint);
    const origin = (this.sprites.getPosition(handle, this.scratchPos) ?? restPos).clone();
    // The same ground profile as `animateStep`: a settle-back is a ground
    // relocation too, and can land the sprite on a tile of another height.
    this.animator.startGroundLerp(handle, origin, restPos, SETTLE_BACK_SECONDS);
  }

  /**
   * A swap (`SwapAction`) animates as two simultaneous steps in
   * opposite directions. Each sprite lerps from its LIVE position (see
   * `animateStep`), which is what keeps a partner caught mid-step from
   * jittering.
   */
  private onUnitSwapped = ({
    unitA,
    unitB,
    cellA,
    cellB,
    durationTicks,
  }: GameEvents['unit:swapped']): void => {
    this.animateStep(unitA, cellA, cellB, durationTicks);
    this.animateStep(unitB, cellB, cellA, durationTicks);
  };

  /**
   * Start a one-cell move lerp for `unitId`, from the sprite's LIVE position
   * (not the logical `from` tile) to `to`. A normal move starts idle on `from`
   * — the unit was locked for its whole move-cooldown, so its sprite finished
   * lerping — making the two equal. But a `SwapAction` yanks a unit that may
   * still be mid-lerp; starting from the tile would snap the sprite there first
   * (the swap jitter). Reading the current position (as `startShove` already
   * does for the melee lunge) keeps it continuous; falls back to the tile when
   * the sprite has no live position yet.
   */
  private animateStep(
    unitId: number,
    from: GridCoord,
    to: GridCoord,
    durationTicks: number,
    ease: GroundEase = 'linear',
  ): void {
    if (!this.world) return;
    const handle = this.handles.get(unitId);
    if (!handle) return;
    // Lerp between footprint-centred anchors, so a multi-tile mover stays
    // centred over its block through the slide (n = 1 is `tileGroundPos`).
    const footprint = this.footprintFor(unitId);
    const origin = (this.sprites.getPosition(handle, this.scratchPos) ?? this.unitAnchorPos(from, footprint)).clone();
    // The ground lerp climbs early and descends late in Y, so a low-to-high
    // step never spends its second half with the anchor under the
    // destination's tile top, the glyph clipping through the ground.
    this.animator.startGroundLerp(
      handle,
      origin,
      this.unitAnchorPos(to, footprint),
      ticksToSeconds(durationTicks),
      ease,
    );
  }

  /**
   * The ground point of cell `coord`: XZ from gridToWorld, Y the terrain's
   * tile top (`TerrainRenderer.heightAt`). This is the world anchor
   * convention: a thing's true location in the scene carries no presentation
   * lift, since a world-Y lift skews a sprite off its tile at the screen's
   * edge. A unit's base-anchored quad stands on this point (screen-up, via
   * `instanceAnchor`); anything stacked above it goes through `aboveAnchor`.
   */
  private tileGroundPos(coord: GridCoord): THREE.Vector3 {
    if (!this.world) throw new Error('BattleRenderer.tileGroundPos: no attached world');
    const pos = gridToWorld(coord, this.world.gridW, this.world.gridH);
    const kind = this.world.tileGrid.kindAt(coord);
    pos.y = this.terrain.heightAt(coord.x, coord.y, kind);
    return pos;
  }

  /** The visual center of cell `coord`, for FX aimed at a tile (blast
   *  flashes, a ground-target bolt's end): half a glyph up the screen from
   *  the ground point, where a standing glyph's center reads. */
  private cellVisualCenter(coord: GridCoord): THREE.Vector3 {
    return aboveAnchor(
      this.tileGroundPos(coord),
      GLYPH_HALF_HEIGHT,
      this.renderer.camera,
      this.scratchPos,
    );
  }

  /**
   * The visual center of a unit's live glyph: its ground anchor (which
   * tracks the slides) lifted up the screen to the middle of the visible ink,
   * so a bolt aimed at the unit hits the letterform's body, not the taller
   * empty quad's midpoint. The one point the FX endpoints and sparkles mean
   * by "at the unit". Null when the handle is gone (mid-teardown), like
   * `getPosition`.
   */
  private unitVisualCenter(
    handle: SpriteHandle,
    unit: Unit,
    out: THREE.Vector3,
  ): THREE.Vector3 | null {
    const pos = this.sprites.getPosition(handle, out);
    if (!pos) return null;
    const lift = this.sprites.atlas.inkCenterLift(unit.glyph) * footprintOf(unit);
    return aboveAnchor(pos, lift, this.renderer.camera, pos);
  }

  /**
   * The camera-up lift from a unit's ground anchor to the top of its visible
   * ink, scaled by the footprint. The one definition for everything that sits
   * a fixed screen distance off a glyph's top: the overlay stack and the
   * floating number.
   *
   * Not one line for every glyph: a shared line is blind to the glyph, so a
   * short glyph (`a`, `r`) wore its bar visibly high and a tall one (`M`) ran
   * cramped. The ink top is in world units, so it keeps to the glyph at any
   * depth: the shipped orthographic camera draws every row at one scale, and
   * under a lens (the board panel's `proj` dial) it shrinks with the glyph.
   * The price, accepted: bars over an `a` and an `M` at equal depth sit a
   * seventh of a tile apart (some 5 px at 1280 × 720 on a 15 × 15 board)
   * instead of on one line. `inkCenterLift`'s users, the FX endpoints, are
   * apart from this.
   */
  private inkTopLiftFor(unit: Unit): number {
    return this.sprites.atlas.inkTopLift(unit.glyph) * footprintOf(unit);
  }

  /**
   * The ground anchor for a unit's body sprite, footprint-aware.
   * `corner` is the canonical `unit.position` (the min-XY cell); the N×N block
   * extends +x/+y (see `footprintCells`). A 1×1 body stands on its tile's
   * ground point. An N×N body is one scaled glyph (`instanceSize = n`),
   * base-anchored by the slab rule (`slabAnchor.ts`): the footprint's centre
   * at its highest tile top, slid along the view ray clear of its own terrain,
   * so it stands on its plot and no footprint tile or hill mound bites its
   * lower band at any yaw. A base-anchored quad grows UP from its anchor at
   * any size, so a big glyph can't sink into the terrain by construction.
   *
   * The rule reads the camera, so a slab stands for the view it was placed
   * under. Players' view never changes; the dev board explorer re-stands the
   * slabs after it changes the view. Rubble spawns before `fitToBoard`
   * (BattleScene), which is harmless under ortho, where the slide reads only
   * the view direction.
   */
  private unitAnchorPos(corner: GridCoord, footprint: number): THREE.Vector3 {
    if (footprint === 1) return this.tileGroundPos(corner);
    const world = this.world!;
    return slabAnchor(
      corner.x,
      corner.y,
      footprint,
      world.gridW,
      world.gridH,
      slabGroundOf(world, this.terrain),
      slabViewOf(this.renderer.camera),
    );
  }

  /** Footprint (N) of a live unit by id; 1 if it's gone or single-cell. */
  private footprintFor(unitId: number): number {
    const unit = this.world?.findUnit(unitId);
    return unit ? footprintOf(unit) : 1;
  }

  /**
   * Float the damage over the target, neon red for a crit and white
   * otherwise, and refresh its HP bar (the sim has applied the damage when
   * this fires). The shove or tracer on `action:phase` shows who acts, and
   * the number shows the impact. The swing's cue rides `action:phase`
   * through the FX registry, so it plays on a miss too; this handler keeps
   * the visuals that need the resolved `damage` and `crit`, which
   * `action:phase` doesn't carry.
   */
  private onUnitAttacked = ({
    targetId,
    damage,
    crit,
  }: GameEvents['unit:attacked']): void => {
    this.spawnHitsplat(targetId, String(damage), crit ? 'crit' : 'normal');
    this.refreshHpBar(targetId);
  };

  /**
   * A strike was dodged: "Dodge" floats over the dodger instead of a number, a
   * whoosh plays, and the dodger steps aside and back (dodgeLooks.ts). No HP
   * refresh: a dodge changes no HP. The swing and its cue ride `action:phase`,
   * which fires on a hit and a dodge alike, so the whoosh is over it. The
   * sidestep is off under reduced motion.
   */
  private onUnitMissed = ({ attackerId, targetId }: GameEvents['unit:missed']): void => {
    this.spawnHitsplat(targetId, t('hitsplat.dodge'), 'miss');
    this.audio.play('dodge');
    const handle = this.handles.get(targetId);
    const target = this.world?.findUnit(targetId);
    if (reducedMotion() || !handle || !target) return;
    const striker = this.world?.findUnit(attackerId);
    const dir = sidestepDirection(striker ? striker.position : null, target.position);
    this.animator.startSidestep(handle, dir.x, dir.z, SIDESTEP_TILES * footprintOf(target), SIDESTEP_SECONDS, sidestepAt);
  };

  /**
   * A steal's red motes: a few off each struck foe's body to the striker's,
   * each on its own line from a fan across the way between them (`stealMote`,
   * stealLooks.ts), easing out and fading as they go, on the burst lane. A foe
   * is drawn from where it stands, dead or not, since a steal comes before its
   * reap. None where either sprite is gone, and none under reduced motion.
   */
  private spawnStolenMotes(foeIds: readonly number[], strikerId: number): void {
    if (reducedMotion()) return;
    const centre = (id: number): THREE.Vector3 | null => {
      const handle = this.handles.get(id);
      const unit = this.world?.findUnit(id);
      return handle && unit ? this.unitVisualCenter(handle, unit, new THREE.Vector3()) : null;
    };
    const to = centre(strikerId);
    if (!to) return;
    for (const foeId of foeIds) {
      const from = centre(foeId);
      if (!from) continue;
      for (let i = 0; i < MOTES_A_FOE; i++) {
        const { dx, dz, seconds } = stealMote(i, from, to);
        const start = from.clone();
        start.x += dx;
        start.z += dz;
        this.addExplosionParticle(start, to, SPARKLE_GLYPH, COLORS.BLOOD_CRIMSON, MOTE_SIZE_FROM, MOTE_SIZE_TO, seconds, MOTE_BLOOM);
      }
    }
  }

  /**
   * Float a number over a unit, anchored at the top of its visible ink so it
   * reads off the glyph's top edge. The lift runs along camera-up
   * (`aboveAnchor`), so one projection in UnitOverlayLayer places it with no
   * sideways drift, and a lift in world units tracks the sprite's apparent
   * size across zoom, where a CSS % offset wouldn't. A no-op if the unit has
   * no live sprite (mid-teardown) or doesn't project.
   */
  private spawnHitsplat(
    unitId: number,
    text: string,
    kind: HitsplatKind,
  ): void {
    const handle = this.handles.get(unitId);
    if (!handle) return;
    const pos = this.sprites.getPosition(handle, this.scratchPos);
    if (!pos) return;
    if (!this.world) return;
    const unit = this.world.findUnit(unitId);
    // The ink top, so the number floats just above the letterform, not above
    // the taller empty quad.
    const lift = unit ? this.inkTopLiftFor(unit) : 2 * GLYPH_HALF_HEIGHT;
    const top = aboveAnchor(pos, lift, this.renderer.camera, pos);
    this.overlays.spawnHitsplat(top, text, kind, unitId);
  }

  /**
   * The melee lunge: the caster shoves toward its target and snaps back.
   * Driven off `action:phase` by the `melee_swing` fx key (the melee weapons
   * author it on `impact`, the rogue gambit on `windup`), so it fires on a
   * miss too: the phase boundary doesn't care whether the strike connected.
   * Direction comes from the cell centers (stable even while the sprite is
   * mid-lerp); `startShove` captures the sprite's live position as the origin.
   * No archetype keying: only defs that author the key reach here, so the mage's
   * AoE / catapult's lob (their own projectile+burst keys) never lunge.
   */
  private triggerShoveFx(spec: FxShove, casterId: number, targetId: number | undefined): void {
    if (!this.world || targetId === undefined) return;
    const attacker = this.world.findUnit(casterId);
    const target = this.world.findUnit(targetId);
    if (!attacker || !target) return;
    const attackerHandle = this.handles.get(casterId);
    if (!attackerHandle) return;
    const from = this.tileGroundPos(attacker.position);
    const to = this.tileGroundPos(target.position);
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const len = Math.hypot(dx, dz) || 1;
    this.animator.startShove(
      attackerHandle,
      dx / len,
      dz / len,
      spec.distance ?? SHOVE_DISTANCE,
      SHOVE_OUT_SECONDS,
      SHOVE_BACK_SECONDS,
    );
  }

  /**
   * The ranged tracer: fly a `*` in a straight line from the caster's sprite
   * to the target's and remove it on arrival. Driven off `action:phase` by
   * the `ranged_shot` fx key (the bow, the pistol and the sidearm, on `impact`), so it
   * fires on a miss too. Damage already landed this tick (the sim is
   * instantaneous); the bolt is a cosmetic. Spawn from the live sprite positions
   * so it emanates from / lands on what the player sees, falling back to cell
   * centers if a handle is mid-teardown.
   */
  private triggerTracerFx(spec: FxTracer, casterId: number, targetId: number | undefined): void {
    if (!this.world || targetId === undefined) return;
    const attacker = this.world.findUnit(casterId);
    if (!attacker) return;
    const attackerHandle = this.handles.get(casterId);
    if (!attackerHandle) return;
    // The ends are the glyphs' visual centers, so the bolt leaves and lands on
    // what the player sees; a cell's visual center stands in if a handle is
    // mid-teardown.
    const from = (
      this.unitVisualCenter(attackerHandle, attacker, this.scratchPos) ??
      this.cellVisualCenter(attacker.position)
    ).clone();
    const targetHandle = this.handles.get(targetId);
    const target = this.world.findUnit(targetId);
    const to = (
      (targetHandle && target && this.unitVisualCenter(targetHandle, target, this.scratchPos)) ??
      (target ? this.cellVisualCenter(target.position) : from)
    ).clone();
    this.spawnProjectile(from, to, colorForTeam(attacker.team), undefined, 0, PROJECTILE_SECONDS, undefined, spec.size);
  }

  /**
   * One arc of a chain attack. Fires once a hop (`unit:chained`), on the tick
   * that hop's damage lands, so with `hopDelaySeconds > 0` the bolt travels
   * jump by jump. Flies a fast `*` from the arc's source cell (`from`: the
   * caster's for jump 0, else the previous victim's) to the live target
   * sprite (else the recorded `to` cell), in the caster's team color, with
   * the gentle jolt the `chain_arc` entry authors. The damage's number and
   * HP ride each hop's `unit:attacked`; this is the connecting arc only, a
   * cosmetic like the bow's tracer: the damage already landed this tick.
   */
  private onUnitChained = ({ casterId, targetId, from, to }: GameEvents['unit:chained']): void => {
    if (!this.world) return;
    const caster = this.world.findUnit(casterId);
    const color = caster ? colorForTeam(caster.team) : COLORS.FLOURESCENT_BLUE;
    const fromPos = this.cellVisualCenter(from).clone();
    // Prefer the live target sprite (smooth even mid-lerp); fall back to the cell.
    const targetHandle = this.handles.get(targetId);
    const target = this.world.findUnit(targetId);
    const toPos = (
      (targetHandle && target && this.unitVisualCenter(targetHandle, target, this.scratchPos)) ??
      this.cellVisualCenter(to)
    ).clone();
    this.spawnProjectile(fromPos, toPos, color, undefined, 0, CHAIN_ARC_SECONDS, undefined, PROJECTILE_SIZE);
    // The hop's zap and its jolt, both from the registry's one key.
    const fx = fxDescriptor('chain_arc', reducedMotion());
    if (fx?.sound) this.audio.play(fx.sound);
    if (fx?.shake) this.renderer.shakeCamera(fx.shake.intensity, fx.shake.durationSeconds);
  };

  /**
   * Fly a `*` from `from` to `to`, level or in an arc of `arcHeight`, over
   * `durationSeconds` (default PROJECTILE_SECONDS), and remove it on arrival.
   * Shared by the tracers, the chain's arcs and the flights launched on
   * `release` (timed by `ticksToSeconds(travelTicks)` to land on the impact
   * tick). It lives in `projectiles`, not `handles`, so `detach` sweeps it;
   * `animator.clear()` drops the lerp without firing `onArrive` (gotcha
   * #108), so a battle that ends mid-flight leaves no orphan callback.
   * `targetProvider` makes the lerp home on a moving sprite (the catapult);
   * without it the destination is fixed. `size` overrides the glyph's scale,
   * so an fx key can author it (default PROJECTILE_SIZE).
   */
  private spawnProjectile(
    from: THREE.Vector3,
    to: THREE.Vector3,
    color: string,
    onArrive?: () => void,
    arcHeight = 0,
    durationSeconds = PROJECTILE_SECONDS,
    targetProvider?: () => THREE.Vector3 | null,
    size = PROJECTILE_SIZE,
  ): void {
    const proj = this.sprites.addSprite(PROJECTILE_GLYPH, color, from);
    this.sprites.updateSprite(proj, { bloomIntensity: PROJECTILE_BLOOM, size });
    this.projectiles.add(proj);
    this.animator.startLerp(
      proj,
      from,
      to,
      durationSeconds,
      () => {
        this.sprites.removeSprite(proj);
        this.projectiles.delete(proj);
        onArrive?.();
      },
      arcHeight,
      targetProvider,
    );
  }

  /**
   * The FX driver. Resolves the action's cue for this phase
   * (`actionId → AbilityDef.fx[phase] → FX_REGISTRY`) and drives its
   * channels: the sound, a projectile, a burst, the shake, the shove, the
   * tracer. The key is read off the def, not the event, so `action:phase`
   * stays lean. A phase or action with no `fx` key falls through; the
   * numbers ride `unit:attacked` and `unit:healed`.
   */
  private onActionPhase = ({
    unitId,
    actionId,
    phase,
    targetId,
    targetCell,
  }: GameEvents['action:phase']): void => {
    const def = ABILITY_DEFS[actionId];
    const key = def?.fx?.[phase];
    if (!key) return;
    // The motion gate rides the resolver: under reduced motion the shake, the
    // burst, the sparkle and the ring come back absent (REDUCED_MOTION_STRIPS).
    const fx = fxDescriptor(key, reducedMotion());
    if (!fx || !this.world) return;

    // One key: the sound plays with the visual.
    if (fx.sound) this.audio.play(fx.sound);
    if (fx.ring) this.spawnRing(unitId, fx.ring.color);
    if (fx.projectile) this.launchProjectileFx(fx.projectile, unitId, targetId, targetCell);
    if (fx.burst) this.spawnBurstFx(fx.burst, unitId, targetId, targetCell, def?.target);
    // The Renderer owns the camera and the render loop, so the driver only
    // kicks the shake; the registry authors its size.
    if (fx.shake) this.renderer.shakeCamera(fx.shake.intensity, fx.shake.durationSeconds);
    // The single-target strikes' cues fire on the phase the key is authored on
    // (`impact` for the weapons, `windup` for the gambit), so a miss plays them
    // too: `action:phase` fires on a hit and a miss alike.
    if (fx.shove) this.triggerShoveFx(fx.shove, unitId, targetId);
    if (fx.tracer) this.triggerTracerFx(fx.tracer, unitId, targetId);
  };

  /**
   * The status cues' driver, `onActionPhase`'s sibling: resolves the status
   * def's `fx[moment]` to a descriptor and drives its channels off the live
   * unit: the sound, a recolored sparkle on the body, and the DoT or HoT
   * amount with an HP-bar refresh when an `amount` is given. General over
   * `moment`, though only `ticked` calls it (the constructor says why); the
   * held tint goes through `onStatusApplied`. A no-op when the status or the
   * moment names no key.
   */
  private driveStatusFx(
    statusId: string,
    moment: 'applied' | 'ticked' | 'expired' | 'active',
    unitId: number,
    amount?: number,
  ): void {
    const key = STATUS_DEFS[statusId]?.fx?.[moment];
    if (!key) return;
    const fx = fxDescriptor(key, reducedMotion());
    if (!fx) return;
    if (fx.sound) this.audio.play(fx.sound);
    if (fx.sparkle) this.spawnSparkle(unitId, fx.sparkle.color);
    if (fx.hitsplat && amount !== undefined && amount > 0) {
      // The kind's prefix glyph rides the number, the shape beside the hue.
      this.spawnHitsplat(unitId, hitsplatText(fx.hitsplat.kind, amount), fx.hitsplat.kind);
      this.refreshHpBar(unitId);
    }
  }

  /**
   * A tick that changed nothing (a HoT on a full unit, amount 0) drives
   * nothing: no sound, no sparkle, no `+0` (gotcha #80). Today only a HoT
   * ticks for 0: each DoT in config/statuses.json has a `might` of 1 or
   * more, and none is applied at a magnitude that scales it down.
   */
  private onStatusTicked = ({ unitId, statusId, amount }: GameEvents['status:ticked']): void => {
    if (amount === 0) return;
    this.driveStatusFx(statusId, 'ticked', unitId, amount);
  };

  /**
   * A behavior status with an `fx.active` overlay starts tinting the unit's
   * glyph. Tracked per-unit so a re-apply is idempotent (delete + re-set keeps
   * the last-applied-wins order) and an expiry restores the correct color.
   * Statuses with no `active` overlay (the DoTs, which cue on their ticks) no-op.
   */
  private onStatusApplied = ({ unitId, statusId }: GameEvents['status:applied']): void => {
    const key = STATUS_DEFS[statusId]?.fx?.active;
    const tint = key ? fxDescriptor(key, reducedMotion())?.overlay?.tint : undefined;
    if (!tint) return;
    let tints = this.statusOverlays.get(unitId);
    if (!tints) {
      tints = new Map();
      this.statusOverlays.set(unitId, tints);
    }
    tints.delete(statusId); // re-insert at the end → most-recently-applied wins.
    tints.set(statusId, tint);
    this.refreshOverlayTint(unitId);
  };

  /**
   * A behavior status expired: drop its tint and recolor the unit to the
   * next most recent held tint, or back to its team color when none remain.
   */
  private onStatusExpired = ({ unitId, statusId }: GameEvents['status:expired']): void => {
    const tints = this.statusOverlays.get(unitId);
    if (!tints || !tints.delete(statusId)) return;
    if (tints.size === 0) this.statusOverlays.delete(unitId);
    this.refreshOverlayTint(unitId);
  };

  /**
   * Write the unit's current glyph color: the latest held tint, or its base
   * color when none remains. A no-op when the unit's sprite is gone (dead,
   * detached). Called on apply and on expiry.
   */
  private refreshOverlayTint(unitId: number): void {
    const handle = this.handles.get(unitId);
    if (!handle) return;
    const tints = this.statusOverlays.get(unitId);
    let color: string | undefined;
    if (tints && tints.size > 0) {
      // Map iteration is insertion-ordered; the last entry is the newest tint.
      for (const tint of tints.values()) color = tint;
    } else {
      const unit = this.world?.findUnit(unitId);
      // The unit's base color, which for a destructible wall or cover is the
      // cracked tint, not the plain stone, so an expiring tint doesn't repaint
      // it as an indestructible wall.
      if (unit) color = spriteColorForUnit(unit);
    }
    if (color !== undefined) this.sprites.updateSprite(handle, { color });
  }

  /**
   * Fly a caster's projectile from its live
   * sprite toward the target, timed to ARRIVE on the impact tick. The flight
   * duration is read from the caster's live `travel` phase length (one source of
   * truth with the sim — no duplicated render const, no rounding drift).
   * `straight` flies level to the captured blast cell (mage); `arc` lobs a homing
   * parabola that re-reads the locked target's sprite each frame so the boulder
   * reaches it even after a wind-up step (catapult), falling back to the cast
   * cell if the sprite is gone. The impact burst lands separately on the `impact`
   * phase, so no onArrive VFX here.
   */
  private launchProjectileFx(
    spec: FxProjectile,
    casterId: number,
    targetId: number | undefined,
    targetCell: GridCoord | undefined,
  ): void {
    if (!this.world) return;
    const caster = this.world.findUnit(casterId);
    if (!caster) return;

    const travelTicks =
      caster.activeAction?.phases.find((p) => p.phase === 'travel')?.ticks ?? 0;
    const flightSeconds = travelTicks > 0 ? ticksToSeconds(travelTicks) : PROJECTILE_SECONDS;
    const color = colorForTeam(caster.team);
    const casterHandle = this.handles.get(casterId);
    // Visual-center ends throughout (see triggerTracerFx).
    const from = (
      (casterHandle && this.unitVisualCenter(casterHandle, caster, this.scratchPos)) ??
      this.cellVisualCenter(caster.position)
    ).clone();

    if (spec.style === 'straight') {
      if (!targetCell) return;
      this.spawnProjectile(from, this.cellVisualCenter(targetCell), color, undefined, 0, flightSeconds);
      return;
    }

    const targetHandle = targetId !== undefined ? this.handles.get(targetId) : undefined;
    const target = targetId !== undefined ? this.world.findUnit(targetId) : undefined;
    const to = (
      (targetHandle && target && this.unitVisualCenter(targetHandle, target, this.scratchPos)) ??
      (targetCell ? this.cellVisualCenter(targetCell) : from)
    ).clone();
    // The homing provider re-derives the visual center each frame — fresh
    // camera-up too, so the lob stays glued to the glyph even mid-scroll.
    const provider = targetHandle && target
      ? (): THREE.Vector3 | null =>
          this.unitVisualCenter(targetHandle, target, this.homingScratch)
      : undefined;
    this.spawnProjectile(from, to, color, undefined, CATAPULT_ARC_HEIGHT, flightSeconds, provider);
  }

  /**
   * The impact burst. An `explosion` flashes, team-colored, with a ring of
   * sparks at the captured blast cell (the mage); a `dud` kicks a neutral dust
   * puff where the boulder lands, the live target sprite, else the cast cell
   * (the catapult). The dud fires on every landing, hit or not: a boulder
   * craters either way, and `action:phase` carries no hit.
   */
  private spawnBurstFx(
    spec: FxBurst,
    casterId: number,
    targetId: number | undefined,
    targetCell: GridCoord | undefined,
    selector: AbilityDef['target'] | undefined,
  ): void {
    if (!this.world) return;
    if (spec.style === 'spin') {
      // On its caster's live cell, as an explosion anchored there is, at the
      // ring's spread.
      const caster = this.world.findUnit(casterId);
      const placed = explosionPlacement(selector, targetCell, caster?.position);
      if (!placed) return;
      const color = caster ? colorForTeam(caster.team) : COLORS.TERMINAL_STONE;
      this.spawnSpin(this.cellVisualCenter(placed.cell), color, placed.ringSpread);
      return;
    }
    if (spec.style === 'explosion') {
      // An aimed blast on its surfaced cell; one anchored on its caster on the
      // caster's live cell, its ring as wide as its radius (`burstPlacement.ts`).
      const caster = this.world.findUnit(casterId);
      const placed = explosionPlacement(selector, targetCell, caster?.position);
      if (!placed) return;
      const color = caster ? colorForTeam(caster.team) : COLORS.TERMINAL_STONE;
      this.spawnExplosion(this.cellVisualCenter(placed.cell), color, placed.ringSpread);
      return;
    }

    // dud — at the live target sprite's visual center, else the cast cell's.
    const targetHandle = targetId !== undefined ? this.handles.get(targetId) : undefined;
    const target = targetId !== undefined ? this.world.findUnit(targetId) : undefined;
    const at =
      (targetHandle && target
        ? this.unitVisualCenter(targetHandle, target, this.scratchPos)?.clone()
        : undefined) ??
      (targetCell ? this.cellVisualCenter(targetCell) : undefined);
    if (at) this.spawnDud(at);
  }

  /**
   * A flash and a ring of sparks at `center`: one central flash glyph that
   * grows and fades, and a ring of sparks that shoot `ringSpread` world units
   * out to the blast's edge and fade, all in `color` and glowing through the
   * bloom.
   * Tuned by the EXPLOSION_* constants below.
   */
  private spawnExplosion(center: THREE.Vector3, color: string, ringSpread: number): void {
    // Central flash: stays put, grows large, fades.
    this.addExplosionParticle(
      center,
      center,
      EXPLOSION_FLASH_GLYPH,
      color,
      EXPLOSION_FLASH_SIZE_FROM,
      EXPLOSION_FLASH_SIZE_TO,
      EXPLOSION_FLASH_SECONDS,
    );
    // Spark ring: 8 tracers fly outward to the blast edge.
    for (const [dx, dz] of EXPLOSION_RING_DIRS) {
      const dest = center.clone();
      dest.x += dx * ringSpread;
      dest.z += dz * ringSpread;
      this.addExplosionParticle(
        center,
        dest,
        PROJECTILE_GLYPH,
        color,
        EXPLOSION_SPARK_SIZE,
        EXPLOSION_SPARK_SIZE,
        EXPLOSION_RING_SECONDS,
      );
    }
  }

  /**
   * A small gray dust puff for a catapult shot's landing: a central glyph
   * that grows and fades and a few short low-glow sparks, all in the neutral
   * stone color, so it reads as a landing rather than a team-colored blast.
   * Rides the burst lane (swept by `detach`).
   */
  private spawnDud(center: THREE.Vector3): void {
    this.addExplosionParticle(
      center,
      center,
      EXPLOSION_FLASH_GLYPH,
      CATAPULT_DUD_COLOR,
      CATAPULT_DUD_FLASH_SIZE_FROM,
      CATAPULT_DUD_FLASH_SIZE_TO,
      CATAPULT_DUD_SECONDS,
      CATAPULT_DUD_BLOOM,
    );
    for (const [dx, dz] of EXPLOSION_RING_DIRS.slice(0, 4)) {
      const dest = center.clone();
      dest.x += dx * CATAPULT_DUD_SPREAD;
      dest.z += dz * CATAPULT_DUD_SPREAD;
      this.addExplosionParticle(
        center,
        dest,
        PROJECTILE_GLYPH,
        CATAPULT_DUD_COLOR,
        CATAPULT_DUD_SPARK_SIZE,
        CATAPULT_DUD_SPARK_SIZE,
        CATAPULT_DUD_SECONDS,
        CATAPULT_DUD_BLOOM,
      );
    }
  }

  /**
   * A brief recolored mote burst on a unit. One shape serves the ability
   * heal's twinkle (cyan, for a heal with a healer in the `unit:healed`
   * handler) and the status ticks' cues (amber burn, green poison, red bleed,
   * cyan rejuvenate), by `color`. Reads the unit's live sprite position like
   * `spawnHitsplat`, so it tracks a sliding sprite, but anchors on the body
   * (`SPARKLE_Y_OFFSET`) rather than the top edge where the number floats: in
   * a crowd the cloud then reads as on this unit, not the one behind it. A
   * handful of `*` motes rise, fan out and fade on the burst lane (swept by
   * `detach`).
   */
  private spawnSparkle(unitId: number, color: string): void {
    const handle = this.handles.get(unitId);
    if (!handle) return;
    const unit = this.world?.findUnit(unitId);
    if (!unit) return;
    // The burst hugs the glyph as seen: the ink's visual center plus the tuned
    // camera-up nudge (SPARKLE_Y_OFFSET), with the motes fanned in world XZ.
    const center = this.unitVisualCenter(handle, unit, this.scratchPos);
    if (!center) return;
    aboveAnchor(center, SPARKLE_Y_OFFSET, this.renderer.camera, center);
    for (const [dx, dz] of SPARKLE_DIRS) {
      const dest = center.clone();
      dest.x += dx * SPARKLE_SPREAD;
      dest.z += dz * SPARKLE_SPREAD;
      dest.y += SPARKLE_RISE;
      this.addExplosionParticle(
        center,
        dest,
        SPARKLE_GLYPH,
        color,
        SPARKLE_SIZE,
        SPARKLE_SIZE,
        SPARKLE_SECONDS,
        SPARKLE_BLOOM,
      );
    }
  }

  /**
   * The explosion's eight sparks swept once round `center` at `radius`, from
   * its eight directions, fading as they go, with no central flash: a blade
   * circling its wielder. Over the explosion ring's time.
   */
  private spawnSpin(center: THREE.Vector3, color: string, radius: number): void {
    for (let index = 0; index < SPIN_SPARKS; index++) {
      this.addExplosionParticle(
        center,
        center,
        PROJECTILE_GLYPH,
        color,
        EXPLOSION_SPARK_SIZE,
        EXPLOSION_SPARK_SIZE,
        EXPLOSION_RING_SECONDS,
        EXPLOSION_BLOOM,
        1,
        { index, radius },
      );
    }
  }

  /**
   * A ring of motes from the unit's cell out over the board to its edges, each
   * on its own straight line at one speed (`ringMote`), over the ground it ends
   * on, fading as it goes. On the burst lane, swept by `detach`.
   */
  private spawnRing(unitId: number, color: string): void {
    const world = this.world;
    const unit = world?.findUnit(unitId);
    if (!world || !unit) return;
    const from = this.tileGroundPos(unit.position);
    from.y += RING_LIFT;
    const half = { x: world.gridW / 2, z: world.gridH / 2 };
    for (let i = 0; i < RING_MOTES; i++) {
      const { dx, dz, seconds } = ringMote(i, from, half);
      const to = from.clone();
      to.x += dx;
      to.z += dz;
      const cell = {
        x: Math.min(world.gridW - 1, Math.max(0, Math.floor(to.x + half.x))),
        y: Math.min(world.gridH - 1, Math.max(0, Math.floor(half.z - to.z))),
      };
      to.y = this.tileGroundPos(cell).y + RING_LIFT;
      this.addExplosionParticle(from, to, SPARKLE_GLYPH, color, RING_MOTE_SIZE, RING_MOTE_SIZE, seconds, RING_MOTE_BLOOM, 1, undefined, true);
    }
  }

  private addExplosionParticle(
    from: THREE.Vector3,
    to: THREE.Vector3,
    glyph: string,
    color: string,
    sizeFrom: number,
    sizeTo: number,
    duration: number,
    bloom: number = EXPLOSION_BLOOM,
    alphaScale = 1,
    orbit?: { index: number; radius: number },
    linear = false,
  ): void {
    const start = orbit ? from.clone() : from;
    if (orbit) {
      const { dx, dz } = spinSparkOffset(orbit.index, 0, orbit.radius);
      start.x += dx;
      start.z += dz;
    }
    const handle = this.sprites.addSprite(glyph, color, start);
    this.sprites.updateSprite(handle, {
      size: sizeFrom,
      bloomIntensity: bloom,
      alpha: alphaScale,
    });
    this.explosions.push({
      handle,
      elapsed: 0,
      duration,
      from: from.clone(),
      to: to.clone(),
      sizeFrom,
      sizeTo,
      alphaScale,
      ...(orbit ? { orbit } : {}),
      ...(linear ? { linear } : {}),
    });
  }

  private refreshHpBar(unitId: number): void {
    if (!this.world) return;
    const unit = this.world.findUnit(unitId);
    const overlay = this.overlayHandles.get(unitId);
    if (!unit || !overlay) return;
    const pct = Math.max(0, unit.currentHp) / unit.derived.maxHp;
    this.overlays.updateHp(overlay, pct);
  }

  /**
   * Fade the dead unit's sprite out, then remove it. Cancels any in-flight
   * position lerp / shove so they can't fight the fade. The overlay fades
   * alongside the sprite for visual coherence, then gets removed.
   */
  private onUnitDied = ({ unitId }: GameEvents['unit:died']): void => {
    const handle = this.handles.get(unitId);
    if (!handle) return;
    this.animator.cancel(handle);
    // A blink's pose would fight the fade's alpha.
    const blinking = this.blinks.findIndex((b) => b.unitId === unitId);
    if (blinking >= 0) this.blinks.splice(blinking, 1);
    this.progress.delete(unitId);
    this.reaims.delete(unitId);
    // Drop the held tints: the unit fades out in its last one, and the entry
    // would otherwise stay until `detach`.
    this.statusOverlays.delete(unitId);
    // A unit can die during its spawn fade-in; drop the overlay's fade-in so
    // it doesn't fight the fade-out below.
    this.overlayFadeIns.delete(unitId);
    // A unit that fell leaves through its tile (`updateFalls`); any other
    // fades where it stands.
    const into = this.fellInto.get(unitId);
    this.fellInto.delete(unitId);
    let duration = FADE_SECONDS;
    if (into !== undefined) {
      duration = FALL_SECONDS[into];
      const from = this.sprites.getPosition(handle, new THREE.Vector3()) ?? new THREE.Vector3();
      this.falls.push({ unitId, handle, from, into, duration, elapsed: 0 });
      if (into === 'deep_water') this.spawnWaterSplash(from);
    } else {
      this.animator.startFade(handle, FADE_SECONDS, () => {
        this.sprites.removeSprite(handle);
        this.handles.delete(unitId);
        this.markSpecs.delete(unitId); // the mark faded with the sprite
      });
    }
    const overlay = this.overlayHandles.get(unitId);
    if (overlay) {
      this.overlayFades.set(unitId, { elapsed: 0, duration, handle: overlay });
      this.overlayHandles.delete(unitId);
    }
  };

  /**
   * A forced move's victim fell (`unit:fell`): its cue plays now, and the
   * `unit:died` the same tick's reap emits draws the fall (`onUnitDied`).
   * Only a chasm and deep water drop a unit.
   */
  private onUnitFell = ({ unitId, into }: GameEvents['unit:fell']): void => {
    if (into !== 'chasm' && into !== 'deep_water') return;
    this.fellInto.set(unitId, into);
    this.audio.play(into === 'chasm' ? 'fall' : 'splash');
  };

  /** Each fall's pose this frame; at its end the sprite goes, as a fade's. */
  private updateFalls(dt: number): void {
    for (let i = this.falls.length - 1; i >= 0; i--) {
      const f = this.falls[i]!;
      f.elapsed += dt;
      const t = f.elapsed >= f.duration ? 1 : f.elapsed / f.duration;
      const pose = fallPose(f.into, t);
      const pos = this.scratchPos.copy(f.from);
      pos.y += pose.dy;
      this.sprites.updateSprite(f.handle, { position: pos, size: pose.size, alpha: pose.alpha });
      if (t >= 1) {
        this.sprites.removeSprite(f.handle);
        this.handles.delete(f.unitId);
        this.markSpecs.delete(f.unitId);
        this.falls.splice(i, 1);
      }
    }
  }

  /**
   * The splash a unit falling into deep water throws up, on the burst lane:
   * eight sparks of spray flung up and out fast as the glyph goes under.
   */
  private spawnWaterSplash(at: THREE.Vector3): void {
    for (const [dx, dz] of EXPLOSION_RING_DIRS) {
      const dest = at.clone();
      dest.x += dx * WATER_SPRAY_SPREAD;
      dest.z += dz * WATER_SPRAY_SPREAD;
      dest.y += WATER_SPRAY_LIFT;
      this.addExplosionParticle(at, dest, PROJECTILE_GLYPH, COLORS.FLOURESCENT_BLUE, EXPLOSION_SPARK_SIZE, 0.3, WATER_SPRAY_SECONDS);
    }
  }

  /**
   * The per-frame overlay driver:
   *
   * 1. Position: project each glyph's live ink top to CSS pixels. The
   *    sprite's position, read through SpriteRenderer.getPosition, carries
   *    the animator's slides, so an overlay glides with its unit through a
   *    move instead of jumping to the destination cell.
   * 2. The action bar's fill, anchored on `renderClockMs` at the first frame
   *    an action is seen, so it fills smoothly between sim ticks (the Clock
   *    keeps its sub-tick time to itself) and, since that clock keeps the
   *    game's speed and freezes at pause, at the game's pace. Hidden (null)
   *    when no action is in flight.
   * 3. The fades: opacity 1 → 0 over FADE_SECONDS on death, then the
   *    overlay is removed; 0 → 1 over the spawn lockout for a mid-battle
   *    spawn.
   * 4. The status pips, once a sim tick.
   */
  private updateOverlays(dt: number): void {
    const now = this.renderClockMs;

    // Drive post-death fades; remove when complete.
    for (const [unitId, fade] of this.overlayFades) {
      fade.elapsed += dt;
      const t = fade.elapsed >= fade.duration ? 1 : fade.elapsed / fade.duration;
      const alpha = 1 - t;
      this.overlays.setAlpha(fade.handle, alpha);
      this.overlays.updateProgress(fade.handle, null);
      if (t >= 1) {
        this.overlays.remove(fade.handle);
        this.overlayFades.delete(unitId);
      }
    }

    // Mid-battle spawns' fade-ins. The bar stays hidden: `updateProgressFill`
    // filters the spawn lockout, so no fill write fights this.
    for (const [unitId, fadeIn] of this.overlayFadeIns) {
      fadeIn.elapsed += dt;
      const t = fadeIn.elapsed >= fadeIn.duration ? 1 : fadeIn.elapsed / fadeIn.duration;
      this.overlays.setAlpha(fadeIn.handle, t);
      if (t >= 1) this.overlayFadeIns.delete(unitId);
    }

    const world = this.world;
    if (!world) return;

    for (const [unitId, overlay] of this.overlayHandles) {
      const handle = this.handles.get(unitId);
      const unit = world.findUnit(unitId);
      if (!handle || !unit) continue;
      // Follow the glyph's visible ink top, so the CSS stack sits a fixed
      // screen distance off the letterform at any board edge and any depth
      // (`--overlay-gap`; `inkTopLiftFor` says why, and what it costs).
      const spritePos = this.sprites.getPosition(handle, this.scratchPos);
      if (!spritePos) continue;
      const inkTop = aboveAnchor(
        spritePos,
        this.inkTopLiftFor(unit),
        this.renderer.camera,
        spritePos,
      );

      this.overlays.updatePosition(overlay, inkTop);
      this.updateProgressFill(unitId, unit, overlay, now);

      // Refresh the pips only when the sim tick has advanced (the readout is
      // the same between ticks, and CSS smooths the depletion), so this
      // recomputes at most once a tick per unit, not every frame.
      if (overlay.statusTick !== world.currentTick) {
        overlay.statusTick = world.currentTick;
        this.overlays.updateStatuses(
          overlay,
          readUnitStatuses(unit.effects, world.currentTick, { sources: world }),
        );
      }
    }
  }

  private updateProgressFill(
    unitId: number,
    unit: Unit,
    overlay: UnitOverlayHandle,
    now: number,
  ): void {
    const active = unit.activeAction;
    // Hide the progress bar for movement — every step would flash a 1-tick
    // bar, which reads as visual noise. The bar is meant for "this unit is
    // doing something that takes time" (attack swings, charge-ups, channels);
    // movement is handled by the sprite lerp itself.
    //
    // Hidden through the SpawnAction lockout too: the fade-in is the spawn's
    // feedback, and a bar over a half-faded sprite would compete with it.
    // And through a forced move's hold: the yank is its feedback, and a bar
    // over a slide of a few tenths of a second would flash.
    if (
      !active ||
      active.finishTick <= active.startTick ||
      active.action.id === MOVE_ACTION_ID ||
      active.action.id === SPAWN_ACTION_ID ||
      active.action.id === FORCED_MOVE_ACTION_ID
    ) {
      if (this.progress.has(unitId)) this.progress.delete(unitId);
      // No action bar claims the element: a live re-aim window draws the
      // amber drain, full to empty. It stays up through a move in between
      // (a catapult moving mid-re-aim is still re-aiming); a real action bar
      // replaces it below.
      const reaim = this.reaims.get(unitId);
      if (reaim !== undefined) {
        const remaining = 1 - (now - reaim.startedAtMs) / reaim.durationMs;
        if (remaining > 0) {
          this.overlays.updateProgress(overlay, remaining, true);
          return;
        }
        this.reaims.delete(unitId);
      }
      this.overlays.updateProgress(overlay, null);
      return;
    }
    // A real action bar takes the element back — drop any lingering re-aim.
    this.reaims.delete(unitId);

    let entry = this.progress.get(unitId);
    if (!entry || entry.startTick !== active.startTick) {
      const ticks = active.finishTick - active.startTick;
      const durationMs = (ticks * 1000) / TICK_RATE;
      // If this is the first frame we see an already-running action (e.g.
      // started mid-tick before our update fires), back-date the anchor by
      // the integer ticks that have already elapsed so the bar resumes at
      // the right fill rather than restarting from 0.
      const elapsedTicks = Math.max(0, (this.world?.currentTick ?? active.startTick) - active.startTick);
      const elapsedMs = (elapsedTicks * 1000) / TICK_RATE;
      entry = { startTick: active.startTick, startedAtMs: now - elapsedMs, durationMs };
      this.progress.set(unitId, entry);
    }

    const elapsed = now - entry.startedAtMs;
    const fillPct = Math.max(0, Math.min(1, elapsed / entry.durationMs));
    this.overlays.updateProgress(overlay, fillPct);
  }
}

/** Duration of the dead-unit alpha fade-out (sprite + overlay). */
const FADE_SECONDS = 0.3;

/**
 * The melee shove. The attacker lunges this far (world units, about tiles)
 * toward its target, then recovers. A fast snap out and a slightly slower
 * recovery read as a committed strike rather than a wobble; the 0.2 s in all
 * fits well inside the shortest attack cadence.
 */
const SHOVE_DISTANCE = 0.35;
const SHOVE_OUT_SECONDS = 0.07;
const SHOVE_BACK_SECONDS = 0.13;

/**
 * The settle-back's recoil. When a deferred move aborts mid-flight, the
 * sprite eases from wherever the slide reached back to its `from` cell over
 * this window. Short (a touch above the shove's 0.2 s out and back), so it
 * reads as a quick pull back and clears before a concurrent melee hit, but
 * long enough to read as motion rather than a teleport.
 */
const SETTLE_BACK_SECONDS = 0.22;

/**
 * The ranged tracer. The glyph flies a straight line from shooter to target
 * over a fixed time, whatever the distance, so a shot reads as fast and
 * stays well inside the attack cadence. PROJECTILE_SIZE shrinks it (gotcha
 * #108); PROJECTILE_BLOOM lifts it above a unit's default bloom (0.15), so it
 * glows like a bolt.
 */
const PROJECTILE_GLYPH = '*';
const PROJECTILE_SECONDS = 0.18;
// The chain's arc flies faster than a bow's bolt, so each zap arrives within
// its hop's delay (`hopDelaySeconds`, 0.1 s by default): zap, zap, zap.
const CHAIN_ARC_SECONDS = 0.08;
const PROJECTILE_BLOOM = 1.2;
/** Per-sprite size multiplier for the tracer (1 = full unit-glyph size).
 *  Shrinks the `*` so it reads as a bolt rather than a flying letter. */
const PROJECTILE_SIZE = 0.6;

/**
 * The explosion, every `explosion` burst's. The flash is a central `*` that
 * grows from FLASH_SIZE_FROM to FLASH_SIZE_TO while fading; the spark ring is
 * 8 `*`s that shoot outward by the blast's radius (`EXPLOSION_RING_SPREAD`
 * a cell, `burstPlacement.ts`) and fade. EXPLOSION_BLOOM
 * lifts the whole burst well above a unit's bloom, so it glows. Tuned by eye.
 */
const EXPLOSION_FLASH_GLYPH = '*';
const EXPLOSION_FLASH_SIZE_FROM = 0.8;
const EXPLOSION_FLASH_SIZE_TO = 3.0;
const EXPLOSION_FLASH_SECONDS = 0.35;
const EXPLOSION_SPARK_SIZE = 0.55;
const EXPLOSION_RING_SECONDS = 0.3;
/** A fall into deep water's splash: how far out and up its spray flies,
 *  and how fast. */
const WATER_SPRAY_SPREAD = 0.55;
const WATER_SPRAY_LIFT = 0.8;
const WATER_SPRAY_SECONDS = 0.35;
const EXPLOSION_BLOOM = 2.2;
/** The blink's puffs of motes on its two cells: how far out they reach, in
 *  world units, and how fast. */
const BLINK_PUFF_SPREAD = 0.6;
const BLINK_PUFF_SECONDS = 0.25;
/** A trail's marks: the afterimage's peak alpha, glow and life; the
 *  dust's drift, lift and life. A trail outlives its slide by a frame or two, so the last mark is
 *  dropped. Tuned by eye. */
const TRAIL_SLACK_SECONDS = 0.05;
const TRAIL_GHOST_ALPHA = 0.45;
const TRAIL_GHOST_BLOOM = 0.15;
const TRAIL_GHOST_SECONDS = 0.3;
const TRAIL_DUST_DRIFT = 0.3;
const TRAIL_DUST_LIFT = 0.15;
const TRAIL_DUST_SECONDS = 0.35;
/** How far the charge's sparks fly off its foe, in world units. */
const CHARGE_SPARK_SPREAD = 0.7;
/** 8 unit-ish directions (orthogonal + diagonal, diagonals normalized) so the
 *  spark ring expands evenly to the blast edge. */
const EXPLOSION_RING_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7071, 0.7071],
  [0.7071, -0.7071],
  [-0.7071, 0.7071],
  [-0.7071, -0.7071],
];

/**
 * The sparkle, a small mote burst on a unit, recolored by its caller
 * (`spawnSparkle`): the ability heal's twinkle and the status ticks' cues. A
 * few `*` motes on the burst lane rise, fan out gently and fade; smaller and
 * dimmer than an explosion (a pulse, not a boom). Tuned by eye.
 */
const SPARKLE_GLYPH = PROJECTILE_GLYPH; // already in the FontAtlas
const SPARKLE_SIZE = 0.4;
const SPARKLE_SPREAD = 0.45; // lateral fan, world units
const SPARKLE_RISE = 0.35; // upward drift from the anchor, world units (the "lift")
const SPARKLE_SECONDS = 0.45;
const SPARKLE_BLOOM = 1.6;
/** Camera-up nudge of the sparkle's anchor from the glyph's visual center
 *  (`unitVisualCenter`, then this through `aboveAnchor`). Apart from the
 *  number, which floats at the visual top: the sparkle hugs the unit's body,
 *  so in a crowd it reads as on this unit, not the one behind it. Below
 *  center, so the puff sits a touch low on the body; with SPARKLE_RISE (0.35)
 *  the cloud peaks around +0.175, clear of the floating number. Toward 0
 *  raises it. */
const SPARKLE_Y_OFFSET = -0.175;
/** Center mote + 4 orthogonal fan directions (XZ plane); every mote also
 *  rises by SPARKLE_RISE so the burst lifts off the unit. */
const SPARKLE_DIRS: ReadonlyArray<readonly [number, number]> = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

/**
 * The aura's ring: faint `.` motes shed along the aura's square boundary,
 * rising gently and fading. A whisper by design (small, half alpha, a bloom
 * under 1), legible when looked for and not competing with combat FX; the
 * density knobs (interval × motes) trade legibility against clutter with
 * several carriers. `.` is in glyphs.ts's static list. Tuned by eye.
 */
const AURA_RING_GLYPH = '.';
const AURA_RING_INTERVAL_SECONDS = 0.15;
/** Motes shed per carrier per interval. */
const AURA_RING_MOTES = 4;
/** The boundary sits at the affected cells' OUTER edge: radius + half a cell. */
const AURA_RING_EDGE = 0.5;
const AURA_RING_SIZE = 0.3;
/** Gentle upward drift over the mote's life (world units). */
const AURA_RING_RISE = 0.22;
/** Hug the ground: the sprite's anchor is the ground point itself, so a
 *  small positive world-Y float keeps the motes just off the floor. World-Y
 *  is right here: the ring is a floor decoration in world space, not an
 *  overlay stacked on the screen. */
const AURA_RING_Y_OFFSET = 0.15;
const AURA_RING_SECONDS = 0.6;
const AURA_RING_BLOOM = 0.8;
const AURA_RING_ALPHA = 0.5;

/**
 * The aura's pulse, the sonar ping: a square wavefront expands from the
 * carrier to the boundary every interval, brighter and more coherent than
 * the idle ring (the pulse says "this radiates", the ring says where the
 * edge is), but still under combat FX. The interval is long enough that the
 * ping punctuates rather than strobes. Tuned by eye.
 */
/** 4 per side × 4 sides = 16 motes per pulse per carrier. */
const AURA_PULSE_SAMPLES_PER_SIDE = 4;
const AURA_PULSE_INTERVAL_SECONDS = 0.9;
/** Fraction of the boundary offset the wave starts at — just off the carrier's
 *  body, so 16 spawning motes don't bloom-flash as a single clump. */
const AURA_PULSE_START_FRAC = 0.15;
const AURA_PULSE_SIZE = 0.32;
const AURA_PULSE_SECONDS = 1.8;
const AURA_PULSE_BLOOM = 1.1;
const AURA_PULSE_ALPHA = 0.7;

/** The `fill` mode's motes per shed interval, sampling the whole aura area
 *  instead of the boundary. Higher than AURA_RING_MOTES because the area
 *  (~(2r)² cells) dilutes density that the perimeter (~8r) concentrated. */
const AURA_FILL_MOTES = 8;
/** A board aura's motes: how often each carrier sends them, and a mote's
 *  flight, seconds. */
const BOARD_AURA_MOTE_INTERVAL_SECONDS = 1.2;
const BOARD_AURA_MOTE_SECONDS = 0.9;

/**
 * The catapult's shot. The boulder arcs CATAPULT_ARC_HEIGHT world units
 * above the straight line from caster to impact (its peak at the midpoint),
 * reading as a siege shot over a wall rather than a flat bolt. Every landing
 * kicks a gray dust dud: a small central puff and 4 short low-glow sparks in
 * the neutral stone color. Tuned by eye.
 */
const CATAPULT_ARC_HEIGHT = 2.0;
const CATAPULT_DUD_COLOR = COLORS.TERMINAL_STONE;
const CATAPULT_DUD_FLASH_SIZE_FROM = 0.5;
const CATAPULT_DUD_FLASH_SIZE_TO = 1.6;
const CATAPULT_DUD_SPARK_SIZE = 0.4;
const CATAPULT_DUD_SPREAD = 0.5;
const CATAPULT_DUD_SECONDS = 0.35;
const CATAPULT_DUD_BLOOM = 0.3;

/**
 * Half a unit glyph's quad height in world units (`uSpriteSize` 1 × the
 * default `instanceSize` 1). A base-anchored quad's center is one of these
 * above its ground anchor and its top two, always along camera-up through
 * `aboveAnchor`, never world-Y. A tile's visual center uses it
 * (`cellVisualCenter`); a unit's own lifts are ink-aware (the atlas's
 * `inkCenterLift`, `inkTopLift`), and the quad's top stands in when the unit
 * is gone.
 */
const GLYPH_HALF_HEIGHT = 0.5;

/**
 * The in-battle objective marker (an `X` billboard), render constants rather
 * than config:
 * - `_COLOR` — amber, so it reads as a waypoint apart from the player's green
 *   and the enemy's red; `_BLOOM` gives it a faint glow.
 * - the sizes — a rally tile's draws larger (a big X on the ground); an enemy
 *   mark rides smaller, just above the target glyph.
 * - `_TILE_LIFT` — the camera-up gap the rally X's ink stands above its
 *   cell's ground point (base-anchored, less the glyph's own `inkBottomLift`
 *   × size, so the gap is ink-true).
 * - `_ENEMY_LIFT` — the camera-up gap the enemy mark rides above the target
 *   glyph's ink top (`updateObjectiveMarker`).
 */
/** The world-space quad extent of a unit billboard for the click hit-test:
 *  uSpriteSize (1) × the default instanceSize (1). A 1×1 unit draws at the
 *  default size; `destructibleBillboards` scales it by the footprint. */
const UNIT_PICK_SIZE = 1;

const OBJECTIVE_MARKER_GLYPH = 'X'; // in glyphs.ts's static list
/** The focus marker's glyph (engage's is 'X'), so the player reads which mode
 *  a steered objective is; in glyphs.ts's static list. Hold and Stop carry
 *  no target (Stop reverts to `atWill`), so no marker. */
const OBJECTIVE_MARKER_FOCUS_GLYPH = '!';
const OBJECTIVE_MARKER_COLOR = COLORS.TERMINAL_AMBER;
const OBJECTIVE_MARKER_BLOOM = 0.6;
const OBJECTIVE_MARKER_TILE_SIZE = 1.6;
const OBJECTIVE_MARKER_ENEMY_SIZE = 0.5;
const OBJECTIVE_MARKER_TILE_LIFT = 0.1;
/** The camera-up gap between the target glyph's visible ink top and the
 *  enemy mark's own ink (both ends ink-true: the target's top by
 *  `inkTopLift`, the mark's bottom by `inkBottomLift`). */
const OBJECTIVE_MARKER_ENEMY_LIFT = 0.2;

/**
 * Grid → world coordinates (XZ only). Cells are 1×1; the grid is centered
 * on the world origin. `cell.y` (grid axis 2) maps to world `-z`, so grid
 * (0, 0) is the near-left cell from the camera, as core/types.ts has it.
 * The X and Z half-extents come from `gridW` and `gridH` apart, so a
 * rectangular arena stays centered on the origin.
 *
 * Y is 0, the flat ground plane; a caller with the tile heights sets it
 * (BattleRenderer's `tileGroundPos`, the board explorer's poses).
 */
export function gridToWorld(cell: GridCoord, gridW: number, gridH: number): THREE.Vector3 {
  const halfX = gridW / 2;
  const halfZ = gridH / 2;
  return new THREE.Vector3(cell.x + 0.5 - halfX, 0, halfZ - cell.y - 0.5);
}
