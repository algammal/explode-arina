import { boardLayout, CONTROLS_HEIGHT, HUD_HEIGHT } from '../components/boardLayout';
import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { gameNow, pauseClock, resumeClock } from '../game/engine/clock';
import { lossReason, winReason } from '../game/engine/resultText';
import { Bomb, CellType } from '../game/types';

describe('screen layout', () => {
  it.each([[390, 844], [390, 664], [375, 667], [360, 640], [800, 1200], [1366, 650], [1920, 950]])(
    'fits everything on %i x %i', (w, h) => {
      const l = boardLayout(w, h, 8);
      expect(l.width).toBeLessThanOrEqual(w);
      expect(l.hudWidth).toBeLessThanOrEqual(w);
      expect(l.sideways).toBe(false);
      expect(8 + HUD_HEIGHT + l.height + CONTROLS_HEIGHT).toBeLessThanOrEqual(h);
    });
  it('still uses the full width on a tall phone', () => expect(boardLayout(390, 844, 8).cellSize).toBe(35));
});

describe('pause clock', () => {
  it('stands still while paused and continues without a jump', () => {
    let real = 5000;
    const spy = jest.spyOn(Date, 'now').mockImplementation(() => real);
    const before = gameNow();
    pauseClock();
    real += 60_000;
    expect(gameNow()).toBe(before);
    resumeClock();
    expect(gameNow()).toBe(before);
    real += 100;
    expect(gameNow()).toBe(before + 100);
    spy.mockRestore();
  });
});

describe('why a game ended', () => {
  const bomb = (id: string, x: number, owner: 'player' | 'enemy', timer: number): Bomb => ({
    id, position: { x, y: 1 }, timer, controlled: false, owner, ownerId: owner === 'player' ? 'player-1' : 'enemy-1', explosionRange: 1,
  });
  const lose = (bombs: Bomb[]) => {
    resetGameState();
    gameState.arena = gameState.arena.map(row => row.map(c => (c === CellType.BLOCK ? CellType.EMPTY : c)));
    gameState.status = 'PLAYING';
    gameState.player.health = 1;
    gameState.bombs = bombs;
    update(16);
    expect(gameState.status).toBe('GAME_OVER');
    return lossReason(gameState.endCause);
  };
  it('own bomb', () => expect(lose([bomb('a', 1, 'player', 1)])).toBe('You were caught in your own bomb.'));
  it('enemy bomb', () => expect(lose([bomb('a', 2, 'enemy', 1)])).toBe("The enemy's bomb caught you."));
  it('own bomb set off by the enemy', () => {
    // The enemy's bomb at x=3 reaches x=2 and sets off the player's bomb, which reaches x=1.
    expect(lose([bomb('mine', 2, 'player', 2000), bomb('theirs', 3, 'enemy', 1)]))
      .toBe("The enemy's blast set off your bomb next to you.");
  });
  it('has words for a win and for an unknown cause', () => {
    expect(winReason({ owner: 'enemy' })).toMatch(/its own bomb/);
    expect(winReason({ owner: 'player' })).toMatch(/Your bomb/);
    expect(lossReason(null)).toBeTruthy();
  });
});

it('a new game always gets the full countdown', () => {
  resetGameState();
  update(900);
  resetGameState(); // the player left during the countdown
  update(900);
  expect(gameState.countdown).toBe(3);
});
