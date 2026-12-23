import AsyncStorage from '@react-native-async-storage/async-storage';

// The player's choices in the settings panel, kept between app launches.
const STORAGE_KEY = 'explode-arena:settings';

export const LOOK_IDS = ['sand', 'grass'] as const;
export type LookId = (typeof LOOK_IDS)[number];
export interface Settings { look: LookId }
export const DEFAULT_SETTINGS: Settings = { look: 'sand' };

export async function loadSettings(): Promise<Settings> {
  try {
    const saved = JSON.parse((await AsyncStorage.getItem(STORAGE_KEY)) ?? 'null');
    return { look: LOOK_IDS.includes(saved?.look) ? saved.look : DEFAULT_SETTINGS.look };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Best effort: the choice still holds until the app closes.
  }
}
