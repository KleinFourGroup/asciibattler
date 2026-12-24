import { describe, expect, it } from 'vitest';
import { Run } from './Run';
import type { RunConfig } from './RunConfig';
import { CHARACTERS } from '../config/characters';
import { DAEMONS, type DaemonConfig } from '../config/daemons';
import type { EventCondition, EventDef, EventEffectOp } from '../config/events';
import { HEALTH } from '../config/health';
import { getSector } from '../config/sectors';
import { EventBus } from '../core/EventBus';
import type { GameEvents } from '../core/events';

/**
 * What the event phase reads from the run: every condition kind, at the value
 * where its answer turns, and the two readers the event screen calls. No
 * shipped event uses most of these conditions, so no journal and no fuzz run
 * reaches them; the phase's other behaviour is pinned in `Run.test.ts`.
 */

/** The event node's fight roll folded to 0, so a root event always opens. */
const NO_FIGHT: DaemonConfig = {
  id: 'test-no-fight',
  name: 'No Fight',
  description: 'eventCombatChance × 0',
  rules: [{ kind: 'modifier', stat: 'eventCombatChance', op: 'mult', value: 0 }],
};

const EVENT_ID = 'reads';

/** One page with a choice per condition, and a way out at the end. */
function askEvent(conditions: readonly EventCondition[]): EventDef {
  return {
    id: EVENT_ID,
    name: 'The Reads',
    entry: 'ask',
    pages: {
      ask: {
        text: 'the asking page',
        choices: [
          ...conditions.map((condition, i) => ({
            label: `choice ${i}`,
            condition,
            outcomes: [{ next: { kind: 'return-to-map' as const } }],
          })),
          { label: 'leave', outcomes: [{ next: { kind: 'return-to-map' as const } }] },
        ],
      },
      after: {
        text: 'the page after',
        choices: [{ label: 'leave', outcomes: [{ next: { kind: 'return-to-map' as const } }] }],
      },
    },
  };
}

function openRun(catalog: readonly EventDef[], extra: RunConfig = {}): Run {
  return new Run(1, new EventBus<GameEvents>(), {
    firstNodeKind: 'event',
    forcedEventId: EVENT_ID,
    eventCatalog: catalog,
    daemon: NO_FIGHT,
    ...extra,
  });
}

const enterRoot = (run: Run): void =>
  run.dispatch({ kind: 'enterNode', nodeId: run.nodeMap.rootId });

/** Which of `conditions` hold on a run that `prepare` has set up, read as the
 *  player meets them: the choices the page offers. */
function holding(
  conditions: readonly EventCondition[],
  prepare: (run: Run) => void = () => {},
  extra: RunConfig = {},
): boolean[] {
  const run = openRun([askEvent(conditions)], extra);
  prepare(run);
  enterRoot(run);
  expect(run.phase).toBe('event');
  const enabled = run.enabledEventChoices();
  // The way out is always there.
  expect(enabled).toContain(conditions.length);
  return conditions.map((_, i) => enabled.includes(i));
}

describe('an event condition, at the value where its answer turns', () => {
  it('bitsAtLeast', () => {
    const at = (amount: number): EventCondition => ({ kind: 'bitsAtLeast', amount });
    expect(holding([at(6), at(7), at(8)], undefined, { startingBits: 7 })).toEqual([
      true,
      true,
      false,
    ]);
  });

  it('poolHealthAtLeast and poolHealthAtMost', () => {
    const pool = HEALTH.playerHealthMax - 5;
    const least = (amount: number): EventCondition => ({ kind: 'poolHealthAtLeast', amount });
    const most = (amount: number): EventCondition => ({ kind: 'poolHealthAtMost', amount });
    const hurt = (run: Run): void => {
      run.playerHealth = pool;
    };
    expect(holding([least(pool - 1), least(pool), least(pool + 1)], hurt)).toEqual([
      true,
      true,
      false,
    ]);
    expect(holding([most(pool - 1), most(pool), most(pool + 1)], hurt)).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('rosterSizeAtLeast and rosterSizeAtMost', () => {
    const startingRoster = [1, 1, 1].map((level) => ({ archetype: 'mercenary', level }));
    const least = (count: number): EventCondition => ({ kind: 'rosterSizeAtLeast', count });
    const most = (count: number): EventCondition => ({ kind: 'rosterSizeAtMost', count });
    expect(holding([least(2), least(3), least(4)], undefined, { startingRoster })).toEqual([
      true,
      true,
      false,
    ]);
    expect(holding([most(2), most(3), most(4)], undefined, { startingRoster })).toEqual([
      false,
      true,
      true,
    ]);
  });

  it('hasPacket and cacheHasRoom', () => {
    const asked: EventCondition[] = [
      { kind: 'hasPacket', packetId: 'patch' },
      { kind: 'hasPacket', packetId: 'shield' },
      { kind: 'cacheHasRoom' },
    ];
    const one = (run: Run): void => {
      run.cache = ['patch'];
    };
    const full = (run: Run): void => {
      run.cache = Array.from({ length: run.effectiveCacheSize }, () => 'shield');
    };
    expect(holding(asked, one)).toEqual([true, false, true]);
    expect(holding(asked, full)).toEqual([false, true, false]);
  });

  it('hasDaemon', () => {
    const other = DAEMONS.find((d) => d.id !== NO_FIGHT.id)!;
    expect(
      holding([
        { kind: 'hasDaemon', daemonId: NO_FIGHT.id },
        { kind: 'hasDaemon', daemonId: other.id },
      ]),
    ).toEqual([true, false]);
  });

  it('characterIs', () => {
    const [first, second] = [CHARACTERS[0]!, CHARACTERS[1]!];
    const asked: EventCondition[] = [first, second].map((c) => ({
      kind: 'characterIs',
      characterId: c.id,
    }));
    expect(holding(asked, undefined, { character: first })).toEqual([true, false]);
    expect(holding(asked, undefined, { character: second })).toEqual([false, true]);
  });

  it('flagSet takes any value but false; flagIs is strict; both on a flag an event set', () => {
    // The flags are set by a first event and asked by a second, as a chain does.
    const asked: EventCondition[] = [
      { kind: 'flagSet', flag: 'yes' },
      { kind: 'flagSet', flag: 'no' },
      { kind: 'flagSet', flag: 'two' },
      { kind: 'flagSet', flag: 'never' },
      { kind: 'flagIs', flag: 'two', value: 2 },
      { kind: 'flagIs', flag: 'two', value: 3 },
      { kind: 'flagIs', flag: 'yes', value: true },
      { kind: 'flagIs', flag: 'yes', value: 1 },
      { kind: 'flagIs', flag: 'no', value: false },
      { kind: 'flagIs', flag: 'never', value: false },
    ];
    const event = askEvent(asked);
    const setter: EventDef = {
      ...event,
      entry: 'set',
      pages: {
        set: {
          text: 'the setting page',
          choices: [
            {
              label: 'set',
              outcomes: [
                {
                  effects: [
                    { op: 'setFlag', flag: 'yes' },
                    { op: 'setFlag', flag: 'no', value: false },
                    { op: 'setFlag', flag: 'two', value: 2 },
                  ],
                  next: 'ask',
                },
              ],
            },
          ],
        },
        ...event.pages,
      },
    };
    const run = openRun([setter]);
    enterRoot(run);
    run.dispatch({ kind: 'chooseEventOption', choiceIndex: 0 });
    expect(run.activeEvent?.pageId).toBe('ask');
    const enabled = run.enabledEventChoices();
    expect(asked.map((_, i) => enabled.includes(i))).toEqual([
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
      true,
      false,
    ]);
  });

  it('not', () => {
    const inner: EventCondition = { kind: 'bitsAtLeast', amount: 7 };
    const asked: EventCondition[] = [inner, { kind: 'not', condition: inner }];
    expect(holding(asked, undefined, { startingBits: 7 })).toEqual([true, false]);
    expect(holding(asked, undefined, { startingBits: 6 })).toEqual([false, true]);
  });
});

describe("the event screen's two readers", () => {
  it('activeEventPages gives every page of the open event in authored order, the current one among them', () => {
    const catalog = [askEvent([])];
    const run = openRun(catalog);
    expect(run.activeEventPages()).toEqual([]);
    enterRoot(run);
    const pages = run.activeEventPages();
    expect(pages.map((p) => p.text)).toEqual(['the asking page', 'the page after']);
    // By identity, which is how the screen finds it.
    expect(pages.indexOf(run.currentEventPage()!)).toBe(0);
    run.dispatch({ kind: 'chooseEventOption', choiceIndex: 0 });
    expect(run.phase).toBe('map');
    expect(run.activeEventPages()).toEqual([]);
  });

  it('activeEventName is the open event’s name, and null outside the phase', () => {
    const run = openRun([askEvent([])]);
    expect(run.activeEventName).toBeNull();
    enterRoot(run);
    expect(run.activeEventName).toBe('The Reads');
    run.dispatch({ kind: 'chooseEventOption', choiceIndex: 0 });
    expect(run.activeEventName).toBeNull();
  });
});

describe('an id outside the catalogs throws by name', () => {
  const effectRun = (effect: object): Run => {
    const event = askEvent([]);
    const run = openRun([
      {
        ...event,
        pages: {
          ask: {
            text: 't',
            choices: [
              {
                label: 'go',
                outcomes: [{ effects: [effect as EventEffectOp], next: { kind: 'return-to-map' } }],
              },
            ],
          },
        },
      },
    ]);
    enterRoot(run);
    return run;
  };

  it('a daemon', () => {
    const run = effectRun({ op: 'addDaemon', daemonId: 'no-such-daemon' });
    expect(() => run.dispatch({ kind: 'chooseEventOption', choiceIndex: 0 })).toThrow(
      /unknown daemon id 'no-such-daemon'/,
    );
  });

  it('a unit', () => {
    const run = effectRun({ op: 'grantUnit', archetype: 'no-such-unit' });
    expect(() => run.dispatch({ kind: 'chooseEventOption', choiceIndex: 0 })).toThrow(
      /unknown archetype 'no-such-unit'/,
    );
  });

  it('a forced event gone from the catalog since the run was made', () => {
    const catalog = [askEvent([])];
    const run = openRun(catalog);
    catalog.length = 0;
    expect(() => enterRoot(run)).toThrow(/forced event 'reads' left the catalog/);
  });

  it('a saved page its event does not have, on the load', () => {
    const catalog = [askEvent([])];
    const run = openRun(catalog);
    enterRoot(run);
    // Without the test's own daemon, which no load takes.
    const saved = { ...run.toJSON(), daemonIds: [] };
    const load = (pageId: string): Run =>
      Run.fromJSON({ ...saved, activeEvent: { eventId: EVENT_ID, pageId } }, new EventBus(), {
        eventCatalog: catalog,
      });
    expect(load('after').currentEventPage()?.text).toBe('the page after');
    expect(() => load('gone')).toThrow(/event 'reads' has no page 'gone'/);
  });
});

/** An event of one page whose first choice has `outcomes`. */
function oneChoice(outcomes: EventDef['pages'][string]['choices'][number]['outcomes']): EventDef {
  const event = askEvent([]);
  return { ...event, pages: { ask: { text: 't', choices: [{ label: 'go', outcomes }] } } };
}

describe('what an event draws and tells', () => {
  const choose = (run: Run): void => run.dispatch({ kind: 'chooseEventOption', choiceIndex: 0 });
  const toMap = { kind: 'return-to-map' } as const;

  it('each choice draws on a stream of its own, so a page met again can turn out otherwise', () => {
    const run = openRun([
      oneChoice([
        { effects: [{ op: 'setFlag', flag: 'left' }], next: 'ask' },
        { effects: [{ op: 'setFlag', flag: 'right' }], next: 'ask' },
      ]),
    ]);
    enterRoot(run);
    // One stream for all of them would give the first outcome 40 times.
    for (let i = 0; i < 40; i++) choose(run);
    expect([run.eventFlag('left'), run.eventFlag('right')]).toEqual([true, true]);
  });

  it('an outcome alone in its list costs the draw that a list of two does', () => {
    // The unit's level-ups draw after the outcome's draw on the same stream.
    const grant = {
      effects: [{ op: 'grantUnit' as const, archetype: 'mercenary' as const, level: 12 }],
      next: toMap,
    };
    const granted = [[grant], [grant, grant]].map((outcomes) => {
      const run = openRun([oneChoice(outcomes)]);
      enterRoot(run);
      choose(run);
      return run.team.at(-1)!;
    });
    expect(granted[0]!.level).toBe(12);
    expect(granted[0]).toEqual(granted[1]);
  });

  it('the health it gives and takes is announced as a heal and as damage', () => {
    const bus = new EventBus<GameEvents>();
    const seen: string[] = [];
    bus.on('run:poolChanged', ({ before, after, reason }) =>
      seen.push(`${after - before} ${reason}`),
    );
    const event = oneChoice([
      {
        effects: [
          { op: 'damagePool', amount: 5 },
          { op: 'healPool', amount: 2 },
        ],
        next: toMap,
      },
    ]);
    const run = new Run(1, bus, {
      firstNodeKind: 'event',
      forcedEventId: EVENT_ID,
      eventCatalog: [event],
      daemon: NO_FIGHT,
    });
    enterRoot(run);
    choose(run);
    expect(seen).toEqual(['-5 damage', '2 heal']);
  });

  it('the bits it gives are an earning, which a daemon can multiply', () => {
    const gained = (rate: number): number => {
      const run = openRun(
        [oneChoice([{ effects: [{ op: 'gainBits', amount: 10 }], next: toMap }])],
        {
          startingBits: 0,
          daemon: {
            ...NO_FIGHT,
            rules: [
              ...NO_FIGHT.rules!,
              { kind: 'modifier', stat: 'bitsGain', op: 'mult', value: rate },
            ],
          },
        },
      );
      enterRoot(run);
      choose(run);
      return run.bits;
    };
    expect(gained(0)).toBe(0);
    expect(gained(3)).toBe(3 * gained(1));
    expect(gained(1)).toBeGreaterThan(0);
  });

  it('a save holds the flags set and the count of draws taken', () => {
    const run = openRun([
      oneChoice([{ effects: [{ op: 'setFlag', flag: 'two', value: 2 }], next: 'ask' }]),
    ]);
    expect([run.toJSON().eventStep, run.toJSON().eventFlags]).toEqual([0, {}]);
    enterRoot(run);
    choose(run);
    expect(run.toJSON().eventStep).toBe(2);
    expect(run.toJSON().eventFlags).toEqual({ [`visited:${EVENT_ID}`]: true, two: 2 });
  });

  it('a pool event opens from its own hop on', () => {
    // The first event of the first act's shipped pool, given a hop and put
    // back after.
    const sector = getSector(openRun([askEvent([])]).currentSectorId)!;
    const entry = sector.events[0]! as { eventId: string; minHop?: number };
    const was = { ...entry };
    const enterAtHop2 = (minHop: number): Run => {
      entry.minHop = minHop;
      for (let seed = 300; seed < 340; seed++) {
        const run = new Run(seed, new EventBus<GameEvents>(), {
          eventChance: 1,
          daemon: NO_FIGHT,
          eventCatalog: [{ ...askEvent([]), id: entry.eventId }],
        });
        const { nodes, edges, hops } = run.nodeMap;
        const isEvent = (id: number): boolean => nodes.find((n) => n.id === id)?.kind === 'event';
        const edge = edges.find(
          (e) => hops[1]?.includes(e.from) && hops[2]?.includes(e.to) && isEvent(e.to),
        );
        if (edge === undefined) continue;
        run.currentNodeId = edge.from;
        run.dispatch({ kind: 'enterNode', nodeId: edge.to });
        return run;
      }
      throw new Error('no seed in [300, 340) has an event at hop 2');
    };
    try {
      expect(enterAtHop2(2).activeEvent?.eventId).toBe(was.eventId);
      expect(enterAtHop2(3).phase).toBe('battle');
    } finally {
      delete entry.minHop;
      Object.assign(entry, was);
    }
  });
});
