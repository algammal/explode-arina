/**
 * AISystem — BFS-assisted state-machine AI for the enemy.
 *
 * States:
 *   PATROL         — wander, try to move toward player
 *   CHASE          — player is visible and reachable, close the gap
 *   PLACE_BOMB     — adjacent to player, lay a bomb
 *   ESCAPE         — just placed a bomb, run to safe cell
 *   AVOID_EXPLOSION — danger zone detected, flee
 *   DEAD           — do nothing
 */

import { Enemy, CellType, GridPosition, Direction } from '../types';
import { CONFIG } from '../config';
import { gameState } from './GameState';

// ─── BFS ──────────────────────────────────────────────────────────────────────

function key(x: number, y: number) { return `${x},${y}`; }

const DIR_OFFSETS: Record<Direction, [number, number]> = {
  UP: [0, -1], DOWN: [0, 1], LEFT: [-1, 0], RIGHT: [1, 0],
};

/** Puts `preferred` first so BFS favors continuing the same direction when paths tie in length. */
function orderedDirs(preferred?: Direction | null): [number, number][] {
  const base: [number, number][] = [[0,-1],[0,1],[-1,0],[1,0]];
  if (!preferred) return base;
  const [px, py] = DIR_OFFSETS[preferred];
  return [[px, py], ...base.filter(([dx, dy]) => dx !== px || dy !== py)];
}

/** Returns the shortest path from `start` to `goal`, or [] if unreachable.
 *  `preferredDir` only breaks ties between equally-short paths — it never
 *  overrides a strictly shorter route. */
export function bfs(
  start: GridPosition,
  goal: GridPosition,
  walkable: (x: number, y: number) => boolean,
  preferredDir?: Direction | null,
): GridPosition[] {
  const startK = key(start.x, start.y);
  const goalK  = key(goal.x, goal.y);
  if (startK === goalK) return [];

  const visited = new Set<string>([startK]);
  const parent  = new Map<string, GridPosition>();
  const queue: GridPosition[] = [start];

  const DIRS = orderedDirs(preferredDir);

  while (queue.length) {
    const cur = queue.shift()!;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nk = key(nx, ny);
      if (visited.has(nk)) continue;
      if (!walkable(nx, ny))  continue;
      visited.add(nk);
      parent.set(nk, cur);
      if (nk === goalK) {
        // Reconstruct path (not including start)
        const path: GridPosition[] = [];
        let c: GridPosition = { x: nx, y: ny };
        while (key(c.x, c.y) !== startK) {
          path.unshift(c);
          c = parent.get(key(c.x, c.y))!;
        }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return [];
}

/** Returns set of cells in current explosion + bomb blast footprints. */
function dangerCells(): Set<string> {
  const danger = new Set<string>();
  for (const exp of gameState.explosions) {
    danger.add(key(exp.position.x, exp.position.y));
  }
  for (const bomb of gameState.bombs) {
    danger.add(key(bomb.position.x, bomb.position.y));
    const dirs: [number,number][] = [[0,-1],[0,1],[-1,0],[1,0]];
    for (const [dx, dy] of dirs) {
      for (let r = 1; r <= bomb.explosionRange; r++) {
        const bx = bomb.position.x + dx * r;
        const by = bomb.position.y + dy * r;
        if (bx < 0 || bx >= CONFIG.GRID_WIDTH || by < 0 || by >= CONFIG.GRID_HEIGHT) break;
        if (gameState.arena[by][bx] === CellType.WALL) break;
        danger.add(key(bx, by));
        if (gameState.arena[by][bx] === CellType.BLOCK) break;
      }
    }
  }
  return danger;
}

function isWalkable(x: number, y: number, ignoreBombs = false): boolean {
  if (x < 0 || x >= CONFIG.GRID_WIDTH || y < 0 || y >= CONFIG.GRID_HEIGHT) return false;
  const cell = gameState.arena[y][x];
  if (cell === CellType.WALL || cell === CellType.BLOCK) return false;
  if (!ignoreBombs && gameState.bombs.some(b => b.position.x === x && b.position.y === y)) return false;
  return true;
}

/**
 * BFS over empty, reachable cells from `from`; returns the first destructible
 * BLOCK found touching that reachable region, plus the empty tile to bomb it
 * from. Lets a walled-in enemy find its way out instead of idling forever.
 */
function findNearestDestructible(from: GridPosition): { standTile: GridPosition; blockPos: GridPosition } | null {
  const visited = new Set<string>([key(from.x, from.y)]);
  const queue: GridPosition[] = [from];
  const DIRS: [number, number][] = [[0,-1],[0,1],[-1,0],[1,0]];

  while (queue.length) {
    const cur = queue.shift()!;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (nx < 0 || nx >= CONFIG.GRID_WIDTH || ny < 0 || ny >= CONFIG.GRID_HEIGHT) continue;
      if (gameState.arena[ny][nx] === CellType.BLOCK) {
        return { standTile: cur, blockPos: { x: nx, y: ny } };
      }
      const nk = key(nx, ny);
      if (visited.has(nk) || !isWalkable(nx, ny, true)) continue;
      visited.add(nk);
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function manhattan(a: GridPosition, b: GridPosition): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}

function gridPos(pos: GridPosition): GridPosition {
  return { x: Math.round(pos.x), y: Math.round(pos.y) };
}

/** Find the nearest safe cell (not in danger, walkable). */
function findSafeCell(from: GridPosition, danger: Set<string>): GridPosition | null {
  if (!danger.has(key(from.x, from.y))) return from;

  const visited = new Set<string>([key(from.x, from.y)]);
  const queue: GridPosition[] = [from];
  const DIRS: [number,number][] = [[0,-1],[0,1],[-1,0],[1,0]];

  while (queue.length) {
    const cur = queue.shift()!;
    for (const [dx, dy] of DIRS) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const nk = key(nx, ny);
      if (visited.has(nk)) continue;
      if (!isWalkable(nx, ny, true)) continue;
      visited.add(nk);
      if (!danger.has(nk)) return { x: nx, y: ny };
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

// ─── Main AI update (called when enemy reaches its target tile) ───────────────

export function tickAI(enemy: Enemy, now: number): void {
  if (enemy.isDead || enemy.aiState === 'DEAD') return;

  const ePos   = gridPos(enemy.position);
  const player = gameState.player;
  const pPos   = gridPos(player.position);
  const danger = dangerCells();
  const inDanger = danger.has(key(ePos.x, ePos.y));

  // ── Detect being stuck ─────────────────────────────────────────────────────
  if (
    ePos.x === Math.round(enemy.lastPosition.x) &&
    ePos.y === Math.round(enemy.lastPosition.y)
  ) {
    enemy.stuckCounter++;
  } else {
    enemy.stuckCounter = 0;
    enemy.lastPosition = { ...ePos };
  }

  // ── State transitions ──────────────────────────────────────────────────────
  const canBomb = enemy.activeBombs < enemy.maxBombs &&
    (now - enemy.lastBombTime) > enemy.bombCooldownMs;

  if (!inDanger) {
    enemy.noticesAt = null;
  } else if (enemy.aiState !== 'ESCAPE' && enemy.aiState !== 'AVOID_EXPLOSION') {
    // A gentle bot stands there for a moment first. From its own bomb it runs at once.
    enemy.noticesAt ??= now + enemy.reactionMs;
    if (now < enemy.noticesAt) {
      enemy.movingDirection = null;
      enemy.animState = 'idle';
      return;
    }
  }

  if (inDanger) {
    enemy.aiState = 'AVOID_EXPLOSION';
  } else if (enemy.aiState === 'ESCAPE') {
    // Stay in ESCAPE until we're safe
    if (!inDanger) {
      enemy.aiState = 'PATROL';
      enemy.pathTarget = null; // otherwise PATROL keeps beelining for this stale escape point forever
    }
  } else if (enemy.aiState === 'BREAK_WALL') {
    // Stay here; the block below handles arrival and bombing.
  } else {
    const dist = manhattan(ePos, pPos);
    if (dist <= 1 && canBomb) {
      enemy.aiState = 'PLACE_BOMB';
    } else {
      const pathToPlayer = bfs(ePos, pPos, (x, y) => isWalkable(x, y) && !danger.has(key(x, y)));
      const walledIn = pathToPlayer.length === 0 && dist > 1;
      const nearestBlock = walledIn && canBomb ? findNearestDestructible(ePos) : null;
      if (nearestBlock) {
        // No route to the player — free the enemy by bombing a nearby wall.
        enemy.aiState = 'BREAK_WALL';
        enemy.pathTarget = nearestBlock.standTile;
      } else {
        enemy.aiState = dist <= 5 ? 'CHASE' : 'PATROL';
        enemy.pathTarget = null; // always track the player directly here, never a stale target
      }
    }
  }

  // ── PLACE_BOMB ─────────────────────────────────────────────────────────────
  if (enemy.aiState === 'PLACE_BOMB') {
    // Verify we have an escape route before placing
    const tempDanger = new Set(danger);
    // Simulate bomb footprint
    const dirs: [number,number][] = [[0,-1],[0,1],[-1,0],[1,0]];
    tempDanger.add(key(ePos.x, ePos.y));
    for (const [dx, dy] of dirs) {
      for (let r = 1; r <= enemy.bombRange; r++) {
        const bx = ePos.x + dx * r;
        const by = ePos.y + dy * r;
        if (!isWalkable(bx, by, true)) break;
        tempDanger.add(key(bx, by));
      }
    }
    const safeEscape = findSafeCell(ePos, tempDanger);
    if (safeEscape) {
      // Place bomb
      gameState.bombs.push({
        id: `bomb-${enemy.id}-${now}`,
        position: { ...ePos },
        timer: CONFIG.BOMB_TIMER,
        explosionRange: enemy.bombRange,
        owner: 'enemy',
        ownerId: enemy.id,
        controlled: false,
      });
      enemy.activeBombs++;
      enemy.lastBombTime = now;
      enemy.aiState = 'ESCAPE';
      enemy.pathTarget = safeEscape;
      enemy.animState = 'place_bomb';
    } else {
      // No escape — don't bomb, just chase
      enemy.aiState = 'CHASE';
    }
  }

  // ── BREAK_WALL — arrived at the staging tile, bomb the adjacent block ─────
  if (
    enemy.aiState === 'BREAK_WALL' &&
    enemy.pathTarget &&
    ePos.x === enemy.pathTarget.x &&
    ePos.y === enemy.pathTarget.y
  ) {
    const dirs: [number, number][] = [[0,-1],[0,1],[-1,0],[1,0]];
    const stillThere = dirs.some(([dx, dy]) => {
      const bx = ePos.x + dx;
      const by = ePos.y + dy;
      return bx >= 0 && bx < CONFIG.GRID_WIDTH && by >= 0 && by < CONFIG.GRID_HEIGHT &&
        gameState.arena[by][bx] === CellType.BLOCK;
    });

    if (!stillThere) {
      // Something else destroyed it already — resume normal behavior.
      enemy.aiState = 'PATROL';
      enemy.pathTarget = null;
    } else if (canBomb) {
      const tempDanger = new Set(danger);
      tempDanger.add(key(ePos.x, ePos.y));
      for (const [dx, dy] of dirs) {
        for (let r = 1; r <= enemy.bombRange; r++) {
          const bx = ePos.x + dx * r;
          const by = ePos.y + dy * r;
          if (!isWalkable(bx, by, true)) break;
          tempDanger.add(key(bx, by));
        }
      }
      const safeEscape = findSafeCell(ePos, tempDanger);
      if (safeEscape) {
        gameState.bombs.push({
          id: `bomb-${enemy.id}-${now}`,
          position: { ...ePos },
          timer: CONFIG.BOMB_TIMER,
          explosionRange: enemy.bombRange,
          owner: 'enemy',
          ownerId: enemy.id,
          controlled: false,
        });
        enemy.activeBombs++;
        enemy.lastBombTime = now;
        enemy.aiState = 'ESCAPE';
        enemy.pathTarget = safeEscape;
        enemy.animState = 'place_bomb';
      }
    }
  }

  // ── Choose next tile ───────────────────────────────────────────────────────
  let nextStep: GridPosition | null = null;

  if (enemy.aiState === 'AVOID_EXPLOSION' || enemy.aiState === 'ESCAPE') {
    const safe = findSafeCell(ePos, danger);
    if (safe) {
      const path = bfs(ePos, safe, (x, y) => isWalkable(x, y, false));
      nextStep = path[0] ?? null;
    }
  } else if (enemy.aiState === 'CHASE' || enemy.aiState === 'PATROL' || enemy.aiState === 'BREAK_WALL') {
    const goal = enemy.aiState === 'CHASE' ? pPos : (enemy.pathTarget ?? pPos);
    const path = bfs(ePos, goal, (x, y) => {
      if (!isWalkable(x, y)) return false;
      if (danger.has(key(x, y))) return false;
      return true;
    }, enemy.movingDirection);
    nextStep = path[0] ?? null;
    // Beside the player is close enough: on the same tile it would hide them.
    const taken = (p: GridPosition) => [pPos, player.targetPosition].some(t => t.x === p.x && t.y === p.y);
    if (nextStep && taken(nextStep)) nextStep = null;

    // Stuck recovery — pick any safe adjacent tile
    if (!nextStep || enemy.stuckCounter > 8) {
      const DIRS: [number,number][] = [[0,-1],[0,1],[-1,0],[1,0]];
      const options = DIRS
        .map(([dx, dy]) => ({ x: ePos.x + dx, y: ePos.y + dy }))
        .filter(p => isWalkable(p.x, p.y) && !danger.has(key(p.x, p.y)) && !taken(p));
      if (options.length) {
        nextStep = options[Math.floor(Math.random() * options.length)];
        enemy.stuckCounter = 0;
      }
    }
  }

  if (nextStep) {
    enemy.targetPosition = nextStep;
    const dx = nextStep.x - ePos.x;
    const dy = nextStep.y - ePos.y;
    if (dx > 0) { enemy.movingDirection = 'RIGHT'; enemy.facingDirection = 'RIGHT'; }
    else if (dx < 0) { enemy.movingDirection = 'LEFT'; enemy.facingDirection = 'LEFT'; }
    else if (dy > 0) { enemy.movingDirection = 'DOWN'; enemy.facingDirection = 'DOWN'; }
    else if (dy < 0) { enemy.movingDirection = 'UP'; enemy.facingDirection = 'UP'; }
    enemy.animState = 'walk';
  } else {
    enemy.movingDirection = null;
    enemy.animState = 'idle';
  }
}
