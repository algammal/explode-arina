import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, Animated, useWindowDimensions } from 'react-native';
import { setInputDirection, requestBombPlacement, requestDetonate } from '../game/engine/Input';
import { Direction } from '../game/types';
import { HUD_HEIGHT, SIDEWAYS_HUD_HEIGHT } from './boardLayout';
import { isComputer } from './isComputer';
import { CENTERED, steer, Steering } from './joystick';
import { RemoteIcon } from './RemoteIcon';
import { Insets } from './useSafeInsets';
import { noBrowserGestures, touchHandlers, TouchPoint } from './touch';

interface Props {
  hasBombControl?: boolean;
  themeColor?: string;
  /** Height left under the board: a tall phone gets bigger controls. */
  free?: number;
  /** Joystick and buttons sit beside the board instead of below it. */
  sideways?: boolean;
  /** Joystick and buttons sit together right of the board. */
  desktop?: boolean;
  topInset?: number;
  insets?: Insets;
  /** False while the game is paused or over: the joystick lets go. */
  active?: boolean;
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** How far the knob follows the thumb on a phone; it may slide over the rim. */
const REACH = 44;

export const Controls: React.FC<Props> = ({
  hasBombControl = false,
  free = 0,
  themeColor = '#00d4ff',
  sideways = false,
  desktop = false,
  topInset = 0,
  insets = NO_INSETS,
  active = true,
}) => {
  const { width, height } = useWindowDimensions();
  // Narrow phones: use the edges, so the remote button fits between joystick and bomb.
  const narrow = width < 480;
  // A computer has the room for bigger controls, except in a very low or narrow window.
  const big = isComputer && !sideways && !narrow;
  // The three together must leave room for the edges and the gaps between them.
  const fits = (width - 82) / (120 + 84 + 64);
  const grow = isComputer || sideways || !narrow ? 1 : fits < 1 ? Math.max(0.85, fits) : Math.max(1, Math.min(1.25, fits, (free - 60) / 120));
  const stick = desktop ? 170 : big ? 160 : Math.round(120 * grow);
  const bomb = desktop ? 120 : big ? 110 : Math.round(84 * grow);
  const boom = desktop ? 88 : big ? 74 : Math.round(64 * grow);
  // On a phone the joystick can be used from anywhere in the lower left, also over the board. It
  // stays clear of the top bar, and the buttons lie on top of it.
  const zone = isComputer ? null : {
    left: -insets.left, bottom: -insets.bottom - (sideways ? 8 : 0), width: width * 0.6,
    height: Math.min(sideways ? height : height * 0.6, height - insets.top - topInset - (sideways ? SIDEWAYS_HUD_HEIGHT : HUD_HEIGHT) - 8),
  };
  const joystick = useJoystick(stick, zone !== null, active, width > height);
  return (
    <>
    {zone && <View testID="stick-zone" style={[styles.zone, zone, noBrowserGestures]} {...joystick.handlers} />}
    <View
      pointerEvents="box-none"
      style={[
        styles.container, noBrowserGestures, (narrow || sideways || !isComputer) && styles.edges,
        !narrow && !sideways && !isComputer && styles.wideEdges,
        big && styles.together, desktop && styles.cluster,
      ]}
    >
      <View pointerEvents={zone ? 'none' : 'box-none'}>
        <Joystick {...joystick} color={themeColor} size={stick} />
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
    </>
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

/**
 * Virtual joystick. The spot where the thumb lands is the centre; releasing stops the character.
 * With `jumps` the drawing moves to that spot too, and goes back when the thumb is lifted.
 */
function useJoystick(size: number, jumps: boolean, active: boolean, turned: boolean) {
  const pan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const place = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const base = useRef<React.ComponentRef<typeof View>>(null);
  const steering = useRef<Steering>(CENTERED);
  const [activeDir, setActiveDir] = useState<Direction | null>(null);
  const [held, setHeld] = useState(false);
  const thumb = Math.round(size * 0.43);
  const latest = useRef({ jumps, radius: 0 });
  latest.current = { jumps, radius: jumps ? REACH : (size - thumb) / 2 };

  const start = useRef<TouchPoint | null>(null);

  const handlers = useRef(touchHandlers({
    onStart: p => {
      if (start.current) return;
      start.current = { ...p };
      setHeld(true);
      const home = latest.current.jumps && base.current?.getBoundingClientRect();
      if (home) place.setValue({ x: p.x - home.x - home.width / 2, y: p.y - home.y - home.height / 2 });
    },
    onMove: p => {
      const from = start.current;
      if (!from || p.id !== from.id) return;
      const { radius } = latest.current;
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      const distance = Math.hypot(dx, dy);
      const shown = Math.min(distance, radius) / (distance || 1);
      pan.setValue({ x: dx * shown, y: dy * shown });

      const before = steering.current;
      const now = steer(dx, dy, before.dir);
      if (now.dir !== before.dir || now.fallback !== before.fallback) {
        steering.current = now;
        setInputDirection(now.dir, now.fallback, now.dir !== before.dir);
        setActiveDir(now.dir);
      }

      // The centre follows a thumb that slides far out, so turning back reacts at once.
      const reach = radius + 10;
      if (distance > reach) {
        from.x += dx * (1 - reach / distance);
        from.y += dy * (1 - reach / distance);
      }
    },
    onEnd: p => {
      if (p.id === start.current?.id) release.current();
    },
  })).current;

  const release = useRef(() => {
    if (!start.current) return;
    start.current = null;
    steering.current = CENTERED;
    setInputDirection(null);
    setActiveDir(null);
    setHeld(false);
    place.setValue({ x: 0, y: 0 });
    Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false, friction: 5 }).start();
  });

  // Turning the phone moves everything, so the old centre means nothing any more.
  useEffect(() => release.current(), [jumps, size, turned]);
  // Paused or over: the finger may be lifted unseen, so it has to press again.
  useEffect(() => { if (!active) release.current(); }, [active]);
  // Never leave the character walking when the controls disappear mid-drag.
  useEffect(() => () => setInputDirection(null), []);

  return { handlers, pan, place, base, thumb, activeDir, held, jumps };
}

const Joystick: React.FC<ReturnType<typeof useJoystick> & { color: string; size: number }> = ({
  handlers, pan, place, base, thumb, activeDir, held, jumps, color, size,
}) => (
  <View style={[styles.joystickHitArea, noBrowserGestures]} {...(jumps ? null : handlers)}>
    <Animated.View style={{ transform: place.getTranslateTransform(), opacity: !jumps || held ? 1 : 0.75 }}>
      <View
        ref={base}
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
    </Animated.View>
  </View>
);

/** A small drawing of a keyboard key, shown on computers only. */
const KeyHint: React.FC<{ label: string }> = ({ label }) => <Text style={styles.keyHint}>{label}</Text>;

const styles = StyleSheet.create({
  zone: { position: 'absolute' },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingHorizontal: 24,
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
  wideEdges: { paddingHorizontal: 28 }, // where the thumbs are on a tablet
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
