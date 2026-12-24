import React, { useEffect, useRef } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { playSound } from '../audio/player';
import { PICKUPS } from '../game/assets/boardArt';
import { PICKUP_INFO } from '../game/config/pickupStyle';
import { Trophy } from '../game/config/goals';
import { Unlock } from '../game/config/unlocks';
import { goalIcon, goalText, openTiers, SoloRecord, SoloRun, StageEnd, STAGES, TIERS, Upgrade } from '../game/engine/Solo';
import { XpPart } from '../game/engine/xpParts';
import { ProgressionState } from '../game/types';
import { isComputer } from './isComputer';
import { BigButton, clearOf, overlayStyles, Rewards, XpEarned } from './Overlays';
import { useSafeInsets } from './useSafeInsets';

/** A phone held sideways: things go beside each other. */
const useLow = () => useWindowDimensions().height < 480;

const Card: React.FC<React.PropsWithChildren<{ footer: React.ReactNode }>> = ({ children, footer }) => {
  const { height } = useWindowDimensions();
  const insets = useSafeInsets();
  const low = useLow();
  return (
    <View style={[overlayStyles.dim, clearOf(insets, 10)]}>
      <View style={[overlayStyles.card, styles.card, low && styles.lowCard, { maxHeight: height - 20 - insets.top - insets.bottom }]}>
        <ScrollView style={overlayStyles.scroll} contentContainerStyle={styles.content}>{children}</ScrollView>
        <View style={[styles.footer, low && styles.side]}>{footer}</View>
      </View>
    </View>
  );
};

/** What a solo run is, how hard it should be, and the way in. */
export const SoloPanel: React.FC<{
  record: SoloRecord; tier: number; ready: boolean; onTier: (tier: number) => void; onStart: () => void; onClose: () => void;
}> = ({ record, tier, ready, onTier, onStart, onClose }) => (
  <Card footer={(
    <>
      <View style={styles.half}><BigButton label={ready ? '🏃 GO' : 'LOADING…'} onPress={() => { if (ready) onStart(); }} /></View>
      <View style={styles.half}><BigButton label="BACK" onPress={onClose} quiet /></View>
    </>
  )}
  >
    <Text style={styles.title}>SOLO RUN</Text>
    <Text style={styles.text}>{STAGES} short stages, the last one against a boss. Under 4 minutes, with a break after each stage.</Text>
    <Text style={styles.text}>Hearts and power-ups stay with you. When time runs out you lose a heart and go on.</Text>
    <View style={styles.tiers} accessibilityRole="radiogroup">
      {TIERS.map((name, i) => {
        const open = i + 1 <= openTiers(record);
        const chosen = i + 1 === tier;
        return (
          <Pressable
            key={name} disabled={!open} onPress={() => { playSound('click'); onTier(i + 1); }}
            accessibilityRole="radio" aria-checked={chosen} accessibilityLabel={open ? name : `${name}, locked`}
            style={[styles.tier, chosen && styles.chosen, !open && { opacity: 0.45 }]}
          >
            <Text allowFontScaling={false} style={[styles.tierText, chosen && { color: '#1d1a33' }]}>{open ? '' : '🔒 '}{name}{i < record.finished ? ' ✓' : ''}</Text>
          </Pressable>
        );
      })}
    </View>
    <Text style={styles.small}>
      {record.finished < TIERS.length && `Finish ${TIERS[record.finished]} to open ${TIERS[record.finished + 1] ?? 'nothing more'}.`.replace(' to open nothing more', ' to finish them all')}
      {record.finished === TIERS.length && 'Every tier finished. Go for the score!'}
      {record.runs > 0 && `\nBest score ${record.best}  ·  best run ${record.bestStage} of ${STAGES} stages`}
    </Text>
  </Card>
);

const HEAL = { name: 'Heal', about: 'All your hearts back' };

/** The break after a stage: catch your breath and choose one of three. */
export const SoloBreak: React.FC<{ run: SoloRun; end: StageEnd; points: number; offers: Upgrade[]; onChoose: (upgrade: Upgrade) => void; onExit: () => void }> = ({ run, end, points, offers, onChoose, onExit }) => {
  const next = run.stages[run.at];
  const low = useLow();
  const { health, maxHealth, lives } = run.gear!;
  const choose = useRef(onChoose);
  choose.current = onChoose;
  const taken = useRef(false);
  const take = (upgrade: Upgrade) => {
    if (taken.current) return; // a double tap must not take two
    taken.current = true;
    playSound('click');
    choose.current(upgrade);
  };
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const w = globalThis as any;
    const onKey = (e: any) => {
      const upgrade = offers[['Digit1', 'Digit2', 'Digit3'].indexOf(e.code)];
      if (upgrade && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) take(upgrade);
    };
    w.addEventListener('keydown', onKey);
    return () => w.removeEventListener('keydown', onKey);
  }, [offers]);
  return (
    <Card footer={<BigButton label="EXIT RUN" onPress={onExit} quiet />}>
      <Text style={[styles.title, { color: end === 'cleared' ? '#10b981' : '#ffb45c' }]}>{end === 'cleared' ? 'STAGE CLEARED!' : "TIME'S UP  −1 ❤️"}</Text>
      <Text accessibilityLabel={`Hearts: ${health} of ${maxHealth}`} style={styles.hearts}>{'❤️'.repeat(health)}{'🖤'.repeat(maxHealth - health)}{lives > 1 ? `  💖 +${lives - 1}` : ''}</Text>
      <Text style={styles.score}>Score {run.score}{points > 0 ? `  (+${points})` : ''}</Text>
      <Text style={styles.heading}>CHOOSE ONE TO GO ON</Text>
      <View style={[styles.footer, low && styles.side]}>
      {offers.map((upgrade, i) => {
        const { name, about } = upgrade === 'HEAL' ? HEAL : PICKUP_INFO[upgrade];
        return (
          <Pressable key={upgrade} testID="upgrade" accessibilityRole="button" accessibilityLabel={name} onPress={() => take(upgrade)} style={({ pressed }) => [styles.offer, low && styles.lowOffer, pressed && { transform: [{ scale: 0.97 }] }]}>
            {upgrade === 'HEAL' ? <Text allowFontScaling={false} style={styles.offerIcon}>❤️</Text> : <Image source={PICKUPS[upgrade]} fadeDuration={0} style={styles.offerPicture} />}
            <View style={low ? { alignItems: 'center' } : { flex: 1 }}><Text style={styles.offerName}>{name}</Text><Text style={[styles.offerAbout, low && { textAlign: 'center' }]}>{about}</Text></View>
            {isComputer && <Text style={styles.key}>{i + 1}</Text>}
          </Pressable>
        );
      })}
      </View>
      <Text style={styles.next}>Next, stage {run.at + 1} of {run.stages.length}:  {goalIcon(next)} {goalText(next)}</Text>
    </Card>
  );
};

export interface SoloResult { run: SoloRun; reason: string; newBest: boolean; best: number; opened: string | null; xpFrom: XpPart[]; level: number | null; unlocks: Unlock[]; trophies: Trophy[] }

export const SoloEnd: React.FC<{ result: SoloResult; progression: ProgressionState; onAgain: () => void; onHome: () => void }> = ({ result, progression, onAgain, onHome }) => {
  const { run, reason, newBest, best, opened } = result;
  const finished = run.state === 'finished';
  return (
    <Card footer={(
      <>
        <View style={styles.half}><BigButton label="RUN AGAIN" onPress={onAgain} /></View>
        <View style={styles.half}><BigButton label="HOME" onPress={onHome} quiet /></View>
      </>
    )}
    >
      <Text style={[styles.title, { color: finished ? '#10b981' : '#ff5555' }]}>{finished ? '🏆 RUN FINISHED!' : 'RUN OVER'}</Text>
      <Text style={styles.text}>{reason}</Text>
      <Text style={styles.score}>{TIERS[run.tier - 1]}  ·  {run.cleared} of {run.stages.length} stages cleared</Text>
      <Text style={styles.big}>{run.score}</Text>
      <Text style={[styles.small, newBest && { color: '#ffe14a', fontWeight: '900' }]}>{newBest ? '⭐ NEW BEST SCORE' : `Best score ${best}`}</Text>
      {opened && <Text style={styles.next}>🔓 {opened} is open now</Text>}
      <Rewards level={result.level} unlocks={result.unlocks} trophies={result.trophies} />
      <XpEarned xp={run.xp} from={result.xpFrom} progression={progression} what="this run" />
    </Card>
  );
};

const styles = StyleSheet.create({
  card: { padding: 16, gap: 8, maxWidth: 400 },
  lowCard: { maxWidth: 620, padding: 12 },
  footer: { width: '100%', gap: 8 },
  side: { flexDirection: 'row' },
  half: { flexGrow: 1, flexBasis: 'auto', minWidth: '40%' },
  lowOffer: { flex: 1, width: 'auto', flexDirection: 'column', justifyContent: 'center', gap: 2, paddingHorizontal: 8 },
  content: { alignItems: 'center', gap: 8, paddingBottom: 2 },
  title: { color: '#fff', fontSize: 26, fontWeight: '900', letterSpacing: 0.5, textAlign: 'center' },
  text: { color: 'rgba(255,255,255,0.88)', fontSize: 15, lineHeight: 21, fontWeight: '600', textAlign: 'center' },
  small: { color: 'rgba(255,255,255,0.75)', fontSize: 13, lineHeight: 19, fontWeight: '700', textAlign: 'center' },
  score: { color: 'rgba(255,255,255,0.88)', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  big: { color: '#ffb45c', fontSize: 42, lineHeight: 48, fontWeight: '900' },
  hearts: { fontSize: 22, lineHeight: 28, color: '#fff', fontWeight: '900' },
  heading: { color: '#ffb45c', fontSize: 13, fontWeight: '900', letterSpacing: 0.5, marginTop: 2 },
  tiers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginVertical: 4 },
  tier: { minHeight: 44, minWidth: 92, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.1)' },
  chosen: { backgroundColor: '#ff9933' },
  tierText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  offer: { flexDirection: 'row', alignItems: 'center', gap: 12, width: '100%', minHeight: 58, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,153,51,0.18)', borderWidth: 2, borderColor: 'rgba(255,153,51,0.7)' },
  offerIcon: { fontSize: 28, width: 40, textAlign: 'center' },
  offerPicture: { width: 40, height: 40 },
  offerName: { color: '#fff', fontSize: 17, lineHeight: 22, fontWeight: '900' },
  offerAbout: { color: 'rgba(255,255,255,0.8)', fontSize: 13, lineHeight: 18 },
  key: { color: '#fff', fontSize: 14, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderWidth: 1, borderRadius: 5, borderColor: 'rgba(255,255,255,0.45)' },
  next: { color: '#ffe14a', fontSize: 15, lineHeight: 21, fontWeight: '800', textAlign: 'center' },
});
