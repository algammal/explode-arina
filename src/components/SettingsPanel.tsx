import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { playSound } from '../audio/player';
import { LOOKS } from '../game/assets/boardArt';
import { BORDER_IDS, CHARACTER_KEYS, Dress, HAT_IDS, HATS, OUTFIT_IDS } from '../game/assets/characterSprites';
import { CHARACTERS, PLAYABLE } from '../game/config/characters';
import { LOOK_IDS, MAX_NAME, Settings, VOLUME_IDS } from '../game/engine/Settings';
import { CharacterSprite } from './CharacterSprite';
import { BigButton, clearOf, overlayStyles } from './Overlays';
import { useSafeInsets } from './useSafeInsets';

export type SettingsTab = 'Character' | 'Arena' | 'Sound';
const TABS: SettingsTab[] = ['Character', 'Arena', 'Sound'];

interface Props {
  settings: Settings;
  firstTab: SettingsTab;
  onChange: (settings: Settings) => void;
  onClose: () => void;
}

const OUTFIT_COLORS: Record<Dress['character'], Record<Dress['outfit'], string>> = {
  ninja: { classic: '#2fdc86', ruby: '#e0263c', ocean: '#2d8cff', gold: '#f5bd1f' },
  knight: { classic: '#a01c16', ruby: '#d81b6a', ocean: '#1f6fd0', gold: '#d99a16' },
  alchemist: { classic: '#6c2890', ruby: '#d01030', ocean: '#1f6fd0', gold: '#d99a16' },
  rogue: { classic: '#1858b8', ruby: '#d01030', ocean: '#16a894', gold: '#d99a16' },
  boss: { classic: '#12a08c', ruby: '#d01030', ocean: '#1f6fd0', gold: '#d99a16' },
  witch: { classic: '#5b3a8c', ruby: '#d01030', ocean: '#1f6fd0', gold: '#d99a16' },
};
const BORDER_COLORS = { none: 'transparent', white: '#ffffff', gold: '#ffc828', red: '#ff3c3c', blue: '#46a0ff' };
const OUTFIT_NAMES = { classic: 'Classic', ruby: 'Ruby', ocean: 'Ocean', gold: 'Gold' };
const HAT_NAMES = { none: 'No hat', crown: 'Crown', party: 'Party hat', halo: 'Halo', bow: 'Bow' };
const BORDER_NAMES = { none: 'No border', white: 'White border', gold: 'Gold border', red: 'Red border', blue: 'Blue border' };

export const profileOf = (dress: Dress) => CHARACTERS.find(c => c.id === PLAYABLE[dress.character])!;

export const SettingsPanel: React.FC<Props> = ({ settings, firstTab, onChange, onClose }) => {
  const { width, height } = useWindowDimensions();
  const [tab, setTab] = useState<SettingsTab>(firstTab);
  const insets = useSafeInsets();
  const wide = width >= 600; // preview beside the choices
  return (
    <View style={[overlayStyles.dim, clearOf(insets, 10)]}>
      <View style={[overlayStyles.card, styles.panel, { maxWidth: wide ? 620 : 400, maxHeight: height - 20 - insets.top - insets.bottom }]}>
        <View style={styles.tabs} accessibilityRole="tablist">
          {TABS.map(t => (
            <Pressable
              key={t}
              accessibilityRole="tab"
              aria-selected={t === tab}
              onPress={() => { playSound('click'); setTab(t); }}
              style={[styles.tab, t === tab && styles.tabOpen]}
            >
              <Text allowFontScaling={false} style={[styles.tabText, t === tab && styles.tabTextOpen]}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <View style={[styles.body, wide && tab === 'Character' && styles.sideBySide]}>
          {/* Stays in sight while the choices scroll */}
          {tab === 'Character' && <Profile settings={settings} onChange={onChange} wide={wide} low={height < 480} />}
          <ScrollView style={[styles.scroll, wide && tab === 'Character' && styles.scrollBeside]} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            {tab === 'Character' ? <CharacterTab settings={settings} onChange={onChange} /> : tab === 'Arena' ? <ArenaTab settings={settings} onChange={onChange} />
              : <SoundTab settings={settings} onChange={onChange} />}
          </ScrollView>
        </View>
        <BigButton label="DONE" onPress={onClose} />
      </View>
    </View>
  );
};

type TabProps = Pick<Props, 'settings' | 'onChange'>;

const Profile: React.FC<TabProps & { wide: boolean; low: boolean }> = ({ settings, onChange, wide, low }) => {
  const profile = profileOf(settings.dress);
  const size = wide && !low ? 150 : 108;
  return (
    <View style={wide ? styles.profileBeside : styles.profile}>
      <View style={[styles.stage, { width: size, height: size * 0.88 }]}><CharacterSprite dress={settings.dress} walking size={size} /></View>
      <View style={[styles.about, !wide && { flex: 1 }]}>
        <TextInput
          value={settings.name}
          onChangeText={name => onChange({ ...settings, name: name.slice(0, MAX_NAME) })}
          placeholder="Your name"
          placeholderTextColor="rgba(255,255,255,0.45)"
          accessibilityLabel="Your name"
          maxLength={MAX_NAME}
          autoCorrect={false}
          style={styles.input}
        />
        <Text style={styles.profileName}>{profile.name}</Text>
        {profile.strength && <Text style={styles.strength}>{profile.strength.icon} {profile.strength.text}</Text>}
        {!low && <Text style={styles.aboutText}>{profile.description}</Text>}
      </View>
    </View>
  );
};

const CharacterTab: React.FC<TabProps> = ({ settings, onChange }) => {
  const { dress } = settings;
  const change = (part: Partial<Dress>) => onChange({ ...settings, dress: { ...dress, ...part } });
  return (
    <>
      <Row title="Character">
        {CHARACTER_KEYS.map(id => (
          <Choice key={id} label={profileOf({ ...dress, character: id }).name} chosen={dress.character === id} onPress={() => change({ character: id })} wide>
            <Text allowFontScaling={false} style={styles.face}>{profileOf({ ...dress, character: id }).emoji}</Text>
          </Choice>
        ))}
      </Row>
      <Row title="Outfit">
        {OUTFIT_IDS.map(id => (
          <Choice key={id} label={OUTFIT_NAMES[id]} chosen={dress.outfit === id} onPress={() => change({ outfit: id })}>
            <View style={[styles.swatch, { backgroundColor: OUTFIT_COLORS[dress.character][id] }]} />
          </Choice>
        ))}
      </Row>
      <Row title="Hat">
        {HAT_IDS.map(id => (
          <Choice key={id} label={HAT_NAMES[id]} chosen={dress.hat === id} onPress={() => change({ hat: id })}>
            {id === 'none' ? <None /> : <Image source={HATS[id]} style={{ width: 34, height: 27 }} />}
          </Choice>
        ))}
      </Row>
      <Row title="Border">
        {BORDER_IDS.map(id => (
          <Choice key={id} label={BORDER_NAMES[id]} chosen={dress.border === id} onPress={() => change({ border: id })}>
            {id === 'none' ? <None /> : <View style={[styles.swatch, { borderWidth: 5, borderColor: BORDER_COLORS[id] }]} />}
          </Choice>
        ))}
      </Row>
    </>
  );
};

const ArenaTab: React.FC<TabProps> = ({ settings, onChange }) => (
  <Row title="Arena look">
    {LOOK_IDS.map(id => (
      <Choice key={id} label={LOOKS[id].name} chosen={settings.look === id} onPress={() => onChange({ ...settings, look: id })} wide>
        <Image source={LOOKS[id].preview} style={styles.preview} />
        <Text style={styles.name}>{LOOKS[id].name}</Text>
      </Choice>
    ))}
  </Row>
);

const VOLUME_NAMES = { low: 'Low', medium: 'Medium', high: 'High' };
const SoundTab: React.FC<TabProps> = ({ settings, onChange }) => (
  <Row title="Volume">
    <Choice label="Off" chosen={!settings.sound} onPress={() => onChange({ ...settings, sound: false })} wide>
      <Text allowFontScaling={false} style={styles.face}>🔇</Text>
      <Text style={styles.volume}>Off</Text>
    </Choice>
    {VOLUME_IDS.map((id, i) => (
      <Choice key={id} label={VOLUME_NAMES[id]} chosen={settings.sound && settings.volume === id} onPress={() => onChange({ ...settings, sound: true, volume: id })} wide>
        <Text allowFontScaling={false} style={styles.face}>{['🔈', '🔉', '🔊'][i]}</Text>
        <Text style={styles.volume}>{VOLUME_NAMES[id]}</Text>
      </Choice>
    ))}
  </Row>
);

const Row: React.FC<React.PropsWithChildren<{ title: string }>> = ({ title, children }) => (
  <View style={styles.group}>
    <Text style={styles.groupTitle}>{title}</Text>
    <View style={styles.row}>{children}</View>
  </View>
);

const Choice: React.FC<React.PropsWithChildren<{ label: string; chosen: boolean; onPress: () => void; wide?: boolean }>> = ({
  label, chosen, onPress, wide, children,
}) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityLabel={label}
    aria-checked={chosen}
    onPress={() => { onPress(); playSound('click'); }}
    style={[styles.choice, wide && styles.wideChoice, chosen && styles.chosen]}
  >
    {children}
  </Pressable>
);

const None: React.FC = () => <Text allowFontScaling={false} style={styles.none}>✕</Text>;

const styles = StyleSheet.create({
  panel: { padding: 14, gap: 10 },
  tabs: { flexDirection: 'row', width: '100%', gap: 8 },
  tab: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.08)' },
  tabOpen: { backgroundColor: '#ff9933' },
  tabText: { color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '800' },
  tabTextOpen: { color: '#1d1a33' },
  body: { width: '100%', gap: 10, flexShrink: 1 },
  sideBySide: { flexDirection: 'row', gap: 16, alignItems: 'center' },
  scroll: { flexGrow: 0, flexShrink: 1 },
  scrollBeside: { flexGrow: 1, flexBasis: 0, maxHeight: '100%' },
  content: { gap: 8, paddingVertical: 2 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  profileBeside: { width: 190, alignItems: 'center', gap: 6 },
  stage: { borderRadius: 16, backgroundColor: '#ead29a', overflow: 'hidden', alignItems: 'center' },
  about: { alignItems: 'center', gap: 4, minWidth: 0 },
  input: {
    width: '100%', maxWidth: 190, minHeight: 40, borderRadius: 10, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)',
    color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center', paddingHorizontal: 8, paddingVertical: 4,
  },
  profileName: { color: '#ff9933', fontSize: 17, fontWeight: '900' },
  strength: { color: '#fff', fontSize: 14, fontWeight: '800', textAlign: 'center', lineHeight: 19 },
  aboutText: { color: 'rgba(255,255,255,0.75)', fontSize: 13, textAlign: 'center', lineHeight: 18 },
  group: { gap: 4 },
  groupTitle: { color: 'rgba(255,255,255,0.75)', fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 8 },
  choice: {
    flex: 1, maxWidth: 64, minHeight: 46, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 4,
    borderRadius: 12, borderWidth: 3, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.05)',
  },
  wideChoice: { maxWidth: 200 },
  chosen: { borderColor: '#ff9933', backgroundColor: 'rgba(255,153,51,0.2)' },
  swatch: { width: 26, height: 26, borderRadius: 13 },
  face: { fontSize: 26 },
  none: { color: 'rgba(255,255,255,0.7)', fontSize: 18, fontWeight: '900' },
  preview: { width: 105, height: 70, borderRadius: 8, marginTop: 4 },
  volume: { color: '#fff', fontSize: 14, fontWeight: '800' },
  name: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
