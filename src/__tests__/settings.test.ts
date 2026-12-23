import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../game/engine/Settings';

jest.mock('@react-native-async-storage/async-storage', () => {
  const kept: Record<string, string> = {};
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => kept[k] ?? null,
      setItem: async (k: string, v: string) => { kept[k] = v; },
    },
  };
});

it('keeps the chosen look, and falls back when the save is missing or damaged', async () => {
  expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  await saveSettings({ look: 'grass' });
  expect(await loadSettings()).toEqual({ look: 'grass' });
  for (const bad of ['{"look":"lava"}', '{"look":', '7']) {
    await AsyncStorage.setItem('explode-arena:settings', bad);
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  }
});
