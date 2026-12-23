import React from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { LOOKS } from '../game/assets/boardArt';
import { LOOK_IDS, Settings } from '../game/engine/Settings';
import { BigButton, Dim, overlayStyles } from './Overlays';

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<Props> = ({ settings, onChange, onClose }) => {
  const low = useWindowDimensions().height < 480; // a phone held sideways
  return (
  <Dim>
    <Text style={overlayStyles.title}>SETTINGS</Text>
    <Text style={overlayStyles.reason}>Arena look</Text>
    <View style={styles.row}>
      {LOOK_IDS.map(id => {
        const chosen = settings.look === id;
        return (
          <Pressable
            key={id}
            accessibilityRole="radio"
            accessibilityLabel={LOOKS[id].name}
            aria-checked={chosen}
            onPress={() => onChange({ ...settings, look: id })}
            style={[styles.card, chosen && styles.chosen]}
          >
            <Image source={LOOKS[id].preview} style={[styles.preview, low && styles.lowPreview]} />
            <Text style={styles.name}>{chosen ? '✓ ' : ''}{LOOKS[id].name}</Text>
          </Pressable>
        );
      })}
    </View>
    <BigButton label="DONE" onPress={onClose} />
  </Dim>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, width: '100%' },
  card: {
    flex: 1, alignItems: 'center', gap: 8, padding: 8, borderRadius: 14, borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.16)', backgroundColor: 'rgba(255,255,255,0.05)',
  },
  chosen: { borderColor: '#ff9933', backgroundColor: 'rgba(255,153,51,0.16)' },
  preview: { width: 105, height: 70, borderRadius: 8 },
  lowPreview: { width: 84, height: 56 },
  name: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
