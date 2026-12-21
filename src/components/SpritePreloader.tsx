import React from 'react';
import { Image, View, StyleSheet } from 'react-native';
import { getAllSpriteSheets } from '../game/assets/characterSprites';

const SHEETS = getAllSpriteSheets();

/**
 * Mount once at the app root. Renders every character sprite sheet as an
 * invisible 1x1 Image so RN decodes & caches each large PNG up front,
 * instead of mid-match the first time a given state/direction is used
 * (which could otherwise show a blank frame for a moment).
 */
export const SpritePreloader: React.FC = () => (
  <View style={styles.hidden} pointerEvents="none">
    {SHEETS.map((sheet, i) => (
      <Image key={i} source={sheet} style={styles.pixel} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' },
  pixel: { width: 1, height: 1 },
});
