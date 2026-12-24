import { boardLayout, COMPUTER_CONTROLS_HEIGHT, HUD_HEIGHT, SIDEWAYS_HUD_HEIGHT } from '../components/boardLayout';
import { isPressed, steerPad } from '../components/gamepad';
import { CENTERED, steer } from '../components/joystick';
import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { clearActionRequests, inputState, setInputDirection } from '../game/engine/Input';
import { CellType, Direction } from '../game/types';

let now = 1e6;
beforeEach(() => {
  jest.spyOn(Date, 'now').mockImplementation(() => now);
  resetGameState();
  gameState.arena = gameState.arena.map(row => row.map(c => (c === CellType.BLOCK ? CellType.EMPTY : c)));
  gameState.status = 'PLAYING';
  gameState.enemies[0].speed = 0;
  setInputDirection(null);
  clearActionRequests();
});
afterEach(() => jest.restoreAllMocks());

/** Plays `ms`, calling the inputs at their time; the game draws every 15 ms. */
function play(ms: number, inputs: Record<number, () => void> = {}) {
  for (let t = 0; t < ms; t += 5) {
    now += 5;
    inputs[t]?.();
    if (t % 15 === 0) update(15);
  }
}
const at = (x: number, y: number, targetX = x) => {
  gameState.player.position = { x, y };
  gameState.player.targetPosition = { x: targetX, y };
};
const tile = () => [Math.round(gameState.player.position.x), Math.round(gameState.player.position.y)];

describe('quick swipes', () => {
  it.each([5, 50, 100, 150, 190])('a %i ms swipe while walking always turns', hold => {
    for (let moment = 0; moment < 195; moment += 5) {
      clearActionRequests();
      at(2, 1, 3);
      play(900, { [moment]: () => setInputDirection('DOWN'), [moment + hold]: () => setInputDirection(null) });
      expect(tile()[1]).toBeGreaterThan(1);
    }
  });
  it('a tap while standing is one step', () => {
    at(1, 1);
    play(600, { 5: () => setInputDirection('RIGHT'), 10: () => setInputDirection(null) });
    expect(tile()).toEqual([2, 1]);
  });
  it('an old swipe is forgotten', () => {
    at(1, 1);
    setInputDirection('UP'); // a wall
    setInputDirection(null);
    play(400);
    gameState.arena[0][1] = CellType.EMPTY;
    play(400);
    expect(tile()).toEqual([1, 1]);
  });
  it('a swipe during the countdown does nothing', () => {
    gameState.status = 'COUNTDOWN';
    setInputDirection('RIGHT');
    setInputDirection(null);
    update(15);
    expect(inputState.remembered).toBeNull();
  });
  it('an older key taking over again does not erase the swipe', () => {
    at(2, 1, 3);
    setInputDirection('RIGHT');
    play(600, {
      20: () => setInputDirection('DOWN', 'RIGHT'),
      60: () => setInputDirection('RIGHT', null, false),
    });
    expect(tile()[1]).toBe(2);
  });
  it('keeps walking on the second choice until the turn opens', () => {
    at(1, 1, 2); // below x=2 is a wall, below x=3 is open
    setInputDirection('DOWN', 'RIGHT');
    play(900);
    expect(tile()[0]).toBe(3);
    expect(tile()[1]).toBeGreaterThan(1);
  });
});

describe('joystick', () => {
  const dir = (x: number, y: number, current: Direction | null = null) => steer(x, y, current).dir;
  it('has a dead zone that does not flicker', () => {
    expect(dir(7, 0)).toBeNull();
    expect(dir(9, 0)).toBe('RIGHT');
    expect(dir(7, 0, 'RIGHT')).toBe('RIGHT');
    expect(dir(5, 0, 'RIGHT')).toBeNull();
  });
  it('stays on course near a diagonal', () => {
    expect(dir(20, 22, 'RIGHT')).toBe('RIGHT');
    expect(dir(20, 26, 'RIGHT')).toBe('DOWN');
    expect(dir(22, 20, 'DOWN')).toBe('DOWN');
    expect(dir(-20, 3, 'RIGHT')).toBe('LEFT');
  });
  it('offers a second choice only near a diagonal', () => {
    expect(steer(30, 5, null).fallback).toBeNull();
    expect(steer(30, -22, null)).toEqual({ dir: 'RIGHT', fallback: 'UP' });
  });
});

describe('computer layout', () => {
  it.each([[1366, 650], [1280, 720], [1440, 780], [1920, 950], [2560, 1300]])('bigger board on %i x %i', (w, h) => {
    const l = boardLayout(w, h, 8, true);
    expect(l.desktop).toBe(true);
    expect(l.sideways).toBe(false);
    const stacked = Math.floor((h - 8 - HUD_HEIGHT - COMPUTER_CONTROLS_HEIGHT) / 13);
    expect(l.cellSize).toBeGreaterThan(stacked);
    expect(l.height + 8).toBeLessThanOrEqual(h);
    expect((w - l.width) / 2).toBeGreaterThanOrEqual(340);
    expect(SIDEWAYS_HUD_HEIGHT).toBeLessThan(l.height);
  });
  it('a narrow or very low window keeps the phone layout', () => {
    expect(boardLayout(700, 900, 8, true).desktop).toBe(false);
    expect(boardLayout(844, 390, 8, true)).toMatchObject({ desktop: false, sideways: true });
  });
  it('phones and tablets never get it', () => expect(boardLayout(1280, 720, 8).desktop).toBe(false));
});

describe('board size on phones and tablets', () => {
  it.each([[390, 664, 35], [360, 640, 32], [375, 553, 26], [390, 844, 35], [1180, 820, 62]])('%i x %i', (w, h, cell) => {
    expect(boardLayout(w, h, 8).cellSize).toBe(cell);
  });
  it('a tablet held sideways puts the controls beside the board', () => {
    const l = boardLayout(1024, 768, 8);
    expect(l.sideways).toBe(true);
    expect((1024 - l.width) / 2).toBeGreaterThanOrEqual(200);
  });
});

describe('gamepad', () => {
  const pad = (axes: number[], ...pressed: number[]) => ({ axes, buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: pressed.includes(i) })) });
  it('steers with the left stick and ignores a worn one', () => {
    expect(steerPad(pad([0.15, -0.1]), CENTERED)).toEqual(CENTERED);
    expect(steerPad(pad([1, 0.1]), CENTERED).dir).toBe('RIGHT');
    expect(steerPad(pad([0, -0.6]), CENTERED).dir).toBe('UP');
    expect(steerPad(pad([]), CENTERED)).toEqual(CENTERED);
  });
  it('steers with the arrow buttons; the newest leads and stays in front', () => {
    const right = steerPad(pad([0, 0], 15), CENTERED);
    expect(right).toEqual({ dir: 'RIGHT', fallback: null });
    const both = steerPad(pad([0, 0], 15, 13), right);
    expect(both).toEqual({ dir: 'DOWN', fallback: 'RIGHT' });
    expect(steerPad(pad([0, 0], 15, 13), both)).toEqual(both);
    expect(steerPad(pad([0, 0], 15), both)).toEqual(right);
  });
  it('knows its buttons', () => {
    expect(isPressed(pad([], 0), 'bomb')).toBe(true);
    expect(isPressed(pad([], 2), 'detonate')).toBe(true);
    expect(isPressed(pad([], 0), 'start')).toBe(false);
  });
});
