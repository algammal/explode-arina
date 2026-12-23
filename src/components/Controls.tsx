import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, Animated, useWindowDimensions } from 'react-native';
import { setInputDirection, requestBombPlacement, requestDetonate } from '../game/engine/Input';
import { Direction } from '../game/types';
import { isComputer } from './isComputer';
import { CENTERED, steer, Steering } from './joystick';
import { RemoteIcon } from './RemoteIcon';
import { noBrowserGestures, touchHandlers, TouchPoint } from './touch';

interface Props {
  hasBombControl?: boolean;
  themeColor?: string;
  /** Joystick and buttons sit beside the board instead of below it. */
  sideways?: boolean;
  /** Joystick and buttons sit together right of the board. */
  desktop?: boolean;
}

export const Controls: React.FC<Props> = ({
  hasBombControl = false,
  themeColor = '#00d4ff',
  sideways = false,
  desktop = false,
}) => {
  // Narrow phones: use the edges, so the remote button fits between joystick and bomb.
  const narrow = useWindowDimensions().width < 480;
  // A computer has the room for bigger controls, except in a very low window.
  const big = isComputer && !sideways;
  const stick = desktop ? 170 : big ? 160 : 120;
  const bomb = desktop ? 120 : big ? 110 : 84;
  const boom = desktop ? 88 : big ? 74 : 64;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.container, noBrowserGestures, (narrow || sideways) && styles.edges,
        big && styles.together, desktop && styles.cluster,
      ]}
    >
      <View pointerEvents="box-none">
        <Joystick color={themeColor} size={stick} />
        {desktop && <View pointerEvents="none" style={styles.moveHint}><KeyHint label="ARROWS / WASD" /></View>}
      </View>

      {/* Action buttons */}
      <View style={styles.actionContainer}>
        <ActionButton
          label="BOMB" icon={<Text style={{ fontSize: bomb * 0.29 }}>💣</Text>} color="#ff4444" onPress={requestBombPlacement}
          keyHint={big ? 'SPACE' : undefined} size={bomb} style={styles.bombBtn} pressedStyle={styles.bombBtnPressed}
        />

        {/* Detonate button — only shown when player has bomb control. Placed beside the
            bomb button without taking space, so the bomb button never moves. */}
        {hasBombControl && (
          <View style={desktop ? { position: 'absolute', bottom: bomb + 22 } : { position: 'absolute', right: bomb + 26 }}>
          <ActionButton
            label="BOOM" icon={<RemoteIcon size={boom * (big ? 0.4 : 0.5)} />} color="#f97316" onPress={requestDetonate}
            keyHint={big ? 'SHIFT' : undefined} size={boom} style={styles.detonateBtn} pressedStyle={styles.detonateBtnPressed}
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
  size: number; keyHint?: string;
}> = ({ label, icon, color, onPress, style, pressedStyle, size, keyHint }) => {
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
      <View pointerEvents="none" style={[style, { width: size, height: size, borderRadius: size / 2 }, pressed && pressedStyle]}>
        {icon}
        <Text style={[styles.btnLabel, { color }]}>{label}</Text>
        {keyHint && <KeyHint label={keyHint} />}
      </View>
    </View>
  );
};

const ARROWS: { dir: Direction; glyph: string; style: object }[] = [
  { dir: 'UP', glyph: '▲', style: { top: 5 } },
  { dir: 'DOWN', glyph: '▼', style: { bottom: 5 } },
  { dir: 'LEFT', glyph: '◀', style: { left: 7 } },
  { dir: 'RIGHT', glyph: '▶', style: { right: 7 } },
];

/** Drag-anywhere-on-the-base virtual joystick. Releasing the thumb stops the character. */
const Joystick: React.FC<{ color: string; size: number }> = ({ color, size }) => {
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const steering = useRef<Steering>(CENTERED);
  const [activeDir, setActiveDir] = useState<Direction | null>(null);
  const thumb = Math.round(size * 0.43);
  const radius = useRef(0);
  radius.current = (size - thumb) / 2;

  const start = useRef<TouchPoint | null>(null);

  // Never leave the character walking when the controls disappear mid-drag.
  useEffect(() => () => setInputDirection(null), []);

  const handlers = useRef(touchHandlers({
    onStart: p => { if (!start.current) start.current = { ...p }; },
    onMove: p => {
      const from = start.current;
      if (!from || p.id !== from.id) return;
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      const distance = Math.hypot(dx, dy);
      const shown = Math.min(distance, radius.current) / (distance || 1);
      pan.setValue({ x: dx * shown, y: dy * shown });

      const before = steering.current;
      const now = steer(dx, dy, before.dir);
      if (now.dir !== before.dir || now.fallback !== before.fallback) {
        steering.current = now;
        setInputDirection(now.dir, now.fallback, now.dir !== before.dir);
        setActiveDir(now.dir);
      }

      // The centre follows a thumb that slides far out, so turning back reacts at once.
      const reach = radius.current + 10;
      if (distance > reach) {
        from.x += dx * (1 - reach / distance);
        from.y += dy * (1 - reach / distance);
      }
    },
    onEnd: p => {
      if (p.id !== start.current?.id) return;
      start.current = null;
      steering.current = CENTERED;
      setInputDirection(null);
      setActiveDir(null);
      Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 5 }).start();
    },
  })).current;

  return (
    <View style={[styles.joystickHitArea, noBrowserGestures]} {...handlers}>
      <View
        testID="joystick"
        pointerEvents="none"
        style={[styles.joystickBase, { width: size, height: size, borderRadius: size / 2, borderColor: `${color}55` }]}
      >
        {ARROWS.map(({ dir, glyph, style }) => (
          <Text key={dir} allowFontScaling={false} style={[styles.arrow, style, { color, opacity: activeDir === dir ? 1 : 0.35 }]}>
            {glyph + '\uFE0E'}
          </Text>
        ))}
        <Animated.View
          style={[
            styles.joystickThumb,
            { width: thumb, height: thumb, borderRadius: thumb / 2 },
            { backgroundColor: `${color}33`, borderColor: color, transform: pan.getTranslateTransform() },
          ]}
        />
      </View>
    </View>
  );
};

/** A small drawing of a keyboard key, shown on computers only. */
const KeyHint: React.FC<{ label: string }> = ({ label }) => <Text style={styles.keyHint}>{label}</Text>;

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
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joystickThumb: {
    borderWidth: 2,
  },
  actionContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  edges: { justifyContent: 'space-between', paddingHorizontal: 20 },
  together: { maxWidth: 440, justifyContent: 'space-between', paddingHorizontal: 20 },
  cluster: { width: 'auto', paddingHorizontal: 0, gap: 26 },
  joystickHitArea: { padding: 10, margin: -10 }, // forgiving at the rim, clear of the remote button
  arrow: { position: 'absolute', fontSize: 11, lineHeight: 14 },
  moveHint: { position: 'absolute', top: '100%', left: 0, right: 0, alignItems: 'center', marginTop: 10 },
  keyHint: {
    color: 'rgba(255,255,255,0.8)', fontSize: 10, fontWeight: '700', letterSpacing: 0.5, marginTop: 3, paddingHorizontal: 5,
    borderWidth: 1, borderRadius: 4, borderColor: 'rgba(255,255,255,0.35)',
  },
  hitArea: { padding: 16, margin: -16 }, // easier to hit than the drawn circle
  bombBtn: {
    backgroundColor: 'rgba(255,50,50,0.18)',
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
    backgroundColor: 'rgba(249,115,22,0.18)',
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
  btnLabel: {
    fontWeight: '800',
    fontSize: 11,
    marginTop: 2,
    letterSpacing: 2,
  },
});
