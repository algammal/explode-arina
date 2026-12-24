import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ProgressionState } from '../game/types';
import { playSound } from '../audio/player';
import { Unlock } from '../game/config/unlocks';
import { Trophy } from '../game/config/goals';
import { LevelBar } from './LevelBar';
import { XpPart } from '../game/engine/xpParts';
import { UnlockIcon } from './UnlockIcon';
import { Insets, useSafeInsets } from './useSafeInsets';

export interface GameResult {
  won: boolean;
  reason: string;
  xpEarned: number;
  xpFrom: XpPart[];
  /** Set when this game decided the whole match. */
  matchWon: boolean | null;
  /** What Continue leads to, e.g. "Round 1 · Game 2". */
  next: string;
  score: string;
  /** The challenge this game finished, with its reward. */
  challenge: { text: string; xp: number } | null;
  /** The new level, when this game reached one. */
  level: number | null;
  unlocks: Unlock[];
  trophies: Trophy[];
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
  /** Leaving now is a lost match. */
  costly: boolean;
  solo?: boolean;
  onResume: () => void; onExit: () => void; sound: boolean; onToggleSound: () => void;
}> = ({ costly, solo = false, onResume, onExit, sound, onToggleSound }) => (
  <Dim>
    <Text style={overlayStyles.title}>PAUSED</Text>
    <BigButton label="▶  RESUME" onPress={onResume} />
    <View style={overlayStyles.pair}>
      <View style={{ flex: 1 }}><BigButton label={sound ? '🔊 SOUND ON' : '🔇 SOUND OFF'} onPress={onToggleSound} quiet /></View>
      <View style={{ flex: 1 }}><BigButton label={solo ? 'EXIT RUN' : 'EXIT MATCH'} onPress={onExit} quiet /></View>
    </View>
    <Text style={overlayStyles.small}>{solo ? 'You can leave at any time. You keep your XP and your score so far.' : costly ? 'If you exit now, you lose this match. You keep your XP.' : 'The match has not begun, so you can exit freely.'}</Text>
  </Dim>
);

export const ResultOverlay: React.FC<{
  result: GameResult; progression: ProgressionState; onContinue: () => void;
}> = ({ result, progression, onContinue }) => {
  const color = result.won ? '#10b981' : '#ff5555';
  const title = result.matchWon === null
    ? (result.won ? 'GAME WON!' : 'GAME LOST')
    : (result.matchWon ? 'MATCH WON!' : 'MATCH LOST');
  const { height } = useWindowDimensions();
  const insets = useSafeInsets();
  const { challenge, level, unlocks, trophies } = result;
  const low = height < 420;
  const rewards = challenge || level || unlocks.length + trophies.length > 0;
  return (
    <View style={[overlayStyles.dim, clearOf(insets, 10)]}>
      <View style={[overlayStyles.card, low && overlayStyles.cardLow, { maxHeight: height - 20 - insets.top - insets.bottom }]}>
        {/* Continue stays in sight, however much there is to celebrate */}
        <ScrollView style={overlayStyles.scroll} contentContainerStyle={overlayStyles.scrolled}>
          {!rewards && height > 420 && <Text style={overlayStyles.emoji}>{result.won ? '🏆' : '💀'}</Text>}
          <Text style={[overlayStyles.title, low && { fontSize: 24 }, { color }]}>{title}</Text>
          <Text style={overlayStyles.reason}>{result.reason}</Text>
          {!(low && rewards) && <Text style={overlayStyles.score}>{result.score}</Text>}
          <Rewards level={level} unlocks={unlocks} trophies={trophies}>
            {challenge && <Reward icon="🎯" small={`CHALLENGE DONE  ·  +${challenge.xp} XP`} text={challenge.text} />}
          </Rewards>
          <XpEarned xp={result.xpEarned} from={result.xpFrom} progression={progression} what="this game" />
        </ScrollView>
        <BigButton label="CONTINUE" onPress={onContinue} />
        {!low && <Text style={overlayStyles.small}>{result.next}</Text>}
      </View>
    </View>
  );
};

/** What the game brought besides XP. Children come between the unlocked things and the trophies. */
export const Rewards: React.FC<React.PropsWithChildren<{ level: number | null; unlocks: Unlock[]; trophies: Trophy[] }>> = ({ level, unlocks, trophies, children }) => (
  <>
    {level !== null && <Reward icon="⬆️" small="LEVEL UP" text={`You are level ${level}`} />}
    {unlocks.map(u => <Reward key={u.level} icon={<UnlockIcon unlock={u} size={34} />} small="NEW" text={u.name} />)}
    {children}
    {trophies.map(t => <Reward key={t.id} icon={t.icon} small="TROPHY" text={t.name} />)}
  </>
);

export const XpEarned: React.FC<{ xp: number; from: XpPart[]; progression: ProgressionState; what: string }> = ({ xp, from, progression, what }) => (
  <>
    <Text style={overlayStyles.xp}>+{xp} XP {what}</Text>
    {from.length > 0 && <Text style={overlayStyles.xpFrom}>{from.map(p => `${p.name} ${p.xp}`).join('  ·  ')}</Text>}
    <View style={overlayStyles.level}><LevelBar progression={progression} color="#ff9933" gained={xp} /></View>
  </>
);

const Reward: React.FC<{ icon: React.ReactNode; small: string; text: string }> = ({ icon, small, text }) => (
  <View style={overlayStyles.reward}>
    {typeof icon === 'string' ? <Text allowFontScaling={false} style={overlayStyles.rewardIcon}>{icon}</Text> : icon}
    <View style={{ flex: 1 }}>
      <Text style={overlayStyles.rewardSmall}>{small}</Text>
      <Text style={overlayStyles.rewardText}>{text}</Text>
    </View>
  </View>
);

export const overlayStyles = StyleSheet.create({
  dim: {
    ...StyleSheet.absoluteFill, zIndex: 500, elevation: 50, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(5,3,12,0.82)',
  },
  card: {
    width: '100%', maxWidth: 360, alignItems: 'center', gap: 12, padding: 22, borderRadius: 22,
    backgroundColor: '#1d1a33', borderWidth: 2, borderColor: 'rgba(255,255,255,0.14)',
  },
  cardLow: { maxWidth: 480, paddingVertical: 12, gap: 8 },
  emoji: { fontSize: 44 },
  title: { color: '#fff', fontSize: 34, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  reason: { color: '#fff', fontSize: 18, fontWeight: '600', textAlign: 'center', lineHeight: 25 },
  score: { color: 'rgba(255,255,255,0.75)', fontSize: 16, fontWeight: '700' },
  scroll: { width: '100%', flexGrow: 0, flexShrink: 1 },
  scrolled: { alignItems: 'center', gap: 10 },
  reward: {
    flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12,
    backgroundColor: 'rgba(255,153,51,0.16)', borderWidth: 1.5, borderColor: 'rgba(255,153,51,0.6)',
  },
  rewardIcon: { fontSize: 24, width: 34, textAlign: 'center' },
  rewardSmall: { color: '#ffcf8f', fontSize: 11, fontWeight: '800', letterSpacing: 0.5, lineHeight: 15 },
  rewardText: { color: '#fff', fontSize: 16, fontWeight: '800', lineHeight: 21 },
  xp: { color: '#ffb45c', fontSize: 20, fontWeight: '900' },
  xpFrom: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 18, marginTop: -6 },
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
