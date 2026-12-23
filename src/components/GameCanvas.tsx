import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, Animated, Image } from 'react-native';
import { CONFIG } from '../game/config';
import { CellType, Bomb, Explosion, Pickup, PickupType } from '../game/types';
import { gameState, resetGameState } from '../game/engine/GameState';
import { update } from '../game/engine/GameLoop';
import { ARENAS } from '../game/config/arenas';
import { CHARACTERS } from '../game/config/characters';
import { CharacterSprite } from './CharacterSprite';
import { HUD } from './HUD';
import { gameNow, isPaused } from '../game/engine/clock';
import { BoardLayout } from './boardLayout';
import { saveProgress } from '../game/engine/Progress';
import { LookId } from '../game/engine/Settings';
import { BOMBS, CRATE, FIRE, LOOKS, PICKUPS, SHADOW, WALL } from '../game/assets/boardArt';
import { MatchProgress } from '../game/engine/MatchProgress';
import { PICKUP_COLORS } from '../game/config/pickupStyle';

const PICKUP_LABEL: Record<PickupType, string> = {
  EXTRA_LIFE:   '+1 Life',
  BOMB_RANGE:   'Range +1',
  BOMB_CONTROL: 'Bomb RC!',
  SPEED:        'Speed Up!',
  EXTRA_BOMB:   '+1 Bomb',
};

// Characters render larger than their grid tile for a chunkier arcade look;
// collision/logic stays tile-based, only the visual box is scaled & centered.
const SPRITE_SCALE = 1.8;
// The feet in a sprite frame (159 of 192 px, see scripts/sprites.mjs) stand low on the tile.
const FEET_IN_FRAME = 159 / 192;
const FEET_IN_TILE = 0.9;

interface Props {
  characterId: string;
  arenaId: string;
  look: LookId;
  matchProgress: MatchProgress;
  layout: BoardLayout;
  onPause: () => void;
  onRoundEnd: (result: 'VICTORY' | 'GAME_OVER', xp: number) => void;
  onHasBombControlChange?: (hasBombControl: boolean) => void;
}

export const GameCanvas: React.FC<Props> = ({ characterId, arenaId, look, matchProgress, layout, onPause, onRoundEnd, onHasBombControlChange }) => {
  // Build the new game before the first draw, so the previous one never flashes up.
  useState(() => resetGameState(characterId, arenaId));

  const { cellSize, width: gridPixelWidth, height: gridPixelHeight, hudWidth } = layout;
  const hudBeside = layout.sideways || layout.desktop;
  const entitySize = cellSize * SPRITE_SCALE;
  const entityX = (cellSize - entitySize) / 2;
  const entityY = cellSize * FEET_IN_TILE - entitySize * FEET_IN_FRAME;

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
        <Image source={LOOKS[look].floor} fadeDuration={0} style={{ position: 'absolute', width: gridPixelWidth, height: gridPixelHeight }} />

        {/* Row by row, so each shadow falls on the floor but not on the next wall */}
        {gameState.arena.map((row, y) => row.map((cell, x) =>
          cell === CellType.EMPTY ? null : (
            <Tile key={`${x}-${y}`} source={cell === CellType.WALL ? WALL : CRATE} x={x} y={y} cellSize={cellSize} />
          )))}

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

        {/* Shadows under the feet */}
        {[gameState.player, ...gameState.enemies].map(({ id, position }) => (
          <Image
            key={id}
            source={SHADOW}
            fadeDuration={0}
            style={{
              position: 'absolute', zIndex: 9, width: cellSize * 0.8, height: cellSize * 0.8 / 3,
              left: (position.x + 0.1) * cellSize, top: (position.y + FEET_IN_TILE) * cellSize - cellSize * 0.4 / 3,
            }}
          />
        ))}

        {/* Player — kept rendered on death so the 'dead' sprite/skull shows instead of vanishing */}
        <View
          style={[
            styles.entity,
            {
              left: gameState.player.position.x * cellSize + entityX,
              top: gameState.player.position.y * cellSize + entityY,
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
                  left: enemy.position.x * cellSize + entityX,
                  top: enemy.position.y * cellSize + entityY,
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
            joins={fireJoins(exp)}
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
          {pickupNotif && <Text style={[styles.notifText, { color: arenaTheme.ambientGlow }]}>{pickupNotif}</Text>}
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

  const picture = timerFraction < 0.33 ? BOMBS.hot : timerFraction < 0.66 ? BOMBS.warm : BOMBS.calm;

  return (
    <Animated.View
      style={[
        styles.entity,
        {
          left: bomb.position.x * cellSize, top: bomb.position.y * cellSize, width: cellSize, height: cellSize,
          transform: [{ scale: pulseAnim }],
        },
      ]}
    >
      <Picture source={picture} size={cellSize} />
    </Animated.View>
  );
});

/** Which neighbouring tiles burn too: up 1, right 2, down 4, left 8. */
function fireJoins({ position: { x, y } }: Explosion): number {
  const burns = (bx: number, by: number) => gameState.explosions.some(e => e.position.x === bx && e.position.y === by);
  return (burns(x, y - 1) ? 1 : 0) + (burns(x + 1, y) ? 2 : 0) + (burns(x, y + 1) ? 4 : 0) + (burns(x - 1, y) ? 8 : 0);
}

const ExplosionView = React.memo(({ explosion, cellSize, joins }: {
  explosion: Explosion; cellSize: number; joins: number;
}) => {
  const opacityAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    // Clear to see for as long as it hurts, with a fade only at the very end.
    Animated.timing(opacityAnim, {
      toValue: 0.3, delay: CONFIG.EXPLOSION_DURATION * 0.65, duration: CONFIG.EXPLOSION_DURATION * 0.35, useNativeDriver: true,
    }).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const edge = cellSize / 48; // the picture reaches a little over the tile, so the parts join
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: explosion.position.x * cellSize - edge,
        top: explosion.position.y * cellSize - edge,
        opacity: opacityAnim,
        zIndex: 5, // below entities (zIndex 10) — a character standing in fire must stay visible
      }}
    >
      <Picture source={FIRE[joins]} size={cellSize + 2 * edge} />
    </Animated.View>
  );
});

const Picture = React.memo(({ source, size }: { source: number; size: number }) => (
  <Image source={source} fadeDuration={0} style={{ width: size, height: size }} />
));

/** A wall or crate. Its picture is 54 units wide for a 48-unit tile, to leave room for the shadow. */
const Tile = React.memo(({ source, x, y, cellSize }: { source: number; x: number; y: number; cellSize: number }) => (
  <Image
    source={source}
    fadeDuration={0}
    style={{ position: 'absolute', left: x * cellSize, top: y * cellSize, width: cellSize * 54 / 48, height: cellSize * 54 / 48 }}
  />
));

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
          left: pickup.position.x * cellSize, top: pickup.position.y * cellSize, width: cellSize, height: cellSize,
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
          borderRadius: badgeSize * 0.3,
          borderWidth: 2,
          borderColor: color,
          opacity: ringOpacity,
          transform: [{ scale: ringScale }],
        }}
      />
      <Picture source={PICKUPS[pickup.type]} size={cellSize} />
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
    letterSpacing: 1,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: 'rgba(30,22,48,0.88)', // readable on a light floor
  },
});
