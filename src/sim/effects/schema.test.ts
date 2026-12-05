import { describe, it, expect } from 'vitest';
import {
  AbilityDefSchema,
  EffectOpSchema,
  TargetSelectorSchema,
  parseAbilityDef,
  type AbilityDef,
} from './schema';

/**
 * The vocabulary's parse/reject/round-trip contract. These pin the
 * SHAPE of the closed discriminated unions with explicit literals (never the
 * shipped `config/abilities.json` catalog): a valid def parses, malformed
 * ops/selectors are rejected, defaults fill, and a def round-trips through JSON
 * unchanged.
 */

/** A complete, valid melee-strike-shaped def (the migration's reference shape). */
function validStrikeDef(): unknown {
  return {
    id: 'sword',
    name: 'Sword',
    cooldownSeconds: 1.5,
    rangeCells: 1,
    target: { kind: 'enemyInRange' },
    timeline: [
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill' },
    ],
    orphanPolicy: 'commit-at-cast',
    priority: 10,
    effects: [
      {
        phase: 'impact',
        op: {
          kind: 'damage',
          scaling: 'strength',
          might: 5,
          critBase: 0.05,
          critable: true,
          evadable: true,
          bypassDefense: false,
        },
      },
    ],
  };
}

describe('AbilityDef schema — valid shapes', () => {
  it('parses a complete strike def and fills the optional defaults', () => {
    const def = parseAbilityDef(validStrikeDef());
    expect(def.id).toBe('sword');
    // Yb — the display name is a first-class required field, decoupled from id.
    expect(def.name).toBe('Sword');
    // .default()s applied:
    expect(def.speedScaled).toBe(true);
    expect(def.minRangeCells).toBe(0);
  });

  it('Yb — requires a non-empty display name (no id fallback)', () => {
    const noName = validStrikeDef() as Record<string, unknown>;
    delete noName.name;
    expect(() => parseAbilityDef(noName)).toThrow();
    const emptyName = { ...(validStrikeDef() as Record<string, unknown>), name: '' };
    expect(() => parseAbilityDef(emptyName)).toThrow();
  });

  it('Yb — timeline phases default scalesWithSpeed=false and accept true', () => {
    const def = parseAbilityDef(validStrikeDef());
    expect(def.timeline.every((p) => p.scalesWithSpeed === false)).toBe(true);
    const scaled = validStrikeDef() as {
      timeline: { phase: string; seconds: unknown; scalesWithSpeed?: boolean }[];
    };
    scaled.timeline = [
      { phase: 'windup', seconds: 1.5, scalesWithSpeed: true },
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill' },
    ];
    expect(parseAbilityDef(scaled).timeline[0].scalesWithSpeed).toBe(true);
  });

  it('fills the aoe ringMultiplier default (1 = uniform)', () => {
    const sel = TargetSelectorSchema.parse({
      kind: 'aoe',
      shape: 'square',
      radius: 1,
      anchor: 'targetCell',
      affects: ['hostiles', 'neutrals'],
    });
    expect(sel).toEqual({
      kind: 'aoe',
      shape: 'square',
      radius: 1,
      anchor: 'targetCell',
      affects: ['hostiles', 'neutrals'],
      ringMultiplier: 1,
    });
  });

  it('accepts an applyStatus op', () => {
    expect(() =>
      EffectOpSchema.parse({ kind: 'applyStatus', statusId: 'burn', magnitude: 3 }),
    ).not.toThrow();
  });

  it('accepts a chain op carrying damage + applyStatus inner ops', () => {
    const chain = EffectOpSchema.parse({
      kind: 'chain',
      maxJumps: 3,
      rangeCells: 3,
      falloff: 0.6,
      ops: [
        {
          kind: 'damage',
          scaling: 'magic',
          might: 0,
          critBase: 0,
          critable: false,
          evadable: false,
          bypassDefense: false,
        },
        { kind: 'applyStatus', statusId: 'frozen' },
      ],
    });
    expect(chain.kind).toBe('chain');
    // hopDelaySeconds defaults to 0.1s (the per-hop stagger).
    if (chain.kind === 'chain') expect(chain.hopDelaySeconds).toBe(0.1);
  });

  it('accepts a summon op and fills its spec + anchor defaults', () => {
    const op = EffectOpSchema.parse({
      kind: 'summon',
      summon: { archetype: 'ghoul', maxLive: 3 },
    });
    expect(op.kind).toBe('summon');
    if (op.kind === 'summon') {
      // SummonSpec defaults: level 1, count 1, radiusCells 2.
      expect(op.summon).toEqual({ archetype: 'ghoul', level: 1, count: 1, maxLive: 3, radiusCells: 2 });
      // `at` defaults to the caster (adjacent-to-me summon).
      expect(op.at).toEqual({ kind: 'self' });
    }
  });

  it('accepts an explicit non-self anchor (a flank summon)', () => {
    const op = EffectOpSchema.parse({
      kind: 'summon',
      summon: { archetype: 'ghoul', count: 2, maxLive: 4 },
      at: { kind: 'enemyInRange' },
    });
    if (op.kind === 'summon') expect(op.at).toEqual({ kind: 'enemyInRange' });
  });
});

describe('AbilityDef schema — rejects malformed shapes', () => {
  it('rejects an unknown op kind', () => {
    const bad = validStrikeDef() as { effects: { op: unknown }[] };
    bad.effects[0].op = { kind: 'frobnicate', might: 1 };
    expect(() => parseAbilityDef(bad)).toThrow();
  });

  it('rejects an unknown selector kind', () => {
    const bad = validStrikeDef() as { target: unknown };
    bad.target = { kind: 'everyoneEverywhere' };
    expect(() => parseAbilityDef(bad)).toThrow();
  });

  it('rejects a damage op missing a required field', () => {
    const bad = validStrikeDef() as { effects: { op: Record<string, unknown> }[] };
    delete bad.effects[0].op.might;
    expect(() => parseAbilityDef(bad)).toThrow();
  });

  it('rejects an out-of-range scaling enum', () => {
    const bad = validStrikeDef() as { effects: { op: Record<string, unknown> }[] };
    bad.effects[0].op.scaling = 'charisma';
    expect(() => parseAbilityDef(bad)).toThrow();
  });

  it('rejects more than one fill phase', () => {
    const bad = validStrikeDef() as { timeline: { phase: string; seconds: unknown }[] };
    bad.timeline = [
      { phase: 'windup', seconds: 'fill' },
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill' },
    ];
    expect(() => parseAbilityDef(bad)).toThrow(/at most one 'fill'/);
  });

  it('releaseGate parses (default scalesWithSpeed=false) when a release phase exists', () => {
    const gated = validStrikeDef() as Record<string, unknown>;
    gated.timeline = [
      { phase: 'windup', seconds: 1 },
      { phase: 'release', seconds: 0 },
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill' },
    ];
    gated.releaseGate = { reaimSeconds: 1 };
    const def = parseAbilityDef(gated);
    expect(def.releaseGate).toEqual({ reaimSeconds: 1, scalesWithSpeed: false });
  });

  it('rejects releaseGate without a release phase, on a non-single-target selector, and with a non-positive reaim', () => {
    // No 'release' phase in the timeline → nothing would ever fire the gate.
    const noRelease = validStrikeDef() as Record<string, unknown>;
    noRelease.releaseGate = { reaimSeconds: 1 };
    expect(() => parseAbilityDef(noRelease)).toThrow(/release/);
    // An aoe selector has no locked single target to re-test.
    const aoe = validStrikeDef() as Record<string, unknown>;
    aoe.timeline = [
      { phase: 'release', seconds: 0 },
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill' },
    ];
    aoe.releaseGate = { reaimSeconds: 1 };
    aoe.target = { kind: 'aoe', shape: 'square', radius: 1, anchor: 'targetCell', affects: ['hostiles', 'neutrals'] };
    aoe.effects = [];
    expect(() => parseAbilityDef(aoe)).toThrow(/enemyInRange/);
    // A zero re-aim window is a free instant retry — parse-illegal.
    const zero = validStrikeDef() as Record<string, unknown>;
    zero.timeline = [
      { phase: 'release', seconds: 0 },
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill' },
    ];
    zero.releaseGate = { reaimSeconds: 0 };
    expect(() => parseAbilityDef(zero)).toThrow();
  });

  it('Yb — rejects scalesWithSpeed on a fill phase (a no-op footgun)', () => {
    const bad = validStrikeDef() as {
      timeline: { phase: string; seconds: unknown; scalesWithSpeed?: boolean }[];
    };
    bad.timeline = [
      { phase: 'impact', seconds: 0 },
      { phase: 'recovery', seconds: 'fill', scalesWithSpeed: true },
    ];
    expect(() => parseAbilityDef(bad)).toThrow(/scalesWithSpeed/);
  });

  it('rejects an effect on a phase absent from the timeline', () => {
    const bad = validStrikeDef() as { effects: { phase: string; op: unknown }[] };
    bad.effects[0].phase = 'travel'; // timeline has only impact + recovery
    expect(() => parseAbilityDef(bad)).toThrow(/phase present in the timeline/);
  });

  it('rejects an empty timeline', () => {
    const bad = validStrikeDef() as { timeline: unknown[] };
    bad.timeline = [];
    expect(() => parseAbilityDef(bad)).toThrow();
  });

  it('rejects a chain whose inner op is itself a chain (no nesting)', () => {
    // ChainInnerOp = damage | applyStatus only; a nested chain is excluded by
    // construction (no z.lazy recursion, no nested-falloff footgun).
    expect(() =>
      EffectOpSchema.parse({
        kind: 'chain',
        maxJumps: 2,
        rangeCells: 3,
        falloff: 0.5,
        ops: [{ kind: 'chain', maxJumps: 2, rangeCells: 3, falloff: 0.5, ops: [] }],
      }),
    ).toThrow();
  });

  it('rejects a chain carrying a move/heal inner op', () => {
    expect(() =>
      EffectOpSchema.parse({
        kind: 'chain',
        maxJumps: 2,
        rangeCells: 3,
        falloff: 0.5,
        ops: [{ kind: 'move', mode: 'advance' }],
      }),
    ).toThrow();
  });

  it('rejects an empty chain ops list and a falloff above 1', () => {
    const base = { kind: 'chain', maxJumps: 2, rangeCells: 3, falloff: 0.5 };
    expect(() => EffectOpSchema.parse({ ...base, ops: [] })).toThrow();
    expect(() =>
      EffectOpSchema.parse({
        ...base,
        falloff: 1.5,
        ops: [{ kind: 'applyStatus', statusId: 'frozen' }],
      }),
    ).toThrow();
  });

  it('rejects a summon op missing the required maxLive cap', () => {
    expect(() => EffectOpSchema.parse({ kind: 'summon', summon: { archetype: 'ghoul' } })).toThrow();
  });

  /** A def on `target` whose ops are `ops`, on the impact. */
  const withOps = (target: unknown, ops: unknown[]): unknown => ({
    ...(validStrikeDef() as Record<string, unknown>),
    target,
    effects: ops.map((op) => ({ phase: 'impact', op })),
  });
  const HEAL = { kind: 'heal', scaling: 'magic', might: 2 };
  const STATUS = { kind: 'applyStatus', statusId: 'rejuvenate' };
  const DAMAGE = { kind: 'damage', scaling: 'none', might: 1, critBase: 0, critable: false, evadable: false, bypassDefense: false };
  const PUSH = { kind: 'push', cells: 1, direction: 'away' };
  const LEAP = { kind: 'move', mode: 'advance' };
  const SUMMON = { kind: 'summon', summon: { archetype: 'ghoul', maxLive: 1 } };

  it("rejects a 'self' ability whose ops neither move nor summon", () => {
    for (const op of [STATUS, DAMAGE, PUSH]) {
      expect(() => parseAbilityDef(withOps({ kind: 'self' }, [op])), op.kind).toThrow(/must move its caster or summon/);
    }
    // A move or a summon beside it is what a self ability is for, and a
    // passive (no ops) has nothing to propose.
    for (const ops of [[LEAP], [LEAP, STATUS], [LEAP, DAMAGE], [SUMMON], [SUMMON, STATUS], []]) {
      expect(() => parseAbilityDef(withOps({ kind: 'self' }, ops)), JSON.stringify(ops)).not.toThrow();
    }
    // The rule is the self selector's alone.
    expect(() => parseAbilityDef(withOps({ kind: 'enemyInRange' }, [STATUS]))).not.toThrow();
  });

  it("rejects a heal on a selector that does not reach the caster's side", () => {
    const area = (affects: string[]) => ({ kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects });
    // A leap carries its foe as the action's target, so its heal would mend
    // the foe: a move beside the heal is not enough, nor is a summon.
    const wrong: [unknown, unknown[]][] = [
      [{ kind: 'self' }, [HEAL]],
      [{ kind: 'self' }, [LEAP, HEAL]],
      [{ kind: 'self' }, [SUMMON, HEAL]],
      [{ kind: 'enemyInRange' }, [HEAL]],
      [{ kind: 'enemyInRange' }, [DAMAGE, HEAL]],
      [area(['hostiles', 'neutrals']), [HEAL]],
      [area(['neutrals']), [HEAL]],
      [area(['hostiles']), [HEAL]],
    ];
    for (const [target, ops] of wrong) {
      expect(() => parseAbilityDef(withOps(target, ops)), JSON.stringify([target, ops])).toThrow(/a heal needs a selector/);
    }
    const right = [
      { kind: 'lowestHpAlly', rangeCells: 3 },
      area(['allies', 'self']),
      area(['hostiles', 'neutrals', 'allies', 'self']),
      area(['allies']),
      area(['self']),
      area(['neutrals', 'allies']),
    ];
    for (const target of right) {
      expect(() => parseAbilityDef(withOps(target, [HEAL])), JSON.stringify(target)).not.toThrow();
    }
    // The rule is the heal's alone.
    expect(() => parseAbilityDef(withOps(area(['hostiles', 'neutrals']), [DAMAGE]))).not.toThrow();
  });

  it('takes affects as a list of the four names, at least one, none twice, in any order', () => {
    const area = (affects: unknown) => ({ kind: 'aoe', shape: 'square', radius: 1, anchor: 'caster', affects });
    const parse = (affects: unknown) => () => parseAbilityDef(withOps(area(affects), [DAMAGE]));
    expect(parse(['hostiles'])).not.toThrow();
    expect(parse(['self', 'neutrals', 'hostiles', 'allies'])).not.toThrow();
    expect(parse([])).toThrow();
    expect(parse(['hostiles', 'hostiles'])).toThrow(/at most once/);
    expect(parse(['foes'])).toThrow();
    // The three words it replaced, bare or listed, are refused.
    for (const old of ['enemies', 'allies', 'all']) expect(parse(old), old).toThrow();
    expect(parse(['enemies'])).toThrow();
  });

  it('rejects a summon as a chain-inner op (top-level op only)', () => {
    // ChainInnerOp = damage | applyStatus; a summon-per-hop is excluded by construction.
    expect(() =>
      EffectOpSchema.parse({
        kind: 'chain',
        maxJumps: 2,
        rangeCells: 3,
        falloff: 0.5,
        ops: [{ kind: 'summon', summon: { archetype: 'ghoul', maxLive: 1 } }],
      }),
    ).toThrow();
  });
});

describe('AbilityDef schema — round-trips through JSON', () => {
  it('parse → serialize → parse is stable (idempotent with defaults filled)', () => {
    const once: AbilityDef = AbilityDefSchema.parse(validStrikeDef());
    const twice: AbilityDef = AbilityDefSchema.parse(JSON.parse(JSON.stringify(once)));
    expect(twice).toEqual(once);
  });
});
