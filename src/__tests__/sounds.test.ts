import { createSoundWatcher } from '../audio/watchSounds';
import { gameState, resetGameState } from '../game/engine/GameState';

const { readFileSync } = jest.requireActual('fs');
const ids = (heard: { id: string }[]) => heard.map(h => h.id);
const boom = (id: string) => ({ id, position: { x: 5, y: 5 }, duration: 600, owner: 'player' as const });

it('every moment of a game is heard once', () => {
  resetGameState();
  const listen = createSoundWatcher();
  let now = 0;
  const next = () => ids(listen((now += 16)));
  expect(next()).toEqual(['tick']);
  expect(next()).toEqual([]);
  gameState.countdown = 2;
  expect(next()).toEqual(['tick']);
  Object.assign(gameState, { status: 'PLAYING', countdown: 0 });
  expect(next()).toEqual(['go']);
  gameState.bombs = [{ id: 'b', position: { x: 5, y: 5 }, timer: 1, controlled: false, owner: 'enemy', ownerId: '', explosionRange: 1 }];
  expect(listen((now += 16))).toEqual([{ id: 'place', loudness: 0.45 }]);
  gameState.bombs = [];
  gameState.explosions = [boom('1')];
  gameState.player.health--;
  expect(next()).toEqual(['boom', 'hit']);
  gameState.explosions.push(boom('2')); // a chain, one frame later
  expect(next()).toEqual([]);
  now += 200;
  gameState.explosions.push(boom('3'));
  gameState.lastPickup = { type: 'SPEED', id: 'p' };
  gameState.enemies[0].health--;
  expect(next()).toEqual(['boom', 'pickup', 'strike']);
  gameState.status = 'VICTORY';
  expect(next()).toEqual(['win']);
  expect(next()).toEqual([]);
});
it('spending an extra life sounds like a hit, finding one does not', () => {
  resetGameState();
  const listen = createSoundWatcher();
  listen(0);
  gameState.player.lives = 2;
  expect(listen(16)).toEqual([]);
  Object.assign(gameState.player, { health: 1 });
  expect(ids(listen(32))).toEqual(['hit']);
  Object.assign(gameState.player, { lives: 1, health: 3 });
  expect(ids(listen(48))).toEqual(['hit']);
});
it.each(['click', 'place', 'boom', 'pickup', 'hit', 'strike', 'tick', 'go', 'win', 'lose'])('%s is a clean sound file', name => {
  const file = readFileSync(`assets/sounds/${name}.wav`);
  expect(file.toString('latin1', 0, 4)).toBe('RIFF');
  const samples = Array.from({ length: (file.length - 44) / 2 }, (_, i) => file.readInt16LE(44 + i * 2));
  const loudest = Math.max(...samples.map(Math.abs));
  expect(loudest).toBeGreaterThan(12000);
  expect(loudest).toBeLessThan(32767); // not cut off
  expect(Math.abs(samples[samples.length - 1])).toBeLessThan(200); // ends without a click
});
