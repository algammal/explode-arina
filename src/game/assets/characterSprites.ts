// ─── Sprite-sheet data for characters with real art ───────────────────────────
// Packs live in src/components/charecters/<key>/. Metro requires static string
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
        sheet: require('../../components/charecters/ninja/ninja-idle-up.png'),
        data: require('../../components/charecters/ninja/ninja-idle-up.json'),
      },
      DOWN: {
        sheet: require('../../components/charecters/ninja/ninja-idle-down.png'),
        data: require('../../components/charecters/ninja/ninja-idle-down.json'),
      },
      RIGHT: {
        sheet: require('../../components/charecters/ninja/ninja-idle-right.png'),
        data: require('../../components/charecters/ninja/ninja-idle-right.json'),
      },
    },
    walk: {
      UP: {
        sheet: require('../../components/charecters/ninja/ninja-walk-up.png'),
        data: require('../../components/charecters/ninja/ninja-walk-up.json'),
      },
      DOWN: {
        sheet: require('../../components/charecters/ninja/ninja-walk-down.png'),
        data: require('../../components/charecters/ninja/ninja-walk-down.json'),
      },
      RIGHT: {
        sheet: require('../../components/charecters/ninja/ninja-walk-right.png'),
        data: require('../../components/charecters/ninja/ninja-walk-right.json'),
      },
    },
  },
  witch: {
    idle: {
      UP: {
        sheet: require('../../components/charecters/witch/witch-idle-up.png'),
        data: require('../../components/charecters/witch/witch-idle-up.json'),
      },
      DOWN: {
        sheet: require('../../components/charecters/witch/witch-idle-down.png'),
        data: require('../../components/charecters/witch/witch-idle-down.json'),
      },
      RIGHT: {
        sheet: require('../../components/charecters/witch/witch-idle-right.png'),
        data: require('../../components/charecters/witch/witch-idle-right.json'),
      },
    },
    walk: {
      UP: {
        sheet: require('../../components/charecters/witch/witch-walk-up.png'),
        data: require('../../components/charecters/witch/witch-walk-up.json'),
      },
      DOWN: {
        sheet: require('../../components/charecters/witch/witch-walk-down.png'),
        data: require('../../components/charecters/witch/witch-walk-down.json'),
      },
      RIGHT: {
        sheet: require('../../components/charecters/witch/witch-walk-right.png'),
        data: require('../../components/charecters/witch/witch-walk-right.json'),
      },
    },
  },
};

/** Every sheet in use, for warming RN's image cache once at startup instead of mid-match. */
export function getAllSpriteSheets(): number[] {
  const sheets: number[] = [];
  for (const set of Object.values(CHARACTER_SPRITES)) {
    for (const anim of Object.values(set.idle)) sheets.push(anim.sheet);
    for (const anim of Object.values(set.walk)) sheets.push(anim.sheet);
  }
  return sheets;
}
