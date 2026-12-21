import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, SafeAreaView } from 'react-native';
import { GameCanvas } from './src/components/GameCanvas';
import { Controls } from './src/components/Controls';

export default function App() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.gameArea}>
        <GameCanvas />
      </View>
      <View style={styles.controlsArea}>
        <Controls />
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
