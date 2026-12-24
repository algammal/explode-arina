const store = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: async (k: string) => store.get(k) ?? null, setItem: async (k: string, v: string) => { store.set(k, v); } },
}));

import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { afterStage, Gear, loadRecord, newRun, NO_RECORD, offers, openTiers, saveRecord, SoloRun, withRun, withUpgrade } from '../game/engine/Solo';
import { soloXpParts } from '../game/engine/xpParts';
import { CellType, SoloStage } from '../game/types';

const GEAR: Gear = { health: 3, maxHealth: 3, lives: 1, speed: 5, maxBombs: 1, bombRange: 1, hasBombControl: false };
const begin = (stage: SoloStage, gear: Gear | null = null) => { resetGameState('shadow-ninja', undefined, 0, stage, gear); gameState.status = 'PLAYING'; };
const quiet = (stage: SoloStage) => { begin(stage); gameState.enemies.forEach(e => { e.speed = 0; e.maxBombs = 0; }); };
const at = (run: SoloRun, index: number) => ({ ...run, at: index });

it('every run is five stages, ends with a boss, and stays under four minutes', () => {
  for (let tier = 1; tier <= 5; tier++) for (let i = 0; i < 50; i++) {
    const { stages } = newRun(tier);
    expect(stages).toHaveLength(5);
    expect(stages.map(s => !!s.boss)).toEqual([false, false, false, false, true]);
    expect(stages.reduce((sum, s) => sum + s.limitMs, 0) + 5 * 3000).toBeLessThan(240_000);
    for (const s of stages) for (const f of s.foes) { expect(f.reactionMs).toBeGreaterThanOrEqual(0); expect(f.bombCooldownMs).toBeGreaterThan(0); expect(f.speedFactor).toBeLessThan(1); }
  }
});

it('foes begin in free corners, never beside the player or in a wall', () => {
  const survive = Array.from({ length: 50 }, () => newRun(5).stages[2]).find(s => s.goal === 'survive')!;
  expect(survive.foes).toHaveLength(3);
  begin(survive);
  expect(new Set(gameState.enemies.map(e => e.id)).size).toBe(3);
  for (const { position: { x, y } } of gameState.enemies) {
    expect(gameState.arena[y][x]).toBe(CellType.EMPTY);
    expect(x + y).toBeGreaterThan(8);
  }
});

it.each([
  ['crates', () => { gameState.tally.crates = 4; }], ['pickups', () => { gameState.tally.pickups = 4; }], ['survive', () => { gameState.tally.ms = 4000; }],
  ['knockout', () => { gameState.enemies.forEach(e => { e.isDead = true; }); }],
] as const)('a %s stage ends when its goal is reached', (goal, reach) => {
  quiet({ goal, need: goal === 'knockout' ? 1 : 4, limitMs: 30_000, foes: newRun(1).stages[1].foes });
  update(16);
  expect(gameState.status).toBe('PLAYING');
  reach();
  update(16);
  expect(gameState.status).toBe('VICTORY');
});

it('knocking out everyone does not end a crates stage, and time does', () => {
  quiet({ goal: 'crates', need: 4, limitMs: 1000, foes: newRun(1).stages[1].foes });
  gameState.enemies[0].isDead = true;
  update(16);
  expect(gameState.status).toBe('PLAYING');
  gameState.tally.ms = 990;
  update(16);
  expect(gameState.status).toBe('GAME_OVER');
  expect(gameState.endCause).toBeNull();
  expect(gameState.player.isDead).toBe(false);
});

it('a normal game still knows no clock', () => {
  resetGameState();
  gameState.status = 'PLAYING';
  gameState.enemies[0].speed = 0; gameState.enemies[0].maxBombs = 0;
  gameState.tally.ms = 9e6;
  update(16);
  expect(gameState.solo).toBeNull();
  expect(gameState.status).toBe('PLAYING');
  expect(gameState.enemies).toHaveLength(1);
});

it('takes hearts and power-ups along, and time up costs one heart', () => {
  let run = newRun(1);
  begin(run.stages[0]);
  Object.assign(gameState.player, { health: 2, maxBombs: 3, hasBombControl: true });
  run = afterStage(run, gameState, 'cleared');
  expect(run).toMatchObject({ at: 1, cleared: 1, state: 'on', gear: { health: 2, maxBombs: 3 } });
  expect(run.score).toBeGreaterThan(100);
  begin(run.stages[1], run.gear);
  expect(gameState.player).toMatchObject({ health: 2, maxBombs: 3, hasBombControl: true });
  const { score } = run;
  run = afterStage(run, gameState, 'time');
  expect(run).toMatchObject({ at: 2, cleared: 1, state: 'on', score, gear: { health: 1 } });
  expect(afterStage(run, { ...gameState, player: { ...gameState.player, health: 1 } }, 'time').state).toBe('over');
  expect(afterStage(run, { ...gameState, player: { ...gameState.player, health: 1, lives: 2 } }, 'time')).toMatchObject({ state: 'on', gear: { health: 3, lives: 1 } });
  expect(afterStage(run, gameState, 'knocked out').state).toBe('over');
  expect(afterStage(at(run, 4), gameState, 'cleared').state).toBe('finished');
  expect(afterStage(at(run, 4), gameState, 'time').state).toBe('over');
});

it('offers three different useful things, healing when hurt', () => {
  for (let i = 0; i < 50; i++) {
    const list = offers({ ...GEAR, health: 1 });
    expect(new Set(list).size).toBe(3);
    expect(list).toContain('HEAL');
    expect(offers({ ...GEAR, hasBombControl: true, maxBombs: 5 })).not.toEqual(expect.arrayContaining(['BOMB_CONTROL', 'EXTRA_BOMB', 'HEAL']));
  }
  expect(offers({ ...GEAR, hasBombControl: true, maxBombs: 5, bombRange: 6, speed: 10 })).toEqual(['EXTRA_LIFE']);
  expect(withUpgrade({ ...GEAR, health: 1 }, 'HEAL').health).toBe(3);
  expect(withUpgrade(GEAR, 'EXTRA_BOMB').maxBombs).toBe(2);
});

it('keeps the record, opens tiers in order, and survives a damaged save', async () => {
  const run = { ...newRun(1), score: 500, cleared: 4 };
  let record = withRun(NO_RECORD, { ...run, state: 'over' });
  expect(record).toEqual({ best: 500, bestStage: 4, runs: 1, finished: 0 });
  expect(openTiers(record)).toBe(1);
  record = withRun(record, { ...run, score: 300, cleared: 5, state: 'finished' });
  expect(record).toEqual({ best: 500, bestStage: 5, runs: 2, finished: 1 });
  expect(openTiers(record)).toBe(2);
  await saveRecord(record);
  expect(await loadRecord()).toEqual(record);
  for (const bad of ['{', '[]', 'null', '7', '{"best":-1,"bestStage":99,"runs":"x","finished":77}']) {
    store.set('bomb-duel:solo', bad);
    const { best, bestStage, finished } = await loadRecord();
    expect([best, bestStage <= 5, finished <= 5]).toEqual([0, true, true]);
  }
});

it('explains the XP of a run', () => {
  expect(soloXpParts(480, { crates: 10, pickups: 5 }, 60).map(p => p.xp)).toEqual([100, 100, 60, 220]);
});
