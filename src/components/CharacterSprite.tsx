import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { CharacterData } from '../game/config/characters';

interface Props {
  character: CharacterData;
  state?: 'idle' | 'walk' | 'place_bomb' | 'damage' | 'dead' | 'victory';
  facing?: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
  size?: number;
  damageFlash?: boolean;
}

/** View-based character sprite. Replace emoji/View body with Image sprites when assets are ready. */
export const CharacterSprite: React.FC<Props> = ({
  character,
  state = 'idle',
  facing = 'DOWN',
  size = 40,
  damageFlash = false,
}) => {
  const opacity = damageFlash ? 0.3 : 1;

  // Rotate body based on facing for walk states
  const faceEmoji: Record<string, string> = {
    UP: '⬆️', DOWN: '⬇️', LEFT: '⬅️', RIGHT: '➡️',
  };

  return (
    <View style={[styles.sprite, { width: size, height: size, opacity }]}>
      {/* Character body */}
      <View
        style={[
          styles.body,
          {
            width: size,
            height: size,
            backgroundColor: character.color,
            borderColor: state === 'damage' ? '#ff0000' : character.borderColor,
            borderRadius: size * 0.22,
            borderWidth: state === 'damage' ? 2 : 1.5,
          },
        ]}
      >
        {/* Helmet / head */}
        <View style={[styles.helmet, { backgroundColor: character.borderColor }]} />

        {/* Eyes */}
        <View style={styles.eyes}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>

        {/* Emoji overlay for character identity */}
        <Text style={[styles.emoji, { fontSize: size * 0.35 }]}>
          {state === 'dead' ? '💀' : state === 'victory' ? '🏆' : character.emoji}
        </Text>

        {/* State indicator */}
        {state === 'place_bomb' && (
          <Text style={[styles.stateIndicator, { fontSize: size * 0.25 }]}>💣</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  sprite: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 4,
    elevation: 4,
  },
  helmet: {
    position: 'absolute',
    top: 0,
    left: '15%',
    right: '15%',
    height: '30%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    opacity: 0.8,
  },
  eyes: {
    position: 'absolute',
    top: '35%',
    flexDirection: 'row',
    gap: 4,
  },
  eye: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#fff',
  },
  emoji: {
    position: 'absolute',
    bottom: 2,
  },
  stateIndicator: {
    position: 'absolute',
    top: -8,
    right: -8,
  },
});
