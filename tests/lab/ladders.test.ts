import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { DaemonsSchema } from '../../src/config/daemons';
import { resolveDifficultyMultipliers } from '../../src/config/difficulty';
import { EncountersSchema } from '../../src/config/encounters';
import { withEscalation } from '../../src/config/escalation';
import { EventsSchema } from '../../src/config/events';
import { PacketsSchema } from '../../src/config/packets';
import { PRICES } from '../../src/config/prices';
import { resolveExtends, UnitDefsSchema } from '../../src/config/units';
import { RNG } from '../../src/core/RNG';
import { resolveWave, type WaveSpec } from '../../src/run/encounters/wave';
import { DRAFTABLE_ARCHETYPES } from '../../src/sim/archetypes';
import { AbilityDefSchema } from '../../src/sim/effects/schema';
import { StatusDefSchema } from '../../src/sim/effects/statusSchema';
import type { UnitTemplate } from '../../src/sim/Unit';
import { dialsOf, type Dial } from './dials';
import { eventFlags, itemFlags, unitFlags, type Flag } from './flags';
import { escalated, OLD_CATS, OLD_COLUMN, OLD_MARS, OLD_RATS } from './cases';
import { placeOf, wayBack, type Ladder, type Rung } from './ladders';
import { onlyEncounters } from './list';
import { bitsNeeded, reaches } from './reads';
import { combined, pricesUnder } from './under';
import { applyPatch, type Patch } from './patch';
import type { Mean } from './stats';
import type { EventWay } from './ways';
import type { UnitWorth } from './worth';
import type { Offer } from './worthPage';

const config = (file: string): unknown => JSON.parse(readFileSync(`config/${file}`, 'utf8'));
/** The file as the game reads it, or the game's own refusal of it. */
const READ: Record<string, (json: never) => unknown> = {
  'encounters.json': (json) => EncountersSchema.parse(json),
  'units.json': (json) => UnitDefsSchema.parse(resolveExtends(json)),
  'abilities.json': (json) => z.record(z.string(), AbilityDefSchema).parse(json),
  'statuses.json': (json) => z.record(z.string(), StatusDefSchema).parse(json),
  'daemons.json': (json) => DaemonsSchema.parse(json),
  'packets.json': (json) => PacketsSchema.parse(json),
  'events.json': (json) => EventsSchema.parse(json),
};
const after = (file: string, patches: readonly Patch[]): string => {
  const json = config(file);
  for (const patch of patches) applyPatch(json, patch);
  return JSON.stringify(READ[file]!(json as never));
};

const of = (mean: number, se = 0): Mean => ({ n: 100, mean, sd: NaN, se });

describe('what the signed bars flag', () => {
  const unit = (id: string, mean: number, se = 0.05): UnitWorth =>
    ({ unit: id, rarity: 'rare', all: { overAverage: of(mean, se) } }) as unknown as UnitWorth;

  it("a unit surely further than its bar from its rarity's middle", () => {
    // The middle is −0.2. The third is past the bar, and not by two errors.
    const units = [unit('a', -0.2), unit('b', -0.7), unit('c', 0.2), unit('d', 0.3)];
    units.push(unit('e', -0.6));
    expect(unitFlags(units).map((f) => [f.id, f.up])).toEqual([
      ['b', true],
      ['d', false],
    ]);
  });

  it('an item against its own kind, at its price', () => {
    const offer = (item: string, group: Offer['group'], price: number, mean: number): Offer => ({
      item,
      group,
      price,
      saves: of(mean, 0.1),
    });
    const offers = [
      offer('fair', 'fight', 40, 4),
      offer('dear', 'pays', 40, 1.5),
      offer('cheap', 'fight', 10, 2.5),
      offer('other', 'fight', 20, 2),
      // Ten times the daemons' rate, and the only packet there is.
      offer('packet', 'packet', 10, 10),
    ];
    expect(itemFlags(offers).map((f) => [f.id, f.up])).toEqual([
      ['dear', true],
      ['cheap', false],
    ]);
  });

  it('an event one of whose ways is best nearly always, and by enough', () => {
    const way = (event: string, leaves: number, best: number): EventWay =>
      ({ event, labels: [String(leaves)], leaves: of(leaves), best }) as unknown as EventWay;
    const ways = [
      ...[way('one-sided', 3, 1), way('one-sided', 0, 0)],
      ...[way('close', 1.5, 1), way('close', 0, 0)],
      ...[way('split', 5, 0.7), way('split', 0, 0.3)],
      // Two ways that come to the same aren't each other's rival.
      ...[way('same', 3, 1), way('same', 3, 1), way('same', 0.5, 0)],
    ];
    expect(eventFlags(ways).map((f) => f.id)).toEqual(['one-sided', 'same']);
  });
});

describe('the numbers that can be turned', () => {
  const flags: Flag[] = [
    ...(config('encounters.json') as { id: string }[]).flatMap(({ id }) =>
      [true, false].map((up): Flag => ({ kind: 'encounter', id, act: 1, up, says: '' })),
    ),
    ...[...DRAFTABLE_ARCHETYPES, 'prodigy'].flatMap((id) =>
      [true, false].map((up): Flag => ({ kind: 'unit', id, up, says: '' })),
    ),
    ...['daemons', 'packets'].flatMap((list) =>
      (config(`${list}.json`) as Record<string, { id: string }[]>)[list]!.flatMap(({ id }) =>
        [true, false].map((up): Flag => ({ kind: 'item', id, up, says: '' })),
      ),
    ),
    ...(config('events.json') as { id: string }[]).map(({ id }): Flag => ({
      kind: 'event',
      id,
      says: '',
    })),
  ];
  it('reach the game: every dose of every dial of everything changes its file', () => {
    let doses = 0;
    const asIs: Record<string, string> = {};
    const wrong: string[] = [];
    for (const flag of flags)
      for (const dial of dialsOf(flag))
        for (const dose of dial.doses) {
          const patch = dial.patch(dose);
          const file = patch[0]![0];
          asIs[file] ??= after(file, []);
          const called = `${flag.id}, ${dial.name}: ${dial.now} to ${dose}`;
          try {
            if (after(file, patch) === asIs[file]) wrong.push(`${called}: nothing changed`);
          } catch (e) {
            wrong.push(`${called}: ${(e as Error).message.replace(/\s+/g, ' ')}`);
          }
          doses++;
        }
    expect(wrong).toEqual([]);
    expect(doses).toBeGreaterThan(1000);
  });

  it('a dose of bodies or of levels is what the game then fields', () => {
    const squad = Array.from({ length: 10 }, () => ({ level: 10 })) as unknown as UnitTemplate[];
    const fielded = (patches: readonly Patch[]): [bodies: number, level: number] => {
      const json = config('encounters.json');
      for (const patch of patches) applyPatch(json, patch);
      const wolfpack = (json as { id: string; waves: { body: { spec: WaveSpec }[] }[] }[]).find(
        (e) => e.id === 'wolfpack',
      )!;
      const { spec } = wolfpack.waves[0]!.body[0]!;
      const wave = resolveWave(spec, { roster: squad, handSize: 6 }, new RNG(1));
      return [wave.length, wave.reduce((sum, u) => sum + u.level, 0) / wave.length / 10];
    };
    const dials = dialsOf({ kind: 'encounter', id: 'wolfpack', act: 1, up: true, says: '' });
    const dial = (name: string): Dial => dials.find((d) => d.name.startsWith(name))!;
    const [bodies, level] = fielded([]);
    expect(dial('bodies').now).toBe(bodies);
    expect(dial('levels').now).toBeCloseTo(level, 1);
    expect(fielded(dial('bodies').patch(12))[0]).toBe(12);
    expect(fielded(dial('bodies').patch(12))[1]).toBeCloseTo(level, 1);
    expect(fielded(dial('levels').patch(2))).toEqual([bodies, expect.closeTo(2, 1)]);
  });

  it('a unit made stronger shoots sooner and farther', () => {
    const catapult = dialsOf({ kind: 'unit', id: 'catapult', up: true, says: '' });
    const doses = (name: string): readonly number[] =>
      catapult.find((d) => d.name === `catapult_shot: ${name}`)!.doses;
    expect(doses('cooldownSeconds')).toEqual([2.25, 1.5]);
    expect(doses('rangeCells')).toEqual([8, 10]);
  });

  it('an old setting is what the game read then', () => {
    const wave = (patch: Patch, id: string): WaveSpec => {
      const json = config('encounters.json') as object[];
      applyPatch(json, patch);
      const { waves } = EncountersSchema.parse(json).find((e) => e.id === id)!;
      return (waves[0] as unknown as { body: { spec: WaveSpec }[] }).body[0]!.spec;
    };
    // Six in hand against a squad all at level 10.
    const squad = Array.from({ length: 10 }, () => ({ level: 10 })) as unknown as UnitTemplate[];
    const [cats, rats, column] = [
      wave(OLD_CATS, 'cats'),
      wave(OLD_RATS, 'rats-nest'),
      wave(OLD_COLUMN, 'infernalColumn'),
    ].map((spec) => resolveWave(spec, { roster: squad, handSize: 6 }, new RNG(1)));
    expect(cats!.length).toBe(11);
    expect(cats!.filter((u) => u.archetype === 'tiger')).toHaveLength(2);
    expect(rats!.length).toBe(12);
    expect(Math.max(...rats!.map((u) => u.level))).toBeLessThan(20);
    expect(column!.length).toBe(9);
    expect(after('daemons.json', [OLD_MARS])).toContain('"magic":{"add":8}');
  });

  it("a level of Escalation as the game's own difficulty is that level", () => {
    const json = config('difficulty.json') as Record<string, number>;
    const at = (d: Record<string, number>): number[] => [
      d['waveSizeMultiplier']!,
      d['levelBudgetMultiplier']!,
      d['bitsMultiplier']!,
      d['enemyMoraleMultiplier']!,
    ];
    const base = resolveDifficultyMultipliers();
    const { waveSize, levelBudget, bits, enemyMorale } = withEscalation(base, 3);
    for (const patch of escalated(3)) applyPatch(json, patch);
    expect(at(json)).toEqual([waveSize, levelBudget, bits, enemyMorale]);
    expect(bits).toBe(0.75);
  });

  it('only a change to encounters stays with them', () => {
    expect(onlyEncounters([OLD_CATS, OLD_RATS])).toEqual(new Set(['cats', 'rats-nest']));
    expect(onlyEncounters([OLD_CATS, OLD_MARS])).toBeNull();
  });

  it("a flag's way back is its aim for an encounter, and the least change for the rest", () => {
    const at = (dial: string, to: number, mean: number, shared?: string): Rung => ({
      dial,
      from: 4,
      to,
      patch: [],
      reads: of(mean, 0.1),
      ...(shared === undefined ? {} : { shared }),
    });
    const ladder = (kind: Flag['kind'], rungs: Rung[]): Ladder => ({
      flag: { kind, id: 'any', says: '' },
      measures: '',
      aim: 1,
      band: [0.5, 2],
      now: of(4),
      rungs,
    });
    const rungs = [
      at('price', 5, 1.5),
      at('strength', 3, 2.1),
      at('strength', 2, 1.6),
      at('strength', 1, 1.1),
      at('duration', 3.5, 1.05, 'all poison'),
    ];
    const pick = (kind: Flag['kind'], some = rungs): string => {
      const { dial, to } = wayBack(ladder(kind, some))!;
      return `${dial} ${to}`;
    };
    expect(pick('encounter')).toBe('strength 1');
    expect(pick('item')).toBe('strength 2');
    expect(pick('item', rungs.slice(0, 2))).toBe('price 5');
    expect(pick('item', rungs.slice(1, 2))).toBe('strength 3');
    expect(wayBack(ladder('unit', rungs.slice(4)))).toBeNull();
  });

  it('a change to what others use too reaches past the thing', () => {
    const past = (kind: Flag['kind'], id: string, file: string, path: string[]): boolean =>
      reaches({ kind, id }, [[file, path, 1] as unknown as Patch]);
    expect(past('unit', 'mage', 'units.json', ['mage', 'baseStats'])).toBe(false);
    expect(past('unit', 'mage', 'units.json', ['archer', 'baseStats'])).toBe(true);
    // The soldier and the draftee are mercenaries, sword and all.
    expect(past('unit', 'mercenary', 'units.json', ['mercenary', 'baseStats'])).toBe(true);
    expect(past('unit', 'mercenary', 'abilities.json', ['sword', 'rangeCells'])).toBe(true);
    expect(past('unit', 'catapult', 'abilities.json', ['catapult_shot', 'rangeCells'])).toBe(false);
    expect(past('item', 'venom', 'statuses.json', ['poison', 'durationSeconds'])).toBe(true);
    expect(past('item', 'mars', 'daemons.json', ['daemons', 'mars', 'rules'])).toBe(false);
    expect(past('item', 'mars', 'prices.json', ['daemons', 'byId'])).toBe(false);
  });

  it("an event's price is read on runs that can pay it today and under the change", () => {
    const flag = { kind: 'event', id: 'prodigy', says: '' } as const;
    const asks = dialsOf(flag).find((d) => d.name.startsWith('spendBits'))!;
    expect(asks.doses.map((to) => bitsNeeded('prodigy', asks.patch(to)))).toEqual(
      asks.doses.map((to) => Math.max(asks.now, to)),
    );
    expect(bitsNeeded('prodigy', [OLD_CATS])).toBeNull();
    const gives = dialsOf({ ...flag, id: 'orange-mob' })[0]!;
    expect(bitsNeeded('orange-mob', gives.patch(9))).toBeNull();
  });

  it('two changed prices both stand on one list', () => {
    const price = (list: 'daemons' | 'packets', id: string, to: number): Patch[] => [
      ['prices.json', [list, 'byId'], { ...PRICES[list].byId, [id]: to }],
    ];
    const rows = [price('packets', 'patch', 45), price('daemons', 'mars', 86), [OLD_CATS]];
    const under = pricesUnder(combined([...rows, price('packets', 'venom', 40)]));
    expect(under.packets.byId).toEqual({ ...PRICES.packets.byId, patch: 45, venom: 40 });
    expect(under.daemons.byId).toEqual({ ...PRICES.daemons.byId, mars: 86 });
    expect(combined(rows)).toContainEqual(OLD_CATS);
  });

  it('a reading is out, on the line or in its band by two standard errors', () => {
    expect(placeOf(of(3, 0.4), [0, 2])).toBe('out');
    expect(placeOf(of(2.5, 0.4), [0, 2])).toBe('on the line');
    expect(placeOf(of(1.5, 0.4), [0, 2])).toBe('on the line');
    expect(placeOf(of(1, 0.4), [0, 2])).toBe('in its band');
  });
});
