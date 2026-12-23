import React from 'react';
import { Pressable, View, Text, StyleSheet, TextProps } from 'react-native';
import { Player, ProgressionState } from '../game/types';
import { HUD_HEIGHT } from './boardLayout';
import { LevelBar } from './LevelBar';
import { MatchProgress } from '../game/engine/MatchProgress';
import { PICKUP_COLORS } from '../game/config/pickupStyle';

interface Props {
  player: Player;
  progression: ProgressionState;
  matchProgress: MatchProgress;
  themeColor?: string;
  width: number;
  onPause: () => void;
}

const HEART = '❤️';
const EMPTY_HEART = '🖤';
const ENEMY_COLOR = '#ff4d6d';
const ROUND_WINS_TO_CLINCH = 2;

export const HUD: React.FC<Props> = ({ player, progression, matchProgress, themeColor = '#00d4ff', width, onPause }) => {
  const hearts = Array.from({ length: player.maxHealth }, (_, i) =>
    i < player.health ? HEART : EMPTY_HEART,
  );
  const isSuddenDeath = matchProgress.leg === 3;
  const gameInRound = matchProgress.legScore.playerWins + matchProgress.legScore.enemyWins + 1;

  return (
    <View style={[styles.wrapper, { width }]}>
      {/* Scoreboard */}
      <View style={styles.line}>
        <View style={styles.scoreSide}>
          <Label style={[styles.scoreSideLabel, { color: themeColor }]}>YOU</Label>
          <PipRow wins={matchProgress.legScore.playerWins} color={themeColor} />
        </View>
        <Label style={[styles.roundBadgeText, isSuddenDeath && styles.suddenDeathText]}>
          {isSuddenDeath ? '⚔ SUDDEN DEATH' : `ROUND ${matchProgress.leg} · GAME ${gameInRound}`}
        </Label>
        <View style={styles.scoreSide}>
          <PipRow wins={matchProgress.legScore.enemyWins} color={ENEMY_COLOR} reverse />
          <Label style={[styles.scoreSideLabel, { color: ENEMY_COLOR }]}>ENEMY</Label>
        </View>
      </View>

      {/* Health, level, pause */}
      <View style={styles.line}>
        <Label style={styles.hearts}>{hearts.join(' ')}</Label>
        <LevelBar progression={progression} color={themeColor} />
        <Pressable
          onPress={onPause}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Pause"
          style={({ pressed }) => [styles.pauseBtn, pressed && { opacity: 0.6 }]}
        >
          <View style={styles.pauseBar} />
          <View style={styles.pauseBar} />
        </Pressable>
      </View>

      {/* Power-ups */}
      <View style={styles.line}>
        <StatPill icon="💣" value={`${player.activeBombs}/${player.maxBombs}`} color={PICKUP_COLORS.EXTRA_BOMB} />
        <StatPill icon="🔥" value={`${player.bombRange}`} color={PICKUP_COLORS.BOMB_RANGE} />
        <StatPill icon="⚡" value={player.speed.toFixed(1)} color={PICKUP_COLORS.SPEED} />
        {player.lives > 1 && <StatPill icon="💖" value={`+${player.lives - 1}`} color={PICKUP_COLORS.EXTRA_LIFE} />}
        {player.hasBombControl && <StatPill icon="🎯" value="RC" color={PICKUP_COLORS.BOMB_CONTROL} />}
      </View>
    </View>
  );
};

/** The bar has a fixed height, so a large system font must not push it apart. */
const Label: React.FC<TextProps> = props => <Text allowFontScaling={false} numberOfLines={1} {...props} />;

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
              ? { backgroundColor: color, borderColor: color }
              : { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.25)' },
          ]}
        />
      ))}
    </View>
  );
};

const StatPill: React.FC<{ icon: string; value: string; color: string }> = ({ icon, value, color }) => (
  <View style={[styles.pill, { borderColor: color, backgroundColor: `${color}33` }]}>
    <Label style={styles.pillIcon}>{icon}</Label>
    <Label style={styles.pillValue}>{value}</Label>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    height: HUD_HEIGHT,
    justifyContent: 'space-evenly',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  scoreSide: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scoreSideLabel: { fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
  pipRow: { flexDirection: 'row', gap: 4 },
  pip: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  roundBadgeText: { color: '#fff', fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
  suddenDeathText: { color: '#ff4d6d' },
  hearts: { fontSize: 19 },
  pauseBtn: {
    width: 36, height: 32, borderRadius: 8, flexDirection: 'row', gap: 5,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)',
  },
  pauseBar: { width: 5, height: 15, borderRadius: 1.5, backgroundColor: '#fff' },
  pill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    borderWidth: 1.5, borderRadius: 8, paddingVertical: 2,
  },
  pillIcon: { fontSize: 14 },
  pillValue: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
