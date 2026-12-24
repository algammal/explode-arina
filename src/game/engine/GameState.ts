import { GameState, CellType, Player, Enemy, ProgressionState } from '../types';
import { CONFIG } from '../config';
import { BOT, Ease, XP_CURVE } from '../config';
import { ARENAS, DEFAULT_ARENA_ID } from '../config/arenas';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from '../config/characters';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function buildProgressionState(): ProgressionState {
  return {
    level: 1,
    xp: 0,
    xpToNext: XP_CURVE[0],
    pendingLevelUp: false,
    xpEarnedThisMatch: 0,
  };
}

function buildArena(arenaId: string): CellType[][] {
  const arenaData = ARENAS.find(a => a.id === arenaId) ?? ARENAS[0];
  const { GRID_WIDTH: W, GRID_HEIGHT: H } = CONFIG;
  const arena: CellType[][] = [];

  for (let y = 0; y < H; y++) {
    const row: CellType[] = [];
    for (let x = 0; x < W; x++) {
      // Outer border + pillar walls
      if (
        y === 0 || y === H - 1 ||
        x === 0 || x === W - 1 ||
        (y % 2 === 0 && x % 2 === 0)
      ) {
        row.push(CellType.WALL);
      } else {
        // Safe zones for player (top-left) and enemy (bottom-right)
        const nearPlayer =
          (x <= 2 && y <= 2) && !(x === 0 || y === 0);
        const nearEnemy =
          (x >= W - 3 && y >= H - 3) && !(x === W - 1 || y === H - 1);

        if (nearPlayer || nearEnemy) {
          row.push(CellType.EMPTY);
        } else {
          row.push(Math.random() < arenaData.blockDensity ? CellType.BLOCK : CellType.EMPTY);
        }
      }
    }
    arena.push(row);
  }
  return arena;
}

function buildPlayer(characterId: string): Player {
  const char = CHARACTERS.find(c => c.id === characterId) ?? CHARACTERS.find(c => c.id === DEFAULT_CHARACTER_ID)!;
  return {
    id: 'player-1',
    position: { x: 1, y: 1 },
    targetPosition: { x: 1, y: 1 },
    movingDirection: null,
    facingDirection: 'DOWN',
    isDead: false,
    health: char.baseHealth,
    maxHealth: char.baseHealth,
    lives: CONFIG.BASE_LIVES,
    invulnerableUntil: 0,
    speed: char.baseSpeed,
    maxBombs: char.baseBombCount,
    activeBombs: 0,
    bombRange: char.baseExplosionRange,
    hasBombControl: char.startsWithRemote ?? false,
    animState: 'idle',
    characterId: char.id,
    damageFlashUntil: 0,
  };
}

function buildEnemy(ease: Ease): Enemy {
  const { hearts, speedFactor, bombCooldownMs, reactionMs } = BOT[ease];
  const { GRID_WIDTH: W, GRID_HEIGHT: H } = CONFIG;
  return {
    id: 'enemy-1',
    position: { x: W - 2, y: H - 2 },
    targetPosition: { x: W - 2, y: H - 2 },
    movingDirection: null,
    facingDirection: 'UP',
    isDead: false,
    health: hearts,
    maxHealth: hearts,
    invulnerableUntil: 0,
    speed: CONFIG.MOVEMENT_SPEED * speedFactor,
    maxBombs: 1,
    activeBombs: 0,
    bombRange: 1,
    animState: 'idle',
    lastBombTime: 0,
    bombCooldownMs,
    reactionMs,
    noticesAt: null,
    stuckCounter: 0,
    lastPosition: { x: W - 2, y: H - 2 },
    pathTarget: null,
    aiState: 'PATROL',
  };
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createInitialState(
  characterId = DEFAULT_CHARACTER_ID,
  arenaId = DEFAULT_ARENA_ID,
  ease: Ease = 0,
): GameState {
  return {
    status: 'COUNTDOWN',
    arena: buildArena(arenaId),
    arenaId,
    player: buildPlayer(characterId),
    enemies: [buildEnemy(ease)],
    bombs: [],
    explosions: [],
    pickups: [],
    progression: buildProgressionState(),
    countdown: 3,
    countdownMs: 0,
    endCause: null,
    lastPickup: null,
    screenShake: 0,
    tally: { crates: 0, pickups: 0, bombs: 0, hits: 0, ms: 0 },
  };
}

// ─── Singleton ────────────────────────────────────────────────────────────────

export const gameState: GameState = createInitialState();

export function resetGameState(characterId?: string, arenaId?: string, ease?: Ease) {
  const next = createInitialState(
    characterId ?? gameState.player.characterId,
    arenaId ?? gameState.arenaId,
    ease,
  );
  // Carry progression across matches
  next.progression = { ...gameState.progression, pendingLevelUp: false, xpEarnedThisMatch: 0 };
  Object.assign(gameState, next);
}
