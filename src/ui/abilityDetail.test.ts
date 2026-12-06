import { describe, it, expect } from 'vitest';
import { RNG } from '../core/RNG';
import { rollUnit } from '../sim/archetypes';
import { abilityCadence, abilityDetailParts, abilityDetailPartsForDef } from './abilityDetail';
import { ABILITY_DEFS, damageOpOf } from '../config/abilities';
import { parseAbilityDef } from '../sim/effects/schema';
import { critChanceFor } from '../sim/stats';
import type { Archetype, UnitStats } from '../sim/Unit';
import { UNIT_DEFS } from '../config/units';
import abilitiesJson from '../../config/abilities.json';
import statsJson from '../../config/stats.json';

/**
 * The afflicters', the summoner's and the chain caster's abilities have ops
 * besides heal and damage, and a builder that read only those two would leave
 * their UnitCard ability-detail row blank. These pin a NON-blank,
 * op-appropriate readout for every op kind. They
 * read the shipped `config/abilities.json` (the wording is config-derived), and
 * assert STRUCTURE (labels, op routing, riders) rather than balance arithmetic —
 * damage magnitudes are matched as `/\d+ dmg/`, never a hand-computed number.
 */
function partsFor(archetype: Archetype, id: string): string[] {
  const u = rollUnit(archetype, new RNG(1));
  return abilityDetailParts(id, u.stats);
}

describe('abilityDetailParts (every op kind renders a non-blank detail)', () => {
  it('a summoner shows what it raises, not a "dash" (raise_dead is self-anchored)', () => {
    const text = partsFor('shaman', 'raise_dead').join(' · ');
    expect(text).toContain('summons ghoul');
    expect(text).not.toContain('dash'); // the old self-target branch mislabelled it
  });

  it('a pure afflicter shows the status it applies (hex / wail)', () => {
    expect(partsFor('warlock', 'hex').join(' · ')).toContain('applies confusion');
    expect(partsFor('banshee', 'wail').join(' · ')).toContain('applies panic');
  });

  it('a chain caster surfaces the nested bolt damage + jump count (chain_lightning)', () => {
    const text = partsFor('stormcaller', 'chain_lightning').join(' · ');
    expect(text).toMatch(/\d+ dmg/); // damage is nested in the chain's inner ops
    expect(text).toContain('chains 3');
  });

  it('a damage afflicter surfaces its status rider on top of the hit (cleaver / vial)', () => {
    const cleaver = partsFor('reaver', 'cleaver').join(' · ');
    expect(cleaver).toMatch(/\d+ dmg/);
    expect(cleaver).toContain('+bleed');
    expect(partsFor('corrupter', 'vial').join(' · ')).toContain('+poison');
  });

  it("a push rides on its hit as its sense and cells (the adventurer's snag), and a pure one leads", () => {
    const snag = partsFor('adventurer', 'snag').join(' · ');
    expect(snag).toMatch(/\d+ dmg/);
    expect(snag).toContain('reach 2–3');
    expect(snag).toContain('+pull 2');
    const knockback = abilityDetailPartsForDef(
      parseAbilityDef({
        id: 'test_knockback', name: 'Test', description: 'A test.', cooldownSeconds: 5, rangeCells: 4,
        target: { kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects: ['hostiles', 'neutrals'] },
        timeline: [{ phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 'fill' }],
        orphanPolicy: 'ground-target', priority: 10,
        effects: [{ phase: 'impact', op: { kind: 'push', cells: 2, direction: 'away' } }],
      }),
      rollUnit('mercenary', new RNG(1)).stats,
    );
    expect(knockback).toEqual(['knockback 2', 'reach 4']);
  });

  it('preserves the existing heal / damage / dash readouts', () => {
    expect(partsFor('healer', 'heal_ally').join(' · ')).toContain('heal');
    expect(partsFor('mercenary', 'sword').join(' · ')).toMatch(/\d+ dmg/);
    expect(partsFor('rogue', 'dash').join(' · ')).toContain('dash');
  });

  it('a charge shows its bonus for each cell run beside its standing hit', () => {
    const raw = (abilitiesJson as Record<string, { effects: { op: { kind: string; mightPerCell?: number } }[] }>).charge!;
    const perCell = raw.effects.find((e) => e.op.kind === 'damage')!.op.mightPerCell;
    expect(perCell).toBeDefined();
    expect(partsFor('cavalier' as Archetype, 'charge')).toContain(`+${perCell} dmg a cell run`);
    expect(partsFor('cavalier' as Archetype, 'sabre').join(' · ')).not.toContain('a cell run');
  });

  it('a blink reads as a blink at its range, never a dash', () => {
    const raw = (abilitiesJson as Record<string, { rangeCells: number }>).blink!;
    expect(partsFor('ninja' as Archetype, 'blink')).toEqual([`blink ${raw.rangeCells}`]);
  });

  it('crit derives from the UNIT (luck folds in, the damage-number convention), and no hit chance shows', () => {
    // Expectations run THROUGH the same sim helper the readout uses
    // (balance-proof: no hand-computed arithmetic; the cap inherited).
    const op = damageOpOf('sword')!;
    expect(op.critable).toBe(true); // pin the shipped profile the test rides on
    const base = rollUnit('mercenary', new RNG(1)).stats;
    const lucky = { ...base, luck: base.luck + 3 };
    for (const stats of [base, lucky]) {
      const text = abilityDetailParts('sword', stats).join(' · ');
      expect(text).toContain(`${Math.round(critChanceFor(op.critBase, stats.luck) * 100)}% crit`);
      expect(text).not.toContain('hit');
    }
  });

  it('a board ability reads as the whole board, with no reach in cells', () => {
    const def = (op: unknown) =>
      parseAbilityDef({
        id: 'test_board', name: 'Test', description: 'A test.', cooldownSeconds: 5, rangeCells: 0,
        target: { kind: 'board', affects: ['hostiles', 'neutrals', 'allies', 'self'] },
        timeline: [{ phase: 'impact', seconds: 0 }, { phase: 'recovery', seconds: 'fill' }],
        orphanPolicy: 'commit-at-cast', priority: 10,
        effects: [{ phase: 'impact', op }],
      });
    const stats = rollUnit('mercenary', new RNG(1)).stats;
    for (const op of [
      { kind: 'heal', scaling: 'none', might: 6 },
      { kind: 'damage', scaling: 'none', might: 6, critBase: 0, critable: false, evadable: false, bypassDefense: false },
      { kind: 'applyStatus', statusId: 'stunned' },
    ]) {
      const text = abilityDetailPartsForDef(def(op), stats).join(' · ');
      expect(text, op.kind).toContain('whole board');
      expect(text, op.kind).not.toContain('reach');
    }
    expect(abilityDetailPartsForDef(def({ kind: 'heal', scaling: 'none', might: 6 }), stats)).toEqual(['6 heal', 'whole board']);
  });

  it('no archetype ability renders a blank detail', () => {
    const cases: [Archetype, string][] = [
      ['reaver', 'cleaver'],
      ['corrupter', 'vial'],
      ['ice_mage', 'ice_storm'],
      ['warlock', 'hex'],
      ['luminant', 'light_ray'],
      ['banshee', 'wail'],
      ['stormcaller', 'chain_lightning'],
      ['shaman', 'raise_dead'],
      ['shaman', 'mending_rite'],
    ];
    for (const [archetype, id] of cases) {
      expect(partsFor(archetype, id).length, `${id} detail must not be blank`).toBeGreaterThan(0);
    }
  });

  it('the four unwielded weapons render non-blank, op-appropriate details', () => {
    expect(partsFor('mercenary', 'halberd').join(' · ')).toMatch(/\d+ dmg/);
    expect(partsFor('mercenary', 'cane').join(' · ')).toMatch(/\d+ dmg/);
    expect(partsFor('archer', 'pistol').join(' · ')).toMatch(/\d+ dmg/);
    const molotov = partsFor('corrupter', 'molotov').join(' · ');
    expect(molotov).toMatch(/\d+ dmg/);
    expect(molotov).toContain('+burn'); // the damage-afflicter rider
  });
});

describe('abilityDetailPartsForDef (the aura branch)', () => {
  // Every shipped aura is a pure one on `self` (`inspire`, `drive`, `verdure`), and no shipped
  // weapon radiates one, so these author synthetic parsed defs via the
  // def-taking core (the reason it was split out).
  const stats = rollUnit('mercenary', new RNG(1)).stats;

  const PURE_AURA = parseAbilityDef({
    id: 'test_aura', name: 'Test Aura', cooldownSeconds: 1, rangeCells: 0,
    target: { kind: 'self' },
    timeline: [{ phase: 'recovery', seconds: 'fill' }],
    orphanPolicy: 'commit-at-cast', priority: 0, effects: [],
    aura: { radius: 3, statusId: 'emboldened', affects: ['allies', 'self'] },
  });

  it('a pure aura reads as its radiated status + the AURA radius, never "dash"', () => {
    const text = abilityDetailPartsForDef(PURE_AURA, stats).join(' · ');
    expect(text).toContain('aura emboldened');
    expect(text).toContain('reach 3'); // aura.radius, NOT the def's inert rangeCells (0)
    expect(text).not.toContain('dash'); // a self-target with no ops would reach the dash branch
  });

  it('a pure aura over the board reads as the whole board, not as a reach', () => {
    const everywhere = parseAbilityDef({ ...PURE_AURA, aura: { ...PURE_AURA.aura!, radius: 'board' } });
    expect(abilityDetailPartsForDef(everywhere, stats)).toEqual(['aura emboldened', 'whole board']);
  });

  it('a weapon that also radiates keeps its profile and gains the aura rider', () => {
    const radiantSword = parseAbilityDef({
      ...ABILITY_DEFS.sword!,
      aura: { radius: 2, statusId: 'emboldened', affects: ['allies', 'self'] },
    });
    const text = abilityDetailPartsForDef(radiantSword, stats).join(' · ');
    expect(text).toMatch(/\d+ dmg/);
    expect(text).toContain('+aura emboldened');
  });

  it('the def-taking core matches the id path on a shipped def (no drift)', () => {
    expect(abilityDetailPartsForDef(ABILITY_DEFS.sword!, stats)).toEqual(
      abilityDetailParts('sword', stats),
    );
  });
});

describe('abilityDetailPartsForDef (the lifesteal rider)', () => {
  const stats = rollUnit('mercenary', new RNG(1)).stats;
  const draining = (fraction: number) => {
    const sword = ABILITY_DEFS.sword!;
    return parseAbilityDef({
      ...sword, id: 'test_drain',
      effects: [...sword.effects, { phase: sword.effects[0]!.phase, op: { kind: 'lifesteal', fraction } }],
    });
  };

  it('rides on its hit as the percent it gives back, and changes nothing else of the line', () => {
    const plain = abilityDetailPartsForDef(ABILITY_DEFS.sword!, stats);
    expect(abilityDetailPartsForDef(draining(1), stats)).toEqual([...plain, '+drain 100%']);
    expect(abilityDetailPartsForDef(draining(0.35), stats)).toEqual([...plain, '+drain 35%']);
  });
});

describe('abilityDetailPartsForDef (the dodge branch)', () => {
  const stats = rollUnit('mercenary', new RNG(1)).stats;
  const dodge = (dodges: number, strikes: number) =>
    parseAbilityDef({
      id: 'test_dodge', name: 'Test Dodge', cooldownSeconds: 1, rangeCells: 0,
      target: { kind: 'self' },
      timeline: [{ phase: 'recovery', seconds: 'fill' }],
      orphanPolicy: 'commit-at-cast', priority: 0, effects: [],
      dodge: { dodges, strikes },
    });

  it('a dodge reads as its share and nothing else, never "dash"', () => {
    expect(abilityDetailPartsForDef(dodge(1, 3), stats)).toEqual(['dodges 1 in 3']);
    expect(abilityDetailPartsForDef(dodge(2, 5), stats)).toEqual(['dodges 2 in 5']);
  });
});

describe("the card's cadence column", () => {
  // The expectation is worked from the raw config: `max(1, round(cooldown ×
  // max(speedMinCdScale, 1 − speed × speedCdPerStat) × ticks))` ticks for a
  // speed-scaled ability, the flat cooldown for one marked `speedScaled:
  // false`, and nothing for an ability with no ops.
  type RawDef = { cooldownSeconds: number; speedScaled?: boolean; effects: unknown[] };
  const RAW = abilitiesJson as unknown as Record<string, RawDef>;
  const TICKS = 20;

  function worked(raw: RawDef, speed: number): string {
    if (raw.effects.length === 0) return '';
    if (raw.speedScaled === false) return `${raw.cooldownSeconds.toFixed(2)}s`;
    const scale = Math.max(statsJson.speedMinCdScale, 1 - speed * statsJson.speedCdPerStat);
    return `${(Math.max(1, Math.round(raw.cooldownSeconds * scale * TICKS)) / TICKS).toFixed(2)}s`;
  }

  it('is the seconds between casts on every shipped ability with ops, and blank on one with none', () => {
    const blank: string[] = [];
    const flat: string[] = [];
    for (const [id, raw] of Object.entries(RAW)) {
      if (raw.speedScaled === false) flat.push(id);
      if (raw.effects.length === 0) blank.push(id);
      for (const speed of [0, 4, 11]) {
        expect(abilityCadence(ABILITY_DEFS[id]!, speed), `${id} at speed ${speed}`).toBe(worked(raw, speed));
      }
    }
    // Both arms exist, or the pass says nothing about them.
    expect(blank).toContain('inspire');
    expect(flat).toContain('dash');
    expect(worked(RAW.sword!, 0)).not.toBe(worked(RAW.sword!, 11));
  });
});

describe("the card's damage and heal number is the one the sim uses", () => {
  // The expectation comes from the raw config, not from the sim's helpers the
  // card calls: an op's `might` plus the caster stat its `scaling` names. The
  // card shows a heal first, then a damage op, then a chain's inner damage.
  type RawOp = { kind: string; might?: number; scaling?: string; ops?: RawOp[] };
  const RAW = abilitiesJson as unknown as Record<string, { effects: { op: RawOp }[] }>;

  function expectedPart(id: string, stats: UnitStats): string | null {
    const value = (op: RawOp): number =>
      op.might! + (op.scaling === 'none' ? 0 : stats[op.scaling as 'strength' | 'ranged' | 'magic']);
    const ops = RAW[id]!.effects.map((e) => e.op);
    const heal = ops.find((o) => o.kind === 'heal');
    if (heal) return `${value(heal)} heal`;
    const damage =
      ops.find((o) => o.kind === 'damage') ?? ops.find((o) => o.kind === 'chain')?.ops?.find((o) => o.kind === 'damage');
    return damage ? `${value(damage)} dmg` : null;
  }

  it('on every unit, with strength, ranged and magic all different', () => {
    const wrong: string[] = [];
    let checked = 0;
    for (const [archetype, def] of Object.entries(UNIT_DEFS)) {
      // Distinct, so a wrong stat cannot hide behind an equal or a zero one.
      const stats: UnitStats = { ...rollUnit(archetype as Archetype, new RNG(1)).stats, strength: 3, ranged: 5, magic: 7 };
      for (const id of def.abilities) {
        const expected = expectedPart(id, stats);
        if (expected === null) continue;
        checked++;
        const shown = abilityDetailParts(id, stats).find((p) => / (dmg|heal)$/.test(p));
        if (shown !== expected) wrong.push(`${archetype} ${id}: shows ${shown}, the sim uses ${expected}`);
      }
    }
    expect(checked).toBeGreaterThan(0);
    expect(wrong).toEqual([]);
  });
});

describe("the card's reach is the band the sim fires in", () => {
  // The expectation comes from the raw config, not the parsed def the card
  // reads: `rangeCells` and, where the ability has one, its floor
  // `minRangeCells`. The sim fires at a cell at least the floor and at most
  // the reach away (`firingBandCell`), so a floored ability reads "reach
  // min–max" and the rest "reach max". A leap that strikes (a `self` def
  // with a `move` in `advance` mode beside its damage, the pounce) lands a
  // cell short of its foe and strikes from there, so its max is a cell past
  // its leap. A pure aura's reach is its radius and a dodge has none (both
  // pinned above), so a passive is left out here.
  type RawDef = {
    rangeCells: number;
    minRangeCells?: number;
    target: { kind: string };
    effects: { op: { kind: string; mode?: string } }[];
    aura?: unknown;
  };
  const RAW = abilitiesJson as unknown as Record<string, RawDef>;
  const stats = rollUnit('mercenary', new RNG(1)).stats;

  it('on every shipped ability with a reach, the floor where it has one', () => {
    const wrong: string[] = [];
    let floored = 0;
    for (const [id, raw] of Object.entries(RAW)) {
      if (raw.effects.length === 0) continue; // a passive
      const shown = abilityDetailParts(id, stats).find((p) => p.startsWith('reach '));
      if (shown === undefined) continue; // the dash shows its leap, no reach
      const min = raw.minRangeCells ?? 0;
      const leaps = raw.target.kind === 'self' && raw.effects.some((e) => e.op.kind === 'move' && e.op.mode === 'advance');
      const max = leaps ? raw.rangeCells + 1 : raw.rangeCells;
      const expected = min > 0 ? `reach ${min}–${max}` : `reach ${max}`;
      if (min > 0) floored++;
      if (shown !== expected) wrong.push(`${id}: shows ${shown}, the sim fires at ${expected}`);
    }
    // Seventeen shipped abilities have a floor (the bow, the catapult's four,
    // the casters', the warlock's jinx and the ice mage's icicle among them,
    // the adventurer's snag, the grenadier's grenade, the puma's pounce, the
    // cavalier's charge, the officer's sidearm); none checked would make the
    // pass vacuous.
    expect(floored).toBe(17);
    expect(wrong).toEqual([]);
  });

  it('the control: the same def without its floor reads the bare reach', () => {
    const bow = ABILITY_DEFS.bow!;
    expect(abilityDetailPartsForDef(bow, stats)).toContain(`reach ${bow.minRangeCells}–${bow.rangeCells}`);
    const unfloored = parseAbilityDef({ ...bow, minRangeCells: 0 });
    expect(abilityDetailPartsForDef(unfloored, stats)).toContain(`reach ${bow.rangeCells}`);
    expect(abilityDetailPartsForDef(unfloored, stats).join(' · ')).not.toContain('–');
  });
});
