// Sound in the Android app. The browser uses player.ts; both offer the same functions.
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { SoundId, SOUNDS } from './sounds';

// Several players for each sound, so quick repeats do not cut each other off.
const COPIES: Partial<Record<SoundId, number>> = { boom: 4, place: 3, click: 2, pickup: 2 };
const players: Partial<Record<SoundId, { list: AudioPlayer[]; next: number }>> = {};
let volume = 1;

export function prepareSounds() {
  if (players.click) return;
  // The player's own music keeps playing next to the game.
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
  for (const id of Object.keys(SOUNDS) as SoundId[]) {
    players[id] = { list: Array.from({ length: COPIES[id] ?? 1 }, () => createAudioPlayer(SOUNDS[id])), next: 0 };
  }
}

export function setVolume(next: number) {
  volume = next;
}

export function playSound(id: SoundId, loudness = 1, delayMs = 0) {
  const start = () => {
    const pool = players[id];
    if (!pool || volume === 0) return;
    const player = pool.list[pool.next];
    pool.next = (pool.next + 1) % pool.list.length;
    player.volume = volume * loudness;
    player.seekTo(0).then(() => player.play()).catch(() => {});
  };
  if (delayMs > 0) setTimeout(start, delayMs);
  else start();
}
