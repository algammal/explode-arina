import { BlastCause } from '../types';

/** One plain sentence on how the game was lost. */
export function lossReason(cause: BlastCause | null): string {
  if (!cause) return 'You ran out of hearts.';
  if (cause.owner === 'player') {
    return cause.setOffBy === 'enemy'
      ? "The enemy's blast set off your bomb next to you."
      : 'You were caught in your own bomb.';
  }
  return cause.setOffBy === 'player'
    ? "Your blast set off the enemy's bomb next to you."
    : "The enemy's bomb caught you.";
}

/** One plain sentence on how the game was won. */
export function winReason(cause: BlastCause | null): string {
  return cause?.owner === 'enemy' ? 'The enemy was caught in its own bomb.' : 'Your bomb took out the enemy.';
}
