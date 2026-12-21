import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Player, ProgressionState } from '../game/types';
import { XP_CURVE } from '../game/config';

interface Props {
  player: Player;
  progression: ProgressionState;
  themeColor?: string;
}

const HEART = '❤️';
const EMPTY_HEART = '🖤';

export const HUD: React.FC<Props> = ({ player, progression, themeColor = '#00d4ff' }) => {
  const hearts = Array.from({ length: player.maxHealth }, (_, i) =>
    i < player.health ? HEART : EMPTY_HEART,
  );

  const xpPercent = progression.xpToNext > 0
    ? (progression.xp / progression.xpToNext) * 100
    : 100;

  return (
    <View style={styles.container}>
      {/* Left — Player stats */}
      <View style={styles.section}>
        <Text style={styles.label}>YOU</Text>
        <View style={styles.row}>
          {hearts.map((h, i) => (
            <Text key={i} style={styles.heart}>{h}</Text>
          ))}
        </View>
        <View style={styles.row}>
          <StatPill icon="💣" value={`${player.activeBombs}/${player.maxBombs}`} color={themeColor} />
          <StatPill icon="🔥" value={`${player.bombRange}`} color={themeColor} />
          <StatPill icon="⚡" value={player.speed.toFixed(1)} color={themeColor} />
          {player.hasBombControl && <StatPill icon="🎯" value="RC" color="#f97316" />}
        </View>
      </View>

      {/* Right — Level / XP */}
      <View style={styles.section}>
        <Text style={[styles.levelText, { color: themeColor }]}>LV {progression.level}</Text>
        <View style={styles.xpBar}>
          <View style={[styles.xpFill, { width: `${xpPercent}%` as any, backgroundColor: themeColor }]} />
        </View>
        <Text style={styles.xpText}>{progression.xp} / {progression.xpToNext} XP</Text>
      </View>
    </View>
  );
};

const StatPill: React.FC<{ icon: string; value: string; color: string }> = ({ icon, value, color }) => (
  <View style={[styles.pill, { borderColor: color }]}>
    <Text style={styles.pillIcon}>{icon}</Text>
    <Text style={[styles.pillValue, { color }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  section: {
    gap: 3,
  },
  label: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 9,
    letterSpacing: 2,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  heart: {
    fontSize: 12,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  pillIcon: {
    fontSize: 9,
  },
  pillValue: {
    fontSize: 9,
    fontWeight: '700',
  },
  levelText: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
  xpBar: {
    width: 90,
    height: 5,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    borderRadius: 3,
  },
  xpText: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 8,
  },
});
