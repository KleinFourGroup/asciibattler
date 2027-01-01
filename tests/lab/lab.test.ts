import { beforeAll, describe, expect, it } from 'vitest';
import { RNG } from '../../src/core/RNG';
import { rollOffer } from '../../src/run/Recruitment';
import { HEALTH } from '../../src/config/health';
import { SECTORS } from '../../src/config/sectors';
import { PRE_ROOT_NODE_ID } from '../../src/run/NodeMap';
import type { Run, RunSnapshot } from '../../src/run/Run';
import type { UnitTemplate } from '../../src/sim/Unit';
import { DRAFTABLE_ARCHETYPES } from '../../src/sim/archetypes';
import { PLAIN } from './bots';
import { collect, pack, unpack, type Door } from './doors';
import { applyChange, fight, rebuildDeck } from './fight';
import { playFork, stemsOf, takeWay, waysThrough, type Held } from './forks';
import { charged, paid, verdictOf } from './levels';
import { applyPatch } from './patch';
import { doAll } from './pool';
import { groupedMean, meanOf } from './stats';
import { toCome, valuedStrategy, type Worths } from './valued';
import { payoffAt, priceOf, runScale } from './ways';
import { draftChance, steadied } from './worth';

// The fight lab in small, on a run of four fights: `npm run lab -- check` has
// the same claims, and the events, over a real supply.

let doors: Door[];
beforeAll(() => {
  doors = collect(6).doors;
});

describe('the lab', () => {
  it("keeps every fight's opener, and a fight opened as saved repeats its run", () => {
    expect(doors).toHaveLength(4);
    for (const door of doors)
      expect(fight(door, { bot: 'plain', asSaved: true }).charges).toEqual(door.charges);
  });

  it('on other dice, a fight goes another way', () => {
    const other = doors.map(
      (door) => fight(door, { bot: 'plain', asSaved: true, dice: 7 }).charges,
    );
    expect(other).not.toEqual(doors.map((door) => door.charges));
  });

  it("fights another encounter in a door's place", () => {
    const door = doors.find((d) => d.openedBy === 'node' && d.kind === 'normal')!;
    const other = door.encounter === 'wolfpack' ? 'brigands' : 'wolfpack';
    // `fight` throws when another opens than the one asked for.
    expect(fight(door, { bot: 'plain', encounter: other }).charges.length).toBeGreaterThan(0);
    expect(() => fight(door, { bot: 'plain', encounter: 'bear' })).toThrow(
      'a boss encounter goes only on',
    );
  });

  it('rebuilds a deck from types and levels, whatever stats the save kept', () => {
    const saved = JSON.parse(unpack(doors.at(-1)!)) as RunSnapshot;
    const spoilt = structuredClone(saved);
    spoilt.team = spoilt.team.map((unit) => ({
      ...unit,
      stats: { ...unit.stats, constitution: 1 },
    }));
    rebuildDeck(saved);
    rebuildDeck(spoilt);
    expect(saved.team.some((unit) => unit.level > 1)).toBe(true);
    expect(spoilt.team).toEqual(saved.team);
  });

  it('one more or one fewer in the hands of the run changes that and nothing else', () => {
    const saved = JSON.parse(unpack(doors.at(-1)!)) as RunSnapshot;
    const changed = (change: Parameters<typeof applyChange>[1]): RunSnapshot => {
      const snap = structuredClone(saved);
      applyChange(snap, change);
      return snap;
    };
    const more = changed({ unit: 'druid', over: 1 });
    expect(more.team.slice(0, -1)).toEqual(saved.team);
    expect(more.team.at(-1)!.archetype).toBe('druid');
    expect(more.deploymentCounts).toHaveLength(more.team.length);
    const fewer = changed({ without: 'archer' });
    const archers = (snap: RunSnapshot) =>
      snap.team.filter((u) => u.archetype === 'archer').map((u) => u.level);
    expect(fewer.team).toHaveLength(saved.team.length - 1);
    expect(archers(fewer).sort()).toEqual(
      archers(saved)
        .sort((a, b) => a - b)
        .slice(1)
        .sort(),
    );
    expect(Math.max(...fewer.drawPile, ...fewer.discardPile, ...fewer.hand, 0)).toBeLessThan(
      fewer.team.length,
    );
    expect(changed({ daemon: 'mars', owned: true })).toEqual(saved);
    expect(changed({ daemon: 'mars', owned: false }).daemonIds).not.toContain('mars');
  });

  it('a daemon that pays in bits moves no fight, and one that acts in them does', () => {
    const charges = (daemon?: string) =>
      doors.map(
        (door) =>
          fight(door, {
            bot: 'plain',
            ...(daemon === undefined ? {} : { change: { daemon, owned: true } }),
          }).charges,
      );
    const before = charges();
    expect(charges('dis-pater')).toEqual(before);
    expect(charges('minerva')).not.toEqual(before);
  });

  it('a packet more is fired, or the fight is refused', () => {
    const door = doors[0]!;
    const charges = (packet: string) => fight(door, { bot: 'plain', change: { packet } }).charges;
    expect(charges('venom')).not.toEqual(fight(door, { bot: 'plain' }).charges);
    // The game turns down a discard from a hand of one.
    const alone = JSON.parse(unpack(door)) as RunSnapshot;
    while (alone.team.length > 1) applyChange(alone, { without: alone.team.at(-1)!.archetype });
    expect(() =>
      fight(
        { ...door, save: pack(JSON.stringify(alone)) },
        { bot: 'plain', change: { packet: 'discard-one' } },
      ),
    ).toThrow('never fired');
  });

  it('a save packs to the same bytes on Windows and on a box', () => {
    expect(unpack({ save: pack('{}') })).toBe('{}');
    expect(Buffer.from(pack('{}'), 'base64')[9]).toBe(255);
  });
  it("a patch changes the entry it names and refuses one that isn't there", () => {
    const json = [
      { id: 'a', pool: 1, units: [{ n: 1 }] },
      { id: 'b', pool: 2, units: [{ n: 2 }] },
    ];
    applyPatch(json, ['x.json', ['b', 'pool'], 9]);
    applyPatch(json, ['x.json', ['a', 'units', 0, 'n'], 7]);
    expect(json).toEqual([
      { id: 'a', pool: 1, units: [{ n: 7 }] },
      { id: 'b', pool: 9, units: [{ n: 2 }] },
    ]);
    applyPatch(json, ['x.json', ['a'], { id: 'a' }]);
    expect(json[0]).toEqual({ id: 'a' });
    for (const path of [['c', 'pool'], ['b', 'pol'], ['b', 'units', 3], ['c']]) {
      expect(() => applyPatch(json, ['x.json', path, 0])).toThrow('has nothing at');
    }
  });

  it('a process refuses to measure a pool that was not made deep', async () => {
    const task = {
      kind: 'fights',
      doors: doors.slice(0, 1),
      options: { bot: 'plain' },
      patched: [],
    } as const;
    await expect(doAll([{ task, patch: [] }], 1, () => {})).rejects.toThrow('not made deep');
  }, 30_000);
});

describe('an encounter against the curve', () => {
  const at = (mean: number, se: number) => verdictOf({ n: 100, mean, se, sd: NaN }, [2, 6]);

  it('is flagged only when two standard errors clear its band', () => {
    expect(at(7.1, 0.5)).toBe('too hard');
    expect(at(6.9, 0.5)).toBe('on the line');
    expect(at(5.1, 0.5)).toBe('on the line');
    expect(at(4, 0.5)).toBe('in its band');
    expect(at(1.1, 0.5)).toBe('on the line');
    expect(at(0.9, 0.5)).toBe('too easy');
    expect(verdictOf({ n: 19, mean: 0.9, se: 0.1, sd: NaN }, [2, 6])).toBe('too few to tell');
  });

  it('costs a run no more than the turn that ended it', () => {
    const fight = { charges: [6, 0, 6, 6] };
    expect(charged(fight)).toBe(18);
    expect(paid(fight, 40)).toBe(18);
    expect(paid(fight, 12)).toBe(12);
    expect(paid(fight, 7)).toBe(12);
  });
});

describe('what a thing is worth', () => {
  it("counts a run's fights together in the standard error", () => {
    const alike = [1, 2, 3, 4].flatMap((group) =>
      [0, 0, 0].map(() => ({ group, value: group % 2 })),
    );
    // Twelve values, but only four that differ: the error is four's.
    expect(groupedMean(alike).se).toBeCloseTo(meanOf([1, 0, 1, 0]).se);
    const apart = alike.map((v, i) => ({ ...v, group: i }));
    expect(groupedMean(apart).se).toBeCloseTo(meanOf(alike.map((v) => v.value)).se);
  });

  it('weighs the average draftable as the draft offers it', () => {
    const chances = DRAFTABLE_ARCHETYPES.map(draftChance);
    expect(chances.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1);
    const rng = new RNG(5);
    const drawn = Array.from({ length: 4000 }, () => rollOffer(rng, 1)[0]!.archetype);
    const healers = drawn.filter((a) => a === 'healer').length / drawn.length;
    expect(Math.abs(healers - draftChance('healer'))).toBeLessThan(0.02);
  });

  it("pulls an act's value to the unit's middle by how much of it is noise", () => {
    const m = (mean: number, se: number) => ({ n: 100, mean, sd: NaN, se });
    const noisy = steadied([[m(1, 1), m(0, 1), m(-1, 1)]]);
    expect(noisy[0]).toEqual([0, 0, 0]);
    const sure = steadied([[m(1, 0.01), m(0, 0.01), m(-1, 0.01)]]);
    expect(sure[0]![0]).toBeCloseTo(1, 2);
  });
});

describe('an event', () => {
  it('has every way through it, each once', () => {
    const ways = waysThrough('mines').map((way) => Object.values(way).join(' '));
    expect(ways).toHaveLength(5);
    expect(new Set(ways).size).toBe(5);
    expect(waysThrough('fox-hunt')).toHaveLength(3);
  });
});

describe('what a way through an event leaves', () => {
  const m = (mean: number) => ({ n: 1, mean, sd: 0, se: 0 });
  const worths: Worths = {
    units: { healer: [1, 1, 1] },
    granted: { prodigy: [-1, -1, -1] },
    daemons: { mars: [1, 1, 1] },
    packets: { leech: { normal: 1, elite: 4, boss: 3 } },
    fights: [5, 6, 6],
  };
  // Mars saves half over a whole run of what his fights add up to.
  const payoffs = [1, 2, 3].flatMap((act) => [
    { what: '50 bits', act, saved: m([10, 4, 1][act - 1]!) },
    { what: 'moneta', act, saved: m([6, 3, 0][act - 1]!) },
    { what: 'mars', act, saved: m([8.5, 6, 3][act - 1]!) },
  ]);
  const held = (over: Partial<Held>): Held => ({
    bits: 0,
    packets: [],
    daemons: [],
    units: [],
    paid: 0,
    ...over,
  });

  it('prices what pays over a run by the fights still to come', () => {
    const bits = (...fights: [number, number, number]) =>
      payoffAt(payoffs, '50 bits', worths, fights);
    expect(bits(5, 6, 6)).toBe(10);
    expect(bits(0, 6, 6)).toBe(4);
    expect(bits(2.5, 6, 6)).toBeCloseTo(7);
    expect(bits(0, 0, 3)).toBeCloseTo(0.5);
    expect(bits(0, 0, 0)).toBe(0);
  });

  it('adds up what is held, each thing at its worth', () => {
    expect(runScale(worths, payoffs)).toBeCloseTo(0.5);
    const price = (over: Partial<Held>) => priceOf(held(over), [5, 6, 6], worths, payoffs);
    expect(price({ paid: 3 })).toBeCloseTo(-3);
    expect(price({ bits: 25 })).toBeCloseTo(5);
    expect(price({ packets: ['leech', 'patch'] })).toBeCloseTo(0.5 * 4 + 6);
    expect(price({ daemons: ['mars', 'moneta'] })).toBeCloseTo(0.5 * 17 + 6);
    expect(price({ units: ['healer', 'prodigy', 'prodigy'] })).toBeCloseTo(-0.5 * 17);
  });

  it('plays the event by the way asked for, and no further than the map', () => {
    const stem = stemsOf(6, 'plain').stems.find((s) => s.event === 'sector-1-start')!;
    const gain = (start: string) => {
      const taken = takeWay({ stem, way: { start } }, 'plain')!;
      return [
        taken.after.bits - taken.before.bits,
        taken.after.packets.length - taken.before.packets.length,
      ];
    };
    expect(gain('a-pile-of-bits')).toEqual([25, 0]);
    expect(gain('a-few-packets')).toEqual([0, 2]);
    // A choice that isn't open to the run is no answer.
    expect(takeWay({ stem, way: { start: 'no-such-choice' } }, 'plain')).toBeNull();
  });
});

describe('the rest of a run from a save', () => {
  it('is the run itself, and is another with something more in hand', () => {
    const { run, stems } = stemsOf(6, 'plain');
    const start = stems.find((s) => s.event === null)!;
    const { id: _, ...again } = playFork({ stem: start }, 'plain')!;
    expect(again).toEqual(run);
    const { id: _id, ...richer } = playFork({ stem: start, bits: 200 }, 'plain')!;
    expect(richer.bits).toBeGreaterThan(run.bits);
  });
});

describe('the chooser that goes by worth', () => {
  const by: [number, number, number] = [1, 1, 1];
  const none: [number, number, number] = [-1, -1, -1];
  const worths: Worths = {
    units: { healer: by, archer: [0.1, 0.1, 0.1], telekinetic: none },
    granted: {},
    daemons: { mars: by, hecate: none },
    packets: { leech: { normal: 1, elite: 4, boss: 4 }, hype: { normal: 1, elite: 0, boss: 1 } },
    fights: [5, 6, 6],
  };
  type Stock = Parameters<NonNullable<typeof PLAIN.pickPortBuy>>[0];
  /** The run as the chooser reads it: the last act's map of four hops. */
  const run = (over: object): Run =>
    ({
      currentSectorId: SECTORS[2]!.id,
      nodeMap: { hops: [[], [], [], []], nodes: [{ id: 7, hop: 1, kind: 'port' }], edges: [] },
      currentNodeId: 7,
      bits: 60,
      cache: [],
      cacheHasRoom: true,
      playerHealth: HEALTH.playerHealthMax,
      ...over,
    }) as unknown as Run;
  const bot = valuedStrategy('test', worths, PLAIN);
  const card = (archetype: string) => ({ archetype }) as unknown as UnitTemplate;
  const rng = new RNG(1);

  it('counts the fights still to come, not those behind it', () => {
    expect(toCome(worths, run({}))).toEqual([0, 0, 3]);
    expect(toCome(worths, run({ currentNodeId: PRE_ROOT_NODE_ID }))).toEqual([0, 0, 6]);
    expect(toCome(worths, run({ currentSectorId: SECTORS[1]!.id }))).toEqual([0, 3, 6]);
  });

  it('drafts the card that saves the most, and none that costs', () => {
    expect(bot.pickRecruit([card('archer'), card('healer')], run({}), rng)).toBe(1);
    expect(bot.pickRecruit([card('telekinetic')], run({}), rng)).toBeNull();
    const proud = valuedStrategy('test', worths, PLAIN, { draftBar: 0.2, bitBar: 0 });
    expect(proud.pickRecruit([card('archer')], run({}), rng)).toBeNull();
  });

  it('buys the most worth for its bits, of what it can pay for', () => {
    const stock = {
      daemons: [
        { sold: false, daemonId: 'mars', price: 40 },
        { sold: false, daemonId: 'hecate', price: 1 },
      ],
      units: [{ sold: false, template: card('healer'), price: 30 }],
      packets: [{ sold: false, packetId: 'leech', price: 15 }],
    } as unknown as Stock;
    const buy = (over: object) => bot.pickPortBuy!(stock, run(over), rng);
    expect(buy({})).toEqual({ kind: 'packet', index: 0 });
    expect(buy({ cacheHasRoom: false })).toEqual({ kind: 'unit', index: 0 });
    expect(buy({ bits: 10 })).toBeNull();
  });

  it('keeps a packet for an elite or a boss, unless there is no room', () => {
    const fire = (kind: string, over: object = {}) =>
      bot.pickPacketFire!(
        'preTurn',
        run({
          selectedEncounter: { kind },
          cache: ['leech'],
          hand: [0, 1],
          team: [
            { archetype: 'archer', level: 1 },
            { archetype: 'archer', level: 2 },
          ],
          ...over,
        }),
        rng,
      );
    expect(fire('normal')).toBeNull();
    expect(fire('boss')).toMatchObject({ cacheIndex: 0 });
    expect(fire('normal', { cacheHasRoom: false })).toMatchObject({ cacheIndex: 0 });
    expect(fire('elite', { cache: ['hype'] })).toBeNull();
  });
});
