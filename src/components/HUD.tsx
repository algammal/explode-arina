import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Player, ProgressionState } from '../game/types';
import { XP_CURVE } from '../game/config';
import { MatchProgress } from '../game/engine/MatchProgress';
import { PICKUP_COLORS } from '../game/config/pickupStyle';

interface Props {
  player: Player;
  progression: ProgressionState;
  matchProgress: MatchProgress;
  themeColor?: string;
}

const HEART = '❤️';
const EMPTY_HEART = '🖤';
const ENEMY_COLOR = '#ff4d6d';
const ROUND_WINS_TO_CLINCH = 2;

export const HUD: React.FC<Props> = ({ player, progression, matchProgress, themeColor = '#00d4ff' }) => {
  const hearts = Array.from({ length: player.maxHealth }, (_, i) =>
    i < player.health ? HEART : EMPTY_HEART,
  );

  const xpPercent = progression.xpToNext > 0
    ? (progression.xp / progression.xpToNext) * 100
    : 100;

  const isSuddenDeath = matchProgress.leg === 3;

  return (
    <View style={styles.wrapper}>
      {/* Scoreboard */}
      <View style={styles.scoreboard}>
        <View style={styles.scoreSide}>
          <Text style={[styles.scoreSideLabel, { color: themeColor }]}>YOU</Text>
          <PipRow wins={matchProgress.legScore.playerWins} color={themeColor} />
        </View>

        <View style={styles.roundBadge}>
          <Text style={[styles.roundBadgeText, isSuddenDeath && styles.suddenDeathText]}>
            {isSuddenDeath ? '⚔ SUDDEN DEATH' : `ROUND ${matchProgress.leg}`}
          </Text>
        </View>

        <View style={styles.scoreSide}>
          <PipRow wins={matchProgress.legScore.enemyWins} color={ENEMY_COLOR} reverse />
          <Text style={[styles.scoreSideLabel, { color: ENEMY_COLOR }]}>ENEMY</Text>
        </View>
      </View>

      <View style={styles.container}>
        {/* Left — Player stats */}
        <View style={styles.section}>
          <View style={styles.row}>
            {hearts.map((h, i) => (
              <Text key={i} style={styles.heart}>{h}</Text>
            ))}
          </View>
          <View style={styles.row}>
            <StatPill icon="💣" value={`${player.activeBombs}/${player.maxBombs}`} color={PICKUP_COLORS.EXTRA_BOMB} />
            <StatPill icon="🔥" value={`${player.bombRange}`} color={PICKUP_COLORS.BOMB_RANGE} />
            <StatPill icon="⚡" value={player.speed.toFixed(1)} color={PICKUP_COLORS.SPEED} />
            {player.lives > 1 && <StatPill icon="💖" value={`+${player.lives - 1}`} color={PICKUP_COLORS.EXTRA_LIFE} />}
            {player.hasBombControl && <StatPill icon="🎯" value="RC" color={PICKUP_COLORS.BOMB_CONTROL} />}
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
    </View>
  );
};

/** Filled/unfilled win-pips, like a classic best-of-N scoreboard. */
const PipRow: React.FC<{ wins: number; color: string; reverse?: boolean }> = ({ wins, color, reverse }) => {
  const pips = Array.from({ length: ROUND_WINS_TO_CLINCH }, (_, i) => i < wins);
  const ordered = reverse ? [...pips].reverse() : pips;
  return (
    <View style={styles.pipRow}>
      {ordered.map((filled, i) => (
        <View
          key={i}
          style={[
            styles.pip,
            filled
              ? { backgroundColor: color, borderColor: color, shadowColor: color }
              : { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.25)' },
          ]}
        />
      ))}
    </View>
  );
};

const StatPill: React.FC<{ icon: string; value: string; color: string }> = ({ icon, value, color }) => (
  <View style={[styles.pill, { borderColor: color, backgroundColor: `${color}22` }]}>
    <Text style={styles.pillIcon}>{icon}</Text>
    <Text style={[styles.pillValue, { color }]}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 2,
  },
  scoreSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scoreSideLabel: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  pipRow: {
    flexDirection: 'row',
    gap: 4,
  },
  pip: {
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1.5,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 3,
  },
  roundBadge: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  roundBadgeText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  suddenDeathText: {
    color: '#ff4d6d',
  },
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  section: {
    gap: 3,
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
    paddingHorizontal: 5,
    paddingVertical: 2,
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
