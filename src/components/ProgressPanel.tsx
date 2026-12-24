import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ProgressionState } from '../game/types';
import { CHALLENGES, challengeXp, TROPHIES } from '../game/config/goals';
import { lockedUntil, UNLOCKS } from '../game/config/unlocks';
import { Career, currentChallenge } from '../game/engine/Career';
import { playSound } from '../audio/player';
import { LevelBar } from './LevelBar';
import { BigButton, clearOf, overlayStyles } from './Overlays';
import { UnlockIcon } from './UnlockIcon';
import { useSafeInsets } from './useSafeInsets';

type Tab = 'Levels' | 'Trophies';

/** What the player has, what comes next, the challenge to do now, and the trophies. */
export const ProgressPanel: React.FC<{ career: Career; progression: ProgressionState; onClose: () => void }> = ({ career, progression, onClose }) => {
  const { height } = useWindowDimensions();
  const insets = useSafeInsets();
  const [tab, setTab] = useState<Tab>('Levels');
  const { level } = progression;
  const rank = { level, veteran: career.veteran };
  const next = UNLOCKS.find(u => lockedUntil(u.kind, u.id, rank) !== null);
  const number = currentChallenge(career, level);
  return (
    <View style={[overlayStyles.dim, clearOf(insets, 10)]}>
      <View style={[overlayStyles.card, styles.panel, { maxHeight: height - 20 - insets.top - insets.bottom }]}>
        <View style={styles.tabs} accessibilityRole="tablist">
          {(['Levels', 'Trophies'] as const).map(t => (
            <Pressable key={t} accessibilityRole="tab" aria-selected={t === tab} onPress={() => { playSound('click'); setTab(t); }} style={[styles.tab, t === tab && styles.tabOpen]}>
              <Text allowFontScaling={false} style={[styles.tabText, t === tab && styles.tabTextOpen]}>
                {t === 'Trophies' ? `Trophies ${career.trophies.length}/${TROPHIES.length}` : t}
              </Text>
            </Pressable>
          ))}
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {tab === 'Levels' ? (
            <>
              <View style={styles.bar}><LevelBar progression={progression} color="#ff9933" /></View>
              <View style={[styles.row, styles.now]}>
                <Text allowFontScaling={false} style={styles.icon}>🎯</Text>
                <View style={styles.words}>
                  <Text style={styles.small}>{number ? `CHALLENGE ${number} OF ${CHALLENGES.length}  ·  +${challengeXp(number)} XP` : 'CHALLENGES'}</Text>
                  <Text style={styles.name}>
                    {number ? CHALLENGES[number - 1].text : career.challenges >= CHALLENGES.length ? 'All done. Well played!' : `The next one opens at level ${career.challenges + 1}`}
                  </Text>
                </View>
              </View>
              {next && (
                <View style={[styles.row, styles.next]}>
                  <UnlockIcon unlock={next} size={40} />
                  <View style={styles.words}><Text style={styles.small}>NEXT, AT LEVEL {next.level}</Text><Text style={styles.name}>{next.name}</Text></View>
                </View>
              )}
              {UNLOCKS.map(u => {
                const have = lockedUntil(u.kind, u.id, rank) === null;
                return (
                  <View key={u.level} style={[styles.row, !have && styles.locked]}>
                    <UnlockIcon unlock={u} size={34} />
                    <Text style={[styles.name, styles.words]}>{u.name}</Text>
                    <Text allowFontScaling={false} style={[styles.state, have && styles.have]}>{have ? '✓' : `🔒 LV ${u.level}`}</Text>
                  </View>
                );
              })}
            </>
          ) : TROPHIES.map(t => {
            const won = career.trophies.includes(t.id);
            const have = Math.min(t.have(career, level), t.goal);
            return (
              <View key={t.id} style={[styles.row, !won && styles.locked]}>
                <Text allowFontScaling={false} style={styles.icon}>{t.icon}</Text>
                <View style={styles.words}><Text style={styles.name}>{t.name}</Text><Text style={styles.about}>{t.text}</Text></View>
                <Text allowFontScaling={false} style={[styles.state, won && styles.have]}>{won ? '✓' : t.goal > 1 ? `${have}/${t.goal}` : ''}</Text>
              </View>
            );
          })}
        </ScrollView>
        <BigButton label="DONE" onPress={onClose} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  panel: { padding: 14, gap: 10, maxWidth: 420 },
  tabs: { flexDirection: 'row', width: '100%', gap: 8 },
  tab: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  tabOpen: { backgroundColor: '#ff9933' },
  tabText: { color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '800' },
  tabTextOpen: { color: '#1d1a33' },
  scroll: { width: '100%', flexGrow: 0, flexShrink: 1 },
  content: { gap: 6, paddingVertical: 2 },
  bar: { flexDirection: 'row', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  now: { backgroundColor: 'rgba(0,212,255,0.14)', borderWidth: 2, borderColor: 'rgba(0,212,255,0.5)' },
  next: { backgroundColor: 'rgba(255,153,51,0.16)', borderWidth: 2, borderColor: 'rgba(255,153,51,0.6)', marginBottom: 4 },
  locked: { opacity: 0.6 },
  icon: { fontSize: 26, width: 36, textAlign: 'center' },
  words: { flex: 1, minWidth: 0 },
  small: { color: 'rgba(255,255,255,0.75)', fontSize: 12, fontWeight: '800', letterSpacing: 0.4, lineHeight: 17 },
  name: { color: '#fff', fontSize: 16, fontWeight: '800', lineHeight: 21 },
  about: { color: 'rgba(255,255,255,0.75)', fontSize: 13, lineHeight: 18 },
  state: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '800' },
  have: { color: '#3ddc97', fontSize: 20 },
});
