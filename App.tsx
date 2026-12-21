import React, { useCallback, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, SafeAreaView } from 'react-native';
import { GameCanvas } from './src/components/GameCanvas';
import { Controls } from './src/components/Controls';
import { SpritePreloader } from './src/components/SpritePreloader';

export default function App() {
  // Bumping matchKey remounts GameCanvas, which rebuilds gameState from scratch —
  // including a freshly randomized arena — for every new match.
  const [matchKey, setMatchKey] = useState(0);
  const [hasBombControl, setHasBombControl] = useState(false);

  const handleMatchEnd = useCallback(() => {
    setHasBombControl(false);
    setMatchKey(k => k + 1);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <SpritePreloader />
      <View style={styles.gameArea}>
        <GameCanvas
          key={matchKey}
          characterId="shadow-ninja"
          arenaId="ancient-temple"
          onMatchEnd={handleMatchEnd}
          onHasBombControlChange={setHasBombControl}
        />
      </View>
      <View style={styles.controlsArea}>
        <Controls hasBombControl={hasBombControl} />
      </View>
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
