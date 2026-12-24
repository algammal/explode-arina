import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { playSound } from '../audio/player';
import { BOMBS, LOOKS } from '../game/assets/boardArt';
import { BORDER_IDS, CHARACTER_KEYS, Dress, HAT_IDS, HATS, OUTFIT_IDS } from '../game/assets/characterSprites';
import { CHARACTERS, PLAYABLE } from '../game/config/characters';
import { lockedUntil, Rank } from '../game/config/unlocks';
import { BOMB_SKINS, LOOK_IDS, MAX_NAME, Settings, VOLUME_IDS } from '../game/engine/Settings';
import { BORDER_RINGS, OUTFIT_COLORS, OUTFIT_NAMES } from './swatches';
import { CharacterSprite } from './CharacterSprite';
import { BigButton, clearOf, overlayStyles } from './Overlays';
import { useSafeInsets } from './useSafeInsets';

export type SettingsTab = 'Character' | 'Arena' | 'Sound';
const TABS: SettingsTab[] = ['Character', 'Arena', 'Sound'];

interface Props {
  settings: Settings;
  /** Decides what is still locked. */
  rank: Rank;
  firstTab: SettingsTab;
  onChange: (settings: Settings) => void;
  onClose: () => void;
}

const HAT_NAMES = { none: 'No hat', crown: 'Crown', party: 'Party hat', halo: 'Halo', bow: 'Bow', tophat: 'Top hat', horns: 'Horns', flower: 'Flower', star: 'Star' };
const BORDER_NAMES = { none: 'No border', white: 'White border', gold: 'Gold border', red: 'Red border', blue: 'Blue border', purple: 'Purple border', green: 'Green border', rainbow: 'Rainbow border' };
const BOMB_NAMES = { classic: 'Classic bomb', ice: 'Ice bomb', gold: 'Gold bomb', neon: 'Neon bomb', rainbow: 'Rainbow bomb' };

export const profileOf = (dress: Dress) => CHARACTERS.find(c => c.id === PLAYABLE[dress.character])!;

export const SettingsPanel: React.FC<Props> = ({ settings, rank, firstTab, onChange, onClose }) => {
  const { width, height } = useWindowDimensions();
  const [tab, setTab] = useState<SettingsTab>(firstTab);
  const insets = useSafeInsets();
  const wide = width >= 600; // preview beside the choices
  return (
    <View style={[overlayStyles.dim, clearOf(insets, 10)]}>
      {/* The same height for every tab, so that nothing moves under a finger */}
      <View style={[overlayStyles.card, styles.panel, { maxWidth: wide ? 620 : 400, height: Math.min(wide ? 520 : 640, height - 20 - insets.top - insets.bottom) }]}>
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
            {tab === 'Character' ? <CharacterTab rank={rank} settings={settings} onChange={onChange} /> : tab === 'Arena' ? <ArenaTab rank={rank} settings={settings} onChange={onChange} />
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

type Ranked = TabProps & { rank: Rank };

const CharacterTab: React.FC<Ranked> = ({ settings, rank, onChange }) => {
  const { dress } = settings;
  const change = (part: Partial<Dress>) => onChange({ ...settings, dress: { ...dress, ...part } });
  return (
    <>
      <Row title="Character">
        {CHARACTER_KEYS.map(id => (
          <Choice key={id} label={profileOf({ ...dress, character: id }).name} chosen={dress.character === id} onPress={() => change({ character: id })} wide lock={lockedUntil('character', id, rank)}>
            <Text allowFontScaling={false} style={styles.face}>{profileOf({ ...dress, character: id }).emoji}</Text>
          </Choice>
        ))}
      </Row>
      <Row title="Outfit">
        {OUTFIT_IDS.map(id => (
          <Choice key={id} label={OUTFIT_NAMES[id]} chosen={dress.outfit === id} onPress={() => change({ outfit: id })} lock={lockedUntil('outfit', id, rank)}>
            <View style={[styles.swatch, { backgroundColor: OUTFIT_COLORS[dress.character][id] }]} />
          </Choice>
        ))}
      </Row>
      <Row title="Hat">
        {HAT_IDS.map(id => (
          <Choice key={id} label={HAT_NAMES[id]} chosen={dress.hat === id} onPress={() => change({ hat: id })} lock={lockedUntil('hat', id, rank)}>
            {id === 'none' ? <None /> : <Image source={HATS[id]} style={{ width: 34, height: 27 }} />}
          </Choice>
        ))}
      </Row>
      <Row title="Border">
        {BORDER_IDS.map(id => (
          <Choice key={id} label={BORDER_NAMES[id]} chosen={dress.border === id} onPress={() => change({ border: id })} lock={lockedUntil('border', id, rank)}>
            {id === 'none' ? <None /> : <View style={[styles.swatch, { borderWidth: 5 }, BORDER_RINGS[id]]} />}
          </Choice>
        ))}
      </Row>
    </>
  );
};

const ArenaTab: React.FC<Ranked> = ({ settings, rank, onChange }) => (
  <>
  <Row title="Arena look">
    {LOOK_IDS.map(id => (
      <Choice key={id} label={LOOKS[id].name} chosen={settings.look === id} onPress={() => onChange({ ...settings, look: id })} arena lock={lockedUntil('look', id, rank)}>
        <Image source={LOOKS[id].preview} style={styles.preview} />
        <Text numberOfLines={1} style={styles.name}>{LOOKS[id].name}</Text>
      </Choice>
    ))}
  </Row>
  <Row title="Your bomb">
    {BOMB_SKINS.map(id => (
      <Choice key={id} label={BOMB_NAMES[id]} chosen={settings.bomb === id} onPress={() => onChange({ ...settings, bomb: id })} lock={lockedUntil('bomb', id, rank)}>
        <Image source={BOMBS[id].calm} style={styles.bomb} />
      </Choice>
    ))}
  </Row>
  </>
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

const Choice: React.FC<React.PropsWithChildren<{ label: string; chosen: boolean; onPress: () => void; wide?: boolean; arena?: boolean; lock?: number | null }>> = ({
  label, chosen, onPress, wide, arena, lock = null, children,
}) => (
  <Pressable
    accessibilityRole="radio"
    accessibilityLabel={lock === null ? label : `${label}, locked until level ${lock}`}
    aria-checked={chosen}
    disabled={lock !== null}
    onPress={() => { onPress(); playSound('click'); }}
    style={[styles.choice, wide && styles.wideChoice, arena && styles.arenaChoice, chosen && styles.chosen]}
  >
    <View style={[styles.inside, lock !== null && styles.lockedInside]}>{children}</View>
    {lock !== null && <Text allowFontScaling={false} numberOfLines={1} style={[styles.lock, arena && styles.arenaLock]}>{arena ? '🔒 ' : ''}LV {lock}</Text>}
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
  body: { width: '100%', gap: 10, flex: 1, minHeight: 0 },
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    flexGrow: 1, flexShrink: 1, flexBasis: 42, maxWidth: 64, minHeight: 46, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 4,
    borderRadius: 12, borderWidth: 3, borderColor: 'rgba(255,255,255,0.14)', backgroundColor: 'rgba(255,255,255,0.05)',
  },
  wideChoice: { maxWidth: 110 },
  arenaChoice: { maxWidth: 240, flexBasis: 125 },
  inside: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  lockedInside: { opacity: 0.35 },
  lock: { position: 'absolute', bottom: 1, color: '#fff', fontSize: 11, fontWeight: '800', textShadowColor: '#000', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3 },
  arenaLock: { bottom: undefined, top: '32%', fontSize: 15 },
  bomb: { width: 34, height: 34 },
  chosen: { borderColor: '#ff9933', backgroundColor: 'rgba(255,153,51,0.2)' },
  swatch: { width: 26, height: 26, borderRadius: 13 },
  face: { fontSize: 26 },
  none: { color: 'rgba(255,255,255,0.7)', fontSize: 18, fontWeight: '900' },
  preview: { width: 90, height: 60, borderRadius: 8, marginTop: 4 },
  volume: { color: '#fff', fontSize: 14, fontWeight: '800' },
  name: { color: '#fff', fontSize: 14, fontWeight: '800' },
});
