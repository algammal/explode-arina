import { GameState, CellType, Player, Enemy, GridPosition, ProgressionState, SoloFoe, SoloStage } from '../types';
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

/** The other corners. One against one is played from opposite ends; a short solo stage starts closer. */
const CORNERS: GridPosition[] = [
  { x: CONFIG.GRID_WIDTH - 2, y: CONFIG.GRID_HEIGHT - 2 }, { x: CONFIG.GRID_WIDTH - 2, y: 1 }, { x: 1, y: CONFIG.GRID_HEIGHT - 2 },
];

function buildArena(arenaId: string, corners: GridPosition[]): CellType[][] {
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
        // Safe zones for player (top-left) and enemies (their corners)
        const nearPlayer =
          (x <= 2 && y <= 2) && !(x === 0 || y === 0);
        const nearEnemy =
          corners.some(c => Math.abs(x - c.x) <= 1 && Math.abs(y - c.y) <= 1);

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

function buildEnemy({ hearts, speedFactor, bombCooldownMs, reactionMs, bombRange }: SoloFoe, corner: GridPosition, index: number): Enemy {
  return {
    id: `enemy-${index + 1}`,
    position: { ...corner },
    targetPosition: { ...corner },
    movingDirection: null,
    facingDirection: 'UP',
    isDead: false,
    health: hearts,
    maxHealth: hearts,
    invulnerableUntil: 0,
    speed: CONFIG.MOVEMENT_SPEED * speedFactor,
    maxBombs: 1,
    activeBombs: 0,
    bombRange,
    animState: 'idle',
    lastBombTime: 0,
    bombCooldownMs,
    reactionMs,
    noticesAt: null,
    stuckCounter: 0,
    lastPosition: { ...corner },
    pathTarget: null,
    aiState: 'PATROL',
  };
}

// ─── Factory ──────────────────────────────────────────────────────────────────

export function createInitialState(
  characterId = DEFAULT_CHARACTER_ID,
  arenaId = DEFAULT_ARENA_ID,
  ease: Ease = 0,
  solo: SoloStage | null = null,
): GameState {
  const [far, right, below] = CORNERS;
  const corners = (solo ? [right, below, far] : [far]).slice(0, solo?.foes.length);
  const foes = solo?.foes ?? [{ ...BOT[ease], bombRange: 1 }];
  return {
    status: 'COUNTDOWN',
    arena: buildArena(arenaId, corners),
    arenaId,
    player: buildPlayer(characterId),
    enemies: foes.map((f, i) => buildEnemy(f, corners[i], i)),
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
    solo,
  };
}

// ─── Singleton ────────────────────────────────────────────────────────────────

export const gameState: GameState = createInitialState();

export function resetGameState(characterId?: string, arenaId?: string, ease?: Ease, solo: SoloStage | null = null, gear: Partial<Player> | null = null) {
  const next = createInitialState(
    characterId ?? gameState.player.characterId,
    arenaId ?? gameState.arenaId,
    ease,
    solo,
  );
  Object.assign(next.player, gear);
  // Carry progression across matches
  next.progression = { ...gameState.progression, pendingLevelUp: false, xpEarnedThisMatch: 0 };
  Object.assign(gameState, next);
}
