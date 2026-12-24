import { readSaved, writeSaved } from './storage';
import { BORDER_IDS, CHARACTER_KEYS, Dress, HAT_IDS, OUTFIT_IDS, plainDress } from '../assets/characterSprites';

// The player's choices in the settings panel, kept between app launches.
const SAVED_AS = 'settings';

export const LOOK_IDS = ['sand', 'grass', 'cyber', 'volcano'] as const;
export type LookId = (typeof LOOK_IDS)[number];
export const VOLUMES = { low: 0.25, medium: 0.55, high: 1 } as const;
export type VolumeId = keyof typeof VOLUMES;
export const VOLUME_IDS = Object.keys(VOLUMES) as VolumeId[];
export const BOMB_SKINS = ['classic', 'ice', 'gold', 'neon', 'rainbow'] as const;
export type BombSkin = (typeof BOMB_SKINS)[number];
export const MAX_NAME = 12;

export interface Settings {
  look: LookId;
  bomb: BombSkin;
  /** Empty until the player types one. */
  name: string;
  dress: Dress;
  sound: boolean;
  volume: VolumeId;
}
export const DEFAULT_SETTINGS: Settings = { look: 'sand', bomb: 'classic', name: '', dress: plainDress('ninja'), sound: true, volume: 'medium' };

const oneOf = <T extends string>(ids: readonly T[], value: unknown, otherwise: T): T =>
  ids.includes(value as T) ? (value as T) : otherwise;

export async function loadSettings(): Promise<Settings> {
  try {
    const saved = JSON.parse((await readSaved(SAVED_AS)) ?? 'null');
    const { look, bomb, dress, volume } = DEFAULT_SETTINGS;
    return {
      look: oneOf(LOOK_IDS, saved?.look, look),
      bomb: oneOf(BOMB_SKINS, saved?.bomb, bomb),
      name: typeof saved?.name === 'string' ? saved.name.slice(0, MAX_NAME) : '',
      dress: {
        character: oneOf(CHARACTER_KEYS, saved?.dress?.character, dress.character),
        outfit: oneOf(OUTFIT_IDS, saved?.dress?.outfit, dress.outfit),
        hat: oneOf(HAT_IDS, saved?.dress?.hat, dress.hat),
        border: oneOf(BORDER_IDS, saved?.dress?.border, dress.border),
      },
      sound: saved?.sound !== false,
      volume: oneOf(VOLUME_IDS, saved?.volume, volume),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: Settings): Promise<void> {
  try {
    await writeSaved(SAVED_AS, JSON.stringify(settings));
  } catch {
    // Best effort: the choice still holds until the app closes.
  }
}
