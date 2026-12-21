import React, { useRef } from 'react';
import { View, Pressable, StyleSheet, Text, PanResponder, Animated } from 'react-native';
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
  return (
    <View style={styles.container}>
      <Joystick color={themeColor} />

      {/* Action buttons */}
      <View style={styles.actionContainer}>
        {/* Bomb button — onPressIn fires on touch-down, so a slight finger drift
            during the tap (common while the other hand works the joystick) can't
            silently cancel it the way onPress's release-inside-bounds check would. */}
        <Pressable
          onPressIn={requestBombPlacement}
          hitSlop={16}
          style={({ pressed }) => [styles.bombBtn, pressed && styles.bombBtnPressed]}
        >
          <Text style={styles.bombEmoji}>💣</Text>
          <Text style={[styles.btnLabel, { color: '#ff4444' }]}>BOMB</Text>
        </Pressable>

        {/* Detonate button — only shown when player has bomb control */}
        {hasBombControl && (
          <Pressable
            onPressIn={requestDetonate}
            hitSlop={16}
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

  const resetThumb = () => {
    Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 5 }).start();
    currentDir.current = null;
    setInputDirection(null);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => {
        const { dx, dy } = gesture;
        const distance = Math.min(Math.sqrt(dx * dx + dy * dy), JOYSTICK_MAX_RADIUS);
        const angle = Math.atan2(dy, dx);
        pan.setValue({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });

        const dir = directionFromOffset(dx, dy);
        if (dir !== currentDir.current) {
          currentDir.current = dir;
          setInputDirection(dir);
        }
      },
      onPanResponderRelease: resetThumb,
      onPanResponderTerminate: resetThumb,
    }),
  ).current;

  return (
    <View style={[styles.joystickBase, { borderColor: `${color}55` }]} {...panResponder.panHandlers}>
      <Animated.View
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
