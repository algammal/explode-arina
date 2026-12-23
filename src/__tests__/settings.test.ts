import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, Settings } from '../game/engine/Settings';
import { gameState, resetGameState } from '../game/engine/GameState';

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
  await AsyncStorage.setItem('explode-arena:settings', '{"look":"grass"}'); // saved under the old name
  expect((await loadSettings()).look).toBe('grass');
  const mine: Settings = { look: 'grass', name: 'Mans', dress: { character: 'witch', outfit: 'ruby', hat: 'crown', border: 'gold' }, sound: false, volume: 'low' };
  await saveSettings(mine);
  expect(await loadSettings()).toEqual(mine);
  // The save of the version before characters keeps its look.
  await AsyncStorage.setItem('bomb-duel:settings', '{"look":"grass"}');
  expect(await loadSettings()).toEqual({ ...DEFAULT_SETTINGS, look: 'grass' });
  for (const bad of ['{"look":"lava"}', '{"look":', '7', '{"name":5,"dress":{"character":"toString","hat":3}}']) {
    await AsyncStorage.setItem('bomb-duel:settings', bad);
    expect(await loadSettings()).toEqual(DEFAULT_SETTINGS);
  }
});

it('both characters are equally strong for now', () => {
  resetGameState('shadow-ninja');
  const { characterId: a, ...ninja } = gameState.player;
  resetGameState('little-witch');
  const { characterId: b, ...witch } = gameState.player;
  expect(witch).toEqual(ninja);
  for (const id of ['ember-knight', 'jade-alchemist', 'azure-rogue']) {
    resetGameState(id);
    const { characterId, ...other } = gameState.player;
    expect(other).toEqual(ninja);
    expect(characterId).toBe(id);
  }
  expect([a, b]).toEqual(['shadow-ninja', 'little-witch']);
});
