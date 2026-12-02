import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { ABILITY_DEFS, abilityDef, damageOpOf, healOpOf } from './abilities';
import { STATUS_DEFS } from './statuses';
import { STATS } from './stats';

/**
 * The ability-definition catalog loader + the catalog-level structural pins.
 *
 * Loader contract: the shipped `config/abilities.json` parses, every entry is
 * keyed by its own id, and the accessor throws loudly on an unknown id.
 *
 * Structural pins, on the `AbilityDef` shape: WHICH verbs are evadable (the
 * strikes a dodge may stop), WHICH can crit, that the heal
 * carries no combat profile, and the weapons' ids (below). They pin
 * STRUCTURE — not the by-feel might/critBase
 * VALUES (tuned in the editor and, per BALANCE.md, deliberately not
 * pinned). The numeric formulas are mechanic-pinned with
 * explicit literals in `src/sim/stats.test.ts`.
 */

// Single-target damage verbs: evadable + can crit. The
// four melee weapons (sword/club/katana/whip, split from the old `melee_strike`),
// the `bow` (renamed `ranged_shot`), and the rogue's `gambit_strike`.
const BASIC_STRIKES = ['sword', 'club', 'katana', 'whip', 'bow', 'gambit_strike'];
// Damage verbs that are unmissable (dodged positionally or not at all): the AoE
// blast + the artillery shot. Critable is not tied to this list — evadable
// stays the per-identity choice (the unmissable-magic scope guard); crit is
// universal (the flip below).
const UNMISSABLE_ATTACKS = ['magic_bolt', 'catapult_shot'];
// The heal verb: a heal op, no combat profile.
const HEAL_ABILITIES = ['heal_ally'];

describe('abilities loader', () => {
  it('parses the shipped config without throwing', () => {
    expect(ABILITY_DEFS).toBeTypeOf('object');
  });

  it('keys every entry by its own id (the loader invariant)', () => {
    for (const [key, def] of Object.entries(ABILITY_DEFS)) {
      expect(def.id).toBe(key);
    }
  });

  it('throws on an unknown ability id', () => {
    expect(() => abilityDef('nonexistent')).toThrow(/no definition/);
  });

  it('every ability declares a positive cooldown', () => {
    for (const id of Object.keys(ABILITY_DEFS)) {
      expect(abilityDef(id).cooldownSeconds, `${id}.cooldownSeconds`).toBeGreaterThan(0);
    }
  });
});

describe('abilities catalog — combat profile + verb shapes', () => {
  it('the migrated melee verbs resolve as enemyInRange damage defs', () => {
    for (const id of ['sword', 'club', 'katana', 'whip']) {
      expect(abilityDef(id).target.kind).toBe('enemyInRange');
      expect(damageOpOf(id), `${id} has a damage op`).toBeDefined();
    }
  });

  it('every damage verb declares the full combat profile in range', () => {
    for (const id of [...BASIC_STRIKES, ...UNMISSABLE_ATTACKS]) {
      const op = damageOpOf(id);
      expect(op, `${id} has a damage op`).toBeDefined();
      expect(op!.might, `${id}.might`).toBeGreaterThanOrEqual(0);
      expect(op!.critBase, `${id}.critBase ≥ 0`).toBeGreaterThanOrEqual(0);
      expect(op!.critBase, `${id}.critBase ≤ 1`).toBeLessThanOrEqual(1);
      expect(typeof op!.evadable, `${id}.evadable`).toBe('boolean');
      expect(typeof op!.critable, `${id}.critable`).toBe('boolean');
    }
  });

  it('the heal verb carries a heal op + no damage profile', () => {
    for (const id of HEAL_ABILITIES) {
      expect(abilityDef(id).target.kind).toBe('lowestHpAlly');
      expect(healOpOf(id), `${id} has a heal op`).toBeDefined();
      // A heal never rolls a crit: it has no damage op at all (so no
      // critBase/evadable/critable to accidentally grow).
      expect(damageOpOf(id), `${id} has no damage op`).toBeUndefined();
    }
  });

  it('evadable gate = the single-target strikes (in data)', () => {
    for (const id of BASIC_STRIKES) expect(damageOpOf(id)!.evadable, id).toBe(true);
    // The AoE blast / artillery shot are unmissable (dodged positionally or not at all).
    for (const id of UNMISSABLE_ATTACKS) expect(damageOpOf(id)!.evadable, id).toBe(false);
  });

  it('every damage op in the raw file is evadable but eight: the blasts, the bolts and the lobbed shots', () => {
    // A new damage op is evadable or joins this list, by choice.
    type RawOp = { kind: string; evadable?: boolean; ops?: RawOp[] };
    const raw = JSON.parse(readFileSync('config/abilities.json', 'utf8')) as Record<string, { effects: { op: RawOp }[] }>;
    const damageOps = Object.entries(raw).flatMap(([id, def]) =>
      def.effects
        .flatMap((e) => [e.op, ...(e.op.ops ?? [])])
        .filter((op) => op.kind === 'damage')
        .map((op) => ({ id, evadable: op.evadable })),
    );
    expect(damageOps.filter((o) => o.evadable !== true).map((o) => o.id).sort()).toEqual([
      'catapult_shot', 'chain_lightning', 'grenade', 'ice_storm', 'magic_bolt', 'molotov', 'repulse', 'vial',
    ]);
    expect(damageOps.filter((o) => o.evadable === true)).toHaveLength(29);
  });

  it('critable is UNIVERSAL on ability damage ops (luck speaks everywhere)', () => {
    // The flip: every damage op in the catalog — top-level AND chain-inner —
    // can crit, waking luck for the caster archetypes whose kits were inert
    // (mage / catapult / corrupter / ice_mage / stormcaller). Periodic status
    // TICKS stay non-critable by design (shape-lock res. 1 — pinned in
    // statuses.test.ts, not here).
    for (const [id, def] of Object.entries(ABILITY_DEFS)) {
      for (const e of def.effects) {
        if (e.op.kind === 'damage') {
          expect(e.op.critable, `${id} damage op`).toBe(true);
        }
        if (e.op.kind === 'chain') {
          for (const inner of e.op.ops) {
            if (inner.kind === 'damage') {
              expect(inner.critable, `${id} chain-inner damage op`).toBe(true);
            }
          }
        }
      }
    }
  });

  it('the basic-strike ids are registered, and melee_strike and ranged_shot are not', () => {
    const ids = Object.keys(ABILITY_DEFS);
    expect(ids).not.toContain('melee_strike');
    expect(ids).not.toContain('ranged_shot');
    for (const id of BASIC_STRIKES) expect(ids, `${id} registered`).toContain(id);
  });
});

// The status-on-hit afflicter roster (the demo consumers). Structural pins
// (not balance): each authors an `applyStatus` op for its status on the `impact`
// phase (the gate requires it to share the damage op's phase); the single-target
// afflicters gate on a LANDED hit (evadable damage), the AoE appliers are
// unmissable (the area catches you), and the pure-control casters carry no damage
// op at all. Reads the shipped config — structural, like the strike pins above.
const AFFLICTERS = {
  cleaver: { status: 'bleed', target: 'enemyInRange', damage: 'evadable' },
  vial: { status: 'poison', target: 'aoe', damage: 'unmissable' },
  ice_storm: { status: 'frozen', target: 'aoe', damage: 'unmissable' },
  hex: { status: 'confusion', target: 'aoe', damage: 'none' },
  light_ray: { status: 'blind', target: 'enemyInRange', damage: 'evadable' },
  wail: { status: 'panic', target: 'aoe', damage: 'none' },
} as const;

describe('status-on-hit afflicters', () => {
  it('each afflicter applies its status on the impact phase', () => {
    for (const [id, spec] of Object.entries(AFFLICTERS)) {
      const def = abilityDef(id);
      expect(def.target.kind, `${id} target`).toBe(spec.target);
      const statusEntries = def.effects.filter((e) => e.op.kind === 'applyStatus');
      expect(statusEntries.length, `${id} has an applyStatus op`).toBeGreaterThan(0);
      for (const e of statusEntries) {
        expect(e.phase, `${id} applyStatus fires on impact`).toBe('impact');
        if (e.op.kind === 'applyStatus') {
          expect(e.op.statusId, `${id} status ref`).toBe(spec.status);
        }
      }
    }
  });

  it('damage gating matches targeting: single-target evadable, AoE unmissable, pure control none', () => {
    for (const [id, spec] of Object.entries(AFFLICTERS)) {
      const dmg = damageOpOf(id);
      if (spec.damage === 'none') {
        expect(dmg, `${id} is a pure applier (no damage op)`).toBeUndefined();
      } else {
        expect(dmg, `${id} has a damage op`).toBeDefined();
        expect(dmg!.evadable, `${id} evadable`).toBe(spec.damage === 'evadable');
      }
    }
  });

  it('the single-target afflicters author damage BEFORE applyStatus (the miss-gate ordering)', () => {
    for (const id of ['cleaver', 'light_ray']) {
      const effects = abilityDef(id).effects;
      const dmgIdx = effects.findIndex((e) => e.op.kind === 'damage');
      const statusIdx = effects.findIndex((e) => e.op.kind === 'applyStatus');
      expect(dmgIdx, `${id} has a damage op`).toBeGreaterThanOrEqual(0);
      expect(statusIdx, `${id} applyStatus after damage`).toBeGreaterThan(dmgIdx);
    }
  });

  // An area lock (an AoE laying a status with a `behavior`: stunned, frozen,
  // panic, confusion) never recasts before its status lapses, so a recast
  // can't refresh the status and chain it on whoever stands in the area.
  // Speed shrinks the cooldown and not the duration, so a speed-scaled lock is
  // held to its cooldown at the speed floor, the fastest any caster recharges
  // it, and a flat one to its cooldown.
  it("an area lock never outlasts its fastest recast: the longest duration is shorter than the cooldown at the speed floor", () => {
    const locks = Object.values(ABILITY_DEFS).filter(
      (def) =>
        def.target.kind === 'aoe' &&
        def.effects.some((e) => e.op.kind === 'applyStatus' && STATUS_DEFS[e.op.statusId]?.behavior !== undefined),
    );
    expect(locks.map((d) => d.id).sort()).toEqual(['grenade', 'hex', 'ice_storm', 'wail']);
    for (const def of locks) {
      const fastest = def.speedScaled ? def.cooldownSeconds * STATS.speedMinCdScale : def.cooldownSeconds;
      for (const e of def.effects) {
        if (e.op.kind !== 'applyStatus') continue;
        const d = e.op.durationSeconds ?? STATUS_DEFS[e.op.statusId]!.durationSeconds;
        const longest = typeof d === 'number' ? d : d?.max;
        expect(longest, `${def.id}: its ${e.op.statusId} has a ceiling`).toBeDefined();
        expect(longest!, `${def.id}: the longest ${e.op.statusId} is shorter than its fastest recast`).toBeLessThan(
          fastest,
        );
      }
    }
  });
});

// The stat-identity weapons. Structural identity pins only (never the
// by-feel might/cooldown VALUES, which are design numbers); each
// weapon's IDENTITY is expressed as a RELATION to its
// reference def, derived from live config, so a design-round retune that keeps
// the identity keeps the test green.
describe('the stat-identity weapons', () => {
  it('molotov is the vial clone with the burn payload (unmissable AoE lob)', () => {
    const def = abilityDef('molotov');
    expect(def.target).toEqual(abilityDef('vial').target); // same 3×3 targetCell blast
    expect(def.orphanPolicy).toBe('ground-target');
    const status = def.effects.find((e) => e.op.kind === 'applyStatus')!.op;
    expect(status.kind === 'applyStatus' && status.statusId).toBe('burn');
    const dmg = damageOpOf('molotov')!;
    expect(dmg.evadable).toBe(false); // the shipped-AoE unmissable identity holds
    expect(dmg.critable).toBe(true); // crit is universal, unmissable or not
  });

  it('pistol is faster and weaker than the bow', () => {
    const pistol = abilityDef('pistol');
    const bow = abilityDef('bow');
    expect(pistol.cooldownSeconds).toBeLessThan(bow.cooldownSeconds);
    const p = damageOpOf('pistol')!;
    const b = damageOpOf('bow')!;
    expect(p.scaling).toBe('ranged');
    expect(p.might).toBeLessThan(b.might);
    expect(p.evadable && p.critable).toBe(true);
  });

  it('halberd is the reach-2 heavy: slower and mightier than the sword', () => {
    const halberd = abilityDef('halberd');
    const sword = abilityDef('sword');
    expect(halberd.rangeCells).toBe(2);
    expect(halberd.cooldownSeconds).toBeGreaterThan(sword.cooldownSeconds);
    const h = damageOpOf('halberd')!;
    expect(h.scaling).toBe('strength');
    expect(h.might).toBeGreaterThan(damageOpOf('sword')!.might);
  });

  it("cane is the pistol's melee twin (same cadence, strength at reach 1)", () => {
    const cane = abilityDef('cane');
    const pistol = abilityDef('pistol');
    expect(cane.rangeCells).toBe(1);
    expect(cane.cooldownSeconds).toBe(pistol.cooldownSeconds);
    const c = damageOpOf('cane')!;
    const p = damageOpOf('pistol')!;
    expect(c.scaling).toBe('strength');
    // The mights differ since each was scaled by its wielder's hit rate when
    // the roll went (officer 24 %, gunslinger 29 %).
    expect(c.might).toBeLessThanOrEqual(p.might);
  });

  it("sidearm is the pistol's slower twin (the same band on ranged, a longer cadence)", () => {
    const sidearm = abilityDef('sidearm');
    const pistol = abilityDef('pistol');
    expect([sidearm.minRangeCells, sidearm.rangeCells]).toEqual([pistol.minRangeCells, pistol.rangeCells]);
    expect(sidearm.cooldownSeconds).toBeGreaterThan(pistol.cooldownSeconds);
    const s = damageOpOf('sidearm')!;
    expect(s.scaling).toBe('ranged');
    expect(s.might).toBeLessThanOrEqual(damageOpOf('pistol')!.might);
  });
});

describe("every shipped ability carries its card's line", () => {
  /** The ids whose def has no non-empty `description`. */
  const withoutLine = (defs: Record<string, { description?: unknown }>): string[] =>
    Object.entries(defs)
      .filter(([, d]) => typeof d.description !== 'string' || d.description.trim() === '')
      .map(([id]) => id);

  it('in the raw config file, each ability has one', () => {
    const raw = JSON.parse(readFileSync('config/abilities.json', 'utf8')) as Record<string, unknown>;
    const defs = (raw['abilities'] ?? raw) as Record<string, { description?: unknown }>;
    expect(Object.keys(defs).length).toBeGreaterThan(1);
    expect(withoutLine(defs)).toEqual([]);
    // The loaded catalog carries the same lines.
    for (const [id, def] of Object.entries(defs)) expect(ABILITY_DEFS[id]?.description, id).toBe(def.description);
  });

  it('the control: a def without one, or with a blank one, is named', () => {
    expect(withoutLine({ a: { description: 'A plain blade.' }, b: {}, c: { description: '  ' } })).toEqual(['b', 'c']);
  });
});
