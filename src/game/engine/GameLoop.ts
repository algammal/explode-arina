import { gameState } from './GameState';
import { inputState, clearActionRequests, nextDirection } from './Input';
import { CONFIG, XP_AWARDS, XP_CURVE, PICKUP_RATES } from '../config';
import { CellType, Bomb, Direction, Enemy, Pickup, PickupType } from '../types';
import { tickAI } from './AISystem';
import { gameNow } from './clock';
import { goalHave } from './Solo';

// ─── Movement helpers ─────────────────────────────────────────────────────────

export function canMoveTo(x: number, y: number): boolean {
  if (x < 0 || x >= CONFIG.GRID_WIDTH || y < 0 || y >= CONFIG.GRID_HEIGHT) return false;
  const cell = gameState.arena[y][x];
  if (cell === CellType.WALL || cell === CellType.BLOCK) return false;
  if (gameState.bombs.some(b => b.position.x === x && b.position.y === y)) return false;
  return true;
}

function dirToOffset(dir: Direction): { dx: number; dy: number } {
  if (dir === 'UP')    return { dx: 0, dy: -1 };
  if (dir === 'DOWN')  return { dx: 0, dy:  1 };
  if (dir === 'LEFT')  return { dx: -1, dy: 0 };
  return                       { dx:  1, dy: 0 };
}

function interpolate(
  pos: number, target: number, speed: number, dt: number,
): number {
  const diff = target - pos;
  const move = speed * dt;
  if (Math.abs(diff) <= move) return target;
  return pos + Math.sign(diff) * move;
}

// ─── Progression helper ───────────────────────────────────────────────────────

export function awardXP(amount: number) {
  const prog = gameState.progression;
  prog.xp += amount;
  prog.xpEarnedThisMatch += amount;
  while (prog.xp >= prog.xpToNext && prog.level < XP_CURVE.length) {
    prog.xp -= prog.xpToNext;
    prog.level++;
    prog.xpToNext = XP_CURVE[Math.min(prog.level - 1, XP_CURVE.length - 1)];
    prog.pendingLevelUp = true;
  }
  // At the level cap XP stops at a full bar instead of growing past it.
  prog.xp = Math.min(prog.xp, prog.xpToNext);
}

// ─── Pickup helpers ───────────────────────────────────────────────────────────

function maybeSpawnPickup(x: number, y: number) {
  const r = Math.random();
  let threshold = 0;
  let chosen: PickupType | null = null;
  for (const [type, rate] of Object.entries(PICKUP_RATES) as [PickupType, number][]) {
    threshold += rate;
    if (r < threshold) { chosen = type; break; }
  }
  if (!chosen) return;
  gameState.pickups.push({
    id: `pickup-${Date.now()}-${Math.random().toString(36).slice(2,5)}`,
    position: { x, y },
    type: chosen,
    spawnedAt: Date.now(),
  });
}

function applyPickup(pickup: Pickup) {
  const p = gameState.player;
  switch (pickup.type) {
    case 'EXTRA_LIFE':   p.lives = Math.min(p.lives + 1, 5); break;
    case 'BOMB_RANGE':   p.bombRange = Math.min(p.bombRange + 1, CONFIG.MAX_BOMB_RANGE); break;
    case 'BOMB_CONTROL': p.hasBombControl = true; break;
    case 'SPEED':        p.speed = Math.min(p.speed + 0.8, CONFIG.MAX_SPEED); break;
    case 'EXTRA_BOMB':   p.maxBombs = Math.min(p.maxBombs + 1, CONFIG.MAX_BOMBS); break;
  }
  gameState.tally.pickups++;
  awardXP(XP_AWARDS.COLLECT_PICKUP);
}

/** Enemy equivalent of applyPickup — Enemy has no lives/hasBombControl fields, so those two types are just consumed. */
function applyEnemyPickup(enemy: Enemy, pickup: Pickup) {
  switch (pickup.type) {
    case 'BOMB_RANGE': enemy.bombRange = Math.min(enemy.bombRange + 1, CONFIG.MAX_BOMB_RANGE); break;
    case 'SPEED':      enemy.speed = Math.min(enemy.speed + 0.8, CONFIG.MAX_SPEED); break;
    case 'EXTRA_BOMB': enemy.maxBombs = Math.min(enemy.maxBombs + 1, CONFIG.MAX_BOMBS); break;
    default: break;
  }
}

// ─── Explosion ────────────────────────────────────────────────────────────────

function explodeBomb(bomb: Bomb, setOffBy?: Bomb['owner']) {
  const index = gameState.bombs.indexOf(bomb);
  if (index === -1) return; // already set off by a chain reaction
  gameState.bombs.splice(index, 1);

  // Decrement owner's active bomb count
  if (bomb.owner === 'player') {
    gameState.player.activeBombs = Math.max(0, gameState.player.activeBombs - 1);
  } else {
    const owner = gameState.enemies.find(e => e.id === bomb.ownerId);
    if (owner) owner.activeBombs = Math.max(0, owner.activeBombs - 1);
  }

  gameState.screenShake = 400;

  const directions: { dx: number; dy: number }[] = [
    { dx: 0, dy: -1 },
    { dx: 0, dy:  1 },
    { dx: -1, dy: 0 },
    { dx:  1, dy: 0 },
  ];

  const addExp = (x: number, y: number) =>
    gameState.explosions.push({
      id: `exp-${Date.now()}-${x}-${y}-${Math.random().toString(36).slice(2,4)}`,
      position: { x, y },
      duration: CONFIG.EXPLOSION_DURATION,
      owner: bomb.owner,
      setOffBy,
    });

  addExp(bomb.position.x, bomb.position.y);

  for (const dir of directions) {
    for (let r = 1; r <= bomb.explosionRange; r++) {
      const ex = bomb.position.x + dir.dx * r;
      const ey = bomb.position.y + dir.dy * r;
      if (ex < 0 || ex >= CONFIG.GRID_WIDTH || ey < 0 || ey >= CONFIG.GRID_HEIGHT) break;
      const cell = gameState.arena[ey][ex];
      if (cell === CellType.WALL) break;
      if (cell === CellType.BLOCK) {
        gameState.arena[ey][ex] = CellType.EMPTY;
        addExp(ex, ey);
        maybeSpawnPickup(ex, ey);
        if (bomb.owner === 'player') { gameState.tally.crates++; awardXP(XP_AWARDS.DESTROY_BLOCK); }
        break;
      }
      // Chain reaction
      const chained = gameState.bombs.find(b => b.position.x === ex && b.position.y === ey);
      if (chained) {
        explodeBomb(chained, bomb.owner);
        break;
      }
      addExp(ex, ey);
    }
  }
}

// ─── Countdown ────────────────────────────────────────────────────────────────

function updateCountdown(dtMs: number) {
  gameState.countdownMs += dtMs;
  if (gameState.countdownMs >= 1000) {
    gameState.countdownMs -= 1000;
    gameState.countdown--;
    if (gameState.countdown <= 0) {
      gameState.status = 'PLAYING';
      gameState.countdown = 0;
    }
  }
}

// ─── Main update ──────────────────────────────────────────────────────────────

export function update(dtMs: number) {
  if (gameState.status === 'COUNTDOWN') {
    clearActionRequests(); // a tap during 3-2-1 must not drop a bomb when the round starts
    updateCountdown(dtMs);
    return;
  }
  if (gameState.status !== 'PLAYING') {
    clearActionRequests();
    return;
  }

  const cappedDtMs = Math.min(dtMs, 100);
  const dt = cappedDtMs / 1000;
  const now = gameNow();
  gameState.tally.ms += cappedDtMs;

  if (gameState.screenShake > 0) {
    gameState.screenShake = Math.max(0, gameState.screenShake - cappedDtMs);
  }

  const player = gameState.player;

  // ── Player movement ────────────────────────────────────────────────────────
  if (!player.isDead) {
    const isAtTarget =
      Math.abs(player.position.x - player.targetPosition.x) < 0.01 &&
      Math.abs(player.position.y - player.targetPosition.y) < 0.01;

    if (isAtTarget) {
      player.position.x = player.targetPosition.x;
      player.position.y = player.targetPosition.y;

      const dir = nextDirection(d => {
        const { dx, dy } = dirToOffset(d);
        return canMoveTo(player.position.x + dx, player.position.y + dy);
      });
      if (dir) {
        const { dx, dy } = dirToOffset(dir);
        const nx = player.position.x + dx;
        const ny = player.position.y + dy;
        player.facingDirection = dir;
        if (canMoveTo(nx, ny)) {
          player.targetPosition = { x: nx, y: ny };
          player.movingDirection = dir;
          player.animState = 'walk';
        } else {
          player.movingDirection = null;
          player.animState = 'idle';
        }
      } else {
        player.movingDirection = null;
        player.animState = 'idle';
      }
    }

    player.position.x = interpolate(player.position.x, player.targetPosition.x, player.speed, dt);
    player.position.y = interpolate(player.position.y, player.targetPosition.y, player.speed, dt);
  }

  // ── Bomb placement ─────────────────────────────────────────────────────────
  if (inputState.wantsToPlaceBomb && !player.isDead) {
    const bx = Math.round(player.position.x);
    const by = Math.round(player.position.y);
    const occupied = gameState.bombs.some(b => b.position.x === bx && b.position.y === by);
    if (!occupied && player.activeBombs < player.maxBombs) {
      gameState.bombs.push({
        id: `bomb-${now}-${Math.random().toString(36).slice(2,6)}`,
        position: { x: bx, y: by },
        timer: CONFIG.BOMB_TIMER,
        explosionRange: player.bombRange,
        owner: 'player',
        ownerId: player.id,
        controlled: player.hasBombControl,
      });
      player.activeBombs++;
      gameState.tally.bombs++;
      player.animState = 'place_bomb';
    }
    inputState.wantsToPlaceBomb = false;
  }

  // ── Bomb control detonate — explode every controlled bomb, not just one ────
  if (inputState.wantsToDetonate) {
    const controlled = gameState.bombs.filter(b => b.owner === 'player' && b.controlled);
    for (const bomb of controlled) explodeBomb(bomb);
    inputState.wantsToDetonate = false;
  }

  // ── Bomb timers ────────────────────────────────────────────────────────────
  // Iterate over a copy: one explosion can remove several bombs from the live list.
  for (const bomb of [...gameState.bombs]) {
    if (bomb.controlled) continue;
    bomb.timer -= cappedDtMs;
    if (bomb.timer <= 0) explodeBomb(bomb);
  }

  // ── Explosion timers ───────────────────────────────────────────────────────
  for (let i = gameState.explosions.length - 1; i >= 0; i--) {
    gameState.explosions[i].duration -= cappedDtMs;
    if (gameState.explosions[i].duration <= 0) gameState.explosions.splice(i, 1);
  }

  // ── Collision — player hit ─────────────────────────────────────────────────
  if (!player.isDead && now > player.invulnerableUntil) {
    const px = Math.round(player.position.x);
    const py = Math.round(player.position.y);
    const hit = gameState.explosions.find(e => e.position.x === px && e.position.y === py);
    if (hit) {
      player.health--;
      gameState.tally.hits++;
      player.damageFlashUntil = now + CONFIG.INVULNERABILITY_MS;
      player.invulnerableUntil = now + CONFIG.INVULNERABILITY_MS;
      player.animState = 'damage';
      if (player.health <= 0 && player.lives > 1) {
        // Spend an extra life: back to full health, with a longer moment of safety.
        player.lives--;
        player.health = player.maxHealth;
        player.damageFlashUntil = now + CONFIG.EXTRA_LIFE_INVULNERABILITY_MS;
        player.invulnerableUntil = now + CONFIG.EXTRA_LIFE_INVULNERABILITY_MS;
      } else if (player.health <= 0) {
        gameState.endCause = { owner: hit.owner, setOffBy: hit.setOffBy };
        player.isDead = true;
        player.animState = 'dead';
        gameState.status = 'GAME_OVER';
        if (!gameState.solo) awardXP(Math.min(XP_AWARDS.LOSS_MAX, Math.round(gameState.tally.ms / 1000) * XP_AWARDS.LOSS_PER_SECOND));
      }
    }
  }

  // ── Collision — enemy hit ──────────────────────────────────────────────────
  for (const enemy of gameState.enemies) {
    if (enemy.isDead) continue;
    if (now > enemy.invulnerableUntil) {
      const ex = Math.round(enemy.position.x);
      const ey = Math.round(enemy.position.y);
      const hits = gameState.explosions.filter(e => e.position.x === ex && e.position.y === ey);
      if (hits.length > 0) {
        enemy.health--;
        enemy.invulnerableUntil = now + 800;
        enemy.animState = 'damage';
        if (enemy.health <= 0) {
          gameState.endCause = { owner: hits[0].owner, setOffBy: hits[0].setOffBy };
          enemy.isDead = true;
          enemy.animState = 'dead';
          // No kill XP when an enemy blows itself up.
          if (hits.some(e => e.owner === 'player')) awardXP(gameState.solo ? XP_AWARDS.SOLO_KNOCKOUT : XP_AWARDS.KILL_ENEMY);
        }
      }
    }
  }

  const allDead = gameState.enemies.every(e => e.isDead);
  if (gameState.solo) {
    const { solo } = gameState;
    if (gameState.status === 'PLAYING') {
      if (goalHave(solo, gameState) >= solo.need) {
        gameState.status = 'VICTORY';
        player.animState = 'victory';
      } else if (gameState.tally.ms >= solo.limitMs) {
        gameState.endCause = null; // nobody was knocked out: the time ran out
        gameState.status = 'GAME_OVER';
      }
    }
  } else if (allDead && gameState.enemies.length > 0 && gameState.status === 'PLAYING') {
    awardXP(XP_AWARDS.WIN_MATCH);
    gameState.status = 'VICTORY';
    player.animState = 'victory';
  }

  // ── Pickup collection ──────────────────────────────────────────────────────
  if (!player.isDead) {
    const px = Math.round(player.position.x);
    const py = Math.round(player.position.y);
    for (let i = gameState.pickups.length - 1; i >= 0; i--) {
      const pk = gameState.pickups[i];
      if (pk.position.x === px && pk.position.y === py) {
        applyPickup(pk);
        gameState.lastPickup = { type: pk.type, id: pk.id };
        gameState.pickups.splice(i, 1);
      }
    }
  }
  for (const enemy of gameState.enemies) {
    if (enemy.isDead) continue;
    const ex = Math.round(enemy.position.x);
    const ey = Math.round(enemy.position.y);
    for (let i = gameState.pickups.length - 1; i >= 0; i--) {
      const pk = gameState.pickups[i];
      if (pk.position.x === ex && pk.position.y === ey) {
        applyEnemyPickup(enemy, pk);
        gameState.pickups.splice(i, 1);
      }
    }
  }

  // ── Enemy AI ───────────────────────────────────────────────────────────────
  for (const enemy of gameState.enemies) {
    if (enemy.isDead) continue;

    const isAtTarget =
      Math.abs(enemy.position.x - enemy.targetPosition.x) < 0.01 &&
      Math.abs(enemy.position.y - enemy.targetPosition.y) < 0.01;

    if (isAtTarget) {
      enemy.position.x = enemy.targetPosition.x;
      enemy.position.y = enemy.targetPosition.y;
      tickAI(enemy, now);
    }

    enemy.position.x = interpolate(enemy.position.x, enemy.targetPosition.x, enemy.speed, dt);
    enemy.position.y = interpolate(enemy.position.y, enemy.targetPosition.y, enemy.speed, dt);
  }
}
