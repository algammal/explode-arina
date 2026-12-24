// What each level gives. Everything that is not listed here is free from the start.
import type { CharacterSpriteKey, Dress, HatId } from '../assets/characterSprites';
import type { BombSkin, LookId, Settings } from '../engine/Settings';

export type Unlock = { level: number; name: string } & (
  | { kind: 'character'; id: CharacterSpriteKey }
  | { kind: 'look'; id: LookId }
  | { kind: 'bomb'; id: BombSkin }
  | { kind: 'outfit'; id: Dress['outfit'] }
  | { kind: 'hat'; id: HatId }
  | { kind: 'border'; id: Dress['border'] }
);
export type UnlockKind = Unlock['kind'];

export const UNLOCKS: Unlock[] = [
  { level: 2, kind: 'hat', id: 'tophat', name: 'Top hat' },
  { level: 3, kind: 'character', id: 'alchemist', name: 'Jade Alchemist' },
  { level: 4, kind: 'look', id: 'cyber', name: 'Cyber City' },
  { level: 5, kind: 'bomb', id: 'ice', name: 'Ice bomb' },
  { level: 6, kind: 'character', id: 'rogue', name: 'Azure Rogue' },
  { level: 7, kind: 'outfit', id: 'snow', name: 'Snow outfit' },
  { level: 8, kind: 'look', id: 'volcano', name: 'Volcanic Arena' },
  { level: 9, kind: 'hat', id: 'horns', name: 'Horns' },
  { level: 10, kind: 'character', id: 'boss', name: 'Granite Boss' },
  { level: 11, kind: 'bomb', id: 'gold', name: 'Gold bomb' },
  { level: 12, kind: 'border', id: 'purple', name: 'Purple border' },
  { level: 13, kind: 'outfit', id: 'shadow', name: 'Shadow outfit' },
  { level: 14, kind: 'hat', id: 'flower', name: 'Flower' },
  { level: 15, kind: 'bomb', id: 'neon', name: 'Neon bomb' },
  { level: 16, kind: 'border', id: 'green', name: 'Green border' },
  { level: 17, kind: 'outfit', id: 'lime', name: 'Lime outfit' },
  { level: 18, kind: 'hat', id: 'star', name: 'Star' },
  { level: 19, kind: 'bomb', id: 'rainbow', name: 'Rainbow bomb' },
  { level: 20, kind: 'border', id: 'rainbow', name: 'Rainbow border' },
];

/** Someone who played before levels unlocked things keeps every character they had. */
export interface Rank { level: number; veteran: boolean }

/** The level something needs, or null when this player may use it. */
export function lockedUntil(kind: UnlockKind, id: string, { level, veteran }: Rank): number | null {
  const unlock = UNLOCKS.find(u => u.kind === kind && u.id === id);
  if (!unlock || unlock.level <= level || (veteran && kind === 'character')) return null;
  return unlock.level;
}

/** The settings with everything still locked put back to the plain choice. */
export function allowed(settings: Settings, plain: Settings, rank: Rank): Settings {
  const pick = <T extends string>(kind: UnlockKind, id: T, otherwise: T) => (lockedUntil(kind, id, rank) === null ? id : otherwise);
  const { dress } = settings;
  return {
    ...settings,
    look: pick('look', settings.look, plain.look),
    bomb: pick('bomb', settings.bomb, plain.bomb),
    dress: {
      character: pick('character', dress.character, plain.dress.character),
      outfit: pick('outfit', dress.outfit, plain.dress.outfit),
      hat: pick('hat', dress.hat, plain.dress.hat),
      border: pick('border', dress.border, plain.dress.border),
    },
  };
}
