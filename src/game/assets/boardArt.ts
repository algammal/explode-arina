// Pictures of the board, drawn by `npm run art`. Metro needs every require written out.
import { PickupType } from '../types';
import { HATS } from './characterSprites';
import { LookId } from '../engine/Settings';

export const WALL: number = require('../../../assets/art/wall.webp');
export const CRATE: number = require('../../../assets/art/crate.webp');
export const SHADOW: number = require('../../../assets/art/shadow.webp');

export const LOOKS: Record<LookId, { name: string; floor: number; preview: number }> = {
  sand: {
    name: 'Sand',
    floor: require('../../../assets/art/floor-sand.webp'),
    preview: require('../../../assets/art/preview-sand.webp'),
  },
  grass: {
    name: 'Grass',
    floor: require('../../../assets/art/floor-grass.webp'),
    preview: require('../../../assets/art/preview-grass.webp'),
  },
};

export const BOMBS = {
  calm: require('../../../assets/art/bomb-calm.webp') as number,
  warm: require('../../../assets/art/bomb-warm.webp') as number,
  hot: require('../../../assets/art/bomb-hot.webp') as number,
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

export const ALL_ART: number[] = [
  WALL, CRATE, SHADOW, ...Object.values(HATS), ...Object.values(BOMBS), ...Object.values(PICKUPS), ...FIRE,
  ...Object.values(LOOKS).flatMap(l => [l.floor, l.preview]),
];
