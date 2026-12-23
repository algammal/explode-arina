import { createEffects, flashStrength } from '../components/boardEvents';
import { actorPose, ActorTimes, blastOpacity, bombScale, DEATH_MS, HIT_MS, shake, SHAKE_MS } from '../components/motion';
import { CONFIG } from '../game/config';
import { gameState, resetGameState } from '../game/engine/GameState';
import { CellType } from '../game/types';

const still: ActorTimes = { now: 0, walking: false, hitAt: null, bombAt: null, diedAt: null, wonAt: null };

it('characters breathe, walk and return to rest', () => {
  for (let now = 0; now < 4000; now += 16) {
    const idle = actorPose({ ...still, now });
    expect(Math.abs(idle.scaleY - 1)).toBeLessThan(0.04);
    expect([idle.x, idle.y, idle.turn, idle.red]).toEqual([0, 0, 0, 0]);
    expect(Math.abs(actorPose({ ...still, now, walking: true }).y)).toBeLessThan(0.1);
  }
  expect(actorPose({ ...still, now: 5000, hitAt: 5000 - HIT_MS })).toEqual(actorPose({ ...still, now: 5000 }));
});
it('a hit is red and strongest at the start', () => {
  expect(actorPose({ ...still, now: 10, hitAt: 10 }).red).toBe(1);
  expect(actorPose({ ...still, now: 400, hitAt: 10 }).red).toBeLessThan(0.2);
});
it('a dead character ends flat and stays there', () => {
  const end = actorPose({ ...still, now: DEATH_MS, diedAt: 0 });
  expect(end.turn % 360).toBe(90);
  expect(actorPose({ ...still, now: DEATH_MS * 9, diedAt: 0 })).toEqual(end);
});
it('bombs beat faster near the end and never look bigger than a neighbour tile', () => {
  const beats = (from: number, to: number) => {
    let n = 0;
    for (let age = from; age < to; age += 5) {
      const at = (a: number) => bombScale(a, 3000 - a, 3000, false) - 1;
      expect(Math.abs(at(age))).toBeLessThan(0.5);
      if (at(age) < 0 && at(age + 5) >= 0) n++;
    }
    return n;
  };
  expect(beats(2000, 3000)).toBeGreaterThan(beats(300, 1300) + 1);
});
it('the shake stops, and the blast is clear while it hurts', () => {
  expect(shake(SHAKE_MS)).toEqual({ x: 0, y: 0 });
  expect(shake(Infinity)).toEqual({ x: 0, y: 0 });
  expect(blastOpacity(CONFIG.EXPLOSION_DURATION * 0.6, CONFIG.EXPLOSION_DURATION)).toBe(1);
  expect(blastOpacity(CONFIG.EXPLOSION_DURATION - 1, CONFIG.EXPLOSION_DURATION)).toBeGreaterThan(0.2);
  expect(flashStrength(Infinity)).toBe(0);
});
it('notices broken crates and taken power-ups once, and a chain flashes once', () => {
  resetGameState();
  const y = gameState.arena.findIndex(row => row.includes(CellType.BLOCK));
  const x = gameState.arena[y].indexOf(CellType.BLOCK);
  gameState.pickups = [{ id: 'p', type: 'SPEED', position: { x: 1, y: 1 }, spawnedAt: 0 }];
  const effects = createEffects();
  effects.watch(1000);
  expect(effects.running()).toEqual([]);
  gameState.arena[y][x] = CellType.EMPTY;
  gameState.pickups = [];
  gameState.explosions = [{ id: 'a', position: { x, y }, duration: 600, owner: 'player' }];
  effects.watch(1016);
  effects.watch(1032);
  expect(effects.running().map(e => e.kind).sort()).toEqual(['crate', 'pickup']);
  gameState.explosions.push({ id: 'b', position: { x, y }, duration: 600, owner: 'player' });
  effects.watch(1200);
  expect(effects.times).toEqual({ blast: 1200, flash: 1016 });
  effects.watch(3000);
  expect(effects.running()).toEqual([]);
});
