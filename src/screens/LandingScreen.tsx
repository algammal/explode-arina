import React, { useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

interface Props {
  onPlay: () => void;
  onCharacters: () => void;
  onArenas: () => void;
  level: number;
}

export const LandingScreen: React.FC<Props> = ({ onPlay, onCharacters, onArenas, level }) => {
  const glow = useRef(new Animated.Value(0.5)).current;
  const float = useRef(new Animated.Value(0)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    // Pulsing glow
    Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1200, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0.5, duration: 1200, useNativeDriver: true }),
      ]),
    ).start();

    // Logo float
    Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: -8, duration: 1800, useNativeDriver: true }),
        Animated.timing(float, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ]),
    ).start();

    // Logo entrance
    Animated.spring(logoScale, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Animated background particles */}
      <View style={styles.bg}>
        {[...Array(8)].map((_, i) => (
          <FloatingParticle key={i} delay={i * 400} />
        ))}
      </View>

      {/* Logo */}
      <Animated.View style={[styles.logoContainer, { transform: [{ scale: logoScale }, { translateY: float }] }]}>
        <Text style={styles.logoEmoji}>💥</Text>
        <Text style={styles.logoTitle}>EXPLODE</Text>
        <Text style={styles.logoSubtitle}>ARENA</Text>
        <View style={styles.logoDivider} />
      </Animated.View>

      {/* Character preview row */}
      <View style={styles.previewRow}>
        {['🥷', '🛡️', '🤖', '🔥', '👻'].map((emoji, i) => (
          <Animated.View
            key={i}
            style={[
              styles.previewChar,
              { opacity: glow, transform: [{ scale: i === 2 ? 1.3 : 1 }] },
            ]}
          >
            <Text style={styles.previewEmoji}>{emoji}</Text>
          </Animated.View>
        ))}
      </View>

      {/* Level badge */}
      <View style={styles.levelBadge}>
        <Text style={styles.levelBadgeText}>LEVEL {level}</Text>
      </View>

      {/* Main play button */}
      <TouchableOpacity style={styles.playBtn} onPress={onPlay} activeOpacity={0.8}>
        <Animated.View style={[styles.playBtnInner, { opacity: glow }]}>
          <Text style={styles.playBtnText}>▶  PLAY</Text>
        </Animated.View>
      </TouchableOpacity>

      {/* Secondary nav */}
      <View style={styles.navRow}>
        <NavButton label="🥷  Characters" onPress={onCharacters} />
        <NavButton label="🏛️  Arenas" onPress={onArenas} />
      </View>

      <Text style={styles.versionText}>v1.0 • Explode Arena</Text>
    </View>
  );
};

const FloatingParticle: React.FC<{ delay: number }> = ({ delay }) => {
  const anim = useRef(new Animated.Value(0)).current;
  const left = useRef(Math.random() * width).current;
  const size = useRef(4 + Math.random() * 6).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 3000 + Math.random() * 2000, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    ).start();
  }, []);

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [600, -20] });
  const opacity    = anim.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 0.6, 0.6, 0] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left,
        bottom: 0,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: '#ff6b00',
        opacity,
        transform: [{ translateY }],
      }}
    />
  );
};

const NavButton: React.FC<{ label: string; onPress: () => void }> = ({ label, onPress }) => (
  <TouchableOpacity style={styles.navBtn} onPress={onPress} activeOpacity={0.8}>
    <Text style={styles.navBtnText}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#07040e',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoEmoji: {
    fontSize: 60,
    marginBottom: 4,
  },
  logoTitle: {
    color: '#ff6b00',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 6,
    textShadowColor: 'rgba(255,107,0,0.6)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  logoSubtitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 10,
    opacity: 0.85,
  },
  logoDivider: {
    width: 120,
    height: 2,
    backgroundColor: '#ff6b00',
    marginTop: 12,
    borderRadius: 1,
    opacity: 0.5,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  previewChar: {
    width: 48,
    height: 48,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  previewEmoji: {
    fontSize: 24,
  },
  levelBadge: {
    backgroundColor: 'rgba(255,107,0,0.15)',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,107,0,0.4)',
    marginBottom: 28,
  },
  levelBadgeText: {
    color: '#ff6b00',
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 2,
  },
  playBtn: {
    width: 200,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ff6b00',
    shadowColor: '#ff6b00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: 24,
    overflow: 'hidden',
  },
  playBtnInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 4,
  },
  navRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 40,
  },
  navBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  navBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  versionText: {
    position: 'absolute',
    bottom: 20,
    color: 'rgba(255,255,255,0.25)',
    fontSize: 11,
  },
});
