// The pre-turn gate and the packets: what Run.test.ts leaves open.
import { describe, expect, it } from 'vitest';
import { DECK } from '../config/deck';
import { packetById } from '../config/packets';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import type { TurnGrants } from './daemon';
import { PreTurn, type PreTurnHost } from './PreTurn';
import { Run } from './Run';
import type { InjectedRule, RunPhase } from './RunSnapshot';

/** A stand-in for the run: two units, both in hand, and a log of what the
 *  gate asked for. */
function standIn(phase: RunPhase, cache: string[] = []): { run: PreTurnHost; asked: string[] } {
  const asked: string[] = [];
  const log =
    (name: string) =>
    (...args: unknown[]): void => {
      asked.push([name, ...args.filter((a) => typeof a === 'number')].join(' '));
    };
  return {
    asked,
    run: {
      bus: new EventBus<GameEvents>(),
      phase,
      previewPoolAtRisk: () => 7,
      holdings: {
        cache,
        daemons: [],
        playerHealth: 10,
        handleDiscardPacket: log('spend'),
        executeInstantOps: log('ops'),
      },
      deck: {
        hand: [0, 1],
        drawPile: [],
        discardPile: [],
        swap: log('swap'),
        drawOne: () => false,
        discard: log('discard'),
      },
      roster: {
        team: new Run(1, new EventBus<GameEvents>()).team.slice(0, 2),
        encounterEffects: [[], []],
        addEncounterEffect: log('buff'),
        addPendingEffect: log('pending'),
      },
    },
  };
}

const buff = {
  key: 'honed',
  merge: 'add',
  mods: { strength: { add: 1 } },
} as const;
const grants = (): TurnGrants => [
  {
    daemonId: 'a',
    effect: { kind: 'redraw', budget: 2, maxCards: 3 },
    used: 1,
    passed: false,
  },
  { daemonId: 'b', effect: { kind: 'empower', budget: 1, buff }, used: 0, passed: false },
];
const savedWith = (turnGrants: TurnGrants) => ({
  turnGrants,
  injectedEncounterRules: [] as InjectedRule[],
  injectedRunRules: [] as InjectedRule[],
});

describe('PreTurn', () => {
  it('stops a Surge at the hand’s cap with cards still in the deck', () => {
    const surge = packetById('surge')!.effect;
    if (surge.op !== 'drawCards') throw new Error("fixture: 'surge' must draw cards");
    const run = new Run(1, new EventBus<GameEvents>(), {
      // Room for a deal one short of the cap, and more cards than the Surge
      // could take.
      startingRoster: Array.from({ length: DECK.maxHandSize + surge.count }, () => ({
        archetype: 'mercenary' as const,
        level: 1,
      })),
      drawAmountAdd: DECK.maxHandSize - 1 - DECK.handSize,
      daemon: null,
      firstNodeKind: 'elite',
    });
    run.pauseAtTurnGates = true;
    run.dispatch({ kind: 'enterNode', nodeId: run.nodeMap.rootId });
    expect(run.phase).toBe('turn-intro');
    expect(run.hand).toHaveLength(DECK.maxHandSize - 1);
    run.addPacket('surge');
    run.dispatch({ kind: 'usePacket', cacheIndex: 0 });
    expect(run.hand).toHaveLength(DECK.maxHandSize);
    expect(run.drawPile).toHaveLength(surge.count);
    expect(run.cache).toEqual([]);
  });

  it('restores a save’s grants and both lists of rules, and shares nothing with it', () => {
    const rule: InjectedRule['rule'] = {
      on: 'dealHit',
      effect: { op: 'gainBits', amount: 2 },
      chance: 0.5,
      filter: { crit: true },
    };
    const saved = {
      turnGrants: grants(),
      injectedEncounterRules: [{ rule, sourceId: 'x' }],
      injectedRunRules: [{ rule, sourceId: 'y' }],
    };
    const before = structuredClone(saved);
    const gate = new PreTurn(standIn('turn-intro').run, true, saved);
    const { turnGrants, injectedEncounterRules, injectedRunRules } = gate;
    expect({ turnGrants, injectedEncounterRules, injectedRunRules }).toEqual(before);
    for (const [entry] of [injectedEncounterRules, injectedRunRules]) {
      expect(entry!.rule.effect).not.toBe(rule.effect);
      expect(entry!.rule.filter).not.toBe(rule.filter);
    }
    gate.handlePassGrant();
    expect(gate.turnGrants[0]!.passed).toBe(true);
    expect(saved).toEqual(before);
  });

  it('takes a redraw, an empower and a pass at the gate alone', () => {
    const tryAll = (phase: RunPhase): { asked: string[]; grants: TurnGrants } => {
      const { run, asked } = standIn(phase);
      const gate = new PreTurn(run, false, savedWith(grants()));
      gate.handleRedrawCards([0], 0);
      gate.handleEmpowerUnit(1, 1);
      const strict = new PreTurn(run, true, savedWith(grants()));
      strict.handlePassGrant();
      return { asked, grants: [...gate.turnGrants, strict.turnGrants[0]!] };
    };
    // The grants outlive their turn until the next one's, so the phase is
    // what closes them.
    const closed = tryAll('battle');
    expect(closed.asked).toEqual([]);
    expect(closed.grants).toEqual([...grants(), grants()[0]]);
    // The control: all three land at the gate.
    const open = tryAll('turn-intro');
    expect(open.asked).toEqual(['swap', 'buff 1']);
    expect(open.grants.map((g) => [g.used, g.passed])).toEqual([
      [2, false],
      [1, false],
      [1, true],
    ]);
  });

  it('keeps a passed grant closed under either order', () => {
    const passed = grants().map((g) => ({ ...g, passed: true }));
    for (const passIsFinal of [true, false]) {
      const { run, asked } = standIn('turn-intro');
      const gate = new PreTurn(run, passIsFinal, savedWith(passed));
      gate.handleRedrawCards([0], 0);
      gate.handleEmpowerUnit(1, 1);
      expect(asked).toEqual([]);
    }
  });

  it('refuses a packet aimed at no roster slot, and spends nothing', () => {
    const { run, asked } = standIn('map', ['overclock']);
    const gate = new PreTurn(run, true);
    for (const slot of [undefined, -1, 2, 0.5]) gate.handleUsePacket(0, undefined, slot);
    expect(asked).toEqual([]);
    gate.handleUsePacket(0, undefined, 1);
    expect(asked).toEqual(['pending 1', 'spend 0']);
  });

  it('puts a packet’s redraw up next, or last when every grant is spent', () => {
    const order = (used: number): string[] => {
      const { run } = standIn('turn-intro', ['reroute']);
      const spent = grants().map((g) => ({ ...g, used }));
      const gate = new PreTurn(run, true, savedWith(spent));
      gate.handleUsePacket(0);
      return gate.grantViews().map((g) => (g.active ? `[${g.name}]` : g.name));
    };
    const reroute = packetById('reroute')!.name;
    expect(order(0)).toEqual([`[${reroute}]`, 'a', 'b']);
    expect(order(2)).toEqual(['a', 'b', `[${reroute}]`]);
  });

  it('keeps its own copy of the rule a packet injects', () => {
    const venom = packetById('venom')!.effect;
    if (venom.op !== 'injectRule') throw new Error("fixture: 'venom' must inject a rule");
    const { run } = standIn('turn-intro', ['venom']);
    const gate = new PreTurn(run, true);
    gate.handleUsePacket(0);
    const [entry] = [...gate.injectedEncounterRules, ...gate.injectedRunRules];
    expect(entry).toEqual({ rule: venom.rule, sourceId: 'venom' });
    expect(entry!.rule.effect).not.toBe(venom.rule.effect);
  });

  it('tells the screen the bound at the gate alone, and badges a known buff alone', () => {
    const told: GameEvents['run:packetUsed'][] = [];
    for (const [phase, id] of [
      ['turn-intro', 'venom'],
      ['map', 'overclock'],
    ] as const) {
      const { run } = standIn(phase, [id]);
      const known = { ...buff, key: 'overclocked', magnitude: 2 };
      run.roster.encounterEffects[0]!.push(
        { ...known, lifetime: { kind: 'endOfTurn' } },
        { ...known, key: 'no-badge', lifetime: { kind: 'endOfTurn' } },
      );
      run.bus.on('run:packetUsed', (e) => told.push(e));
      new PreTurn(run, true).handleUsePacket(0, undefined, 0);
    }
    expect(told.map((e) => e.poolAtRisk)).toEqual([7, 0]);
    expect(told[0]!.empowerStacks).toEqual([
      [{ key: 'overclocked', magnitude: 2, mods: buff.mods }],
      [],
    ]);
  });
});
