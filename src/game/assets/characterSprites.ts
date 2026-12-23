// ─── Sprite-sheet data for characters with real art ───────────────────────────
// Full-size originals live in src/components/charecters/<key>/; the game loads the
// small copies in assets/sprites/<key>/, made by `npm run sprites`. Metro requires static string
// literals, so every sheet + frame-map is required explicitly below.

export interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  duration: number;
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
  data: SpriteSheetData;
}

type Cardinal = 'UP' | 'DOWN' | 'RIGHT';

export interface CharacterSpriteSet {
  idle: Record<Cardinal, SpriteAnimation>;
  walk: Record<Cardinal, SpriteAnimation>;
}

export type CharacterSpriteKey = 'ninja' | 'witch';

export const CHARACTER_SPRITES: Record<CharacterSpriteKey, CharacterSpriteSet> = {
  ninja: {
    idle: {
      UP: {
        sheet: require('../../../assets/sprites/ninja/ninja-idle-up.webp'),
        data: require('../../../assets/sprites/ninja/ninja-idle-up.json'),
      },
      DOWN: {
        sheet: require('../../../assets/sprites/ninja/ninja-idle-down.webp'),
        data: require('../../../assets/sprites/ninja/ninja-idle-down.json'),
      },
      RIGHT: {
        sheet: require('../../../assets/sprites/ninja/ninja-idle-right.webp'),
        data: require('../../../assets/sprites/ninja/ninja-idle-right.json'),
      },
    },
    walk: {
      UP: {
        sheet: require('../../../assets/sprites/ninja/ninja-walk-up.webp'),
        data: require('../../../assets/sprites/ninja/ninja-walk-up.json'),
      },
      DOWN: {
        sheet: require('../../../assets/sprites/ninja/ninja-walk-down.webp'),
        data: require('../../../assets/sprites/ninja/ninja-walk-down.json'),
      },
      RIGHT: {
        sheet: require('../../../assets/sprites/ninja/ninja-walk-right.webp'),
        data: require('../../../assets/sprites/ninja/ninja-walk-right.json'),
      },
    },
  },
  witch: {
    idle: {
      UP: {
        sheet: require('../../../assets/sprites/witch/witch-idle-up.webp'),
        data: require('../../../assets/sprites/witch/witch-idle-up.json'),
      },
      DOWN: {
        sheet: require('../../../assets/sprites/witch/witch-idle-down.webp'),
        data: require('../../../assets/sprites/witch/witch-idle-down.json'),
      },
      RIGHT: {
        sheet: require('../../../assets/sprites/witch/witch-idle-right.webp'),
        data: require('../../../assets/sprites/witch/witch-idle-right.json'),
      },
    },
    walk: {
      UP: {
        sheet: require('../../../assets/sprites/witch/witch-walk-up.webp'),
        data: require('../../../assets/sprites/witch/witch-walk-up.json'),
      },
      DOWN: {
        sheet: require('../../../assets/sprites/witch/witch-walk-down.webp'),
        data: require('../../../assets/sprites/witch/witch-walk-down.json'),
      },
      RIGHT: {
        sheet: require('../../../assets/sprites/witch/witch-walk-right.webp'),
        data: require('../../../assets/sprites/witch/witch-walk-right.json'),
      },
    },
  },
};

const animationLists = new Map<CharacterSpriteSet, SpriteAnimation[]>();

/** Every animation of one character, as a stable list. */
export function allAnimations(set: CharacterSpriteSet): SpriteAnimation[] {
  let list = animationLists.get(set);
  if (!list) {
    list = [...Object.values(set.idle), ...Object.values(set.walk)];
    animationLists.set(set, list);
  }
  return list;
}

/** Every sheet in the game, for loading before the first match. */
export const ALL_SHEETS: number[] = Object.values(CHARACTER_SPRITES)
  .flatMap(set => allAnimations(set).map(a => a.sheet));
