import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import { ARENAS, ArenaData } from '../game/config/arenas';

interface Props {
  playerLevel: number;
  selectedId: string;
  onSelect: (id: string) => void;
  onConfirm: () => void;
  onBack: () => void;
}

export const ArenaSelectScreen: React.FC<Props> = ({
  playerLevel, selectedId, onSelect, onConfirm, onBack,
}) => {
  const selected = ARENAS.find(a => a.id === selectedId) ?? ARENAS[0];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Choose Arena</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
        {ARENAS.map(arena => {
          const locked = !arena.unlocked && playerLevel < arena.levelRequired;
          const isSelected = arena.id === selectedId;
          const t = arena.theme;

          return (
            <TouchableOpacity
              key={arena.id}
              style={[
                styles.card,
                { backgroundColor: t.wall, borderColor: isSelected ? t.ambientGlow : 'rgba(255,255,255,0.08)' },
                isSelected && { borderWidth: 2 },
              ]}
              onPress={() => { if (!locked) onSelect(arena.id); }}
              activeOpacity={locked ? 1 : 0.85}
            >
              {/* Arena preview */}
              <View style={[styles.arenaPreview, { backgroundColor: t.floor }]}>
                <Text style={styles.arenaEmoji}>{arena.emoji}</Text>
                {/* Mini grid preview */}
                <View style={styles.miniGrid}>
                  {[...Array(5)].map((_, row) =>
                    [...Array(7)].map((_, col) => {
                      const isWall = row === 0 || row === 4 || col === 0 || col === 6
                        || (row % 2 === 0 && col % 2 === 0);
                      return (
                        <View
                          key={`${row}-${col}`}
                          style={[
                            styles.miniCell,
                            { backgroundColor: isWall ? t.wall : t.floor },
                          ]}
                        />
                      );
                    }),
                  )}
                </View>
                {/* Ambient glow */}
                <View style={[styles.glowOverlay, { backgroundColor: `${t.ambientGlow}22` }]} />
              </View>

              <View style={styles.cardInfo}>
                <View style={styles.cardTitleRow}>
                  <Text style={[styles.arenaName, { color: t.ambientGlow }]}>{arena.name}</Text>
                  {locked && (
                    <View style={styles.lockBadge}>
                      <Text style={styles.lockBadgeText}>🔒 Lv.{arena.levelRequired}</Text>
                    </View>
                  )}
                  {isSelected && (
                    <View style={[styles.selectedBadge, { backgroundColor: t.ambientGlow }]}>
                      <Text style={styles.selectedText}>✓</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.arenaDesc}>{arena.description}</Text>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Block density: </Text>
                  <Text style={[styles.statValue, { color: t.ambientGlow }]}>
                    {Math.round(arena.blockDensity * 100)}%
                  </Text>
                </View>
              </View>

              {locked && <View style={styles.lockOverlay} />}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Confirm */}
      <View style={[styles.footer, { borderTopColor: `${selected.theme.ambientGlow}33` }]}>
        <View style={styles.footerInfo}>
          <Text style={[styles.footerName, { color: selected.theme.ambientGlow }]}>
            {selected.emoji}  {selected.name}
          </Text>
          <Text style={styles.footerDesc}>{selected.description}</Text>
        </View>
        <TouchableOpacity
          style={[styles.confirmBtn, { backgroundColor: selected.theme.ambientGlow }]}
          onPress={onConfirm}
          activeOpacity={0.85}
        >
          <Text style={styles.confirmText}>Play ▶</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07040e' },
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
  title: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: 1 },
  list: { padding: 16, gap: 14, paddingBottom: 160 },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  arenaPreview: {
    width: 110,
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  arenaEmoji: { fontSize: 28, position: 'absolute', zIndex: 2 },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: 70,
    opacity: 0.5,
  },
  miniCell: { width: 10, height: 10, margin: 0.5 },
  glowOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  cardInfo: { flex: 1, padding: 12 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  arenaName: { fontSize: 15, fontWeight: '800', flex: 1 },
  arenaDesc: { color: 'rgba(255,255,255,0.45)', fontSize: 12, lineHeight: 16 },
  statRow: { flexDirection: 'row', marginTop: 6 },
  statLabel: { color: 'rgba(255,255,255,0.35)', fontSize: 11 },
  statValue: { fontSize: 11, fontWeight: '700' },
  lockBadge: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  lockBadgeText: { color: '#aaa', fontSize: 10, fontWeight: '700' },
  selectedBadge: {
    width: 22, height: 22, borderRadius: 11,
    alignItems: 'center', justifyContent: 'center',
  },
  selectedText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  footer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: '#0d0818',
    borderTopWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  footerInfo: { flex: 1 },
  footerName: { fontSize: 16, fontWeight: '800' },
  footerDesc: { color: 'rgba(255,255,255,0.4)', fontSize: 11, marginTop: 2 },
  confirmBtn: { paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12 },
  confirmText: { color: '#fff', fontWeight: '900', fontSize: 15, letterSpacing: 1 },
});
