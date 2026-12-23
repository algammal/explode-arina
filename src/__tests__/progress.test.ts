const store = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
  },
}));
import { loadProgress, saveProgress } from '../game/engine/Progress';
import { advanceMatch, createMatchProgress, RoundWinner } from '../game/engine/MatchProgress';
import { XP_CURVE } from '../game/config';

beforeEach(() => store.clear());

it('keeps level and XP', async () => {
  expect(await loadProgress()).toBeNull();
  await saveProgress({ level: 3, xp: 40, xpToNext: XP_CURVE[2], pendingLevelUp: true, xpEarnedThisMatch: 90 });
  expect(await loadProgress()).toEqual({ level: 3, xp: 40, xpToNext: XP_CURVE[2], pendingLevelUp: false, xpEarnedThisMatch: 0 });
});

it('ignores broken saves', async () => {
  for (const bad of ['{', '{"level":"x","xp":1}', '{"level":0,"xp":0}', '5']) {
    store.set('explode-arena:progress', bad);
    expect(await loadProgress()).toBeNull();
  }
});

it.each<[string, RoundWinner]>([['PP', 'PLAYER'], ['EE', 'ENEMY'], ['PEPP', 'PLAYER'], ['PEEPE', 'ENEMY']])(
  'match %s is won by %s', (rounds, winner) => {
    let progress = createMatchProgress();
    [...rounds].forEach((r, i) => {
      const next = advanceMatch(progress, r === 'P' ? 'PLAYER' : 'ENEMY');
      expect(next.matchWinner).toBe(i === rounds.length - 1 ? winner : null);
      progress = next.progress;
    });
  });
