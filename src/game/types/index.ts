// ─── All game types ────────────────────────────────────────────────────────────

export type GridPosition = { x: number; y: number };

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type AnimState = 'idle' | 'walk' | 'place_bomb' | 'damage' | 'dead' | 'victory';

// ─── Arena ────────────────────────────────────────────────────────────────────

export enum CellType {
  EMPTY = 0,
  WALL  = 1,
  BLOCK = 2,
}

// ─── Entities ─────────────────────────────────────────────────────────────────

export interface Entity {
  id: string;
  position: GridPosition;
}

export interface Player extends Entity {
  isDead: boolean;
  movingDirection: Direction | null;
  targetPosition: GridPosition;
  // Combat
  health: number;
  maxHealth: number;
  lives: number;
  invulnerableUntil: number; // timestamp ms
  // Stats (modified by pickups)
  speed: number;          // tiles/s
  maxBombs: number;
  activeBombs: number;
  bombRange: number;
  hasBombControl: boolean;
  // Visuals
  animState: AnimState;
  characterId: string;
  facingDirection: Direction;
  damageFlashUntil: number; // timestamp ms — blink while > Date.now()
}

export interface Enemy extends Entity {
  isDead: boolean;
  movingDirection: Direction | null;
  targetPosition: GridPosition;
  health: number;
  maxHealth: number;
  invulnerableUntil: number;
  speed: number;
  maxBombs: number;
  activeBombs: number;
  bombRange: number;
  animState: AnimState;
  facingDirection: Direction;
  // AI internal state
  aiState: AIState;
  lastBombTime: number;    // timestamp ms
  bombCooldownMs: number;
  reactionMs: number;      // how long it takes to notice a new danger
  noticesAt: number | null;
  stuckCounter: number;
  lastPosition: GridPosition;
  pathTarget: GridPosition | null;
}

export type AIState =
  | 'PATROL'
  | 'CHASE'
  | 'PLACE_BOMB'
  | 'BREAK_WALL'
  | 'ESCAPE'
  | 'AVOID_EXPLOSION'
  | 'DEAD';

export interface Bomb extends Entity {
  timer: number;          // ms remaining
  explosionRange: number;
  owner: 'player' | 'enemy';
  ownerId: string;        // id of the player or enemy that placed it
  controlled: boolean;    // bomb-control power-up
}

export interface Explosion extends Entity {
  duration: number;       // ms remaining
  owner: 'player' | 'enemy'; // whose bomb made it (decides XP)
  setOffBy?: 'player' | 'enemy'; // whose blast set that bomb off, for a chain reaction
}

/** The blast that decided a game, for the result screen. */
export type BlastCause = Pick<Explosion, 'owner' | 'setOffBy'>;

// ─── Pickups ──────────────────────────────────────────────────────────────────

export type PickupType =
  | 'EXTRA_LIFE'
  | 'BOMB_RANGE'
  | 'BOMB_CONTROL'
  | 'SPEED'
  | 'EXTRA_BOMB';

export interface Pickup extends Entity {
  type: PickupType;
  spawnedAt: number;      // timestamp ms (for floating animation)
}

// ─── Progression ──────────────────────────────────────────────────────────────

export interface ProgressionState {
  level: number;
  xp: number;
  xpToNext: number;
  pendingLevelUp: boolean;
  xpEarnedThisMatch: number;
}

/** What the player did in this game, for challenges and trophies. */
export interface Tally {
  crates: number;
  pickups: number;
  bombs: number;
  hits: number;
  ms: number;
}

// ─── Solo run ─────────────────────────────────────────────────────────────────

export interface SoloFoe {
  hearts: number;
  speedFactor: number;
  bombCooldownMs: number;
  reactionMs: number;
  bombRange: number;
}

/** One short stage of a solo run. */
export interface SoloStage {
  goal: 'knockout' | 'crates' | 'pickups' | 'survive';
  need: number;
  limitMs: number;
  foes: SoloFoe[];
  boss?: boolean;
}

// ─── Root game state ──────────────────────────────────────────────────────────

export type GameStatus = 'PLAYING' | 'GAME_OVER' | 'VICTORY' | 'COUNTDOWN';

export interface GameState {
  status: GameStatus;
  arena: CellType[][];    // [y][x]
  arenaId: string;
  player: Player;
  enemies: Enemy[];
  bombs: Bomb[];
  explosions: Explosion[];
  pickups: Pickup[];
  progression: ProgressionState;
  countdown: number;      // 3→2→1→0 when status=COUNTDOWN
  countdownMs: number;    // ms into the current countdown second
  endCause: BlastCause | null; // the blast behind the last knock-out
  lastPickup: { type: PickupType; id: string } | null; // last one the player collected
  screenShake: number;    // ms remaining
  tally: Tally;
  /** Set in a solo run: the goal and time limit then decide the game. */
  solo: SoloStage | null;
}

// ─── Gift box (architecture placeholder for future shop) ─────────────────────

export type GiftBoxRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface GiftBox {
  id: string;
  rarity: GiftBoxRarity;
  opened: boolean;
  rewards: GiftReward[];
}

export type GiftRewardType = 'coins' | 'xp' | 'skin' | 'character' | 'consumable';

export interface GiftReward {
  type: GiftRewardType;
  id?: string;
  amount?: number;
}

// ─── App-level navigation ─────────────────────────────────────────────────────

export type AppScreen =
  | 'LANDING'
  | 'CHARACTER_SELECT'
  | 'ARENA_SELECT'
  | 'GAME'
  | 'RESULTS';

export interface AppState {
  screen: AppScreen;
  selectedCharacterId: string;
  selectedArenaId: string;
  progression: ProgressionState;
  lastMatchResult: 'VICTORY' | 'GAME_OVER' | null;
  lastMatchXP: number;
}
