import { describe, it, expect } from 'vitest';
import { STATUS_DEFS, statusDef, assertStatusRefsResolve } from './statuses';
import { parseAbilityDef, type AbilityDef } from '../sim/effects/schema';
import { parseStatusDef, type StatusDef } from '../sim/effects/statusSchema';

/**
 * The periodic statuses (burn / bleed / poison / rejuvenate / blooming /
 * wellwater)
 * authored in `config/statuses.json`. These tests read the SHIPPED catalog (the
 * content is now real). The `assertStatusRefsResolve` boot-check tests below
 * still build literal fixtures (they probe the check, not the catalog).
 */

describe('STATUS_DEFS registry (periodic, behavior and statMods content)', () => {
  it('ships the six periodic + five behavior statuses + the statMods (emboldened, inspired, driven, frailty)', () => {
    expect(Object.keys(STATUS_DEFS).sort()).toEqual([
      'bleed',
      'blind',
      'blooming',
      'burn',
      'confusion',
      'driven',
      'emboldened',
      'frailty',
      'frozen',
      'inspired',
      'panic',
      'poison',
      'rejuvenate',
      'stunned',
      'wellwater',
    ]);
  });

  it('emboldened is a pure statMods buff (+offense triple, no periodic/behavior)', () => {
    const def = statusDef('emboldened');
    expect(def.periodic).toBeUndefined();
    expect(def.behavior).toBeUndefined();
    expect(def.merge).toBe('refresh'); // a re-crit refreshes, never stacks
    for (const stat of ['strength', 'ranged', 'magic'] as const) {
      expect(def.statMods?.[stat]?.add).toBeGreaterThan(0);
    }
    expect(def.statMods?.defense).toBeUndefined();
  });

  it('every entry declares an id matching its registry key', () => {
    for (const [key, def] of Object.entries(STATUS_DEFS)) {
      expect(def.id).toBe(key);
    }
  });

  it('statusDef resolves a known id and throws loudly on an unknown one', () => {
    expect(statusDef('burn').name).toBe('Burn');
    expect(() => statusDef('nonexistent')).toThrow(/no definition for status id 'nonexistent'/);
  });
});

/** A `damage`-op narrowing helper — every DoT's periodic op must be a damage op. */
function periodicDamageOf(id: string) {
  const periodic = statusDef(id).periodic;
  expect(periodic, `${id} must be periodic`).toBeDefined();
  const op = periodic!.op;
  expect(op.kind, `${id} must be a DoT`).toBe('damage');
  if (op.kind !== 'damage') throw new Error('unreachable');
  return { everySeconds: periodic!.everySeconds, op };
}

describe('DoT / HoT content shape', () => {
  it.each(['burn', 'bleed', 'poison'])(
    '%s is a defense-bypassing, non-evadable, flat-might DoT (the locked default)',
    (id) => {
      const { op } = periodicDamageOf(id);
      expect(op.scaling).toBe('none'); // flat `might`, no caster-stat scaling
      expect(op.bypassDefense).toBe(true);
      expect(op.evadable).toBe(false);
      expect(op.critable).toBe(false);
      expect(op.critBase).toBe(0);
    },
  );

  it('rejuvenate is a flat-might HoT', () => {
    const periodic = statusDef('rejuvenate').periodic;
    expect(periodic).toBeDefined();
    expect(periodic!.op.kind).toBe('heal');
    if (periodic!.op.kind !== 'heal') throw new Error('unreachable');
    expect(periodic!.op.scaling).toBe('none');
  });

  // The Wellspring's own status: rejuvenate's flat heal and linger at half
  // its rate, so a board-wide aura mends less than Mend's ring does.
  it('wellwater is rejuvenate at half the rate', () => {
    const rejuvenate = statusDef('rejuvenate');
    const wellwater = statusDef('wellwater');
    expect(wellwater.periodic?.everySeconds).toBe(2);
    expect(wellwater.periodic?.everySeconds).toBe(2 * rejuvenate.periodic!.everySeconds);
    expect(wellwater.periodic?.op).toEqual(rejuvenate.periodic!.op);
    expect(wellwater.durationSeconds).toBe(rejuvenate.durationSeconds);
    expect(wellwater.merge).toBe('refresh');
  });

  it('merge policies: burn/rejuvenate refresh (linger), bleed/poison add (stack)', () => {
    expect(statusDef('burn').merge).toBe('refresh');
    expect(statusDef('rejuvenate').merge).toBe('refresh');
    expect(statusDef('bleed').merge).toBe('add');
    expect(statusDef('poison').merge).toBe('add');
  });
});

describe('28 — behavior-status content shape', () => {
  it('the four behavior statuses author behavior (not periodic) blocks', () => {
    for (const id of ['frozen', 'panic', 'blind', 'confusion']) {
      expect(statusDef(id).behavior, `${id} must author a behavior block`).toBeDefined();
      expect(statusDef(id).periodic, `${id} is pure behavior (no DoT)`).toBeUndefined();
    }
  });

  it('frozen prevents both attack and movement', () => {
    expect(statusDef('frozen').behavior).toEqual({ preventsAttack: true, preventsMove: true });
  });

  it('panic prevents attack and flees', () => {
    expect(statusDef('panic').behavior).toEqual({ preventsAttack: true, movement: 'flee' });
  });

  it('blind wanders and acquires only adjacent (range 1)', () => {
    expect(statusDef('blind').behavior).toEqual({ movement: 'wander', acquisitionRange: 1 });
  });

  it('confusion picks a random-team target, friendly-fires, and is bounded', () => {
    expect(statusDef('confusion').behavior).toEqual({
      targeting: 'random',
      affects: ['hostiles', 'neutrals', 'allies', 'self'],
      acquisitionRange: 5,
    });
  });
});

/** A melee strike that applies a status on impact (the status-on-hit shape). */
function applyStatusAbility(statusId: string): AbilityDef {
  return parseAbilityDef({
    id: 'flame_sword',
    name: 'Flame Sword',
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
      { phase: 'impact', op: { kind: 'applyStatus', statusId } },
    ],
  });
}

function burnDef(): StatusDef {
  return parseStatusDef({
    id: 'burn',
    name: 'Burn',
    durationSeconds: 4,
    merge: 'refresh',
    periodic: {
      everySeconds: 1,
      op: {
        kind: 'damage',
        scaling: 'none',
        might: 1,
        critBase: 0,
        critable: false,
        evadable: false,
        bypassDefense: true,
      },
    },
  });
}

describe('assertStatusRefsResolve', () => {
  it('passes vacuously when no ability authors an applyStatus op', () => {
    const noApplyStatus = parseAbilityDef({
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
    });
    expect(() => assertStatusRefsResolve({ sword: noApplyStatus }, {})).not.toThrow();
  });

  it('throws when an applyStatus op references a status absent from the registry', () => {
    // The message covers all three ref kinds (applyStatus / chain-inner /
    // aura), so it does not name the op.
    expect(() =>
      assertStatusRefsResolve({ flame_sword: applyStatusAbility('burn') }, {}),
    ).toThrow(/ability 'flame_sword': references unknown status id 'burn'/);
  });

  it('passes when every referenced status resolves', () => {
    expect(() =>
      assertStatusRefsResolve({ flame_sword: applyStatusAbility('burn') }, { burn: burnDef() }),
    ).not.toThrow();
  });
});
