import React, { useRef, useCallback } from 'react';
import { View, Pressable, StyleSheet, Text } from 'react-native';
import { setInputDirection, requestBombPlacement, requestDetonate } from '../game/engine/Input';
import { Direction } from '../game/types';

interface Props {
  hasBombControl?: boolean;
  themeColor?: string;
}

export const Controls: React.FC<Props> = ({
  hasBombControl = false,
  themeColor = '#00d4ff',
}) => {
  const holdTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startMove = useCallback((dir: Direction) => {
    setInputDirection(dir);
    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => setInputDirection(dir), 80);
  }, []);

  const stopMove = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setInputDirection(null);
  }, []);

  return (
    <View style={styles.container}>
      {/* D-Pad */}
      <View style={styles.dpadContainer}>
        <View style={styles.dpadRow}>
          <DPadButton label="▲" color={themeColor} onPressIn={() => startMove('UP')} onPressOut={stopMove} />
        </View>
        <View style={styles.dpadRow}>
          <DPadButton label="◀" color={themeColor} onPressIn={() => startMove('LEFT')} onPressOut={stopMove} />
          <View style={[styles.dpadCenter, { backgroundColor: 'rgba(255,255,255,0.04)' }]} />
          <DPadButton label="▶" color={themeColor} onPressIn={() => startMove('RIGHT')} onPressOut={stopMove} />
        </View>
        <View style={styles.dpadRow}>
          <DPadButton label="▼" color={themeColor} onPressIn={() => startMove('DOWN')} onPressOut={stopMove} />
        </View>
      </View>

      {/* Action buttons */}
      <View style={styles.actionContainer}>
        {/* Bomb button */}
        <Pressable
          onPress={requestBombPlacement}
          style={({ pressed }) => [styles.bombBtn, pressed && styles.bombBtnPressed]}
        >
          <Text style={styles.bombEmoji}>💣</Text>
          <Text style={[styles.btnLabel, { color: '#ff4444' }]}>BOMB</Text>
        </Pressable>

        {/* Detonate button — only shown when player has bomb control */}
        {hasBombControl && (
          <Pressable
            onPress={requestDetonate}
            style={({ pressed }) => [styles.detonateBtn, pressed && styles.detonateBtnPressed]}
          >
            <Text style={styles.bombEmoji}>🎯</Text>
            <Text style={[styles.btnLabel, { color: '#f97316' }]}>BOOM</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
};

const DPadButton = ({
  label, color, onPressIn, onPressOut,
}: { label: string; color: string; onPressIn: () => void; onPressOut: () => void }) => (
  <Pressable
    onPressIn={onPressIn}
    onPressOut={onPressOut}
    style={({ pressed }) => [
      styles.dpadBtn,
      pressed && { backgroundColor: `${color}44`, borderColor: color },
    ]}
  >
    <Text style={styles.dpadBtnText}>{label}</Text>
  </Pressable>
);

const DPAD_SIZE = 60;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  dpadContainer: { alignItems: 'center' },
  dpadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dpadCenter: {
    width: DPAD_SIZE,
    height: DPAD_SIZE,
    margin: 2,
    borderRadius: 8,
  },
  dpadBtn: {
    width: DPAD_SIZE,
    height: DPAD_SIZE,
    backgroundColor: 'rgba(255,255,255,0.07)',
    margin: 2,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.13)',
  },
  dpadBtnText: {
    color: '#ffffff',
    fontSize: 20,
  },
  actionContainer: {
    alignItems: 'center',
    gap: 10,
  },
  bombBtn: {
    width: 84,
    height: 84,
    backgroundColor: 'rgba(255,50,50,0.18)',
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#ff4444',
    shadowColor: '#ff4444',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 8,
  },
  bombBtnPressed: {
    backgroundColor: 'rgba(255,50,50,0.5)',
    transform: [{ scale: 0.93 }],
  },
  detonateBtn: {
    width: 64,
    height: 64,
    backgroundColor: 'rgba(249,115,22,0.18)',
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#f97316',
    shadowColor: '#f97316',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
  detonateBtnPressed: {
    backgroundColor: 'rgba(249,115,22,0.5)',
    transform: [{ scale: 0.93 }],
  },
  bombEmoji: { fontSize: 24 },
  btnLabel: {
    fontWeight: '800',
    fontSize: 11,
    marginTop: 2,
    letterSpacing: 2,
  },
});
