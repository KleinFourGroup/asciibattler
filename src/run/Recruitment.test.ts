import { describe, it, expect } from 'vitest';
import { RNG } from '../core/RNG';
import { avgTeamLevel, rollOffer, rollArchetypeByRarity, recruitLevelBonus } from './Recruitment';
import {
  ALL_ARCHETYPES,
  DRAFTABLE_ARCHETYPES,
  DRAFTABLE_BY_TIER,
  ARCHETYPE_CONFIG,
} from '../sim/archetypes';
import { RECRUITMENT } from '../config/recruitment';
import { RARITY_TIERS, type UnitRarity } from '../config/units';
import type { UnitTemplate } from '../sim/Unit';

describe('rollOffer', () => {
  it('defaults to 3 units', () => {
    expect(rollOffer(new RNG(1))).toHaveLength(3);
  });

  it('respects an explicit size', () => {
    expect(rollOffer(new RNG(1), 2)).toHaveLength(2);
    expect(rollOffer(new RNG(1), 5)).toHaveLength(5);
  });

  it('not capped at the pool size — duplicates fill by design', () => {
    // Pigeonhole: more slots than draftable archetypes FORCES a duplicate.
    // (A signed call allows dupes — rolled levels/growth differentiate — so
    // no resample fallback is built.)
    const size = DRAFTABLE_ARCHETYPES.length + 5;
    const offer = rollOffer(new RNG(1), size);
    expect(offer).toHaveLength(size);
    const archetypes = offer.map((u) => u.archetype);
    expect(new Set(archetypes).size).toBeLessThan(archetypes.length);
  });

  it('produces only draftable archetypes', () => {
    const offer = rollOffer(new RNG(1), DRAFTABLE_ARCHETYPES.length);
    for (const u of offer) {
      expect(DRAFTABLE_ARCHETYPES).toContain(u.archetype);
    }
  });

  it('every draftable archetype is reachable in the draft pool', () => {
    // The point of the sampler — rogue/healer/mage/catapult (and the player
    // afflicters) must actually appear, not just melee/ranged. The union over
    // many fixed seeds is deterministic, so this is a hard assertion.
    const seen = new Set<string>();
    for (let s = 0; s < 300 && seen.size < DRAFTABLE_ARCHETYPES.length; s++) {
      for (const u of rollOffer(new RNG(s))) seen.add(u.archetype);
    }
    expect([...seen].sort()).toEqual([...DRAFTABLE_ARCHETYPES].sort());
  });

  it('never offers an enemy disruptor or the summon-only Ghoul', () => {
    // The recruit pool's exclusions. These archetypes EXIST (cast by
    // enemies / raised by the Shaman / granted by an event) but are not the
    // player's to draft. Pinned explicitly — a future archetype added without
    // `draftable:false` that leaks into the offer trips this. Two complementary
    // checks: the flag derivation excludes exactly these, and a wide
    // deterministic seed scan never surfaces one in an actual offer.
    // 'prodigy' is the event-grant-only legendary; the beasts are the wilds'
    // enemies; the bandit, taken out of the draft, stays an enemy; the soldier
    // is the mercenary as an enemy only; the draftee is benched; the
    // Generalissimo is act 2's boss.
    const EXCLUDED = [
      'ice_mage', 'warlock', 'luminant', 'banshee', 'ghoul', 'prodigy',
      'wolf', 'giant_rat', 'fox', 'puma', 'tiger', 'bear', 'bandit', 'soldier',
      'draftee', 'generalissimo',
    ] as const;
    for (const a of EXCLUDED) expect(DRAFTABLE_ARCHETYPES).not.toContain(a);
    expect(DRAFTABLE_ARCHETYPES.length).toBe(ALL_ARCHETYPES.length - EXCLUDED.length);
    const seen = new Set<string>();
    for (let s = 0; s < 300; s++) {
      for (const u of rollOffer(new RNG(s), DRAFTABLE_ARCHETYPES.length)) seen.add(u.archetype);
    }
    for (const a of EXCLUDED) expect(seen.has(a)).toBe(false);
  });

  it('every offered unit has its archetype baseStats verbatim (level 1)', () => {
    // Recruits default to level 1 → baseStats exactly (the per-stat
    // level-up rolls only kick in for level > 1, which Run threads via
    // currentFloor). An exhaustive equality check is the cleanest pin.
    const offer = rollOffer(new RNG(1), DRAFTABLE_ARCHETYPES.length);
    for (const u of offer) {
      expect(u.stats).toEqual(ARCHETYPE_CONFIG[u.archetype].baseStats);
    }
  });

  it('size=1 yields a single archetype from the pool', () => {
    const offer = rollOffer(new RNG(1), 1);
    expect(offer).toHaveLength(1);
    expect(DRAFTABLE_ARCHETYPES).toContain(offer[0]!.archetype);
  });

  it('size<=0 yields an empty offer', () => {
    expect(rollOffer(new RNG(1), 0)).toEqual([]);
  });

  it('same seed → same offer', () => {
    expect(rollOffer(new RNG(42))).toEqual(rollOffer(new RNG(42)));
  });

  it('applies a flat numeric level to every card (back-compat / explicit form)', () => {
    const offer = rollOffer(new RNG(1), 3, 4);
    expect(offer.map((u) => u.level)).toEqual([4, 4, 4]);
  });

  it('resolves a level FUNCTION once per card, in order', () => {
    // A function `level` is drawn per card. A deterministic counter
    // (config-free) proves each card gets its own value, in iteration order.
    const seq = [1, 3, 5];
    let i = 0;
    const offer = rollOffer(new RNG(1), 3, () => seq[i++]!);
    expect(offer.map((u) => u.level)).toEqual(seq);
  });

  it('draws the geometric recruit bonus INDEPENDENTLY per card', () => {
    // Reproduce Run's recruit policy (shared base + per-card geometric bonus)
    // with explicit inputs. Under the pre-tweak single-draw-per-offer model
    // every card shared a level, so a mixed-level offer could NEVER occur;
    // seeing one proves the bonus is now per-card. chance=0.9 makes the
    // variation overwhelmingly likely, so the seed scan is a hard assertion.
    const base = 3;
    const chance = 0.9;
    let sawMixedOffer = false;
    for (let s = 0; s < 40 && !sawMixedOffer; s++) {
      const offer = rollOffer(new RNG(s), 3, (r) => base + recruitLevelBonus(r, chance));
      for (const u of offer) expect(u.level).toBeGreaterThanOrEqual(base);
      if (new Set(offer.map((u) => u.level)).size > 1) sawMixedOffer = true;
    }
    expect(sawMixedOffer).toBe(true);
  });
});

/**
 * The rarity-weighted sampler. Distribution expectations are DERIVED
 * from the weights/pools passed in (the balance-proof rule — no hardcoded
 * probability arithmetic); synthetic catalogs pin the mechanics independent of
 * the live tier assignment.
 */
describe('rollArchetypeByRarity (pure core, synthetic catalogs)', () => {
  type Pools = Readonly<Record<UnitRarity, readonly string[]>>;
  type Weights = Readonly<Record<UnitRarity, number>>;
  const pools = (p: Partial<Record<UnitRarity, readonly string[]>>): Pools => ({
    common: [],
    uncommon: [],
    rare: [],
    legendary: [],
    ...p,
  });
  /** Expected tier share, derived the same way the sampler weighs: the tier's
   *  weight over the total across NON-EMPTY tiers. */
  const expectedShare = (tier: UnitRarity, p: Pools, w: Weights): number => {
    const nonEmpty = RARITY_TIERS.filter((t) => p[t].length > 0);
    const total = nonEmpty.reduce((acc, t) => acc + w[t], 0);
    return p[tier].length > 0 ? w[tier] / total : 0;
  };
  const W: Weights = { common: 6, uncommon: 3, rare: 2, legendary: 1 };
  const N = 20_000;
  const TOLERANCE = 0.02; // absolute share tolerance at N=20k, seeded (no flake)

  it('tier frequencies track the weights, renormalized over non-empty tiers', () => {
    // `rare` is EMPTY: its weight must drop out of the denominator entirely
    // (the renormalization proof), not dilute the others.
    const P = pools({ common: ['c1', 'c2'], uncommon: ['u1'], legendary: ['l1'] });
    const rng = new RNG(61);
    const tierCount: Record<string, number> = {};
    const archCount: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const a = rollArchetypeByRarity(rng, P, W);
      const tier = RARITY_TIERS.find((t) => P[t].includes(a))!;
      tierCount[tier] = (tierCount[tier] ?? 0) + 1;
      archCount[a] = (archCount[a] ?? 0) + 1;
    }
    for (const t of RARITY_TIERS) {
      expect(Math.abs((tierCount[t] ?? 0) / N - expectedShare(t, P, W)), t).toBeLessThan(TOLERANCE);
    }
    expect(tierCount.rare ?? 0).toBe(0); // empty tier: never drawn
    // Within-tier uniformity: the two commons split their tier's share evenly.
    const commonShare = expectedShare('common', P, W);
    for (const a of ['c1', 'c2']) {
      expect(Math.abs((archCount[a] ?? 0) / N - commonShare / 2), a).toBeLessThan(TOLERANCE);
    }
  });

  it('a zero-weight NON-EMPTY tier is never drawn (the no-commons shape)', () => {
    const P = pools({ common: ['c1'], uncommon: ['u1'] });
    const rng = new RNG(7);
    for (let i = 0; i < 2_000; i++) {
      expect(rollArchetypeByRarity(rng, P, { ...W, common: 0 })).toBe('u1');
    }
  });

  it('throws loudly when every non-empty tier has zero weight', () => {
    const P = pools({ legendary: ['l1'] });
    expect(() => rollArchetypeByRarity(new RNG(1), P, { ...W, legendary: 0 })).toThrow(
      /zero weight/,
    );
  });

  it('draws exactly 2 per call regardless of tier occupancy (the stream-shape pin)', () => {
    // One populated tier vs three: the stream must advance identically, so
    // the tier assignments shift WHICH archetypes appear, never draw counts.
    const seed = 424242;
    const one = new RNG(seed);
    const many = new RNG(seed);
    rollArchetypeByRarity(one, pools({ common: ['c1'] }), W);
    rollArchetypeByRarity(many, pools({ common: ['c1'], rare: ['r1'], legendary: ['l1'] }), W);
    const ref = new RNG(seed);
    ref.next();
    ref.next();
    expect(one.toJSON()).toEqual(ref.toJSON());
    expect(many.toJSON()).toEqual(ref.toJSON());
  });

  it('consumes exactly 2 draws per slot through rollOffer at level 1', () => {
    const seed = 1234;
    const rng = new RNG(seed);
    rollOffer(rng, 3, 1); // level 1 ⇒ no bonus/level-up draws
    const ref = new RNG(seed);
    for (let i = 0; i < 3 * 2; i++) ref.next();
    expect(rng.toJSON()).toEqual(ref.toJSON());
  });

  it('the live catalog + weights satisfy the sampler precondition (boot sanity)', () => {
    // Derived entirely from config: some tier must be populated AND carry
    // weight, or every offer roll would throw.
    const nonEmpty = RARITY_TIERS.filter((t) => DRAFTABLE_BY_TIER[t].length > 0);
    const total = nonEmpty.reduce((acc, t) => acc + RECRUITMENT.rarityWeights[t], 0);
    expect(total).toBeGreaterThan(0);
  });
});

/**
 * The weighted within-tier pick (the character weight-override seam).
 * Same synthetic-catalog discipline as the sampler block above; the identity
 * pin is a byte-neutrality proof made executable.
 */
describe('within-tier archetype weights', () => {
  type Pools = Readonly<Record<UnitRarity, readonly string[]>>;
  const pools = (p: Partial<Record<UnitRarity, readonly string[]>>): Pools => ({
    common: [],
    uncommon: [],
    rare: [],
    legendary: [],
    ...p,
  });
  const W: Readonly<Record<UnitRarity, number>> = {
    common: 6,
    uncommon: 3,
    rare: 2,
    legendary: 1,
  };
  const N = 20_000;
  const TOLERANCE = 0.02;

  it('default weights select the IDENTICAL archetype off the IDENTICAL draw as rng.pick (the byte-identity pin)', () => {
    // Single-tier pool: draw 1 = the tier roll, draw 2 = the pick. The
    // reference RNG replays draw 1 then applies RNG.pick's exact mapping
    // (`int(0, len−1)`). Any divergence — index mapping OR draw count —
    // fails across the seed scan. This is what keeps every no-override
    // draft stream byte-identical to an unweighted pick.
    const P = pools({ common: ['a', 'b', 'c', 'd', 'e'] });
    for (let seed = 0; seed < 500; seed++) {
      const rng = new RNG(seed);
      const picked = rollArchetypeByRarity(rng, P, W);
      const ref = new RNG(seed);
      ref.next(); // the tier roll
      expect(picked).toBe(P.common[ref.int(0, P.common.length - 1)]!);
      expect(rng.toJSON()).toEqual(ref.toJSON()); // stream alignment after
    }
  });

  it('an explicit all-1 weight map is byte-identical to an absent one', () => {
    const P = pools({ common: ['a', 'b'], rare: ['r1', 'r2', 'r3'] });
    for (let seed = 0; seed < 200; seed++) {
      const bare = new RNG(seed);
      const explicit = new RNG(seed);
      const a = rollArchetypeByRarity(bare, P, W);
      const b = rollArchetypeByRarity(explicit, P, W, { a: 1, b: 1, r1: 1, r2: 1, r3: 1 });
      expect(b).toBe(a);
      expect(explicit.toJSON()).toEqual(bare.toJSON());
    }
  });

  it('weights skew the within-tier split by their ratio (derived, not hardcoded)', () => {
    const weight = 3;
    const P = pools({ common: ['heavy', 'light'] });
    const rng = new RNG(63);
    const count: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const a = rollArchetypeByRarity(rng, P, W, { heavy: weight });
      count[a] = (count[a] ?? 0) + 1;
    }
    const expectedHeavy = weight / (weight + 1); // 1 = light's default weight
    expect(Math.abs((count.heavy ?? 0) / N - expectedHeavy)).toBeLessThan(TOLERANCE);
  });

  it('fractional weights suppress (the Priest mage-0.25 shape)', () => {
    const weight = 0.25;
    const P = pools({ uncommon: ['rare-taste', 'plain'] });
    const rng = new RNG(64);
    const count: Record<string, number> = {};
    for (let i = 0; i < N; i++) {
      const a = rollArchetypeByRarity(rng, P, W, { 'rare-taste': weight });
      count[a] = (count[a] ?? 0) + 1;
    }
    const expectedSuppressed = weight / (weight + 1);
    expect(Math.abs((count['rare-taste'] ?? 0) / N - expectedSuppressed)).toBeLessThan(TOLERANCE);
  });

  it('within-tier weights never leak into the TIER frequencies (the spec lock: rarity levels stay global)', () => {
    // A huge override inside `common` must not change how often `common`
    // itself is drawn — the tier roll reads only the tier weights.
    const P = pools({ common: ['boosted', 'plain'], legendary: ['l1'] });
    const rng = new RNG(65);
    let commons = 0;
    for (let i = 0; i < N; i++) {
      const a = rollArchetypeByRarity(rng, P, W, { boosted: 1000 });
      if (a !== 'l1') commons++;
    }
    const expectedCommonShare = W.common / (W.common + W.legendary);
    expect(Math.abs(commons / N - expectedCommonShare)).toBeLessThan(TOLERANCE);
  });

  it('a weighted pick still consumes exactly 2 draws (the stream-shape pin extended)', () => {
    const seed = 636363;
    const rng = new RNG(seed);
    rollArchetypeByRarity(rng, pools({ common: ['a', 'b'] }), W, { a: 5 });
    const ref = new RNG(seed);
    ref.next();
    ref.next();
    expect(rng.toJSON()).toEqual(ref.toJSON());
  });

  it('throws loudly on a zero-total pool (weight 0 is a bug — blacklist removes instead)', () => {
    const P = pools({ common: ['only'] });
    expect(() => rollArchetypeByRarity(new RNG(1), P, W, { only: 0 })).toThrow(
      /zero total weight/,
    );
  });

  it('rollOffer threads custom pools — an excluded archetype never appears (the blacklist path)', () => {
    // The character call shape: pools pre-filtered by the character blacklist.
    const P = pools({ common: ['mercenary'], uncommon: ['ronin'] });
    for (let s = 0; s < 100; s++) {
      for (const u of rollOffer(new RNG(s), 3, 1, P)) {
        expect(['mercenary', 'ronin']).toContain(u.archetype);
      }
    }
  });

  it('rollOffer threads archetype weights into every slot', () => {
    const P = pools({ common: ['mercenary', 'rogue'] });
    let rogues = 0;
    let total = 0;
    for (let s = 0; s < 2_000; s++) {
      for (const u of rollOffer(new RNG(s), 3, 1, P, { rogue: 3 })) {
        total++;
        if (u.archetype === 'rogue') rogues++;
      }
    }
    expect(Math.abs(rogues / total - 3 / 4)).toBeLessThan(TOLERANCE);
  });

  it('rollOffer given the default pool and no weights is byte-identical to the bare call (the regression pin)', () => {
    for (let s = 0; s < 50; s++) {
      expect(rollOffer(new RNG(s), 3, 1, DRAFTABLE_BY_TIER, {})).toEqual(
        rollOffer(new RNG(s), 3, 1),
      );
    }
  });
});

/**
 * Tier weights as a rollOffer param (the run-stat fold's seam;
 * Patrician's Seal's mult-0 lands through it). Same synthetic-catalog
 * discipline as the within-tier block above.
 */
describe('folded tier weights through the sampler', () => {
  type Pools = Readonly<Record<UnitRarity, readonly string[]>>;
  const pools = (p: Partial<Record<UnitRarity, readonly string[]>>): Pools => ({
    common: [],
    uncommon: [],
    rare: [],
    legendary: [],
    ...p,
  });
  const noCommons: Readonly<Record<UnitRarity, number>> = {
    common: 0,
    uncommon: 3,
    rare: 2,
    legendary: 1,
  };

  it('a zero-weight tier is NEVER drawn — a populated common pool with no mass', () => {
    // Absolute, not statistical: the walk subtracts 0 for the tier (it can
    // never flip roll negative there) and the hardened fallback skips it.
    const P = pools({ common: ['c1', 'c2'], uncommon: ['u1'], legendary: ['l1'] });
    for (let s = 0; s < 2_000; s++) {
      const a = rollArchetypeByRarity(new RNG(s), P, noCommons);
      expect(['u1', 'l1']).toContain(a);
    }
  });

  it('zeroing a tier still consumes exactly 2 draws (the stream-shape pin held)', () => {
    const seed = 646464;
    const rng = new RNG(seed);
    rollArchetypeByRarity(rng, pools({ common: ['c1'], rare: ['r1'] }), noCommons);
    const ref = new RNG(seed);
    ref.next();
    ref.next();
    expect(rng.toJSON()).toEqual(ref.toJSON());
  });

  it('the float-boundary fallback lands in a POSITIVE-weight tier', () => {
    // A stub rng returning 1 (out of the [0,1) contract, deliberately) makes
    // the walk's roll survive every subtraction — the exact shape of the
    // float-rounding edge the fallback exists for. The last NON-EMPTY tier
    // here is legendary at weight 0: an init on the last non-empty tier would
    // hand back a tier holding no probability mass; the init must pick uncommon (the
    // last positive-weight tier).
    const P = pools({ common: ['c1'], uncommon: ['u1'], legendary: ['l1'] });
    const edge = { next: () => 1 } as unknown as RNG;
    const weights: Readonly<Record<UnitRarity, number>> = {
      common: 0,
      uncommon: 2,
      rare: 0,
      legendary: 0,
    };
    expect(rollArchetypeByRarity(edge, P, weights)).toBe('u1');
  });

  it('all-zero weights over the non-empty tiers still throw (the guard survives the param)', () => {
    const P = pools({ common: ['c1'] });
    expect(() => rollArchetypeByRarity(new RNG(1), P, noCommons)).toThrow(
      /every non-empty tier has zero weight/,
    );
  });

  it('rollOffer threads the weights param into every slot', () => {
    const P = pools({ common: ['mercenary'], uncommon: ['ronin'] });
    for (let s = 0; s < 200; s++) {
      for (const u of rollOffer(new RNG(s), 3, 1, P, {}, noCommons)) {
        expect(u.archetype).toBe('ronin');
      }
    }
  });

  it('an explicit config-weight param is byte-identical to the default (the regression pin)', () => {
    for (let s = 0; s < 50; s++) {
      expect(
        rollOffer(new RNG(s), 3, 1, DRAFTABLE_BY_TIER, {}, RECRUITMENT.rarityWeights),
      ).toEqual(rollOffer(new RNG(s), 3, 1));
    }
  });
});

/**
 * Per-slot tier forcing (Idol of Portunus's seam). The forced draw
 * keeps the 2-draws-per-slot shape (tier draw consumed-and-overridden) and
 * degrades gracefully when the forced pool is empty.
 */
describe('forced-tier draws', () => {
  type Pools = Readonly<Record<UnitRarity, readonly string[]>>;
  const pools = (p: Partial<Record<UnitRarity, readonly string[]>>): Pools => ({
    common: [],
    uncommon: [],
    rare: [],
    legendary: [],
    ...p,
  });
  const W: Readonly<Record<UnitRarity, number>> = {
    common: 6,
    uncommon: 3,
    rare: 2,
    legendary: 1,
  };

  it('a forced tier always lands in that tier (absolute across seeds)', () => {
    const P = pools({ common: ['c1', 'c2', 'c3'], legendary: ['l1', 'l2'] });
    for (let s = 0; s < 500; s++) {
      expect(['l1', 'l2']).toContain(rollArchetypeByRarity(new RNG(s), P, W, {}, 'legendary'));
    }
  });

  it('a forced draw still consumes exactly 2 (the stream-shape pin held under forcing)', () => {
    const seed = 656565;
    const rng = new RNG(seed);
    rollArchetypeByRarity(rng, pools({ common: ['c1'], legendary: ['l1', 'l2'] }), W, {}, 'legendary');
    const ref = new RNG(seed);
    ref.next();
    ref.next();
    expect(rng.toJSON()).toEqual(ref.toJSON());
  });

  it('forcing bypasses tier WEIGHTS — a zero-weight tier can still be forced (orthogonal axes)', () => {
    const P = pools({ common: ['c1'], legendary: ['l1'] });
    const zeroLegendary: Readonly<Record<UnitRarity, number>> = {
      common: 6,
      uncommon: 0,
      rare: 0,
      legendary: 0,
    };
    expect(rollArchetypeByRarity(new RNG(9), P, zeroLegendary, {}, 'legendary')).toBe('l1');
  });

  it('character weight overrides still govern INSIDE a forced tier', () => {
    const P = pools({ legendary: ['heavy', 'light'] });
    const N = 20_000;
    const rng = new RNG(66);
    let heavies = 0;
    for (let i = 0; i < N; i++) {
      if (rollArchetypeByRarity(rng, P, W, { heavy: 3 }, 'legendary') === 'heavy') heavies++;
    }
    expect(Math.abs(heavies / N - 3 / 4)).toBeLessThan(0.02);
  });

  it('an EMPTY forced pool degrades to the normal roll, byte-identically (graceful degradation)', () => {
    const P = pools({ common: ['c1', 'c2'], uncommon: ['u1'] });
    for (let s = 0; s < 200; s++) {
      const forced = new RNG(s);
      const bare = new RNG(s);
      expect(rollArchetypeByRarity(forced, P, W, {}, 'legendary')).toBe(
        rollArchetypeByRarity(bare, P, W, {}),
      );
      expect(forced.toJSON()).toEqual(bare.toJSON());
    }
  });

  it('rollOffer forces per SLOT: listed slots pinned, the rest roll free', () => {
    // Real archetype ids — rollOffer materializes units through the catalog
    // (the synthetic-pool discipline: tiers are the param, ids are real).
    const P = pools({ common: ['mercenary'], legendary: ['ronin'] });
    let freeSlotCommons = 0;
    for (let s = 0; s < 300; s++) {
      const offer = rollOffer(new RNG(s), 3, 1, P, {}, W, ['legendary']);
      expect(offer[0]!.archetype).toBe('ronin'); // slot 0 forced, always
      for (const u of offer.slice(1)) if (u.archetype === 'mercenary') freeSlotCommons++;
    }
    expect(freeSlotCommons).toBeGreaterThan(0); // the free slots really roll
  });
});

describe('recruitLevelBonus (the geometric bonus)', () => {
  it('matches P(+k) = (1−c)·c^k over a wide sample (derives c from config)', () => {
    const c = RECRUITMENT.recruitBonusChance;
    const N = 40000;
    const rng = new RNG(12345);
    const counts = new Map<number, number>();
    for (let i = 0; i < N; i++) {
      const b = recruitLevelBonus(rng, c);
      counts.set(b, (counts.get(b) ?? 0) + 1);
    }
    const p = (k: number) => (counts.get(k) ?? 0) / N;
    // toBeCloseTo(_, 1) → within 0.05; comfortably tighter than that at N=40,000.
    expect(p(0)).toBeCloseTo(1 - c, 1);
    expect(p(1)).toBeCloseTo((1 - c) * c, 1);
    expect(p(2)).toBeCloseTo((1 - c) * c * c, 1);
  });

  it('is always ≥ 0 and deterministic per seed', () => {
    for (let s = 0; s < 50; s++) {
      const b = recruitLevelBonus(new RNG(s), RECRUITMENT.recruitBonusChance);
      expect(b).toBeGreaterThanOrEqual(0);
      expect(recruitLevelBonus(new RNG(s), RECRUITMENT.recruitBonusChance)).toBe(b);
    }
  });

  it('chance 0 always yields +0', () => {
    for (let s = 0; s < 20; s++) expect(recruitLevelBonus(new RNG(s), 0)).toBe(0);
  });
});

/** Build a fake roster at the given per-unit levels (stats = baseStats; only
 *  `level` matters to the mean). */
function roster(levels: number[], archetype: 'mercenary' | 'archer' = 'mercenary'): UnitTemplate[] {
  return levels.map((level) => ({
    archetype,
    level,
    stats: { ...ARCHETYPE_CONFIG[archetype].baseStats },
    xp: 0,
  }));
}

describe('avgTeamLevel (recruit basis)', () => {
  it('is the MEAN of roster unit levels', () => {
    expect(avgTeamLevel(roster([2, 4]))).toBe(3);
    expect(avgTeamLevel(roster([1, 1, 1, 1, 6]))).toBe(2);
  });

  it('is 1 for an empty roster (a recruit onto nothing comes in at 1 + bonus)', () => {
    expect(avgTeamLevel([])).toBe(1);
  });
});
