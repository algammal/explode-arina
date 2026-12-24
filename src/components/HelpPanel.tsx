import React from 'react';
import { Image, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { PICKUPS } from '../game/assets/boardArt';
import { PICKUP_INFO } from '../game/config/pickupStyle';
import { PickupType } from '../game/types';
import { isComputer } from './isComputer';
import { BigButton, clearOf, overlayStyles } from './Overlays';
import { useSafeInsets } from './useSafeInsets';

const CONTROLS: [string, string, string][] = isComputer
  ? [['🕹️', 'Move', 'Arrows or WASD'], ['💣', 'Bomb', 'Space'], ['📡', 'Set off remote bombs', 'Shift'], ['⏸️', 'Pause', 'Esc']]
  : [['👈', 'Move', 'Slide your left thumb, anywhere in the lower left'], ['💣', 'Bomb', 'Tap BOMB, then run: it blows up after 3 seconds']];

/** Controls, power-ups and the match rule in one place. */
export const HelpPanel: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { height } = useWindowDimensions();
  const insets = useSafeInsets();
  return (
    <View style={[overlayStyles.dim, clearOf(insets, 10)]}>
      <View style={[overlayStyles.card, styles.panel, { maxHeight: height - 20 - insets.top - insets.bottom }]}>
        <Text style={styles.title}>HOW TO PLAY</Text>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          {CONTROLS.map(([icon, name, about]) => (
            <Row key={name} icon={<Text allowFontScaling={false} style={styles.icon}>{icon}</Text>} name={name} about={about} />
          ))}
          <Text style={styles.heading}>POWER-UPS, HIDDEN IN CRATES</Text>
          {(Object.keys(PICKUP_INFO) as PickupType[]).map(type => (
            <Row key={type} icon={<Image source={PICKUPS[type]} fadeDuration={0} style={styles.picture} />} name={PICKUP_INFO[type].name} about={PICKUP_INFO[type].about} />
          ))}
          <Text style={styles.heading}>THE MATCH</Text>
          <Text style={styles.plain}>
            Win 2 games in a round to take the match. At 1–1 a new round starts from 0–0. If that is 1–1 too, one last game decides.
          </Text>
          <Text style={styles.heading}>SOLO RUN</Text>
          <Text style={styles.plain}>
            Five short stages with a break after each, where you choose something better. Finish a tier to open a harder one.
          </Text>
          <Text style={styles.plain}>Your own bombs hurt you too. Your progress is saved on this device.</Text>
        </ScrollView>
        <BigButton label="DONE" onPress={onClose} />
      </View>
    </View>
  );
};

const Row: React.FC<{ icon: React.ReactNode; name: string; about: string }> = ({ icon, name, about }) => (
  <View style={styles.row}>
    {icon}
    <View style={{ flex: 1 }}><Text style={styles.name}>{name}</Text><Text style={styles.about}>{about}</Text></View>
  </View>
);

const styles = StyleSheet.create({
  panel: { padding: 14, gap: 10, maxWidth: 420 },
  title: { color: '#fff', fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  scroll: { width: '100%', flexGrow: 0, flexShrink: 1 },
  content: { gap: 6 },
  heading: { color: '#ffb45c', fontSize: 12, fontWeight: '800', letterSpacing: 0.5, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.08)' },
  icon: { fontSize: 24, width: 36, textAlign: 'center' },
  picture: { width: 36, height: 36 },
  name: { color: '#fff', fontSize: 15, fontWeight: '800', lineHeight: 20 },
  about: { color: 'rgba(255,255,255,0.78)', fontSize: 13, lineHeight: 18 },
  plain: { color: 'rgba(255,255,255,0.85)', fontSize: 14, lineHeight: 20 },
});
