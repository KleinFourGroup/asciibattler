import { describe, it, expect } from 'vitest';
import { RNG } from '../core/RNG';
import { rollUnit } from '../sim/archetypes';
import { promotionDeltaParts } from './promotionDelta';
import { abilityDef, damageOpOf } from '../config/abilities';
import {
  attackCooldownTicksFor,
  critChanceFor,
  deriveStats,
} from '../sim/stats';
import { ticksToSeconds } from '../config';
import type { UnitStats } from '../sim/Unit';
import { t } from '../i18n/ui';

/**
 * The promotion derived-delta lines. Balance-proof by construction:
 * every expected number runs THROUGH the same sim helpers the builder uses
 * (deriveStats / critChanceFor / attackCooldownTicksFor), so
 * config re-tunes can't strand a hand-computed literal. Structure (labels,
 * only-if-changed, the → arrow) is what's pinned.
 */

const base = rollUnit('mercenary', new RNG(1)).stats;
const bump = (over: Partial<UnitStats>): UnitStats => ({ ...base, ...over });

describe('promotionDeltaParts (derived deltas, only-if-changed)', () => {
  it('identical stats produce no lines', () => {
    expect(promotionDeltaParts(base, base, 'mercenary')).toEqual([]);
  });

  it('a power-only gain produces no lines (POW is raw — the +N chip already covers it)', () => {
    const grown = bump({ power: base.power + 2 });
    expect(promotionDeltaParts(base, grown, 'mercenary')).toEqual([]);
  });

  it('a constitution gain shows the Max HP delta (via deriveStats)', () => {
    const grown = bump({ constitution: base.constitution + 3 });
    const lines = promotionDeltaParts(base, grown, 'mercenary');
    // The row labels come from the table (t()), never restated here.
    expect(lines).toContain(
      `${t('promotion.delta.maxHp')} ${deriveStats(base, 0).maxHp} → ${deriveStats(grown, 0).maxHp}`,
    );
  });

  it('a mobility gain shows the Move cadence delta in seconds', () => {
    const grown = bump({ mobility: base.mobility + 2 });
    const lines = promotionDeltaParts(base, grown, 'mercenary');
    const cad = (s: UnitStats) =>
      ticksToSeconds(deriveStats(s, 0).moveCooldownTicks).toFixed(2);
    expect(lines).toContain(`${t('promotion.delta.moveCadence')} ${cad(base)}s → ${cad(grown)}s`);
  });

  it('a strength gain shows the per-ability damage delta under the ability name', () => {
    const grown = bump({ strength: base.strength + 2 });
    const lines = promotionDeltaParts(base, grown, 'mercenary');
    const sword = lines.find((l) => l.startsWith(`${abilityDef('sword').name}:`));
    expect(sword).toBeDefined();
    const might = damageOpOf('sword')!.might;
    expect(sword).toContain(`${might + base.strength} dmg → ${might + grown.strength} dmg`);
  });

  it('a luck gain shows the crit delta through the real sim curve', () => {
    const op = damageOpOf('sword')!;
    expect(op.critable).toBe(true); // pin the shipped profile the test rides on
    const grown = bump({ luck: base.luck + 3 });
    const line = promotionDeltaParts(base, grown, 'mercenary').find((l) =>
      l.startsWith(`${abilityDef('sword').name}:`),
    )!;
    const crit = (s: UnitStats) => Math.round(critChanceFor(op.critBase, s.luck) * 100);
    expect(line).toContain(`${crit(base)}% crit → ${crit(grown)}% crit`);
  });

  it('a speed gain shows the ability cadence delta (speed-scaled cooldown)', () => {
    const grown = bump({ speed: base.speed + 3 });
    const def = abilityDef('sword');
    const cad = (s: UnitStats) =>
      ticksToSeconds(attackCooldownTicksFor(def.cooldownSeconds, s.speed)).toFixed(2);
    // Guard the premise: +3 speed must actually move the tick count at current
    // config; if a re-tune makes it sub-tick this test's subject vanishes.
    expect(cad(base)).not.toBe(cad(grown));
    const line = promotionDeltaParts(base, grown, 'mercenary').find((l) =>
      l.startsWith(`${def.name}:`),
    )!;
    expect(line).toContain(`cadence ${cad(base)}s → ${cad(grown)}s`);
  });

  it("a speed gain moves an officer's sidearm and says nothing of Inspire, which never casts", () => {
    const officer = rollUnit('officer', new RNG(1)).stats;
    const lines = promotionDeltaParts(officer, { ...officer, speed: officer.speed + 3 }, 'officer');
    expect(lines.find((l) => l.startsWith(`${abilityDef('sidearm').name}:`))).toContain('cadence ');
    expect(lines.filter((l) => l.startsWith(`${abilityDef('inspire').name}:`))).toEqual([]);
  });

  it("a flat cooldown is not a speed gain's line (the rogue's dash)", () => {
    expect(abilityDef('dash').speedScaled).toBe(false); // the premise
    const rogue = rollUnit('rogue', new RNG(1)).stats;
    const lines = promotionDeltaParts(rogue, { ...rogue, speed: rogue.speed + 5 }, 'rogue');
    expect(lines.length).toBeGreaterThan(0);
    expect(lines.filter((l) => l.startsWith(`${abilityDef('dash').name}:`))).toEqual([]);
  });

  it('stat-independent parts (rng) never emit a delta row', () => {
    const grown = bump({
      constitution: base.constitution + 3,
      strength: base.strength + 3,
      luck: base.luck + 3,
      speed: base.speed + 3,
      mobility: base.mobility + 3,
    });
    for (const line of promotionDeltaParts(base, grown, 'mercenary')) {
      expect(line).not.toContain('rng');
    }
  });

  it('a magic gain shows the heal delta for a healer (op routing rides abilityDetailParts)', () => {
    const healerBase = rollUnit('healer', new RNG(1)).stats;
    const grown = { ...healerBase, magic: healerBase.magic + 2 };
    const lines = promotionDeltaParts(healerBase, grown, 'healer');
    const heal = lines.find((l) => l.startsWith(`${abilityDef('heal_ally').name}:`));
    expect(heal).toBeDefined();
    expect(heal).toMatch(/\d+ heal → \d+ heal/);
  });
});
