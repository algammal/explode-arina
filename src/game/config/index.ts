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
} as const;

// ─── XP per level (index = level, value = xp needed TO REACH next level) ─────
export const XP_CURVE = [
  100,  // level 1 → 2
  150,  // level 2 → 3
  225,  // level 3 → 4
  338,  // level 4 → 5
  507,  // level 5 → 6
  760,  // level 6 → 7
  1140, // level 7 → 8
  1710, // level 8 → 9
  2565, // level 9 → 10
  9999, // level 10 cap
] as const;
