import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, Animated, useWindowDimensions } from 'react-native';
import { setInputDirection, requestBombPlacement, requestDetonate } from '../game/engine/Input';
import { Direction } from '../game/types';
import { RemoteIcon } from './RemoteIcon';
import { noBrowserGestures, touchHandlers, TouchPoint } from './touch';

interface Props {
  hasBombControl?: boolean;
  themeColor?: string;
  /** Joystick and buttons sit beside the board instead of below it. */
  sideways?: boolean;
}

export const Controls: React.FC<Props> = ({
  hasBombControl = false,
  themeColor = '#00d4ff',
  sideways = false,
}) => {
  // Narrow phones: use the edges, so the remote button fits between joystick and bomb.
  const narrow = useWindowDimensions().width < 480;
  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, noBrowserGestures, (narrow || sideways) && styles.edges]}
    >
      <Joystick color={themeColor} />

      {/* Action buttons */}
      <View style={styles.actionContainer}>
        <ActionButton
          label="BOMB" icon={<Text style={styles.bombEmoji}>💣</Text>} color="#ff4444" onPress={requestBombPlacement}
          style={styles.bombBtn} pressedStyle={styles.bombBtnPressed}
        />

        {/* Detonate button — only shown when player has bomb control. Placed beside the
            bomb button without taking space, so the bomb button never moves. */}
        {hasBombControl && (
          <View style={styles.detonateSpot}>
          <ActionButton
            label="BOOM" icon={<RemoteIcon size={32} />} color="#f97316" onPress={requestDetonate}
            style={styles.detonateBtn} pressedStyle={styles.detonateBtnPressed}
          />
          </View>
        )}
      </View>
    </View>
  );
};

/** Fires on touch-down, also while another finger holds the joystick. */
const ActionButton: React.FC<{
  label: string; icon: React.ReactNode; color: string; onPress: () => void; style: object; pressedStyle: object;
}> = ({ label, icon, color, onPress, style, pressedStyle }) => {
  const [pressed, setPressed] = useState(false);
  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.hitArea, noBrowserGestures]}
      {...touchHandlers({
        onStart: () => { setPressed(true); onPress(); },
        onEnd: () => setPressed(false),
      })}
    >
      <View pointerEvents="none" style={[style, pressed && pressedStyle]}>
        {icon}
        <Text style={[styles.btnLabel, { color }]}>{label}</Text>
      </View>
    </View>
  );
};

const JOYSTICK_BASE = 120;
const JOYSTICK_THUMB = 52;
const JOYSTICK_MAX_RADIUS = (JOYSTICK_BASE - JOYSTICK_THUMB) / 2;
const JOYSTICK_DEADZONE = 10;

function directionFromOffset(dx: number, dy: number): Direction | null {
  if (Math.sqrt(dx * dx + dy * dy) < JOYSTICK_DEADZONE) return null;
  return Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'RIGHT' : 'LEFT')
    : (dy > 0 ? 'DOWN' : 'UP');
}

/** Drag-anywhere-on-the-base virtual joystick. Releasing the thumb stops the character. */
const Joystick = ({ color }: { color: string }) => {
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const currentDir = useRef<Direction | null>(null);

  const start = useRef<TouchPoint | null>(null);

  // Never leave the character walking when the controls disappear mid-drag.
  useEffect(() => () => setInputDirection(null), []);

  const handlers = useRef(touchHandlers({
    onStart: p => { if (!start.current) start.current = p; },
    onMove: p => {
      if (p.id !== start.current?.id) return;
      const dx = p.x - start.current.x;
      const dy = p.y - start.current.y;
      const distance = Math.min(Math.sqrt(dx * dx + dy * dy), JOYSTICK_MAX_RADIUS);
      const angle = Math.atan2(dy, dx);
      pan.setValue({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });

      const dir = directionFromOffset(dx, dy);
      if (dir !== currentDir.current) {
        currentDir.current = dir;
        setInputDirection(dir);
      }
    },
    onEnd: p => {
      if (p.id !== start.current?.id) return;
      start.current = null;
      currentDir.current = null;
      setInputDirection(null);
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 5 }).start();
    },
  })).current;

  return (
    <View style={[styles.joystickBase, noBrowserGestures, { borderColor: `${color}55` }]} {...handlers}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.joystickThumb,
          { backgroundColor: `${color}33`, borderColor: color, transform: pan.getTranslateTransform() },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  joystickBase: {
    width: JOYSTICK_BASE,
    height: JOYSTICK_BASE,
    borderRadius: JOYSTICK_BASE / 2,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joystickThumb: {
    width: JOYSTICK_THUMB,
    height: JOYSTICK_THUMB,
    borderRadius: JOYSTICK_THUMB / 2,
    borderWidth: 2,
  },
  actionContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  edges: { justifyContent: 'space-between', paddingHorizontal: 20 },
  detonateSpot: { position: 'absolute', right: 84 + 26 },
  hitArea: { padding: 16, margin: -16 }, // easier to hit than the drawn circle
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
