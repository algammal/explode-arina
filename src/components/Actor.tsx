import React, { useRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SHADOW } from '../game/assets/boardArt';
import { CharacterData } from '../game/config/characters';
import { Enemy, Player } from '../game/types';
import { CharacterSprite } from './CharacterSprite';
import { actorPose, DEATH_MS } from './motion';

// Characters render larger than their grid tile for a chunkier arcade look;
// collision/logic stays tile-based, only the visual box is scaled & centered.
const SPRITE_SCALE = 1.8;
// The feet in a sprite frame (159 of 192 px, see scripts/sprites.mjs) stand low on the tile.
const FEET_IN_FRAME = 159 / 192;
const FEET_IN_TILE = 0.9;

interface Props {
  actor: Player | Enemy;
  character: CharacterData;
  cellSize: number;
  now: number;
  won?: boolean;
}

/** A character on the board. It notices what happened by comparing with the last frame. */
export const Actor: React.FC<Props> = ({ actor, character, cellSize, now, won = false }) => {
  const lives = 'lives' in actor ? actor.lives : 1;
  const last = useRef({ health: actor.health, lives, bombs: actor.activeBombs });
  const at = useRef({ hit: null as number | null, bomb: null as number | null, died: null as number | null, won: null as number | null });
  if (actor.health < last.current.health || lives < last.current.lives) at.current.hit = now;
  if (actor.activeBombs > last.current.bombs) at.current.bomb = now;
  if (actor.isDead) at.current.died ??= now;
  if (won) at.current.won ??= now;
  last.current = { health: actor.health, lives, bombs: actor.activeBombs };

  const { position, targetPosition } = actor;
  const walking = actor.animState === 'walk'
    || Math.abs(position.x - targetPosition.x) + Math.abs(position.y - targetPosition.y) > 0.01;
  const pose = actorPose({
    now, walking, hitAt: at.current.hit, bombAt: at.current.bomb, diedAt: at.current.died, wonAt: at.current.won,
  });
  // Blinks for as long as the player cannot be hurt again.
  const safe = 'damageFlashUntil' in actor && !actor.isDead && now < actor.damageFlashUntil;
  const blink = safe && Math.floor(now / 120) % 2 === 0 ? 0.35 : 1;

  const size = cellSize * SPRITE_SCALE;
  const shadow = cellSize * 0.8 * (1 - 0.35 * pose.lift);
  const dead = at.current.died === null ? 0 : Math.min(1, (now - at.current.died) / DEATH_MS);
  const centerX = (position.x + 0.5) * cellSize;
  const ground = (position.y + FEET_IN_TILE) * cellSize;

  return (
    <>
      <Image
        source={SHADOW}
        fadeDuration={0}
        style={{ position: 'absolute', zIndex: 9, width: shadow, height: shadow / 3, left: centerX - shadow / 2, top: ground - shadow / 6 }}
      />
      <View
        style={{
          position: 'absolute', zIndex: 10, width: size, height: size,
          left: centerX - size / 2, top: ground - size * FEET_IN_FRAME,
          opacity: pose.opacity * blink,
          transformOrigin: `50% ${FEET_IN_FRAME * 100}%`,
          transform: [
            { translateX: pose.x * cellSize }, { translateY: pose.y * cellSize },
            { rotate: `${pose.turn}deg` }, { scaleX: pose.scaleX }, { scaleY: pose.scaleY },
          ],
        }}
      >
        <CharacterSprite character={character} state={walking && !actor.isDead ? 'walk' : 'idle'} facing={actor.facingDirection} size={size} red={pose.red * 0.75} />
      </View>
      {dead > 0.45 && (
        <Text
          allowFontScaling={false}
          style={[styles.skull, {
            width: size, left: centerX - size / 2, top: ground - cellSize * (0.75 + 0.75 * dead), fontSize: cellSize * 0.5, opacity: (dead - 0.45) / 0.55,
          }]}
        >
          💀
        </Text>
      )}
    </>
  );
};

const styles = StyleSheet.create({
  skull: { position: 'absolute', zIndex: 11, textAlign: 'center' },
});
