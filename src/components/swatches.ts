import { Dress } from '../game/assets/characterSprites';

// Colours that stand for outfits and borders on buttons and in lists.
const UNLOCKED_LATER = { snow: '#f2f5fa', shadow: '#37324f', lime: '#8fd11f' };
export const OUTFIT_COLORS: Record<Dress['character'], Record<Dress['outfit'], string>> = {
  ninja: { classic: '#2fdc86', ruby: '#e0263c', ocean: '#2d8cff', gold: '#f5bd1f', ...UNLOCKED_LATER },
  knight: { classic: '#a01c16', ruby: '#d81b6a', ocean: '#1f6fd0', gold: '#d99a16', ...UNLOCKED_LATER },
  alchemist: { classic: '#6c2890', ruby: '#d01030', ocean: '#1f6fd0', gold: '#d99a16', ...UNLOCKED_LATER },
  rogue: { classic: '#1858b8', ruby: '#d01030', ocean: '#16a894', gold: '#d99a16', ...UNLOCKED_LATER },
  boss: { classic: '#12a08c', ruby: '#d01030', ocean: '#1f6fd0', gold: '#d99a16', ...UNLOCKED_LATER },
  witch: { classic: '#5b3a8c', ruby: '#d01030', ocean: '#1f6fd0', gold: '#d99a16', ...UNLOCKED_LATER },
};
export const OUTFIT_NAMES: Record<Dress['outfit'], string> = { classic: 'Classic', ruby: 'Ruby', ocean: 'Ocean', gold: 'Gold', snow: 'Snow', shadow: 'Shadow', lime: 'Lime' };

const ring = (top: string, right = top, bottom = top, left = top) =>
  ({ borderTopColor: top, borderRightColor: right, borderBottomColor: bottom, borderLeftColor: left });
export const BORDER_RINGS: Record<Dress['border'], ReturnType<typeof ring>> = {
  none: ring('transparent'), white: ring('#ffffff'), gold: ring('#ffc828'), red: ring('#ff3c3c'), blue: ring('#46a0ff'),
  purple: ring('#be5aff'), green: ring('#46ff8c'), rainbow: ring('#ff5470', '#ffd84a', '#5fe38c', '#4aa8ff'),
};
