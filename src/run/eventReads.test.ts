import { describe, expect, it } from 'vitest';
import { Run } from './Run';
import type { RunConfig } from './RunConfig';
import { CHARACTERS } from '../config/characters';
import { DAEMONS, type DaemonConfig } from '../config/daemons';
import type { EventCondition, EventDef, EventEffectOp } from '../config/events';
import { HEALTH } from '../config/health';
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
});
