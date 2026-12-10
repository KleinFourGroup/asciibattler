import { describe, it, expect } from 'vitest';
import { colorForTeam, isDestructibleObstacle, spriteColorForUnit } from './spriteColor';
import { COLORS } from './palette';

/**
 * The destructible-wall/cover VISUAL TELL. A breakable wall/cover shares
 * its glyph (`#` / `╥`) with an indestructible one, so it's colored CRACKED_STONE
 * to tell them apart. The color LOGIC lives in a THREE-free module precisely so
 * it's proven here (the actual render is browser-verified). Balance-proof: keyed
 * off the catalog predicates, never a hardcoded id set.
 */
describe('spriteColorForUnit — the destructible tell', () => {
  it('colorForTeam keeps the team/stone base colors', () => {
    expect(colorForTeam('player')).toBe(COLORS.TERMINAL_GREEN);
    expect(colorForTeam('enemy')).toBe(COLORS.NEON_RED);
    expect(colorForTeam('scenery')).toBe(COLORS.TERMINAL_STONE);
  });

  it('isDestructibleObstacle is true ONLY for destructible walls/cover (not rubble, not solid walls)', () => {
    expect(isDestructibleObstacle('wall_destructible')).toBe(true);
    expect(isDestructibleObstacle('half_cover_destructible')).toBe(true);
    // Indestructible walls/cover: no HP pool → not the tell target.
    expect(isDestructibleObstacle('wall')).toBe(false);
    expect(isDestructibleObstacle('half_cover')).toBe(false);
    // Rubble is destructible BUT auto-target debris with its own glyph → excluded.
    expect(isDestructibleObstacle('rubble_1x1')).toBe(false);
    expect(isDestructibleObstacle('rubble_2x2')).toBe(false);
    // A combatant is not a neutral obstacle at all.
    expect(isDestructibleObstacle('mercenary')).toBe(false);
  });

  it('paints a destructible wall/cover CRACKED_STONE; everything else keeps its base color', () => {
    expect(
      spriteColorForUnit({ team: 'scenery', archetype: 'wall_destructible', campId: null }),
    ).toBe(COLORS.CRACKED_STONE);
    expect(
      spriteColorForUnit({ team: 'scenery', archetype: 'half_cover_destructible', campId: null }),
    ).toBe(COLORS.CRACKED_STONE);
    // Indestructible walls + rubble stay the inert stone (rubble is distinct by glyph).
    expect(spriteColorForUnit({ team: 'scenery', archetype: 'wall', campId: null })).toBe(
      COLORS.TERMINAL_STONE,
    );
    expect(spriteColorForUnit({ team: 'scenery', archetype: 'rubble_1x1', campId: null })).toBe(
      COLORS.TERMINAL_STONE,
    );
    // Combatants are untouched by the tell.
    expect(spriteColorForUnit({ team: 'player', archetype: 'mercenary', campId: null })).toBe(
      COLORS.TERMINAL_GREEN,
    );
    expect(spriteColorForUnit({ team: 'enemy', archetype: 'bandit', campId: null })).toBe(
      COLORS.NEON_RED,
    );
  });

  it('an ACTIVE neutral (camp member) is TERMINAL_AMBER, the third-faction tell', () => {
    // A camp bandit shares the enemy bandit's glyph — the color IS the tell.
    expect(spriteColorForUnit({ team: 'camp', archetype: 'bandit', campId: 1 })).toBe(
      COLORS.TERMINAL_AMBER,
    );
    // The camp tint wins over the cracked tell (structurally impossible
    // today — camp defs are combatants — but the precedence is deliberate).
    expect(
      spriteColorForUnit({ team: 'camp', archetype: 'wall_destructible', campId: 2 }),
    ).toBe(COLORS.TERMINAL_AMBER);
    // A combatant with a campId is not a thing (campId rides team 'camp'
    // only), but the team check keeps the faction colors authoritative anyway.
    expect(spriteColorForUnit({ team: 'enemy', archetype: 'bandit', campId: null })).toBe(
      COLORS.NEON_RED,
    );
  });
});

describe('a totem wears the hue of the status its aura gives', () => {
  // Written out by hand from config/abilities.json: Mend and Wellspring give
  // rejuvenate, Wither gives frailty.
  const EXPECTED: Record<string, string> = {
    totem_healing: COLORS.REGEN_GREEN,
    totem_wellspring: COLORS.REGEN_GREEN,
    totem_frailty: COLORS.FRAILTY_INDIGO,
  };

  it('each shipped totem, and over the cracked-stone tell it would otherwise take', () => {
    for (const [archetype, hex] of Object.entries(EXPECTED)) {
      expect(spriteColorForUnit({ team: 'scenery', archetype, campId: null }), archetype).toBe(hex);
      expect(isDestructibleObstacle(archetype), `${archetype} is breakable`).toBe(true);
    }
  });

  it('the control: scenery that carries no aura keeps stone or cracked stone', () => {
    expect(spriteColorForUnit({ team: 'scenery', archetype: 'wall', campId: null })).toBe(COLORS.TERMINAL_STONE);
    expect(spriteColorForUnit({ team: 'scenery', archetype: 'wall_destructible', campId: null })).toBe(
      COLORS.CRACKED_STONE,
    );
  });
});
