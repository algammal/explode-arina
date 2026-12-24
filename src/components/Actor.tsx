import React, { useRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SHADOW } from '../game/assets/boardArt';
import { Dress } from '../game/assets/characterSprites';
import { Enemy, Player } from '../game/types';
import { CharacterSprite } from './CharacterSprite';
import { actorPose, DEATH_MS } from './motion';

// Characters render larger than their grid tile for a chunkier arcade look;
// collision/logic stays tile-based, only the visual box is scaled & centered.
const SPRITE_SCALE = 1.8;
// The feet in a sprite frame (159 of 192 px, see scripts/sprites.mjs) stand low on the tile.
const FEET_IN_FRAME = 159 / 192;
const FEET_IN_TILE = 0.9;
const LOST_HEART_MS = 1000;

interface Props {
  actor: Player | Enemy;
  dress: Dress;
  cellSize: number;
  now: number;
  won?: boolean;
}

/** A character on the board. It notices what happened by comparing with the last frame. */
export const Actor: React.FC<Props> = ({ actor, dress, cellSize, now, won = false }) => {
  const lives = 'lives' in actor ? actor.lives : 1;
  const last = useRef({ health: actor.health, lives, bombs: actor.activeBombs });
  const at = useRef({ hit: null as number | null, bomb: null as number | null, died: null as number | null, won: null as number | null });
  if (actor.health < last.current.health || lives < last.current.lives) at.current.hit = now;
  const hurt = at.current.hit === null ? 1 : (now - at.current.hit) / LOST_HEART_MS;
  if (actor.activeBombs > last.current.bombs) at.current.bomb = now;
  if (actor.isDead) at.current.died ??= now;
  if (won) at.current.won ??= now;
  last.current = { health: actor.health, lives, bombs: actor.activeBombs };

  const isPlayer = 'lives' in actor;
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
          position: 'absolute', zIndex: isPlayer ? 11 : 10, width: size, // the player is never hidden by the enemy
          height: size,
          left: centerX - size / 2, top: ground - size * FEET_IN_FRAME,
          opacity: pose.opacity * blink,
          transformOrigin: `50% ${FEET_IN_FRAME * 100}%`,
          transform: [
            { translateX: pose.x * cellSize }, { translateY: pose.y * cellSize },
            { rotate: `${pose.turn}deg` }, { scaleX: pose.scaleX }, { scaleY: pose.scaleY },
          ],
        }}
      >
        <CharacterSprite dress={dress} walking={walking && !actor.isDead} facing={actor.facingDirection} size={size} red={pose.red * 0.75} />
      </View>
      {hurt < 1 && dead === 0 && (
        <Text
          allowFontScaling={false} testID="lost-heart"
          style={[styles.lost, { width: size, left: centerX - size / 2, top: ground - cellSize * (1.9 + 0.7 * hurt), fontSize: Math.max(13, cellSize * 0.42), opacity: Math.min(1, (1 - hurt) * 2.5) }]}
        >
          −1 {isPlayer ? '❤️' : '💜'}
        </Text>
      )}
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
  skull: { position: 'absolute', zIndex: 13, textAlign: 'center' },
  lost: {
    position: 'absolute', zIndex: 14, textAlign: 'center', color: '#fff', fontWeight: '900',
    textShadowColor: '#000', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
});
