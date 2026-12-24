import { CHARACTERS, PLAYABLE } from '../game/config/characters';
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
  const mine: Settings = { look: 'grass', bomb: 'ice', name: 'Mans', dress: { character: 'witch', outfit: 'ruby', hat: 'crown', border: 'gold' }, sound: false, volume: 'low' };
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

describe('strengths', () => {
  const start = (id: string) => {
    resetGameState(id);
    const { speed, maxBombs, bombRange, health, maxHealth, lives, hasBombControl } = gameState.player;
    return { speed, maxBombs, bombRange, health, maxHealth, lives, hasBombControl };
  };
  const plain = { speed: 5, maxBombs: 1, bombRange: 1, health: 3, maxHealth: 3, lives: 1, hasBombControl: false };
  it.each([
    ['shadow-ninja', { speed: 5.8 }],
    ['ember-knight', { health: 4, maxHealth: 4 }],
    ['little-witch', { bombRange: 2 }],
    ['jade-alchemist', { maxBombs: 2 }],
    ['granite-boss', { speed: 4.25, maxBombs: 2, bombRange: 2 }],
    ['azure-rogue', { hasBombControl: true, health: 2, maxHealth: 2 }],
  ])('%s differs in its own strength only', (id, own) => expect(start(id)).toEqual({ ...plain, ...own }));
  it('the enemy stays the same against everyone', () => {
    const enemies = Object.values(PLAYABLE).map(id => { resetGameState(id); return gameState.enemies[0]; });
    for (const e of enemies) expect(e).toEqual(enemies[0]);
  });
  it('every playable character says what it is good at', () => {
    for (const id of Object.values(PLAYABLE)) expect(CHARACTERS.find(c => c.id === id)?.strength?.text).toBeTruthy();
  });
});
