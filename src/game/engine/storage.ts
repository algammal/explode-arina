import AsyncStorage from '@react-native-async-storage/async-storage';

// The game was called Explode Arena before; what was saved then is still found.
const PREFIX = 'bomb-duel:';
const OLD_PREFIX = 'explode-arena:';

export const readSaved = async (name: string): Promise<string | null> =>
  (await AsyncStorage.getItem(PREFIX + name)) ?? AsyncStorage.getItem(OLD_PREFIX + name);

export const writeSaved = (name: string, value: string): Promise<void> => AsyncStorage.setItem(PREFIX + name, value);
