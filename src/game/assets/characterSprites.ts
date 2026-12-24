// ─── Characters: poses, outfits, borders and hats ─────────────────────────────
// Full-size originals live in src/components/charecters/<key>/; the game loads the
// pictures in assets/sprites/<key>/, made by `npm run sprites`.
import { SHEETS } from './characterSheets';

export interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Top of the head inside the frame, where a hat sits. */
  head: { x: number; y: number };
}

export interface SpriteSheetData {
  frames: Record<string, SpriteFrame>;
  meta: {
    size: { w: number; h: number };
    frame_size: { w: number; h: number };
  };
}

export interface SpriteAnimation {
  sheet: number; // require() result (RN asset module id)
  border: number | null;
  data: SpriteSheetData;
}

export type CharacterSpriteKey = keyof typeof SHEETS;
export const CHARACTER_KEYS = ['ninja', 'knight', 'witch', 'alchemist', 'rogue', 'boss'] as const satisfies readonly CharacterSpriteKey[];
export const OUTFIT_IDS = ['classic', 'ruby', 'ocean', 'gold', 'snow', 'shadow', 'lime'] as const;
export const HAT_IDS = ['none', 'crown', 'party', 'halo', 'bow', 'tophat', 'horns', 'flower', 'star'] as const;
export const BORDER_IDS = ['none', 'white', 'gold', 'red', 'blue', 'purple', 'green', 'rainbow'] as const;
export type HatId = (typeof HAT_IDS)[number];

/** Everything about how one character is dressed. */
export interface Dress {
  character: CharacterSpriteKey;
  outfit: (typeof OUTFIT_IDS)[number];
  hat: HatId;
  border: (typeof BORDER_IDS)[number];
}
export const plainDress = (character: CharacterSpriteKey): Dress => ({ character, outfit: 'classic', hat: 'none', border: 'none' });

export const HATS: Record<Exclude<HatId, 'none'>, number> = {
  crown: require('../../../assets/art/hat-crown.webp'),
  party: require('../../../assets/art/hat-party.webp'),
  halo: require('../../../assets/art/hat-halo.webp'),
  bow: require('../../../assets/art/hat-bow.webp'),
  tophat: require('../../../assets/art/hat-tophat.webp'),
  horns: require('../../../assets/art/hat-horns.webp'),
  flower: require('../../../assets/art/hat-flower.webp'),
  star: require('../../../assets/art/hat-star.webp'),
};

type Pose = keyof (typeof SHEETS)['ninja']['data'];
export type CharacterSprites = Record<Pose, SpriteAnimation>;
const made = new Map<string, CharacterSprites>();

/** The six animations of a character in the chosen outfit; the same object every time. */
export function spritesOf({ character, outfit, border }: Dress): CharacterSprites {
  const id = `${character} ${outfit} ${border}`;
  let sprites = made.get(id);
  if (!sprites) {
    const { data, outfits, borders } = SHEETS[character];
    sprites = Object.fromEntries((Object.keys(data) as Pose[]).map(pose => [pose, {
      data: data[pose], sheet: outfits[outfit][pose], border: border === 'none' ? null : borders[border][pose],
    }])) as CharacterSprites;
    made.set(id, sprites);
  }
  return sprites;
}

/** Every picture a dressed character needs, for loading before the match. */
export const picturesOf = (dress: Dress): number[] =>
  Object.values(spritesOf(dress)).flatMap(a => (a.border === null ? [a.sheet] : [a.sheet, a.border]));
