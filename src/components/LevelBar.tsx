import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ProgressionState } from '../game/types';
import { XP_CURVE } from '../game/config';

/** Level number with an XP bar; `short` leaves out the points. Fills the width it is given. */
export const LevelBar: React.FC<{ progression: ProgressionState; color: string; short?: boolean }> = ({ progression, color, short }) => {
  const { level, xp, xpToNext } = progression;
  const maxed = level >= XP_CURVE.length;
  const percent = maxed ? 100 : Math.min(100, (xp / xpToNext) * 100);
  return (
    <View style={styles.row}>
      <Text allowFontScaling={false} style={[styles.level, { color }]}>LV {level}</Text>
      <View style={styles.bar}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color }]} />
        <Text allowFontScaling={false} numberOfLines={1} style={styles.xp}>{maxed ? 'MAX' : short ? '' : `${xp} / ${xpToNext} XP`}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  level: { fontSize: 17, fontWeight: '900' },
  bar: {
    flex: 1, height: 20, borderRadius: 10, overflow: 'hidden', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.75 },
  xp: {
    color: '#fff', fontSize: 12, fontWeight: '800', textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2,
  },
});
