import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  AppState, BackHandler, Platform, SafeAreaView, StatusBar as NativeStatusBar, StyleSheet, useWindowDimensions, View,
} from 'react-native';
import { GameCanvas } from './src/components/GameCanvas';
import { SpritePreloader } from './src/components/SpritePreloader';
import { boardLayout, HUD_HEIGHT } from './src/components/boardLayout';
import { GameResult, PauseOverlay, ResultOverlay } from './src/components/Overlays';
import { Controls } from './src/components/Controls';
import { isComputer } from './src/components/isComputer';
import { useGamepad } from './src/components/useGamepad';
import { useSafeInsets } from './src/components/useSafeInsets';
import { noBrowserGestures } from './src/components/touch';
import { useKeyboard } from './src/components/useKeyboard';
import { HomeScreen, LastMatchResult } from './src/screens/HomeScreen';
import { createMatchProgress, advanceMatch, MatchProgress } from './src/game/engine/MatchProgress';
import { loadProgress, saveProgress } from './src/game/engine/Progress';
import { gameState } from './src/game/engine/GameState';
import { pauseClock, resumeClock } from './src/game/engine/clock';
import { clearActionRequests } from './src/game/engine/Input';
import { lossReason, winReason } from './src/game/engine/resultText';
import { DEFAULT_SETTINGS, loadSettings, saveSettings, Settings, VOLUMES } from './src/game/engine/Settings';
import { playSound, prepareSounds, setVolume } from './src/audio/player';
import { plainDress } from './src/game/assets/characterSprites';
import { PLAYABLE } from './src/game/config/characters';
import { xpParts } from './src/game/engine/xpParts';
import { HelpPanel } from './src/components/HelpPanel';
import { ProgressPanel } from './src/components/ProgressPanel';
import { allowed, lockedUntil, UNLOCKS } from './src/game/config/unlocks';
import { CHALLENGES, challengeXp, TROPHIES } from './src/game/config/goals';
import { awardTrophies, Career, currentChallenge, leaveMatch, loadCareer, recordGame, saveCareer } from './src/game/engine/Career';
import { awardXP } from './src/game/engine/GameLoop';
import { easeFor } from './src/game/config';
import { SettingsPanel, SettingsTab } from './src/components/SettingsPanel';
import { loadStats, recordMatchResult, LifetimeStats } from './src/game/engine/Stats';

type AppScreen = 'HOME' | 'GAME';

// Android draws the app under its status bar; keep the top bar below it.
const TOP_INSET = Platform.OS === 'android' ? (NativeStatusBar.currentHeight ?? 24) : 8;

/** Leaving during the very first countdown costs nothing. */
const matchBegun = (progress: MatchProgress) => progress.roundNumber > 1 || gameState.tally.ms > 0;

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('HOME');
  // Bumping roundKey remounts GameCanvas, which rebuilds gameState from scratch —
  // including a freshly randomized arena — for every new round.
  const [roundKey, setRoundKey] = useState(0);
  const [hasBombControl, setHasBombControl] = useState(false);
  const [matchProgress, setMatchProgress] = useState<MatchProgress>(createMatchProgress());
  const [stats, setStats] = useState<LifetimeStats>({ matchesWon: 0, matchesLost: 0 });
  const [lastResult, setLastResult] = useState<LastMatchResult | null>(null);

  const [progression, setProgression] = useState(gameState.progression);
  const [paused, setPaused] = useState(false);
  // Shown after every game. `after` is where the match stands once the player continues.
  const [ended, setEnded] = useState<{ result: GameResult; after: MatchProgress } | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null); // null until read
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null); // null = closed
  const [progressOpen, setProgressOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const panelOpen = settingsTab !== null || progressOpen || helpOpen;
  const [career, setCareer] = useState<Career | null>(null); // null until read
  // The end of a game is reported by a timer that was started long before, so it reads this.
  const latestCareer = useRef<Career | null>(null);
  latestCareer.current = career;
  const matchHits = useRef(0);
  const { width, height } = useWindowDimensions();
  const insets = useSafeInsets();
  const layout = boardLayout(width - insets.left - insets.right, height - insets.top - insets.bottom, TOP_INSET, isComputer);

  const [spritesReady, setSpritesReady] = useState(false);
  const rank = useMemo(() => ({ level: progression.level, veteran: career?.veteran ?? false }), [progression.level, career?.veteran]);
  // What was saved, minus anything this player has not unlocked.
  const mine = useMemo(() => (settings && career ? allowed(settings, DEFAULT_SETTINGS, rank) : null), [settings, career !== null, rank]);
  const { look, bomb, name, dress, sound } = mine ?? DEFAULT_SETTINGS;
  // The enemy is the witch, or the ninja for a player who is the witch, in its own colours.
  const enemyDress = useMemo(() => plainDress(dress.character === 'witch' ? 'ninja' : 'witch'), [dress.character]);
  const dresses = useMemo(() => [dress, enemyDress], [dress, enemyDress]);

  useEffect(() => {
    prepareSounds();
    loadSettings().then(setSettings);
    (async () => {
      const [before, saved] = await Promise.all([loadStats(), loadProgress()]);
      setStats(before);
      if (saved) {
        gameState.progression = saved;
        setProgression(saved);
      }
      const played = saved || before.matchesWon + before.matchesLost > 0;
      const loaded = await loadCareer(played ? { level: saved?.level ?? 1, matchesWon: before.matchesWon } : undefined);
      // What was won long ago counts, quietly.
      setCareer(awardTrophies(loaded, saved?.level ?? 1).career);
    })();
  }, []);

  const handleStart = useCallback(() => {
    playSound('click');
    matchHits.current = 0;
    setMatchProgress(createMatchProgress());
    setHasBombControl(false);
    setEnded(null);
    setLastResult(null);
    setRoundKey(k => k + 1);
    setScreen('GAME');
  }, []);

  const changeSettings = useCallback((next: Settings) => {
    setVolume(next.sound ? VOLUMES[next.volume] : 0); // at once, so the tap that turns it on is heard
    setSettings(next);
    saveSettings(next);
  }, []);
  useEffect(() => { if (settings) setVolume(settings.sound ? VOLUMES[settings.volume] : 0); }, [settings]);
  const toggleSound = useCallback(() => {
    if (!settings) return;
    changeSettings({ ...settings, sound: !settings.sound });
    playSound('click');
  }, [settings, changeSettings]);
  const closePanel = useCallback(() => { setSettingsTab(null); setProgressOpen(false); setHelpOpen(false); }, []);

  const pause = useCallback(() => {
    // Nothing to pause once the game is decided.
    if (gameState.status !== 'PLAYING' && gameState.status !== 'COUNTDOWN') return;
    pauseClock();
    setPaused(true);
  }, []);

  const resume = useCallback(() => {
    clearActionRequests();
    resumeClock();
    setPaused(false);
  }, []);

  const exitMatch = useCallback(() => {
    resume();
    if (matchBegun(matchProgress)) {
      recordMatchResult(false).then(setStats);
      setLastResult({ won: false, left: true, leg: matchProgress.leg, legScore: matchProgress.legScore });
      const now = leaveMatch(latestCareer.current!);
      setCareer(now);
      saveCareer(now);
    }
    saveProgress(gameState.progression);
    setProgression({ ...gameState.progression });
    setScreen('HOME');
  }, [resume, matchProgress]);

  // Pause by itself when the player leaves the app or the browser tab, and on Android's back button.
  useEffect(() => {
    if (screen !== 'GAME') return;
    const app = AppState.addEventListener('change', state => { if (state !== 'active') pause(); });
    const back = BackHandler.addEventListener('hardwareBackPress', () => { pause(); return true; });
    return () => { app.remove(); back.remove(); };
  }, [screen, pause]);

  // Android's back button closes an open panel instead of the app.
  useEffect(() => {
    if (!panelOpen) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { closePanel(); return true; });
    return () => back.remove();
  }, [panelOpen, closePanel]);

  // Browser: Back opens the pause screen instead of leaving the site, and so does
  // switching to another window.
  useEffect(() => {
    if (screen !== 'GAME' || Platform.OS !== 'web') return;
    const w = globalThis as any;
    const onBack = () => { pause(); w.history.pushState({ match: true }, ''); };
    w.history.pushState({ match: true }, '');
    w.addEventListener('popstate', onBack);
    w.addEventListener('blur', pause);
    return () => {
      w.removeEventListener('popstate', onBack);
      w.removeEventListener('blur', pause);
      if (w.history.state?.match) w.history.back(); // drop our extra entry
    };
  }, [screen, pause]);

  const handleRoundEnd = useCallback((outcome: 'VICTORY' | 'GAME_OVER') => {
    const won = outcome === 'VICTORY';
    const { progress: after, matchWinner } = advanceMatch(matchProgress, won ? 'PLAYER' : 'ENEMY');
    const matchWon = matchWinner ? matchWinner === 'PLAYER' : null;

    const { tally, player, endCause, arenaId } = gameState;
    matchHits.current += tally.hits;
    const recorded = recordGame(latestCareer.current!, {
      won, matchWon, round: after.leg, matchHits: matchHits.current,
      byOwnBomb: endCause?.owner === 'player', crates: tally.crates, pickups: tally.pickups, bombs: tally.bombs, hits: tally.hits,
      seconds: tally.ms / 1000, heartsLeft: player.health, character: dress.character, arena: arenaId,
    }, gameState.progression.level);
    if (recorded.challenge) awardXP(challengeXp(recorded.challenge));
    gameState.progression.pendingLevelUp = false; // the result card says it
    const { level } = gameState.progression;
    const { career: awarded, trophies } = awardTrophies(recorded.career, level);
    const { seenLevel, veteran } = awarded;
    const unlocks = UNLOCKS.filter(u => u.level > seenLevel && u.level <= level && !(veteran && u.kind === 'character'));
    const now = { ...awarded, seenLevel: Math.max(level, seenLevel) };
    setCareer(now);
    saveCareer(now);
    saveProgress(gameState.progression);
    setProgression({ ...gameState.progression });

    if (matchWon !== null) {
      recordMatchResult(matchWon).then(setStats);
      setLastResult({ won: matchWon, leg: after.leg, legScore: after.legScore });
    }
    const { playerWins, enemyWins } = matchProgress.legScore;
    setEnded({
      after,
      result: {
        won,
        matchWon,
        xpEarned: gameState.progression.xpEarnedThisMatch,
        xpFrom: xpParts(gameState.progression.xpEarnedThisMatch, tally, won, recorded.challenge ? challengeXp(recorded.challenge) : 0),
        challenge: recorded.challenge ? { text: CHALLENGES[recorded.challenge - 1].text, xp: challengeXp(recorded.challenge) } : null,
        level: level > seenLevel ? level : null,
        unlocks,
        trophies: TROPHIES.filter(t => trophies.includes(t.id)),
        reason: won ? winReason(gameState.endCause) : lossReason(gameState.endCause),
        score: `${name || 'You'} ${playerWins + (won ? 1 : 0)} – ${enemyWins + (won ? 0 : 1)} Enemy`,
        next: matchWon !== null ? 'Back to the home screen'
          : after.leg === 3 ? 'Next: sudden death, one game decides it'
          : `Next: Round ${after.leg} · Game ${after.legScore.playerWins + after.legScore.enemyWins + 1}`,
      },
    });
  }, [matchProgress, name, dress.character]);

  const handleContinue = useCallback(() => {
    if (!ended) return;
    setEnded(null);
    setHasBombControl(false);
    if (ended.result.matchWon !== null) {
      setScreen('HOME');
    } else {
      setMatchProgress(ended.after);
      setRoundKey(k => k + 1); // next game, same match
    }
  }, [ended]);

  useKeyboard({
    playing: screen === 'GAME' && !paused && !ended,
    blockSpace: screen === 'GAME',
    onPauseKey: panelOpen ? closePanel : screen !== 'GAME' || ended ? undefined : paused ? resume : pause,
    onMuteKey: toggleSound,
    onEnter: screen === 'HOME' && spritesReady && !panelOpen ? handleStart : undefined,
  });

  const startFromHome = screen === 'HOME' && spritesReady && !panelOpen ? handleStart : undefined;
  useGamepad({
    playing: screen === 'GAME' && !paused && !ended,
    onConfirm: startFromHome,
    onStart: screen === 'HOME' ? startFromHome : ended ? handleContinue : paused ? resume : pause,
  });

  const number = career && currentChallenge(career, progression.level);
  const challenge = number ? CHALLENGES[number - 1].text : null;
  const next = UNLOCKS.find(u => lockedUntil(u.kind, u.id, rank) !== null);

  return (
    <SafeAreaView style={[styles.container, screen === 'GAME' && noBrowserGestures]}>
      {mine && <SpritePreloader dresses={dresses} look={look} bomb={bomb} onReady={setSpritesReady} />}
      {screen === 'HOME' ? (
        <>
          <HomeScreen
            stats={stats} lastResult={lastResult} progression={progression} ready={spritesReady}
            onStart={handleStart} onSettings={() => { playSound('click'); setSettingsTab('Arena'); }}
            onCharacter={() => { playSound('click'); setSettingsTab('Character'); }}
            sound={sound} onToggleSound={toggleSound}
            dress={dress} name={name} topInset={TOP_INSET}
            goal={challenge ? `🎯 ${challenge}` : next ? `Level ${next.level}: ${next.name}` : 'Everything unlocked'}
            onHelp={() => { playSound('click'); setHelpOpen(true); }}
            onProgress={() => { playSound('click'); if (career) setProgressOpen(true); }}
          />
          {progressOpen && career && <ProgressPanel career={career} progression={progression} onClose={closePanel} />}
          {helpOpen && <HelpPanel onClose={closePanel} />}
          {settingsTab && mine && <SettingsPanel settings={mine} rank={rank} firstTab={settingsTab} onChange={changeSettings} onClose={closePanel} />}
        </>
      ) : (
        <>
          <View style={[styles.gameArea, (layout.sideways || layout.desktop) && { width: layout.width, alignSelf: 'center' }]}>
            <GameCanvas
              key={roundKey}
              characterId={PLAYABLE[dress.character]}
              look={look}
              bomb={bomb}
              challenge={number ? CHALLENGES[number - 1] : null}
              hitsBefore={matchHits.current}
              ease={easeFor(career?.gamesWon ?? 0)}
              playerDress={dress}
              enemyDress={enemyDress}
              matchProgress={matchProgress}
              layout={layout}
              onPause={pause}
              onRoundEnd={handleRoundEnd}
              onHasBombControlChange={setHasBombControl}
            />
          </View>
          <View pointerEvents="box-none" style={
            layout.desktop ? [styles.controlsRight, { left: (width + layout.width) / 2 }]
              : layout.sideways ? [styles.controlsBeside, { left: insets.left, right: insets.right, bottom: 8 + insets.bottom }] : styles.controlsArea
          }>
            <Controls hasBombControl={hasBombControl} free={height - insets.top - insets.bottom - TOP_INSET - HUD_HEIGHT - layout.height} sideways={layout.sideways} desktop={layout.desktop} topInset={TOP_INSET} insets={insets} active={!paused && !ended} />
          </View>
          {paused && <PauseOverlay costly={matchBegun(matchProgress)} onResume={resume} onExit={exitMatch} sound={sound} onToggleSound={toggleSound} />}
          {ended && <ResultOverlay result={ended.result} progression={progression} onContinue={handleContinue} />}
        </>
      )}
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    flex: 1,
    backgroundColor: '#1a1a2e', // Dark theme background
    justifyContent: 'center',
  },
  gameArea: {
    alignItems: 'center',
    marginTop: TOP_INSET,
  },
  controlsBeside: { position: 'absolute' },
  controlsRight: { position: 'absolute', right: 0, top: TOP_INSET, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  controlsArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
