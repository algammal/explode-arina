import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'explode-arena:lifetime-stats';

export interface LifetimeStats {
  matchesWon: number;
  matchesLost: number;
}

const DEFAULT_STATS: LifetimeStats = { matchesWon: 0, matchesLost: 0 };

const count = (n: unknown) => (Number.isInteger(n) && (n as number) >= 0 ? (n as number) : 0);

export async function loadStats(): Promise<LifetimeStats> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw);
    return {
      matchesWon: count(parsed.matchesWon),
      matchesLost: count(parsed.matchesLost),
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

/** Records one match result and returns the updated lifetime totals. */
export async function recordMatchResult(won: boolean): Promise<LifetimeStats> {
  const stats = await loadStats();
  if (won) stats.matchesWon++;
  else stats.matchesLost++;
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Best-effort persistence — a failed write just means this result isn't saved.
  }
  return stats;
}
