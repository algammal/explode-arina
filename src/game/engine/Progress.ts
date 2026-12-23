import AsyncStorage from '@react-native-async-storage/async-storage';
import { ProgressionState } from '../types';
import { XP_CURVE } from '../config';

// Level and XP, kept between app launches.
const STORAGE_KEY = 'explode-arena:progress';

const isCount = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;

/** Saved progress, or null when there is none (or it is unreadable). */
export async function loadProgress(): Promise<ProgressionState | null> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? 'null');
    if (!saved || !isCount(saved.level) || !isCount(saved.xp) || saved.level < 1) return null;
    const level = Math.min(saved.level, XP_CURVE.length);
    const xpToNext = XP_CURVE[level - 1];
    return { level, xp: Math.min(saved.xp, xpToNext), xpToNext, pendingLevelUp: false, xpEarnedThisMatch: 0 };
  } catch {
    return null;
  }
}

export async function saveProgress({ level, xp }: ProgressionState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ level, xp }));
  } catch {
    // Best effort: a failed write only means this round's XP is not kept.
  }
}
