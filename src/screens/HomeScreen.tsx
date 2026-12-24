import React from 'react';
import { View, Text, StyleSheet, Pressable, useWindowDimensions } from 'react-native';
import { LifetimeStats } from '../game/engine/Stats';
import { ProgressionState } from '../game/types';
import { LevelBar } from '../components/LevelBar';
import { isComputer } from '../components/isComputer';
import { CharacterSprite } from '../components/CharacterSprite';
import { Dress } from '../game/assets/characterSprites';
import { LegScore } from '../game/engine/MatchProgress';

export interface LastMatchResult {
  won: boolean;
  left?: boolean;
  leg: 1 | 2 | 3;
  legScore: LegScore;
}

interface Props {
  stats: LifetimeStats;
  lastResult?: LastMatchResult | null;
  progression: ProgressionState;
  /** False while the pictures are still loading. */
  ready: boolean;
  onStart: () => void;
  onSettings: () => void;
  sound: boolean;
  onToggleSound: () => void;
  onCharacter: () => void;
  dress: Dress;
  name: string;
  topInset: number;
  /** One line under the level: the challenge to do now, or what comes next. */
  goal: string;
  onProgress: () => void;
  onHelp: () => void;
  onSolo: () => void;
  /** Stages cleared in the best solo run, 0 before the first. */
  soloBest: number;
}

export const HomeScreen: React.FC<Props> = ({ stats, lastResult, progression, ready, onStart, onSettings, sound, onToggleSound, onCharacter, dress, name, topInset, goal, onProgress, onHelp, onSolo, soloBest }) => {
  const totalMatches = stats.matchesWon + stats.matchesLost;
  const winRate = totalMatches > 0 ? Math.round((stats.matchesWon / totalMatches) * 100) : 0;

  // Low screens: leave out what is only nice to have, so that the title and START always fit.
  const { width, height } = useWindowDimensions();
  const low = height < 640 || (!!lastResult && height < 780);
  const veryLow = height < 520;

  return (
    <View style={[styles.container, low && width < 560 && { paddingTop: topInset + 64 }]}>
      <Pressable
        onPress={onSettings}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Settings"
        style={({ pressed }) => [styles.settingsBtn, { top: topInset + 8 }, pressed && { opacity: 0.6 }]}
      >
        <Text allowFontScaling={false} style={styles.settingsIcon}>⚙️</Text>
      </Pressable>
      <Pressable
        onPress={onToggleSound}
        accessibilityRole="button"
        accessibilityLabel={sound ? 'Turn sound off' : 'Turn sound on'}
        style={({ pressed }) => [styles.settingsBtn, { top: topInset + 8, right: 74 }, pressed && { opacity: 0.6 }]}
      >
        <Text allowFontScaling={false} style={styles.settingsIcon}>{sound ? '🔊' : '🔇'}</Text>
      </Pressable>
      <Pressable
        onPress={onCharacter}
        accessibilityRole="button"
        accessibilityLabel="My character"
        style={({ pressed }) => [styles.avatarBtn, { top: topInset + 8 }, pressed && { opacity: 0.6 }]}
      >
        <View style={styles.avatar}>{ready && <CharacterSprite dress={dress} size={76} />}</View>
        {name !== '' && <Text allowFontScaling={false} numberOfLines={1} style={styles.playerName}>{name}</Text>}
      </Pressable>
      {!low && <Text style={styles.logoEmoji}>💥</Text>}
      <View style={[styles.titles, veryLow && styles.titlesLow]}>
        <Text style={styles.title}>BOMB DUEL</Text>
        <Text style={styles.arabicTitle}>حرب القنابل</Text>
      </View>

      {lastResult && (
        <View style={[styles.resultBanner, veryLow && styles.resultLow, lastResult.won ? styles.resultWon : styles.resultLost]}>
          <Text style={styles.resultEmoji}>{lastResult.won ? '🏆' : '💀'}</Text>
          <View>
            <Text style={styles.resultText}>{lastResult.won ? 'YOU WON THE MATCH!' : lastResult.left ? 'YOU LEFT THE MATCH' : 'YOU LOST THE MATCH'}</Text>
            <Text style={styles.resultSub}>
              {lastResult.left ? 'It counts as a loss' : `Round ${lastResult.leg} · ${lastResult.legScore.playerWins} - ${lastResult.legScore.enemyWins}`}
            </Text>
          </View>
        </View>
      )}

      {!(low && lastResult) && <View style={[styles.statsRow, veryLow && styles.tight]}>
        <StatBox emoji="🏆" value={stats.matchesWon} label="WON" color="#10b981" low={veryLow} />
        <StatBox emoji="💀" value={stats.matchesLost} label="LOST" color="#ff4444" low={veryLow} />
        <StatBox emoji="🎯" value={`${winRate}%`} label="WIN RATE" color="#00d4ff" low={veryLow} />
      </View>}

      <Pressable
        onPress={onProgress}
        accessibilityRole="button"
        accessibilityLabel="My progress"
        style={({ pressed }) => [styles.progress, veryLow && styles.tight, pressed && { opacity: 0.6 }]}
      >
        <View style={styles.levelRow}><LevelBar progression={progression} color="#ff9933" /></View>
        <View style={styles.goalRow}>
          <Text allowFontScaling={false} numberOfLines={1} style={styles.goal}>{goal}</Text>
          <Text allowFontScaling={false} style={styles.goalMore}>›</Text>
        </View>
      </Pressable>

      <View style={styles.play}>
      <Pressable
        onPress={onStart}
        disabled={!ready}
        style={({ pressed }) => [styles.startBtn, !ready && { opacity: 0.5 }, pressed && styles.startBtnPressed]}
      >
        <Text style={styles.startBtnText}>{ready ? '▶  START' : 'LOADING…'}</Text>
      </Pressable>
      <Pressable
        onPress={onSolo} accessibilityRole="button" accessibilityLabel="Solo run"
        style={({ pressed }) => [styles.soloBtn, width < 360 && styles.soloSmall, pressed && styles.startBtnPressed]}
      >
        <Text allowFontScaling={false} style={styles.soloText}>{width < 360 ? '' : '🏃 '}SOLO</Text>
        <Text allowFontScaling={false} style={styles.soloSub}>{soloBest > 0 ? `best ${soloBest}/5` : width < 360 ? 'run' : '5 stages'}</Text>
      </Pressable>
      </View>

      <Pressable onPress={onHelp} accessibilityRole="button" accessibilityLabel="How to play" hitSlop={6} style={({ pressed }) => [styles.help, pressed && { opacity: 0.6 }]}>
        <Text allowFontScaling={false} style={styles.helpText}>❔ How to play</Text>
        {!low && !isComputer && <Text style={styles.keysText}>Left thumb slides to move  ·  tap BOMB</Text>}
      </Pressable>
      {!low && <Text style={styles.rulesText}>Win 2 games in a round to take the match.{'\n'}1-1 escalates to another round, then sudden death.</Text>}
      {isComputer && !low && (
        <Text style={styles.keysText}>
          Move: arrows or WASD   ·   Bomb: Space   ·   Remote: Shift   ·   Pause: Esc   ·   Sound: M{'\n'}Enter begins the match
        </Text>
      )}
    </View>
  );
};

const StatBox: React.FC<{ emoji: string; value: string | number; label: string; color: string; low: boolean }> = ({
  emoji, value, label, color, low,
}) => (
  <View style={[styles.statBox, low && styles.statLow, { borderColor: `${color}55` }]}>
    {!low && <Text style={styles.statEmoji}>{emoji}</Text>}
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07040e',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  settingsBtn: {
    position: 'absolute', right: 16, width: 48, height: 48, borderRadius: 24, zIndex: 1,
    alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)',
  },
  avatarBtn: { position: 'absolute', left: 16, zIndex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 56, height: 56, borderRadius: 28, overflow: 'hidden', alignItems: 'center', paddingTop: 1,
    backgroundColor: '#ead29a', borderWidth: 2, borderColor: '#ff9933',
  },
  playerName: { color: '#fff', fontSize: 17, fontWeight: '800' },
  settingsIcon: { fontSize: 24 },
  logoEmoji: { fontSize: 56, marginBottom: 4 },
  title: {
    color: '#ff6b00',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 4,
    textShadowColor: 'rgba(255,107,0,0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 16,
  },
  arabicTitle: { color: '#ffb454', fontSize: 24, fontWeight: '800' },
  titles: { alignItems: 'center', marginBottom: 20 },
  titlesLow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, marginBottom: 10 },
  tight: { marginBottom: 10 },
  statLow: { paddingVertical: 5 },
  resultLow: { paddingVertical: 6, paddingHorizontal: 14, marginBottom: 10 },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 22,
    marginBottom: 24,
    borderWidth: 1.5,
  },
  resultEmoji: { fontSize: 28 },
  resultWon: { backgroundColor: 'rgba(16,185,129,0.15)', borderColor: '#10b981' },
  resultLost: { backgroundColor: 'rgba(255,68,68,0.15)', borderColor: '#ff4444' },
  resultText: { color: '#fff', fontSize: 17, fontWeight: '900', letterSpacing: 0.5 },
  resultSub: { color: 'rgba(255,255,255,0.6)', fontSize: 13, marginTop: 4, fontWeight: '600' },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  progress: {
    width: 300, maxWidth: '100%', gap: 6, marginBottom: 20, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1.5, borderColor: 'rgba(255,153,51,0.4)',
  },
  levelRow: { flexDirection: 'row' },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  goal: { flex: 1, color: 'rgba(255,255,255,0.85)', fontSize: 13, fontWeight: '700', lineHeight: 18 },
  goalMore: { color: '#ff9933', fontSize: 20, fontWeight: '900', lineHeight: 20 },
  statBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1.5,
    minWidth: 84,
  },
  statEmoji: { fontSize: 18, marginBottom: 4 },
  statValue: { fontSize: 24, fontWeight: '900' },
  statLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 9, letterSpacing: 1.3, marginTop: 3, fontWeight: '700' },
  startBtn: {
    width: 200,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ff6b00',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ff6b00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 10,
  },
  help: { alignItems: 'center', justifyContent: 'center', minHeight: 40, paddingHorizontal: 14, marginBottom: 4 },
  helpText: { color: '#ffb45c', fontSize: 15, fontWeight: '800' },
  play: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8, maxWidth: '100%' },
  soloBtn: { width: 112, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#00d4ff', backgroundColor: 'rgba(0,212,255,0.14)', marginBottom: 10 },
  soloSmall: { width: 64, borderRadius: 20 },
  soloText: { color: '#fff', fontSize: 16, fontWeight: '900', letterSpacing: 0.5 },
  soloSub: { color: '#7fe6ff', fontSize: 11, fontWeight: '800' },
  startBtnPressed: { transform: [{ scale: 0.95 }] },
  startBtnText: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 3 },
  keysText: { color: 'rgba(255,255,255,0.7)', fontSize: 14, textAlign: 'center', lineHeight: 24, marginTop: 6 },
  rulesText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
});
