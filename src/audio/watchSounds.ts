import { gameState } from '../game/engine/GameState';
import type { SoundId } from './sounds';

export interface Heard { id: SoundId; loudness?: number; delayMs?: number }

/** Bombs that go off almost together make one bang. */
const ONE_BANG_MS = 90;

/** Compares the game with the frame before and says what should be heard now. */
export function createSoundWatcher() {
  let bombs = new Set<string>();
  let burning = new Set<string>();
  let bangAt = -Infinity;
  let countdown = 0;
  let status = '';
  let lastPickup: string | null = null;
  const energy = () => gameState.player.health + (gameState.player.lives - 1) * gameState.player.maxHealth;
  const enemyEnergy = () => gameState.enemies.reduce((sum, e) => sum + e.health, 0);
  let mine = energy();
  let theirs = enemyEnergy();

  return (now: number): Heard[] => {
    const heard: Heard[] = [];

    if (gameState.status === 'COUNTDOWN' && gameState.countdown !== countdown) heard.push({ id: 'tick' });
    if (gameState.status === 'PLAYING' && status === 'COUNTDOWN') heard.push({ id: 'go' });
    countdown = gameState.countdown;

    const placed = gameState.bombs.filter(b => !bombs.has(b.id));
    if (placed.length > 0) heard.push({ id: 'place', loudness: placed.some(b => b.owner === 'player') ? 1 : 0.45 });
    bombs = new Set(gameState.bombs.map(b => b.id));

    const fresh = gameState.explosions.some(e => !burning.has(e.id));
    if (fresh && now - bangAt > ONE_BANG_MS) {
      heard.push({ id: 'boom' });
      bangAt = now;
    }
    burning = new Set(gameState.explosions.map(e => e.id));

    if (gameState.lastPickup && gameState.lastPickup.id !== lastPickup) {
      lastPickup = gameState.lastPickup.id;
      heard.push({ id: 'pickup' });
    }

    if (energy() < mine) heard.push({ id: 'hit' });
    if (enemyEnergy() < theirs) heard.push({ id: 'strike' });
    mine = energy();
    theirs = enemyEnergy();

    // After the last bang has faded a little.
    if (gameState.status !== status) {
      if (gameState.status === 'VICTORY') heard.push({ id: 'win', delayMs: 550 });
      if (gameState.status === 'GAME_OVER') heard.push({ id: 'lose', delayMs: 550 });
    }
    status = gameState.status;
    return heard;
  };
}
