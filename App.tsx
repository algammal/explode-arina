import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, SafeAreaView } from 'react-native';
import { GameCanvas } from './src/components/GameCanvas';
import { SpritePreloader } from './src/components/SpritePreloader';
import { Controls } from './src/components/Controls';
import { HomeScreen, LastMatchResult } from './src/screens/HomeScreen';
import { createMatchProgress, advanceMatch, MatchProgress } from './src/game/engine/MatchProgress';
import { loadProgress, saveProgress } from './src/game/engine/Progress';
import { gameState } from './src/game/engine/GameState';
import { loadStats, recordMatchResult, LifetimeStats } from './src/game/engine/Stats';

type AppScreen = 'HOME' | 'GAME';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('HOME');
  // Bumping roundKey remounts GameCanvas, which rebuilds gameState from scratch —
  // including a freshly randomized arena — for every new round.
  const [roundKey, setRoundKey] = useState(0);
  const [hasBombControl, setHasBombControl] = useState(false);
  const [matchProgress, setMatchProgress] = useState<MatchProgress>(createMatchProgress());
  const [stats, setStats] = useState<LifetimeStats>({ matchesWon: 0, matchesLost: 0 });
  const [lastResult, setLastResult] = useState<LastMatchResult | null>(null);

  const [spritesReady, setSpritesReady] = useState(false);
  const handleSpritesReady = useCallback(() => setSpritesReady(true), []);

  useEffect(() => {
    loadStats().then(setStats);
    loadProgress().then(saved => { if (saved) gameState.progression = saved; });
  }, []);

  const handleStart = useCallback(() => {
    setMatchProgress(createMatchProgress());
    setHasBombControl(false);
    setLastResult(null);
    setRoundKey(k => k + 1);
    setScreen('GAME');
  }, []);

  const handleRoundEnd = useCallback((result: 'VICTORY' | 'GAME_OVER') => {
    const { progress, matchWinner } = advanceMatch(matchProgress, result === 'VICTORY' ? 'PLAYER' : 'ENEMY');
    setMatchProgress(progress);
    setHasBombControl(false);
    saveProgress(gameState.progression);

    if (matchWinner) {
      const won = matchWinner === 'PLAYER';
      recordMatchResult(won).then(setStats);
      setLastResult({ won, leg: progress.leg, legScore: progress.legScore });
      setScreen('HOME');
    } else {
      setRoundKey(k => k + 1); // next round, same match
    }
  }, [matchProgress]);

  return (
    <SafeAreaView style={styles.container}>
      <SpritePreloader onReady={handleSpritesReady} />
      {screen === 'HOME' ? (
        <HomeScreen stats={stats} lastResult={lastResult} ready={spritesReady} onStart={handleStart} />
      ) : (
        <>
          <View style={styles.gameArea}>
            <GameCanvas
              key={roundKey}
              characterId="shadow-ninja"
              arenaId="ancient-temple"
              matchProgress={matchProgress}
              onRoundEnd={handleRoundEnd}
              onHasBombControlChange={setHasBombControl}
            />
          </View>
          <View style={styles.controlsArea}>
            <Controls hasBombControl={hasBombControl} />
          </View>
        </>
      )}
      <StatusBar style="auto" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e', // Dark theme background
    justifyContent: 'center',
  },
  gameArea: {
    alignItems: 'center',
    marginTop: 20,
  },
  controlsArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  }
});
