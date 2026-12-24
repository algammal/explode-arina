import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { matchLine } from '../game/engine/MatchProgress';
import { xpParts } from '../game/engine/xpParts';
import { XP_AWARDS } from '../game/config';
import { CellType } from '../game/types';

const openFloor = () => { gameState.arena = gameState.arena.map(r => r.map(c => (c === CellType.BLOCK ? CellType.EMPTY : c))); };

it('explains every point of XP', () => {
  const tally = { crates: 4, pickups: 2 };
  expect(xpParts(830, tally, true, 400)).toEqual([{ name: 'Crates', xp: 40 }, { name: 'Power-ups', xp: 40 }, { name: 'Challenge', xp: 400 }, { name: 'Win', xp: 350 }]);
  expect(xpParts(0, { crates: 0, pickups: 0 }, false, 0)).toEqual([]);
  for (const won of [true, false]) expect(xpParts(517, tally, won, 0).reduce((s, p) => s + p.xp, 0)).toBe(517);
});

it.each([[42_000, 42], [500_000, XP_AWARDS.LOSS_MAX]])('a game lost after %i ms pays %i XP', (ms, xp) => {
  resetGameState();
  gameState.status = 'PLAYING';
  gameState.tally.ms = ms - 16;
  gameState.player.health = 1;
  gameState.explosions = [{ id: 'e', position: { x: 1, y: 1 }, duration: 600, owner: 'enemy' }];
  update(16);
  expect(gameState.status).toBe('GAME_OVER');
  expect(gameState.progression.xpEarnedThisMatch).toBe(xp);
});

it('the bot comes beside the player but never onto the same tile', () => {
  resetGameState();
  openFloor();
  gameState.status = 'PLAYING';
  const [enemy] = gameState.enemies;
  enemy.maxBombs = 0;
  let closest = 99;
  for (let i = 0; i < 4000; i++) {
    update(16);
    const { x, y } = enemy.position;
    closest = Math.min(closest, Math.abs(x - 1) + Math.abs(y - 1));
  }
  expect(closest).toBeCloseTo(1);
});

it('says what each game means for the match', () => {
  const line = (leg: 1 | 2 | 3, playerWins: number, enemyWins: number) => matchLine({ leg, legScore: { playerWins, enemyWins }, roundNumber: 1 });
  expect(line(1, 0, 0)).toMatch(/First to 2/);
  expect(line(1, 1, 0)).toMatch(/yours/);
  expect(line(1, 0, 1)).toMatch(/stay/);
  expect(line(2, 0, 0)).toMatch(/New round/);
  expect(line(3, 0, 0)).toMatch(/decides/);
});
