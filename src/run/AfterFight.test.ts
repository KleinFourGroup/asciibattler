// What follows a fight: what Run.test.ts leaves open.
import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER_ID, characterById } from '../config/characters';
import { DAEMONS } from '../config/daemons';
import { REWARD_TABLES } from '../config/rewards';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';
import { RNG } from '../core/RNG';
import type { UnitTemplate } from '../sim/Unit';
import { AfterFight, copyRefs, type AfterFightHost } from './AfterFight';
import type { RewardPortion } from './rewards';
import { Run } from './Run';
import type { InjectedRule, RunPhase } from './RunSnapshot';

const team = new Run(1, new EventBus<GameEvents>()).team.slice(0, 2);
const always = (table: string) => ({ table, trigger: { chance: 1 } });

/** A stand-in for the run at a battle node, its cache full, and a log of what
 *  a gate asked for. */
function standIn(phase: RunPhase, over: { owned?: string[]; rules?: InjectedRule[] } = {}) {
  const asked: string[] = [];
  const log =
    (name: string) =>
    (...args: unknown[]): void => {
      asked.push([name, ...args.filter((a) => typeof a !== 'object')].join(' '));
    };
  const run: AfterFightHost = {
    bus: new EventBus<GameEvents>(),
    phase,
    rewardRng: () => new RNG(1),
    offerRng: () => new RNG(1),
    inEncounter: false,
    continueAfterTurn: log('continue'),
    character: characterById(DEFAULT_CHARACTER_ID)!,
    map: { currentNodeId: 1, kindOf: () => 'battle' },
    holdings: {
      cache: ['patch'],
      cacheHasRoom: false,
      daemons: [],
      ownedDaemonIds: () => new Set(over.owned ?? []),
      playerHealth: 10,
      effectiveOfferSize: 3,
      effectiveRarityWeights: () => ({ common: 1, uncommon: 1, rare: 1, legendary: 1 }),
      gainBits: log('bits'),
      setPlayerHealth: log('pool'),
      executeInstantOps: log('ops'),
      addPacket: log('packet'),
      handleDiscardPacket: log('discard'),
      addDaemon: log('daemon'),
    },
    roster: { team, appendRosterUnit: log('unit'), bankXpAwards: () => [] },
    preTurn: { injectedRunRules: over.rules ?? [], injectedEncounterRules: [] },
  };
  return { run, asked };
}
const saved = (over: {
  pendingRewards?: RewardPortion[];
  pendingRewardOverride?: ReturnType<typeof always>[];
}) => ({
  pendingRewards: null,
  pendingPromotions: null,
  pendingRewardOverride: null,
  currentOffer: null,
  ...over,
});
const packet: RewardPortion = { kind: 'packet', packetId: 'venom' };

describe('AfterFight', () => {
  it('shares neither the offer nor an event’s refs with the save it is loaded from', () => {
    const { run } = standIn('reward');
    const save = saved({
      pendingRewards: [{ kind: 'bits', base: 3 }, packet],
      pendingRewardOverride: [always('bits-large')],
    });
    const loaded = new AfterFight(run, save);
    expect(loaded.pendingRewards).toEqual(save.pendingRewards);
    expect(loaded.pendingRewardOverride).toEqual(save.pendingRewardOverride);
    loaded.pendingRewards!.forEach((p, i) => expect(p).not.toBe(save.pendingRewards![i]));
    expect(loaded.pendingRewardOverride![0]).not.toBe(save.pendingRewardOverride![0]);
    expect(loaded.pendingRewardOverride![0]!.trigger).not.toBe(
      save.pendingRewardOverride![0]!.trigger,
    );
    expect(copyRefs(null)).toBeNull();
  });

  it('rejects a save whose event names a reward table the game lacks', () => {
    const { run } = standIn('battle');
    expect(() => new AfterFight(run, saved({ pendingRewardOverride: [always('ghost')] }))).toThrow(
      /unknown reward table 'ghost'/,
    );
  });

  it('names the packet whose rule earned the bits, when nothing else did', () => {
    const rule = (sourceId: string): InjectedRule => ({
      sourceId,
      rule: { on: 'kill', effect: { op: 'gainBits', amount: 1 } } as InjectedRule['rule'],
    });
    const spoils = (rules: InjectedRule[]): RewardPortion[] | null => {
      const after = new AfterFight(standIn('battle', { rules }).run);
      after.rollSpoils({ bits: 4, campKills: [], won: null });
      return after.pendingRewards;
    };
    expect(spoils([rule('venom')])).toEqual([{ kind: 'bits', base: 4, source: 'venom' }]);
    expect(spoils([rule('venom'), rule('leech')])).toEqual([{ kind: 'bits', base: 4 }]);
  });

  it('rolls no daemon the run owns', () => {
    const table = REWARD_TABLES.find((t) => t.entries.every((e) => e.kind === 'daemon'))!;
    const spoils = (owned: string[]): RewardPortion[] | null => {
      const after = new AfterFight(standIn('battle', { owned }).run);
      after.rollSpoils({ bits: 0, campKills: [], won: [always(table.id)] });
      return after.pendingRewards;
    };
    expect(spoils([])).toHaveLength(1);
    expect(spoils(DAEMONS.map((d) => d.id))).toBeNull();
  });

  it('pays an event’s own rewards in place of the encounter’s', () => {
    const after = new AfterFight(standIn('battle').run);
    after.pendingRewardOverride = [];
    after.rollSpoils({ bits: 0, campKills: [], won: [always('bits-large')] });
    expect(after.pendingRewards).toBeNull();
    after.pendingRewardOverride = null;
    after.rollSpoils({ bits: 0, campKills: [], won: [always('bits-large')] });
    expect(after.pendingRewards).toHaveLength(1);
  });

  it('tells the reward screen of an offer that taking a portion does not change', () => {
    const { run } = standIn('reward');
    const after = new AfterFight(run);
    after.pendingRewards = [
      { kind: 'bits', base: 3 },
      { kind: 'bits', base: 4 },
    ];
    const heard: (readonly RewardPortion[])[] = [];
    run.bus.on('reward:offered', (e) => heard.push(e.rewards));
    after.continueFromTurnGate();
    after.handleAcceptReward(0);
    expect(after.pendingRewards).toHaveLength(1);
    expect(heard).toHaveLength(1);
    expect(heard[0]).toHaveLength(2);
  });

  it('changes nothing for a reward command that does not apply', () => {
    const off = standIn('map');
    const waiting = new AfterFight(off.run);
    waiting.pendingRewards = [packet];
    waiting.handleAcceptReward(0, 0);
    waiting.handleDeclineReward(0);
    expect(waiting.pendingRewards).toEqual([packet]);
    // With no offer at all, a decline must not run the gate chain either.
    waiting.pendingRewards = null;
    waiting.handleDeclineReward(0);
    expect(off.asked).toEqual([]);
    // The control: in the phase, the swap discards, takes and goes on.
    const on = standIn('reward');
    const after = new AfterFight(on.run);
    after.pendingRewards = [packet];
    after.handleAcceptReward(0, 0);
    expect(on.asked).toEqual(['discard 0', 'packet venom', 'continue']);
  });

  it('changes nothing for a recruit command that does not apply', () => {
    const unit: UnitTemplate = team[0]!;
    const { run, asked } = standIn('battle');
    const after = new AfterFight(run);
    after.currentOffer = [unit];
    after.handleChooseRecruit(unit);
    after.handlePassRecruit();
    expect([run.phase, asked, after.currentOffer]).toEqual(['battle', [], [unit]]);
    run.phase = 'recruit';
    after.handleChooseRecruit(unit);
    expect([run.phase, asked, after.currentOffer]).toEqual(['map', ['unit'], null]);
  });

  it('throws for a promotion that no fight and no rest can have brought', () => {
    const { run } = standIn('promotion');
    expect(() => new AfterFight(run).handleDismissPromotion()).toThrow(/not a rest/);
  });
});
