import React from 'react';
import { Image, Text, View } from 'react-native';
import { Unlock } from '../game/config/unlocks';
import { CHARACTERS, PLAYABLE } from '../game/config/characters';
import { BOMBS, LOOKS } from '../game/assets/boardArt';
import { HATS } from '../game/assets/characterSprites';
import { BORDER_RINGS, OUTFIT_COLORS } from './swatches';

/** A small picture of something a level gives. */
export const UnlockIcon: React.FC<{ unlock: Unlock; size: number }> = ({ unlock, size }) => {
  const round = { width: size * 0.7, height: size * 0.7, borderRadius: size * 0.35 };
  const inside = () => {
    switch (unlock.kind) {
      case 'character': return <Text allowFontScaling={false} style={{ fontSize: size * 0.68 }}>{CHARACTERS.find(c => c.id === PLAYABLE[unlock.id])!.emoji}</Text>;
      case 'look': return <Image source={LOOKS[unlock.id].preview} style={{ width: size, height: size * 0.67, borderRadius: size * 0.12 }} />;
      case 'bomb': return <Image source={BOMBS[unlock.id].calm} style={{ width: size * 0.95, height: size * 0.95 }} />;
      case 'hat': return unlock.id === 'none' ? null : <Image source={HATS[unlock.id]} style={{ width: size * 0.9, height: size * 0.71 }} />;
      case 'outfit': return <View style={[round, { backgroundColor: OUTFIT_COLORS.ninja[unlock.id] }]} />;
      case 'border': return <View style={[round, { borderWidth: size * 0.13 }, BORDER_RINGS[unlock.id]]} />;
    }
  };
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{inside()}</View>;
};
