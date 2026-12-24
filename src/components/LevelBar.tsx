import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ProgressionState } from '../game/types';
import { XP_CURVE } from '../game/config';

/** Level number with an XP bar; `short` leaves out the points, `gained` marks what was just earned. Fills the width it is given. */
export const LevelBar: React.FC<{ progression: ProgressionState; color: string; short?: boolean; gained?: number }> = ({ progression, color, short, gained = 0 }) => {
  const { level, xp, xpToNext } = progression;
  const maxed = level >= XP_CURVE.length;
  const percent = maxed ? 100 : Math.min(100, (xp / xpToNext) * 100);
  const before = Math.max(0, xp - gained); // 0 after a new level: all of this bar is new
  const news = maxed || !gained ? 0 : ((xp - before) / xpToNext) * 100;
  return (
    <View style={styles.row}>
      <Text allowFontScaling={false} style={[styles.level, { color }]}>LV {level}</Text>
      <View style={styles.bar}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color }]} />
        {news > 0 && <View testID="xp-gained" style={[styles.news, { left: `${percent - news}%`, width: `${news}%` }]} />}
        <Text allowFontScaling={false} numberOfLines={1} style={styles.xp}>{maxed ? 'MAX' : short ? '' : `${gained && gained <= xp ? `${before} → ` : ''}${xp} / ${xpToNext} XP`}</Text>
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
  news: { position: 'absolute', top: 0, bottom: 0, backgroundColor: '#3ddc97' },
  xp: {
    color: '#fff', fontSize: 12, fontWeight: '800', textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.8)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2,
  },
});
