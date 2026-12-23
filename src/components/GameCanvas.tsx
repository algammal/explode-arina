import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, Animated } from 'react-native';
import { CONFIG } from '../game/config';
import { CellType, Bomb, Explosion, Pickup, PickupType } from '../game/types';
import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { ARENAS } from '../game/config/arenas';
import { CHARACTERS } from '../game/config/characters';
import { CharacterSprite } from './CharacterSprite';
import { RemoteIcon } from './RemoteIcon';
import { HUD } from './HUD';
import { gameNow, isPaused } from '../game/engine/clock';
import { BoardLayout } from './boardLayout';
import { saveProgress } from '../game/engine/Progress';
import { MatchProgress } from '../game/engine/MatchProgress';
import { PICKUP_COLORS } from '../game/config/pickupStyle';

const PICKUP_ICONS: Record<Exclude<PickupType, 'BOMB_CONTROL'>, string> = {
  EXTRA_LIFE:   '❤️',
  BOMB_RANGE:   '🔥',
  SPEED:        '⚡',
  EXTRA_BOMB:   '💣',
};

const PICKUP_LABEL: Record<PickupType, string> = {
  EXTRA_LIFE:   '+1 Life',
  BOMB_RANGE:   'Range +1',
  BOMB_CONTROL: 'Bomb RC!',
  SPEED:        'Speed Up!',
  EXTRA_BOMB:   '+1 Bomb',
};

// Characters render larger than their grid tile for a chunkier arcade look;
// collision/logic stays tile-based, only the visual box is scaled & centered.
const SPRITE_SCALE = 1.5;

interface Props {
  characterId: string;
  arenaId: string;
  matchProgress: MatchProgress;
  layout: BoardLayout;
  onPause: () => void;
  onRoundEnd: (result: 'VICTORY' | 'GAME_OVER', xp: number) => void;
  onHasBombControlChange?: (hasBombControl: boolean) => void;
}

export const GameCanvas: React.FC<Props> = ({ characterId, arenaId, matchProgress, layout, onPause, onRoundEnd, onHasBombControlChange }) => {
  // Build the new game before the first draw, so the previous one never flashes up.
  useState(() => resetGameState(characterId, arenaId));

  const { cellSize, width: gridPixelWidth, height: gridPixelHeight, hudWidth } = layout;
  const hudBeside = layout.sideways || layout.desktop;
  const entitySize = cellSize * SPRITE_SCALE;
  const entityOffset = (cellSize - entitySize) / 2;

  const [tick, setTick] = useState(0);
  const [status, setStatus] = useState(gameState.status);
  const [pickupNotif, setPickupNotif] = useState<string | null>(null);
  const lastTimeRef = useRef(Date.now());
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const notifOpacity = useRef(new Animated.Value(0)).current;
  const savedXp = useRef({ level: gameState.progression.level, xp: gameState.progression.xp });
  const lastPickupId = useRef<string | null>(null);
  const matchEndFired = useRef(false);
  const prevHasBombControl = useRef(gameState.player.hasBombControl);

  const notices = useRef<{ text: string; at: number }[]>([]);
  const notify = (text: string) => {
    // Two messages close together share the space instead of the second hiding the first.
    const at = Date.now();
    notices.current = [...notices.current.filter(n => at - n.at < 900), { text, at }].slice(-2);
    setPickupNotif(notices.current.map(n => n.text).join('\n'));
    notifOpacity.stopAnimation();
    Animated.sequence([
      Animated.timing(notifOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(1100),
      Animated.timing(notifOpacity, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  };

  // Game loop
  useEffect(() => {
    let frameId: number;
    let endTimer: ReturnType<typeof setTimeout> | undefined;
    lastTimeRef.current = Date.now();

    const loop = () => {
      const now = Date.now();
      const dt = now - lastTimeRef.current;
      lastTimeRef.current = now;
      frameId = requestAnimationFrame(loop);
      if (isPaused()) return;
      update(dt);

      // Screen shake
      if (gameState.screenShake > 0) {
        const intensity = Math.min(gameState.screenShake / 400, 1) * 6;
        Animated.sequence([
          Animated.timing(shakeAnim, { toValue: intensity, duration: 30, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: -intensity, duration: 30, useNativeDriver: true }),
          Animated.timing(shakeAnim, { toValue: 0, duration: 30, useNativeDriver: true }),
        ]).start();
      }

      // Pickup notification
      if (gameState.lastPickup && gameState.lastPickup.id !== lastPickupId.current) {
        lastPickupId.current = gameState.lastPickup.id;
        notify(PICKUP_LABEL[gameState.lastPickup.type]);
      }

      // Keep XP as soon as it is earned, so closing or refreshing never loses it
      const { level, xp } = gameState.progression;
      if (level !== savedXp.current.level || xp !== savedXp.current.xp) {
        savedXp.current = { level, xp };
        saveProgress(gameState.progression);
      }

      // Bomb-control pickup → surface to parent so the detonate button can appear
      if (gameState.player.hasBombControl !== prevHasBombControl.current) {
        prevHasBombControl.current = gameState.player.hasBombControl;
        onHasBombControlChange?.(gameState.player.hasBombControl);
      }

      // Level-up notification
      if (gameState.progression.pendingLevelUp) {
        gameState.progression.pendingLevelUp = false;
        notify(`Level Up! → ${gameState.progression.level}`);
      }

      setTick(t => t + 1);
      const s = gameState.status;
      setStatus(s);

      if ((s === 'VICTORY' || s === 'GAME_OVER') && !matchEndFired.current) {
        matchEndFired.current = true;
        // Slight delay so the final frame renders
        endTimer = setTimeout(() => onRoundEnd(s, gameState.progression.xpEarnedThisMatch), 1200);
      }
    };

    frameId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(endTimer);
    };
  }, [characterId, arenaId]);

  const arenaTheme = ARENAS.find(a => a.id === arenaId)?.theme ?? ARENAS[0].theme;
  const playerChar = CHARACTERS.find(c => c.id === gameState.player.characterId) ?? CHARACTERS[0];
  const enemyChar  = CHARACTERS.find(c => c.id === 'void-specter') ?? CHARACTERS[2]; // enemy uses the Witch sprite pack

  return (
    <View style={styles.wrapper}>
      <View style={hudBeside && { position: 'absolute', top: 0, left: -hudWidth - 8 }}>
      <HUD
        player={gameState.player}
        progression={gameState.progression}
        matchProgress={matchProgress}
        themeColor={arenaTheme.ambientGlow}
        width={hudWidth}
        sideways={hudBeside}
        onPause={onPause}
      />
      </View>

      <Animated.View
        style={[
          styles.arenaWrapper,
          { width: gridPixelWidth, height: gridPixelHeight },
          { transform: [{ translateX: shakeAnim }] },
        ]}
      >
        {/* Background */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: arenaTheme.floor }]} />

        {/* Floor tiles */}
        {gameState.arena.map((row, y) =>
          row.map((cell, x) => {
            if (cell === CellType.WALL) {
              return (
                <View
                  key={`w${x}-${y}`}
                  style={[
                    styles.tile,
                    {
                      left: x * cellSize, top: y * cellSize,
                      width: cellSize, height: cellSize,
                      backgroundColor: arenaTheme.wall,
                      borderWidth: 1,
                      borderTopColor: arenaTheme.wallHighlight,
                      borderLeftColor: arenaTheme.wallHighlight,
                      borderRightColor: arenaTheme.wallShadow,
                      borderBottomColor: arenaTheme.wallShadow,
                      borderRadius: 2,
                    },
                  ]}
                >
                  <View style={[styles.tileInner, { backgroundColor: 'rgba(0,0,0,0.12)' }]} />
                </View>
              );
            }
            if (cell === CellType.BLOCK) {
              return (
                <View
                  key={`b${x}-${y}`}
                  style={[
                    styles.tile,
                    {
                      left: x * cellSize + 1, top: y * cellSize + 1,
                      width: cellSize - 2, height: cellSize - 2,
                      backgroundColor: arenaTheme.block,
                      borderWidth: 1,
                      borderTopColor: arenaTheme.blockHighlight,
                      borderLeftColor: arenaTheme.blockHighlight,
                      borderRightColor: arenaTheme.blockShadow,
                      borderBottomColor: arenaTheme.blockShadow,
                      borderRadius: 3,
                    },
                  ]}
                >
                  {/* Crack lines */}
                  <View style={{ position: 'absolute', top: '45%', left: 3, right: 3, height: 1, backgroundColor: 'rgba(0,0,0,0.25)' }} />
                  <View style={{ position: 'absolute', left: '45%', top: 3, bottom: 3, width: 1, backgroundColor: 'rgba(0,0,0,0.25)' }} />
                </View>
              );
            }
            return (
              <View
                key={`f${x}-${y}`}
                style={[
                  styles.tile,
                  {
                    left: x * cellSize, top: y * cellSize,
                    width: cellSize, height: cellSize,
                    backgroundColor: arenaTheme.floor,
                    borderWidth: 0.5,
                    borderColor: arenaTheme.floorBorder,
                  },
                ]}
              />
            );
          })
        )}

        {/* Pickups */}
        {gameState.pickups.map(pickup => (
          <PickupView key={pickup.id} pickup={pickup} cellSize={cellSize} />
        ))}

        {/* Bombs */}
        {gameState.bombs.map(bomb => (
          <BombView
            key={bomb.id}
            bomb={bomb}
            cellSize={cellSize}
            timerFraction={bomb.timer / CONFIG.BOMB_TIMER}
          />
        ))}

        {/* Player — kept rendered on death so the 'dead' sprite/skull shows instead of vanishing */}
        <View
          style={[
            styles.entity,
            {
              left: gameState.player.position.x * cellSize + entityOffset,
              top: gameState.player.position.y * cellSize + entityOffset,
              width: entitySize,
              height: entitySize,
              opacity: gameState.player.isDead
                ? 1
                : gameNow() < gameState.player.damageFlashUntil
                  ? (Math.floor(gameNow() / 120) % 2 === 0 ? 0.25 : 1)
                  : 1,
            },
          ]}
        >
          <CharacterSprite
            character={playerChar}
            state={gameState.player.animState}
            facing={gameState.player.facingDirection}
            size={entitySize}
            damageFlash={false}
          />
        </View>

        {/* Enemies — kept rendered on death so the 'dead' sprite/skull shows instead of vanishing */}
        {gameState.enemies.map(enemy => {
          return (
            <View
              key={enemy.id}
              style={[
                styles.entity,
                {
                  left: enemy.position.x * cellSize + entityOffset,
                  top: enemy.position.y * cellSize + entityOffset,
                  width: entitySize,
                  height: entitySize,
                },
              ]}
            >
              <CharacterSprite
                character={enemyChar}
                state={enemy.animState}
                facing={enemy.facingDirection}
                size={entitySize}
              />
            </View>
          );
        })}

        {/* Explosions */}
        {gameState.explosions.map(exp => (
          <ExplosionView
            key={exp.id}
            explosion={exp}
            cellSize={cellSize}
            glowColor={arenaTheme.ambientGlow}
          />
        ))}

        {/* Countdown overlay */}
        {status === 'COUNTDOWN' && (
          <View style={styles.overlay}>
            <Text style={[styles.countdownText, { color: arenaTheme.ambientGlow }]}>
              {gameState.countdown > 0 ? gameState.countdown : 'FIGHT!'}
            </Text>
          </View>
        )}

        {/* Game-end overlay — brief feedback before the next game (or round result) loads */}
        {(status === 'VICTORY' || status === 'GAME_OVER') && (
          <View style={styles.overlay}>
            <Text style={[styles.countdownText, { color: status === 'VICTORY' ? '#10b981' : '#ff4444', fontSize: 40 }]}>
              {status === 'VICTORY' ? 'GAME WON!' : 'GAME LOST'}
            </Text>
          </View>
        )}

        {/* Level-up / pickup notification */}
        <Animated.View style={[styles.notifContainer, { opacity: notifOpacity }]}>
          <Text style={[styles.notifText, { color: arenaTheme.ambientGlow }]}>{pickupNotif}</Text>
        </Animated.View>
      </Animated.View>
    </View>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

const BombView = React.memo(({ bomb, cellSize, timerFraction }: {
  bomb: Bomb; cellSize: number; timerFraction: number;
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: Math.max(200, timerFraction * 400), useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.88, duration: Math.max(200, timerFraction * 400), useNativeDriver: true }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const urgency = timerFraction < 0.33 ? '#ff2200' : timerFraction < 0.66 ? '#ff8800' : '#222222';

  return (
    <Animated.View
      style={[
        styles.entity,
        {
          left: bomb.position.x * cellSize + 4,
          top: bomb.position.y * cellSize + 4,
          width: cellSize - 8,
          height: cellSize - 8,
          backgroundColor: urgency,
          borderRadius: (cellSize - 8) / 2,
          borderWidth: 2,
          borderColor: '#444',
          transform: [{ scale: pulseAnim }],
          shadowColor: urgency,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.9,
          shadowRadius: 8,
          elevation: 8,
        },
      ]}
    >
      <View style={{ position: 'absolute', top: -4, right: 3, width: 5, height: 5, borderRadius: 3, backgroundColor: '#ff4444' }} />
      <View style={{ position: 'absolute', top: 4, left: 4, width: 5, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' }} />
      <Text style={{ fontSize: cellSize * 0.28, textAlign: 'center' }}>💣</Text>
    </Animated.View>
  );
});

const ExplosionView = React.memo(({ explosion, cellSize, glowColor }: {
  explosion: Explosion; cellSize: number; glowColor: string;
}) => {
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, { toValue: 1, friction: 3, tension: 120, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 0.1, duration: CONFIG.EXPLOSION_DURATION, useNativeDriver: true }),
    ]).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.View
      style={[
        styles.tile,
        {
          left: explosion.position.x * cellSize,
          top:  explosion.position.y * cellSize,
          width: cellSize,
          height: cellSize,
          backgroundColor: '#ff6b00',
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }],
          borderRadius: 4,
          zIndex: 5, // below entities (zIndex 10) — a character standing in fire must stay visible
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: '#ff6b00',
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 1,
          shadowRadius: 10,
          elevation: 6,
        },
      ]}
    >
      <View style={{ width: cellSize * 0.55, height: cellSize * 0.55, backgroundColor: '#ffd700', borderRadius: cellSize * 0.28 }} />
    </Animated.View>
  );
});

const PickupView = React.memo(({ pickup, cellSize }: { pickup: Pickup; cellSize: number }) => {
  const floatAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const color = PICKUP_COLORS[pickup.type];
  const badgeSize = cellSize - 8;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -4, duration: 600, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
      ]),
    ).start();
    Animated.loop(
      Animated.timing(pulseAnim, { toValue: 1, duration: 1100, useNativeDriver: true }),
    ).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ringScale = pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.7] });
  const ringOpacity = pulseAnim.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0.5, 0.15, 0] });

  return (
    <Animated.View
      style={[
        styles.entity,
        {
          left: pickup.position.x * cellSize + 4,
          top:  pickup.position.y * cellSize + 4,
          width: badgeSize,
          height: badgeSize,
          transform: [{ translateY: floatAnim }],
        },
      ]}
    >
      {/* Pulsing ring — reinforces "collect me" on top of the color/icon coding */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          borderWidth: 1.5,
          borderColor: color,
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      <View
        style={{
          width: badgeSize,
          height: badgeSize,
          borderRadius: badgeSize / 2,
          backgroundColor: `${color}26`,
          borderWidth: 1.5,
          borderColor: color,
          justifyContent: 'center',
          alignItems: 'center',
          shadowColor: color,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.9,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        {pickup.type === 'BOMB_CONTROL'
          ? <RemoteIcon size={cellSize * 0.56} />
          : <Text style={{ fontSize: cellSize * 0.4 }}>{PICKUP_ICONS[pickup.type]}</Text>}
      </View>
    </Animated.View>
  );
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
  arenaWrapper: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  tile: {
    position: 'absolute',
  },
  tileInner: {
    position: 'absolute',
    top: 3, left: 3, right: 3, bottom: 3,
    borderRadius: 2,
  },
  entity: {
    position: 'absolute',
    zIndex: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200,
  },
  countdownText: {
    fontSize: 80,
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 12,
  },
  notifContainer: {
    position: 'absolute',
    top: '20%',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 300,
  },
  notifText: {
    fontSize: 22,
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
});
