// Pictures of the board, drawn by `npm run art`. Metro needs every require written out.
import { PickupType } from '../types';
import { HATS } from './characterSprites';
import { BombSkin, LookId } from '../engine/Settings';

const WALL: number = require('../../../assets/art/wall.webp');
const CRATE: number = require('../../../assets/art/crate.webp');
export const SHADOW: number = require('../../../assets/art/shadow.webp');

export interface Look { name: string; arena: string; floor: number; preview: number; wall: number; crate: number }
export const LOOKS: Record<LookId, Look> = {
  sand: {
    name: 'Sand',
    arena: 'ancient-temple',
    floor: require('../../../assets/art/floor-sand.webp'),
    preview: require('../../../assets/art/preview-sand.webp'),
    wall: WALL,
    crate: CRATE,
  },
  grass: {
    name: 'Grass',
    arena: 'ancient-temple',
    floor: require('../../../assets/art/floor-grass.webp'),
    preview: require('../../../assets/art/preview-grass.webp'),
    wall: WALL,
    crate: CRATE,
  },
  cyber: {
    name: 'Cyber City',
    arena: 'cyber-city',
    floor: require('../../../assets/art/floor-cyber.webp'),
    preview: require('../../../assets/art/preview-cyber.webp'),
    wall: require('../../../assets/art/wall-cyber.webp'),
    crate: require('../../../assets/art/crate-cyber.webp'),
  },
  volcano: {
    name: 'Volcanic Arena',
    arena: 'volcanic-arena',
    floor: require('../../../assets/art/floor-volcano.webp'),
    preview: require('../../../assets/art/preview-volcano.webp'),
    wall: require('../../../assets/art/wall-volcano.webp'),
    crate: require('../../../assets/art/crate-volcano.webp'),
  },
};

export interface BombArt { calm: number; warm: number; hot: number; /** Waits for the remote. */ remote: number }
export const BOMBS: Record<BombSkin, BombArt> = {
  classic: {
    calm: require('../../../assets/art/bomb-calm.webp'),
    warm: require('../../../assets/art/bomb-warm.webp'),
    hot: require('../../../assets/art/bomb-hot.webp'),
    remote: require('../../../assets/art/bomb-remote.webp'),
  },
  ice: {
    calm: require('../../../assets/art/bomb-ice-calm.webp'),
    warm: require('../../../assets/art/bomb-ice-warm.webp'),
    hot: require('../../../assets/art/bomb-ice-hot.webp'),
    remote: require('../../../assets/art/bomb-ice-remote.webp'),
  },
  gold: {
    calm: require('../../../assets/art/bomb-gold-calm.webp'),
    warm: require('../../../assets/art/bomb-gold-warm.webp'),
    hot: require('../../../assets/art/bomb-gold-hot.webp'),
    remote: require('../../../assets/art/bomb-gold-remote.webp'),
  },
  neon: {
    calm: require('../../../assets/art/bomb-neon-calm.webp'),
    warm: require('../../../assets/art/bomb-neon-warm.webp'),
    hot: require('../../../assets/art/bomb-neon-hot.webp'),
    remote: require('../../../assets/art/bomb-neon-remote.webp'),
  },
  rainbow: {
    calm: require('../../../assets/art/bomb-rainbow-calm.webp'),
    warm: require('../../../assets/art/bomb-rainbow-warm.webp'),
    hot: require('../../../assets/art/bomb-rainbow-hot.webp'),
    remote: require('../../../assets/art/bomb-rainbow-remote.webp'),
  },
};

export const PICKUPS: Record<PickupType, number> = {
  EXTRA_LIFE: require('../../../assets/art/pickup-life.webp'),
  BOMB_RANGE: require('../../../assets/art/pickup-range.webp'),
  SPEED: require('../../../assets/art/pickup-speed.webp'),
  EXTRA_BOMB: require('../../../assets/art/pickup-bomb.webp'),
  BOMB_CONTROL: require('../../../assets/art/pickup-remote.webp'),
};

/** Index = which neighbours also burn: up 1, right 2, down 4, left 8. */
export const FIRE: number[] = [
  require('../../../assets/art/fire-0.webp'),
  require('../../../assets/art/fire-1.webp'),
  require('../../../assets/art/fire-2.webp'),
  require('../../../assets/art/fire-3.webp'),
  require('../../../assets/art/fire-4.webp'),
  require('../../../assets/art/fire-5.webp'),
  require('../../../assets/art/fire-6.webp'),
  require('../../../assets/art/fire-7.webp'),
  require('../../../assets/art/fire-8.webp'),
  require('../../../assets/art/fire-9.webp'),
  require('../../../assets/art/fire-10.webp'),
  require('../../../assets/art/fire-11.webp'),
  require('../../../assets/art/fire-12.webp'),
  require('../../../assets/art/fire-13.webp'),
  require('../../../assets/art/fire-14.webp'),
  require('../../../assets/art/fire-15.webp'),
];

/** What a match needs; the enemy always uses the classic bomb. */
export const boardPictures = (look: LookId, bomb: BombSkin): number[] => [...new Set([
  SHADOW, ...Object.values(PICKUPS), ...FIRE, LOOKS[look].floor, LOOKS[look].wall, LOOKS[look].crate, ...Object.values(BOMBS.classic), ...Object.values(BOMBS[bomb]),
])];
/** What only the panels show. */
export const PANEL_PICTURES: number[] = [...Object.values(HATS), ...Object.values(LOOKS).map(l => l.preview), ...Object.values(BOMBS).map(b => b.calm)];
