// ─── Core Grid & Timing ───────────────────────────────────────────────────────
export const CONFIG = {
  GRID_WIDTH: 11,
  GRID_HEIGHT: 13,
  MOVEMENT_SPEED: 5,       // tiles per second
  BOMB_TIMER: 3000,        // ms before explosion
  EXPLOSION_DURATION: 600, // ms the fire stays on screen
  EXPLOSION_RANGE: 1,      // default range (upgradeable)
  MAX_BOMB_RANGE: 6,
  MAX_SPEED: 10,
  MAX_BOMBS: 5,
  INVULNERABILITY_MS: 1500,
  EXTRA_LIFE_INVULNERABILITY_MS: 2500, // after spending an extra life
  BASE_HEALTH: 3,
  BASE_LIVES: 1,
  BASE_BOMBS: 1,
  ENEMY_SPEED_FACTOR: 0.65,
  ENEMY_BOMB_COOLDOWN: 3500, // ms between enemy bomb placements
  AI_PATH_REFRESH_MS: 600,   // how often AI recalculates path
} as const;

// ─── The bot ──────────────────────────────────────────────────────────────────
/** 0 is the normal bot. A player who has hardly won yet meets a slower one that is late to run from a bomb, with a heart less before the very first win. */
export type Ease = 0 | 1 | 2;
export const BOT: Record<Ease, { hearts: number; speedFactor: number; bombCooldownMs: number; reactionMs: number }> = {
  0: { hearts: 3, speedFactor: CONFIG.ENEMY_SPEED_FACTOR, bombCooldownMs: CONFIG.ENEMY_BOMB_COOLDOWN, reactionMs: 0 },
  1: { hearts: 3, speedFactor: 0.58, bombCooldownMs: 5000, reactionMs: 450 },
  2: { hearts: 2, speedFactor: 0.45, bombCooldownMs: 7000, reactionMs: 1000 },
};
export const easeFor = (gamesWon: number): Ease => (gamesWon === 0 ? 2 : gamesWon < 3 ? 1 : 0);

// ─── Pickup Drop Rates (must sum ≤ 1.0; remainder = nothing) ─────────────────
export const PICKUP_RATES = {
  EXTRA_LIFE:   0.05,
  BOMB_RANGE:   0.15,
  BOMB_CONTROL: 0.10,
  SPEED:        0.15,
  EXTRA_BOMB:   0.15,
} as const;

// ─── XP Awards ────────────────────────────────────────────────────────────────
export const XP_AWARDS = {
  KILL_ENEMY:     150,
  DESTROY_BLOCK:   10,
  COLLECT_PICKUP:  20,
  WIN_MATCH:      200,
  /** A lost game pays by the second, so losing on purpose is never the quick way up. */
  LOSS_PER_SECOND:  1,
  LOSS_MAX:       100,
  /** Times the number of the solo stage just cleared. */
  SOLO_STAGE:      20,
  SOLO_KNOCKOUT:   60,
} as const;

// ─── XP per level (index = level, value = xp needed TO REACH next level) ─────
// A game gives about 550 XP: level 2 after a game or two, 10 after about 60 games, 20 after about 200.
export const XP_CURVE = [
  700, 1400, 2100, 2800, 3500, 4200, 4900, 5600, 6300,             // level 1 → 10
  6600, 6900, 7200, 7500, 7800, 8100, 8400, 8700, 9000, 9300,      // level 10 → 20
  9999, // level 20 cap
] as const;
