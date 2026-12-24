import React from 'react';
import { Pressable, View, Text, StyleSheet, TextProps } from 'react-native';
import { Enemy, Player, ProgressionState } from '../game/types';
import { HUD_HEIGHT, SIDEWAYS_HUD_HEIGHT } from './boardLayout';
import { playSound } from '../audio/player';
import { RemoteIcon } from './RemoteIcon';
import { LevelBar } from './LevelBar';
import { MatchProgress, RoundWinner } from '../game/engine/MatchProgress';
import { PICKUP_COLORS } from '../game/config/pickupStyle';

interface Props {
  player: Player;
  enemy: Enemy;
  progression: ProgressionState;
  matchProgress: MatchProgress;
  /** In a solo run: the stage, its clock and its goal take the place of the match score. */
  solo?: { stage: string; seconds: number; goal: string; foeHearts: [number, number] } | null;
  /** Who won the game on the screen, once it is over: their circle fills at once. */
  winner?: RoundWinner | null;
  themeColor?: string;
  width: number;
  /** Stacked version for the space beside the board. */
  sideways: boolean;
  onPause: () => void;
}

const HEART = '❤️';
const ENEMY_HEART = '💜';
const EMPTY_HEART = '🖤';
const ENEMY_COLOR = '#ff4d6d';
const ROUND_WINS_TO_CLINCH = 2;

export const HUD: React.FC<Props> = ({ player, enemy: foe, progression, matchProgress, solo, winner, themeColor = '#00d4ff', width, sideways, onPause }) => {
  const heartsOf = ({ health, maxHealth }: { health: number; maxHealth: number }, full: string) =>
    Array.from({ length: maxHealth }, (_, i) => (i < health ? full : EMPTY_HEART)).join('');
  const small = width < 250;
  const isSuddenDeath = matchProgress.leg === 3;
  const needed = isSuddenDeath ? 1 : ROUND_WINS_TO_CLINCH;
  const gameInRound = matchProgress.legScore.playerWins + matchProgress.legScore.enemyWins + 1;

  const you = solo ? <Label style={[styles.roundBadgeText, { color: themeColor }]}>{solo.stage}</Label> : (
    <View style={styles.scoreSide}>
      <Label style={[styles.scoreSideLabel, { color: themeColor }]}>YOU</Label>
      <PipRow of={needed} wins={matchProgress.legScore.playerWins + (winner === 'PLAYER' ? 1 : 0)} color={themeColor} />
    </View>
  );
  const enemy = solo ? <Label style={styles.roundBadgeText}>{solo.goal}</Label> : (
    <View style={styles.scoreSide}>
      <PipRow of={needed} wins={matchProgress.legScore.enemyWins + (winner === 'ENEMY' ? 1 : 0)} color={ENEMY_COLOR} reverse />
      <Label style={[styles.scoreSideLabel, { color: ENEMY_COLOR }]}>ENEMY</Label>
    </View>
  );
  const badge = solo ? (
    <Label accessibilityLabel={`${solo.seconds} seconds left`} style={[styles.roundBadgeText, styles.clock, solo.seconds <= 10 && styles.suddenDeathText]}>⏱ {solo.seconds}</Label>
  ) : (
    <Label style={[styles.roundBadgeText, isSuddenDeath && styles.suddenDeathText]}>
      {isSuddenDeath ? !sideways && width < 335 ? '⚔ DECIDER' : '⚔ SUDDEN DEATH' : `${!sideways && width < 335 ? 'R' : 'ROUND '}${matchProgress.leg} · GAME ${gameInRound}`}
    </Label>
  );
  const health = <Label accessibilityLabel={`Your hearts: ${player.health} of ${player.maxHealth}`} style={[styles.hearts, small && styles.smallHearts]}>{heartsOf(player, HEART)}</Label>;
  const [foeHearts, foeMax] = solo?.foeHearts ?? [foe.health, foe.maxHealth];
  const foeHealth = (
    <Label accessibilityLabel={`Enemy hearts: ${foeHearts} of ${foeMax}`} style={[styles.hearts, small && styles.smallHearts, { color: '#fff', fontWeight: '900' }]}>
      {foeMax > 3 ? `${ENEMY_HEART}${foeHearts}` : heartsOf({ health: foeHearts, maxHealth: foeMax }, ENEMY_HEART)}
    </Label>
  );
  const level = <LevelBar progression={progression} color={themeColor} short={!sideways && width < 420} />;
  const pause = (
    <Pressable
      onPress={() => { playSound('click'); onPause(); }}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Pause"
      style={({ pressed }) => [styles.pauseBtn, pressed && { opacity: 0.6 }]}
    >
      <View style={styles.pauseBar} />
      <View style={styles.pauseBar} />
    </Pressable>
  );
  const pills = (
    <>
      <StatPill icon="💣" value={`${player.activeBombs}/${player.maxBombs}`} color={PICKUP_COLORS.EXTRA_BOMB} />
      <StatPill icon="🔥" value={`${player.bombRange}`} color={PICKUP_COLORS.BOMB_RANGE} />
      <StatPill icon="⚡" value={player.speed.toFixed(1)} color={PICKUP_COLORS.SPEED} />
    </>
  );
  const extras = (
    <>
      {player.lives > 1 && <StatPill icon="💖" value={`+${player.lives - 1}`} color={PICKUP_COLORS.EXTRA_LIFE} />}
      {player.hasBombControl && <StatPill icon={<RemoteIcon size={18} />} value="RC" color={PICKUP_COLORS.BOMB_CONTROL} />}
    </>
  );

  if (sideways) {
    return (
      <View style={[styles.wrapper, styles.sideways, { width }]}>
        <View style={styles.line}>{health}{foeHealth}{pause}</View>
        <View style={styles.line}>{badge}</View>
        <View style={styles.line}>{you}{enemy}</View>
        <View style={styles.line}>{level}</View>
        <View style={[styles.line, styles.tight]}>{pills}</View>
        <View style={[styles.line, styles.tight, { height: 26 }]}>{extras}</View>
      </View>
    );
  }
  return (
    <View style={[styles.wrapper, { width }]}>
      <View style={styles.line}>{you}{badge}{enemy}</View>
      <View style={styles.line}>{health}{level}{foeHealth}{pause}</View>
      <View style={styles.line}>{pills}{extras}</View>
    </View>
  );
};

/** The bar has a fixed height, so a large system font must not push it apart. */
const Label: React.FC<TextProps> = props => <Text allowFontScaling={false} numberOfLines={1} {...props} />;

/** Filled/unfilled win-pips, like a classic best-of-N scoreboard. */
const PipRow: React.FC<{ of: number; wins: number; color: string; reverse?: boolean }> = ({ of, wins, color, reverse }) => {
  const pips = Array.from({ length: of }, (_, i) => i < wins);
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

const StatPill: React.FC<{ icon: React.ReactNode; value: string; color: string }> = ({ icon, value, color }) => (
  <View style={[styles.pill, { borderColor: color, backgroundColor: `${color}33` }]}>
    {typeof icon === 'string' ? <Label style={styles.pillIcon}>{icon}</Label> : icon}
    <Label style={styles.pillValue}>{value}</Label>
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    height: HUD_HEIGHT,
    justifyContent: 'space-evenly',
    paddingHorizontal: 8,
    paddingVertical: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  sideways: { height: SIDEWAYS_HUD_HEIGHT, borderBottomWidth: 0, borderRadius: 10, paddingVertical: 2 },
  tight: { gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  scoreSide: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  scoreSideLabel: { fontSize: 14, lineHeight: 18, fontWeight: '900', letterSpacing: 0.5 },
  pipRow: { flexDirection: 'row', gap: 4 },
  pip: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  roundBadgeText: { color: '#fff', fontSize: 14, lineHeight: 18, fontWeight: '900', letterSpacing: 0.5 },
  suddenDeathText: { color: '#ff4d6d' },
  clock: { fontSize: 17, lineHeight: 20 },
  hearts: { fontSize: 17, lineHeight: 26 },
  smallHearts: { fontSize: 13 },
  pauseBtn: {
    width: 36, height: 28, borderRadius: 8, flexDirection: 'row', gap: 5,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)',
  },
  pauseBar: { width: 5, height: 15, borderRadius: 1.5, backgroundColor: '#fff' },
  pill: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    borderWidth: 1.5, borderRadius: 8, height: 23,
  },
  pillIcon: { fontSize: 14 },
  pillValue: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
