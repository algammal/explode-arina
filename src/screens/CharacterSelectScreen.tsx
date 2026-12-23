import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions,
} from 'react-native';
import { CHARACTERS, CharacterData } from '../game/config/characters';
import { plainDress } from '../game/assets/characterSprites';
import { CharacterSprite } from '../components/CharacterSprite';

const { width } = Dimensions.get('window');
const CARD_W = (width - 48 - 12) / 2;

interface Props {
  playerLevel: number;
  selectedId: string;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  onBack: () => void;
}

const RARITY_COLORS = {
  common:    '#6b7280',
  rare:      '#3b82f6',
  epic:      '#a855f7',
  legendary: '#f59e0b',
};

export const CharacterSelectScreen: React.FC<Props> = ({
  playerLevel, selectedId, onSelect, onConfirm, onBack,
}) => {
  const selected = CHARACTERS.find(c => c.id === selectedId) ?? CHARACTERS[0];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Choose Character</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
        {CHARACTERS.map(char => {
          const locked = !char.unlocked && playerLevel < char.levelRequired;
          const isSelected = char.id === selectedId;

          return (
            <TouchableOpacity
              key={char.id}
              style={[
                styles.card,
                isSelected && { borderColor: char.color, borderWidth: 2.5 },
                locked && styles.cardLocked,
              ]}
              onPress={() => { if (!locked) onSelect(char.id); }}
              activeOpacity={locked ? 1 : 0.8}
            >
              {/* Rarity strip */}
              <View style={[styles.rarityStrip, { backgroundColor: RARITY_COLORS[char.rarity] }]}>
                <Text style={styles.rarityText}>{char.rarity.toUpperCase()}</Text>
              </View>

              {/* Character preview */}
              <View style={[styles.preview, { backgroundColor: `${char.color}18` }]}>
                {char.spriteKey ? <CharacterSprite dress={plainDress(char.spriteKey)} size={60} /> : <Text style={{ fontSize: 60 * 0.6 }}>{char.emoji}</Text>}
              </View>

              <Text style={[styles.charName, { color: char.color }]}>{char.name}</Text>

              {/* Stats mini */}
              <View style={styles.statsRow}>
                <MiniStat icon="⚡" value={char.baseSpeed.toFixed(0)} />
                <MiniStat icon="💣" value={`${char.baseBombCount}`} />
                <MiniStat icon="❤️" value={`${char.baseHealth}`} />
              </View>

              {/* Lock overlay */}
              {locked && (
                <View style={styles.lockOverlay}>
                  <Text style={styles.lockEmoji}>🔒</Text>
                  <Text style={styles.lockText}>Lv.{char.levelRequired}</Text>
                  {char.price > 0 && <Text style={styles.lockPrice}>🪙 {char.price}</Text>}
                </View>
              )}

              {isSelected && (
                <View style={[styles.selectedBadge, { backgroundColor: char.color }]}>
                  <Text style={styles.selectedBadgeText}>✓</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Selected info + confirm */}
      <View style={[styles.footer, { borderTopColor: selected.color + '44' }]}>
        <View style={styles.footerInfo}>
          <Text style={[styles.footerName, { color: selected.color }]}>{selected.name}</Text>
          <Text style={styles.footerDesc}>{selected.description}</Text>
        </View>
        <TouchableOpacity
          style={[styles.confirmBtn, { backgroundColor: selected.color }]}
          onPress={onConfirm}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmText}>Confirm ▶</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const MiniStat: React.FC<{ icon: string; value: string }> = ({ icon, value }) => (
  <View style={styles.miniStat}>
    <Text style={styles.miniStatIcon}>{icon}</Text>
    <Text style={styles.miniStatValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07040e',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  backBtn: { width: 60 },
  backText: { color: '#aaa', fontSize: 14 },
  title: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
    paddingBottom: 160,
  },
  card: {
    width: CARD_W,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 10,
    alignItems: 'center',
  },
  cardLocked: {
    opacity: 0.5,
  },
  rarityStrip: {
    alignSelf: 'stretch',
    paddingVertical: 3,
    alignItems: 'center',
    borderRadius: 6,
    marginBottom: 8,
  },
  rarityText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
  },
  preview: {
    width: 80,
    height: 80,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  charName: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  miniStatIcon: { fontSize: 9 },
  miniStatValue: { color: '#ddd', fontSize: 9, fontWeight: '700' },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    gap: 4,
  },
  lockEmoji: { fontSize: 24 },
  lockText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  lockPrice: { color: '#f59e0b', fontSize: 11 },
  selectedBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedBadgeText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#0d0818',
    borderTopWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  footerInfo: { flex: 1 },
  footerName: { fontSize: 16, fontWeight: '800' },
  footerDesc: { color: 'rgba(255,255,255,0.45)', fontSize: 11, marginTop: 2 },
  confirmBtn: {
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  confirmText: { color: '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 1 },
});
