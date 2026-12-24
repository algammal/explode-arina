import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { ProgressionState } from '../game/types';
import { playSound } from '../audio/player';
import { LevelBar } from './LevelBar';
import { Insets, useSafeInsets } from './useSafeInsets';

export interface GameResult {
  won: boolean;
  reason: string;
  xpEarned: number;
  /** Set when this game decided the whole match. */
  matchWon: boolean | null;
  /** What Continue leads to, e.g. "Round 1 · Game 2". */
  next: string;
  score: string;
}

/** Dark all over the screen, with the card itself clear of the notch and the home bar. */
export const clearOf = (insets: Insets, room: number) => ({
  paddingTop: insets.top + room, paddingRight: insets.right + room, paddingBottom: insets.bottom + room, paddingLeft: insets.left + room,
});

export const Dim: React.FC<React.PropsWithChildren> = ({ children }) => (
  <View style={[overlayStyles.dim, clearOf(useSafeInsets(), 20)]}>
    <View style={overlayStyles.card}>{children}</View>
  </View>
);

export const BigButton: React.FC<{ label: string; onPress: () => void; quiet?: boolean }> = ({ label, onPress, quiet }) => {
  const ref = useRef<any>(null);
  // Browser: Enter presses the main button straight away.
  useEffect(() => { if (Platform.OS === 'web' && !quiet) ref.current?.focus(); }, [quiet]);
  return (
    <Pressable
      ref={ref}
      onPress={() => { playSound('click'); onPress(); }}
      accessibilityRole="button"
      style={({ pressed }) => [overlayStyles.button, quiet && overlayStyles.quiet, pressed && { transform: [{ scale: 0.96 }] }]}
    >
      <Text style={[overlayStyles.buttonText, quiet && overlayStyles.quietText]}>{label}</Text>
    </Pressable>
  );
};

export const PauseOverlay: React.FC<{
  onResume: () => void; onExit: () => void; sound: boolean; onToggleSound: () => void;
}> = ({ onResume, onExit, sound, onToggleSound }) => (
  <Dim>
    <Text style={overlayStyles.title}>PAUSED</Text>
    <BigButton label="▶  RESUME" onPress={onResume} />
    <View style={overlayStyles.pair}>
      <View style={{ flex: 1 }}><BigButton label={sound ? '🔊 SOUND ON' : '🔇 SOUND OFF'} onPress={onToggleSound} quiet /></View>
      <View style={{ flex: 1 }}><BigButton label="EXIT MATCH" onPress={onExit} quiet /></View>
    </View>
    <Text style={overlayStyles.small}>If you exit, this match won't count as a win or a loss. You keep your XP.</Text>
  </Dim>
);

export const ResultOverlay: React.FC<{
  result: GameResult; progression: ProgressionState; onContinue: () => void;
}> = ({ result, progression, onContinue }) => {
  const color = result.won ? '#10b981' : '#ff5555';
  const title = result.matchWon === null
    ? (result.won ? 'GAME WON!' : 'GAME LOST')
    : (result.matchWon ? 'MATCH WON!' : 'MATCH LOST');
  return (
    <Dim>
      <Text style={overlayStyles.emoji}>{result.won ? '🏆' : '💀'}</Text>
      <Text style={[overlayStyles.title, { color }]}>{title}</Text>
      <Text style={overlayStyles.reason}>{result.reason}</Text>
      <Text style={overlayStyles.score}>{result.score}</Text>
      <Text style={overlayStyles.xp}>+{result.xpEarned} XP</Text>
      <View style={overlayStyles.level}><LevelBar progression={progression} color="#ff9933" /></View>
      <BigButton label="CONTINUE" onPress={onContinue} />
      <Text style={overlayStyles.small}>{result.next}</Text>
    </Dim>
  );
};

export const overlayStyles = StyleSheet.create({
  dim: {
    ...StyleSheet.absoluteFill, zIndex: 500, elevation: 50, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(5,3,12,0.82)',
  },
  card: {
    width: '100%', maxWidth: 360, alignItems: 'center', gap: 12, padding: 22, borderRadius: 22,
    backgroundColor: '#1d1a33', borderWidth: 2, borderColor: 'rgba(255,255,255,0.14)',
  },
  emoji: { fontSize: 44 },
  title: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  reason: { color: '#fff', fontSize: 18, fontWeight: '600', textAlign: 'center', lineHeight: 25 },
  score: { color: 'rgba(255,255,255,0.75)', fontSize: 16, fontWeight: '700' },
  xp: { color: '#ffb45c', fontSize: 20, fontWeight: '900' },
  level: { flexDirection: 'row', width: '100%' },
  button: {
    width: '100%', minHeight: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#ff6b00', marginTop: 6,
  },
  buttonText: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 2 },
  quiet: { backgroundColor: 'transparent', borderWidth: 2, borderColor: 'rgba(255,255,255,0.4)', marginTop: 0 },
  quietText: { fontSize: 14, letterSpacing: 0.5 },
  pair: { flexDirection: 'row', gap: 10, width: '100%' },
  small: { color: 'rgba(255,255,255,0.65)', fontSize: 13, textAlign: 'center', lineHeight: 18 },
});
