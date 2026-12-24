import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Text, Animated, Image } from 'react-native';
import { CONFIG, Ease } from '../game/config';
import { Challenge, countOf } from '../game/config/goals';
import { CellType, Bomb, Explosion, Pickup, SoloStage } from '../game/types';
import { gameState, resetGameState } from '../game/engine/GameState';
import { blastTiles } from '../game/engine/blast';
import { update } from '../game/engine/GameLoop';
import { ARENAS } from '../game/config/arenas';
import { Dress } from '../game/assets/characterSprites';
import { Actor } from './Actor';
import { BoardEffects } from './BoardEffects';
import { playSound } from '../audio/player';
import { createSoundWatcher } from '../audio/watchSounds';
import { createEffects, flashStrength } from './boardEvents';
import { blastOpacity, bombScale, floatAt, shake } from './motion';
import { useReduceMotion } from './useReduceMotion';
import { HUD } from './HUD';
import { inputState } from '../game/engine/Input';
import { isComputer } from './isComputer';
import { gameNow, isPaused } from '../game/engine/clock';
import { BoardLayout } from './boardLayout';
import { saveProgress } from '../game/engine/Progress';
import { BombSkin, LookId } from '../game/engine/Settings';
import { BombArt, BOMBS, FIRE, LOOKS, PICKUPS, SHADOW } from '../game/assets/boardArt';
import { Gear, goalHave, goalIcon, goalText, secondsLeft } from '../game/engine/Solo';
import { matchLine, MatchProgress } from '../game/engine/MatchProgress';
import { PICKUP_COLORS, PICKUP_INFO } from '../game/config/pickupStyle';

// The blast that decides a game is seen for a moment before the board goes dark.
const SHOW_ENDING_MS = 650;

/** The stage of a solo run to play on this board. */
export interface SoloGame { stage: SoloStage; number: number; of: number; gear: Gear | null }

interface Notice { text: string; about?: string; at: number }

interface Props {
  characterId: string;
  look: LookId;
  bomb: BombSkin;
  /** The challenge to do now, shown during the countdown. */
  challenge: Challenge | null;
  /** Hearts lost in the games of this match before this one. */
  hitsBefore: number;
  ease: Ease;
  solo?: SoloGame | null;
  playerDress: Dress;
  enemyDress: Dress;
  matchProgress: MatchProgress;
  layout: BoardLayout;
  onPause: () => void;
  onRoundEnd: (result: 'VICTORY' | 'GAME_OVER', xp: number) => void;
  onHasBombControlChange?: (hasBombControl: boolean) => void;
}

export const GameCanvas: React.FC<Props> = ({ characterId, look, bomb: bombSkin, challenge, hitsBefore, ease, solo = null, playerDress, enemyDress, matchProgress, layout, onPause, onRoundEnd, onHasBombControlChange }) => {
  const arenaId = LOOKS[look].arena;
  // Build the new game before the first draw, so the previous one never flashes up.
  useState(() => resetGameState(characterId, arenaId, ease, solo?.stage, solo?.gear));
  // Both change when the game ends, while this one is still on the screen.
  const [goal] = useState({ challenge, hitsBefore });
  const [stage] = useState(solo); // stays as it was while the result shows
  const [learning] = useState(ease > 0);
  const count = goal.challenge && countOf(goal.challenge, gameState.tally, goal.hitsBefore);

  const { cellSize, width: gridPixelWidth, height: gridPixelHeight, hudWidth } = layout;
  const hudBeside = layout.sideways || layout.desktop;
  const calm = useReduceMotion();
  const [effects] = useState(createEffects);
  const [listen] = useState(createSoundWatcher);
  const endedAt = useRef<number | null>(null);

  const [, setTick] = useState(0);
  const [status, setStatus] = useState(gameState.status);
  const [pickupNotif, setPickupNotif] = useState<Notice[]>([]);
  const [noticeLow, setNoticeLow] = useState(false);
  const earlyBombAt = useRef(-Infinity);
  const lastTimeRef = useRef(Date.now());
  const notifOpacity = useRef(new Animated.Value(0)).current;
  const savedXp = useRef({ level: gameState.progression.level, xp: gameState.progression.xp });
  const lastPickupId = useRef<string | null>(null);
  const matchEndFired = useRef(false);
  const prevHasBombControl = useRef(false); // some characters start with the remote, and its button must show too

  const notices = useRef<Notice[]>([]);
  const notify = (text: string, about?: string) => {
    // Two messages close together share the space instead of the second hiding the first.
    const at = Date.now();
    notices.current = [...notices.current.filter(n => at - n.at < 900), { text, about, at }].slice(-2);
    setPickupNotif(notices.current);
    setNoticeLow(gameState.player.position.y < CONFIG.GRID_HEIGHT / 2); // at the edge away from the player
    notifOpacity.stopAnimation();
    Animated.sequence([
      Animated.timing(notifOpacity, { toValue: 1, duration: 150, useNativeDriver: true }),
      Animated.delay(about ? 1700 : 1100),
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
      // The bomb button does nothing yet during 3-2-1, and says so.
      if (gameState.status === 'COUNTDOWN' && inputState.wantsToPlaceBomb) earlyBombAt.current = gameNow();
      update(dt);

      effects.watch(gameNow());
      for (const { id, loudness, delayMs } of listen(gameNow())) playSound(id, loudness, delayMs);

      // Pickup notification
      if (gameState.lastPickup && gameState.lastPickup.id !== lastPickupId.current) {
        lastPickupId.current = gameState.lastPickup.id;
        const { name, about } = PICKUP_INFO[gameState.lastPickup.type];
        notify(name, about);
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
        endedAt.current = gameNow();
        // Time for the last blast and fall to be seen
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

  const now = gameNow();
  const jolt = calm ? { x: 0, y: 0 } : shake(now - effects.times.blast);
  const flash = calm ? 0 : flashStrength(now - effects.times.flash);
  const showEnding = endedAt.current !== null && now - endedAt.current > SHOW_ENDING_MS;

  return (
    <View style={styles.wrapper}>
      <View style={hudBeside && { position: 'absolute', top: 0, left: -hudWidth - 8 }}>
      <HUD
        player={gameState.player}
        enemy={gameState.enemies[0]}
        progression={gameState.progression}
        matchProgress={matchProgress}
        solo={stage && {
          stage: `STAGE ${stage.number}/${stage.of}`, seconds: secondsLeft(stage.stage, gameState.tally.ms),
          goal: `${goalIcon(stage.stage)} ${Math.min(goalHave(stage.stage, gameState), stage.stage.need)}/${stage.stage.need}`,
          foeHearts: [gameState.enemies.reduce((n, e) => n + e.health, 0), gameState.enemies.reduce((n, e) => n + e.maxHealth, 0)],
        }}
        winner={status === 'VICTORY' ? 'PLAYER' : status === 'GAME_OVER' ? 'ENEMY' : null}
        themeColor={arenaTheme.ambientGlow}
        width={hudWidth}
        sideways={hudBeside}
        onPause={onPause}
      />
      </View>

      <View
        style={[
          styles.arenaWrapper,
          { width: gridPixelWidth, height: gridPixelHeight },
          { transform: [{ translateX: jolt.x * cellSize }, { translateY: jolt.y * cellSize }] },
        ]}
      >
        <Image source={LOOKS[look].floor} fadeDuration={0} style={{ position: 'absolute', width: gridPixelWidth, height: gridPixelHeight }} />

        {/* Row by row, so each shadow falls on the floor but not on the next wall */}
        {gameState.arena.map((row, y) => row.map((cell, x) =>
          cell === CellType.EMPTY ? null : (
            <Tile key={`${x}-${y}`} source={cell === CellType.WALL ? LOOKS[look].wall : LOOKS[look].crate} x={x} y={y} cellSize={cellSize} />
          )))}

        {/* Nearly every lost game of a beginner ends in a bomb of their own, so the first games show what will burn */}
        {learning && [...new Map(gameState.bombs.flatMap(blastTiles).map(t => [`${t.x}-${t.y}`, t])).entries()].map(([id, t]) => (
          <View
            key={`burns-${id}`} testID="will-burn" pointerEvents="none"
            style={{ position: 'absolute', zIndex: 4, left: t.x * cellSize + 1, top: t.y * cellSize + 1, width: cellSize - 2, height: cellSize - 2, borderRadius: cellSize * 0.16, backgroundColor: 'rgba(255,70,40,0.3)', borderWidth: 1.5, borderColor: 'rgba(255,70,40,0.65)' }}
          />
        ))}

        {/* Pickups */}
        {gameState.pickups.map(pickup => (
          <PickupView key={pickup.id} pickup={pickup} cellSize={cellSize} now={now} />
        ))}

        {/* Bombs */}
        {gameState.bombs.map(bomb => (
          <BombView
            key={bomb.id}
            bomb={bomb}
            art={BOMBS[bomb.owner === 'player' ? bombSkin : 'classic']}
            cellSize={cellSize}
            now={now}
            inFront={[gameState.player, ...gameState.enemies].some(a => !a.isDead && Math.abs(a.position.x - bomb.position.x) < 0.5 && Math.abs(a.position.y - bomb.position.y) < 0.5)}
          />
        ))}

        {/* Characters stay on the board when they die, so the fall can be seen */}
        <Actor actor={gameState.player} dress={playerDress} cellSize={cellSize} now={now} won={status === 'VICTORY'} />
        {gameState.enemies.map(enemy => (
          <Actor key={enemy.id} actor={enemy} dress={enemyDress} cellSize={cellSize} now={now} won={status === 'GAME_OVER' && !enemy.isDead} />
        ))}

        {/* Explosions */}
        {gameState.explosions.map(exp => (
          <ExplosionView
            key={exp.id}
            explosion={exp}
            cellSize={cellSize}
            joins={fireJoins(exp)}
            now={now}
          />
        ))}
        <BoardEffects effects={effects.running()} now={now} cellSize={cellSize} />
        {flash > 0 && <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 20, backgroundColor: '#fff6d8', opacity: 0.35 * flash }]} />}

        {/* Countdown overlay */}
        {status === 'COUNTDOWN' && (
          <View style={styles.overlay}>
            <Text style={[styles.countdownText, { color: arenaTheme.ambientGlow }]}>
              {gameState.countdown > 0 ? gameState.countdown : 'FIGHT!'}
            </Text>
            <Text style={styles.matchLine}>{stage ? `${goalIcon(stage.stage)} ${goalText(stage.stage)}` : matchLine(matchProgress)}</Text>
            {goal.challenge && <Text style={styles.challenge}>🎯 {goal.challenge.text}</Text>}
            <Text style={styles.hint}>
              {now - earlyBombAt.current < 1200 ? '💣 Bombs work after FIGHT!'
                : !learning ? ' '
                : isComputer ? 'Arrows or WASD to move  ·  Space for a bomb' : 'Left thumb slides to move  ·  tap BOMB'}
            </Text>
          </View>
        )}

        {/* The challenge, counted live, over the top wall where nothing happens */}
        {count && status !== 'COUNTDOWN' && !showEnding && (
          <View pointerEvents="none" style={styles.count} accessibilityLabel={`Challenge: ${goal.challenge!.text}, ${count.text}`}>
            <Text allowFontScaling={false} style={[styles.countText, cellSize < 27 && { fontSize: cellSize * 0.5, lineHeight: cellSize * 0.75 }, count.state === 'done' && { color: '#3ddc97' }, count.state === 'failed' && { color: '#ff7b8f' }]}>
              🎯 {count.icon} {count.text}{count.state === 'done' ? ' ✓' : count.state === 'failed' ? ' ✗' : ''}
            </Text>
          </View>
        )}

        {/* A new player must see at once who is who */}
        {(status === 'COUNTDOWN' || (status === 'PLAYING' && gameState.tally.ms < 1500)) && (
          <Marker label="YOU" color="#ffe14a" at={gameState.player.position} cellSize={cellSize} below />
        )}
        {status === 'COUNTDOWN' && gameState.enemies.map(e => <Marker key={e.id} label={stage?.stage.boss ? 'BOSS' : 'ENEMY'} color="#ff6b81" at={e.position} cellSize={cellSize} below={e.position.y < 2} />)}

        {/* Game-end overlay — brief feedback before the next game (or round result) loads */}
        {showEnding && (
          <View style={styles.overlay}>
            <Text style={[styles.countdownText, { color: status === 'VICTORY' ? '#10b981' : '#ff4444', fontSize: 40 }]}>
              {stage
                ? status === 'VICTORY' ? (stage.stage.boss ? 'BOSS DOWN!' : 'STAGE CLEAR!') : gameState.endCause ? 'KNOCKED OUT' : "TIME'S UP"
                : status === 'VICTORY' ? 'GAME WON!' : 'GAME LOST'}
            </Text>
          </View>
        )}

        {/* Level-up / pickup notification */}
        <Animated.View pointerEvents="none" style={[styles.notifContainer, noticeLow ? { bottom: 4 } : { top: 26 }, { opacity: notifOpacity }]}>
          {pickupNotif.length > 0 && (
            <View style={styles.notif}>
              {pickupNotif.map(n => (
                <React.Fragment key={`${n.at}-${n.text}`}>
                  <Text style={[styles.notifText, { color: arenaTheme.ambientGlow }]}>{n.text}</Text>
                  {n.about && <Text style={styles.notifAbout}>{n.about}</Text>}
                </React.Fragment>
              ))}
            </View>
          )}
        </Animated.View>
      </View>
    </View>
  );
};

// ─── Sub-components ───────────────────────────────────────────────────────────

/** A name with an arrow, above or below a character. */
const Marker: React.FC<{ label: string; color: string; at: { x: number; y: number }; cellSize: number; below?: boolean }> = ({ label, color, at, cellSize, below }) => (
  <View pointerEvents="none" style={[styles.marker, { width: cellSize * 3, left: (at.x - 1) * cellSize, top: (at.y + (below ? 1 : -1.75)) * cellSize }]}>
    {below && <Text allowFontScaling={false} style={[styles.markerArrow, { color }]}>{'▲\uFE0E'}</Text>}
    <Text allowFontScaling={false} style={[styles.markerText, { backgroundColor: color }]}>{label}</Text>
    {!below && <Text allowFontScaling={false} style={[styles.markerArrow, { color }]}>{'▼\uFE0E'}</Text>}
  </View>
);

const DROP_MS = 600;

/** `inFront`: somebody stands on it, and must not hide it. */
const BombView: React.FC<{ bomb: Bomb; art: BombArt; cellSize: number; now: number; inFront: boolean }> = ({ bomb, art, cellSize, now, inFront }) => {
  const placedAt = useRef(now).current;
  const left = bomb.timer / CONFIG.BOMB_TIMER;
  const lampOn = now % 500 < 250;
  const picture = bomb.controlled ? art.remote : left < 0.33 ? art.hot : left < 0.66 ? art.warm : art.calm;
  const drop = (now - placedAt) / DROP_MS;
  const ring = cellSize * (1 + 1.6 * drop);
  const spark = cellSize * (0.2 + 0.07 * Math.sin(now / 45));
  return (
    <>
    {/* The enemy's bombs stand on a pink disc, with a ring that spreads when they are laid */}
    {bomb.owner === 'enemy' && (
      <View
        testID="enemy-bomb" pointerEvents="none"
        style={{ position: 'absolute', zIndex: 6, left: bomb.position.x * cellSize, top: bomb.position.y * cellSize, width: cellSize, height: cellSize, borderRadius: cellSize / 2, backgroundColor: 'rgba(255,77,109,0.35)', borderWidth: 2, borderColor: '#ff4d6d' }}
      />
    )}
    {bomb.owner === 'enemy' && drop < 1 && (
      <View
        pointerEvents="none"
        style={{ position: 'absolute', zIndex: 12, left: (bomb.position.x + 0.5) * cellSize - ring / 2, top: (bomb.position.y + 0.5) * cellSize - ring / 2, width: ring, height: ring, borderRadius: ring / 2, borderWidth: 3, borderColor: '#ff4d6d', opacity: 1 - drop }}
      />
    )}
    <View
      style={{
        position: 'absolute', zIndex: inFront ? 12 : 8, width: cellSize, height: cellSize,
        left: bomb.position.x * cellSize, top: bomb.position.y * cellSize,
        transform: [{ scale: bombScale(now - placedAt, bomb.timer, CONFIG.BOMB_TIMER, bomb.controlled) }],
      }}
    >
      <Picture source={picture} size={cellSize} />
      {/* The burning end of the fuse, at 41,9 in the 48-unit drawing, or the lamp of a remote bomb, at 41,7 */}
      {!bomb.controlled ? (
        <View
          style={{
            position: 'absolute', width: spark, height: spark, borderRadius: spark / 2, backgroundColor: '#fff3a0', opacity: 0.85,
            left: cellSize * 41 / 48 - spark / 2, top: cellSize * 9 / 48 - spark / 2,
          }}
        />
      ) : lampOn && (
        <View style={{ position: 'absolute', width: cellSize / 5, height: cellSize / 5, borderRadius: cellSize / 10, backgroundColor: '#ff3b4e', left: cellSize * 41 / 48 - cellSize / 10, top: cellSize * 7 / 48 - cellSize / 10 }} />
      )}
    </View>
    </>
  );
};

/** Which neighbouring tiles burn too: up 1, right 2, down 4, left 8. */
function fireJoins({ position: { x, y } }: Explosion): number {
  const burns = (bx: number, by: number) => gameState.explosions.some(e => e.position.x === bx && e.position.y === by);
  return (burns(x, y - 1) ? 1 : 0) + (burns(x + 1, y) ? 2 : 0) + (burns(x, y + 1) ? 4 : 0) + (burns(x - 1, y) ? 8 : 0);
}

const ExplosionView: React.FC<{ explosion: Explosion; cellSize: number; joins: number; now: number }> = ({
  explosion, cellSize, joins, now,
}) => {
  const bornAt = useRef(now).current;
  const edge = cellSize / 48; // the picture reaches a little over the tile, so the parts join
  return (
    <View
      style={{
        position: 'absolute',
        left: explosion.position.x * cellSize - edge,
        top: explosion.position.y * cellSize - edge,
        opacity: blastOpacity(now - bornAt, CONFIG.EXPLOSION_DURATION),
        zIndex: 5, // below entities (zIndex 10) — a character standing in fire must stay visible
      }}
    >
      <Picture source={FIRE[joins]} size={cellSize + 2 * edge} />
    </View>
  );
};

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

const PickupView: React.FC<{ pickup: Pickup; cellSize: number; now: number }> = ({ pickup, cellSize, now }) => {
  const { x, y } = pickup.position;
  const height = floatAt(now, x * 1.3 + y * 0.7);
  const glow = cellSize * (1 + 0.1 * height);
  const shadow = cellSize * (0.56 - 0.08 * height);
  const color = PICKUP_COLORS[pickup.type];
  return (
    <View style={{ position: 'absolute', zIndex: 7, left: x * cellSize, top: y * cellSize, width: cellSize, height: cellSize }}>
      <View
        style={{
          position: 'absolute', left: (cellSize - glow) / 2, top: (cellSize - glow) / 2, width: glow, height: glow,
          borderRadius: glow * 0.34, backgroundColor: color, opacity: 0.3 + 0.14 * height,
        }}
      />
      <Image source={SHADOW} fadeDuration={0} style={{ position: 'absolute', left: (cellSize - shadow) / 2, top: cellSize * 0.84, width: shadow, height: shadow / 3 }} />
      <View style={{ transform: [{ translateY: -cellSize * 0.05 * (1 + height) }] }}>
        <Picture source={PICKUPS[pickup.type]} size={cellSize} />
      </View>
    </View>
  );
};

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
  challenge: { color: '#fff', fontSize: 16, fontWeight: '800', textAlign: 'center', paddingHorizontal: 20, lineHeight: 22 },
  matchLine: { color: '#ffe14a', fontSize: 16, fontWeight: '900', textAlign: 'center', paddingHorizontal: 16, lineHeight: 22 },
  hint: { color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '700', textAlign: 'center', paddingHorizontal: 16, lineHeight: 20, marginTop: 8 },
  count: { position: 'absolute', top: 2, left: 0, right: 0, alignItems: 'center', zIndex: 60 },
  countText: { color: '#fff', fontSize: 14, lineHeight: 20, fontWeight: '900', paddingHorizontal: 9, borderRadius: 10, overflow: 'hidden', backgroundColor: 'rgba(20,15,34,0.82)' },
  marker: { position: 'absolute', alignItems: 'center', zIndex: 210 },
  markerArrow: { fontSize: 14, lineHeight: 15 },
  markerText: { color: '#1d1a33', fontSize: 12, fontWeight: '900', letterSpacing: 0.5, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden' },
  notifContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 300,
  },
  notifText: {
    fontSize: 17,
    textAlign: 'center',
    fontWeight: '900',
    letterSpacing: 1,
  },
  notif: { alignItems: 'center', paddingHorizontal: 12, paddingVertical: 3, borderRadius: 12, backgroundColor: 'rgba(30,22,48,0.88)' }, // readable on a light floor
  notifAbout: { color: '#fff', fontSize: 13, fontWeight: '700', textAlign: 'center', lineHeight: 19 },
});
