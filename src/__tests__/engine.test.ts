import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { inputState, requestBombPlacement } from '../game/engine/Input';
import { CONFIG, XP_AWARDS, XP_CURVE } from '../game/config';
import { Bomb, CellType, Enemy } from '../game/types';

const FRAME = 16;

/** An open arena with the round already running and the enemy parked far away. */
function openArena() {
  resetGameState('shadow-ninja', 'ancient-temple');
  gameState.progression = { level: 1, xp: 0, xpToNext: XP_CURVE[0], pendingLevelUp: false, xpEarnedThisMatch: 0 };
  gameState.arena = gameState.arena.map(row => row.map(c => (c === CellType.BLOCK ? CellType.EMPTY : c)));
  gameState.status = 'PLAYING';
  inputState.currentDirection = null;
}

const bomb = (id: string, x: number, y: number, over: Partial<Bomb> = {}): Bomb => ({
  id, position: { x, y }, timer: CONFIG.BOMB_TIMER, controlled: false,
  owner: 'player', ownerId: 'player-1', explosionRange: 2, ...over,
});
const fire = (x: number, y: number, owner: 'player' | 'enemy' = 'player') =>
  ({ id: `f${x}-${y}`, position: { x, y }, duration: 500, owner });
const enemyAt = (id: string, x: number, y: number, over: Partial<Enemy> = {}): Enemy => ({
  ...gameState.enemies[0], id, position: { x, y }, targetPosition: { x, y }, ...over,
});

beforeEach(openArena);

describe('arena', () => {
  it('has solid borders and free corners for both sides', () => {
    for (let i = 0; i < 50; i++) {
      resetGameState();
      const { arena } = gameState;
      const [w, h] = [CONFIG.GRID_WIDTH, CONFIG.GRID_HEIGHT];
      expect(arena).toHaveLength(h);
      expect(arena[0].concat(arena[h - 1]).every(c => c === CellType.WALL)).toBe(true);
      for (const [x, y] of [[1, 1], [2, 1], [1, 2], [w - 2, h - 2], [w - 3, h - 2], [w - 2, h - 3]]) {
        expect(arena[y][x]).toBe(CellType.EMPTY);
      }
    }
  });
});

describe('bombs', () => {
  it('survives a timed bomb setting off an older remote bomb', () => {
    gameState.bombs = [
      bomb('remote', 5, 5, { controlled: true }),
      bomb('timed', 6, 5, { timer: 1, owner: 'enemy', ownerId: 'enemy-1' }),
    ];
    update(FRAME);
    expect(gameState.bombs).toHaveLength(0);
  });

  it('gives each enemy back only its own bomb', () => {
    gameState.enemies = [enemyAt('a', 9, 11, { activeBombs: 1 }), enemyAt('b', 9, 9, { activeBombs: 1 })];
    gameState.bombs = [bomb('x', 1, 9, { timer: 1, owner: 'enemy', ownerId: 'a' })];
    update(FRAME);
    expect(gameState.enemies.map(e => e.activeBombs)).toEqual([0, 1]);
  });

  it('ignores bomb taps made during the countdown', () => {
    gameState.status = 'COUNTDOWN';
    requestBombPlacement();
    update(FRAME);
    gameState.status = 'PLAYING';
    update(FRAME);
    expect(gameState.bombs).toHaveLength(0);
    requestBombPlacement();
    update(FRAME);
    expect(gameState.bombs).toHaveLength(1);
  });
});

describe('losing and winning', () => {
  it('spends an extra life before the round is lost', () => {
    const p = gameState.player;
    Object.assign(p, { lives: 2, health: 1 });
    gameState.explosions = [fire(1, 1)];
    update(FRAME);
    expect(gameState.status).toBe('PLAYING');
    expect([p.lives, p.health]).toEqual([1, p.maxHealth]);

    Object.assign(p, { health: 1, invulnerableUntil: 0 });
    update(FRAME);
    expect(gameState.status).toBe('GAME_OVER');
  });

  it('needs every enemy dead for the win', () => {
    gameState.enemies = [enemyAt('a', 9, 11, { health: 1 }), enemyAt('b', 5, 5, { health: 1 })];
    gameState.explosions = [fire(5, 5)];
    update(FRAME);
    expect(gameState.status).toBe('PLAYING');
    gameState.explosions = [fire(9, 11)];
    // Enemies walk, so put the first one back in the fire.
    Object.assign(gameState.enemies[0], { position: { x: 9, y: 11 }, targetPosition: { x: 9, y: 11 } });
    update(FRAME);
    expect(gameState.status).toBe('VICTORY');
  });
});

describe('XP', () => {
  const blast = (owner: 'player' | 'enemy') => {
    gameState.arena[5][6] = CellType.BLOCK;
    gameState.bombs = [bomb('b', 5, 5, { timer: 1, owner, ownerId: owner === 'player' ? 'player-1' : 'enemy-1' })];
    update(FRAME);
    expect(gameState.arena[5][6]).toBe(CellType.EMPTY);
    return gameState.progression.xp;
  };
  it('pays for blocks the player breaks', () => expect(blast('player')).toBe(XP_AWARDS.DESTROY_BLOCK));
  it('pays nothing for blocks the enemy breaks', () => expect(blast('enemy')).toBe(0));

  it('stops at a full bar on the last level', () => {
    const last = XP_CURVE.length;
    gameState.progression = { level: last, xp: XP_CURVE[last - 1], xpToNext: XP_CURVE[last - 1], pendingLevelUp: false, xpEarnedThisMatch: 0 };
    blast('player');
    expect(gameState.progression).toMatchObject({ level: last, xp: XP_CURVE[last - 1] });
  });
});

describe('long random play', () => {
  it('never crashes, with a player pressing random buttons', () => {
    const clock = jest.spyOn(Date, 'now');
    let now = 1_000_000;
    clock.mockImplementation(() => now);
    let finished = 0;
    for (let round = 0; round < 60; round++) {
      resetGameState();
      gameState.status = 'PLAYING';
      gameState.player.hasBombControl = round % 2 === 0;
      gameState.player.maxBombs = 3;
      for (let i = 0; i < 5000 && gameState.status === 'PLAYING'; i++) {
        now += 33;
        if (Math.random() < 0.1) inputState.currentDirection = (['UP', 'DOWN', 'LEFT', 'RIGHT', null] as const)[Math.floor(Math.random() * 5)];
        if (Math.random() < 0.03) inputState.wantsToPlaceBomb = true;
        if (Math.random() < 0.01) inputState.wantsToDetonate = true;
        update(33);
      }
      if (gameState.status !== 'PLAYING') finished++;
    }
    clock.mockRestore();
    expect(finished).toBeGreaterThan(50);
  });
});
