import React from 'react';
import { Dress, spritesOf } from '../game/assets/characterSprites';
import { Direction } from '../game/types';
import { SpriteSheetAnimator } from './SpriteSheetAnimator';

interface Props {
  dress: Dress;
  walking?: boolean;
  facing?: Direction;
  size: number;
  /** 0 to 1: colours the drawing red after a hit. */
  red?: number;
}

/** A dressed character, standing or walking. */
export const CharacterSprite: React.FC<Props> = ({ dress, walking = false, facing = 'DOWN', size, red = 0 }) => {
  const sprites = spritesOf(dress);
  const side = facing === 'UP' ? 'up' : facing === 'DOWN' ? 'down' : 'right';
  return (
    <SpriteSheetAnimator
      animations={Object.values(sprites)}
      animation={sprites[`${walking ? 'walk' : 'idle'}-${side}`]}
      size={size}
      fps={walking ? 14 : 8}
      mirror={facing === 'LEFT'}
      red={red}
      hat={dress.hat}
    />
  );
};
