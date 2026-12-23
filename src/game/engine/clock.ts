// Game time: like Date.now(), but it stands still while the match is paused, so a pause
// can never use up the moment of safety after a hit or the enemy's bomb cooldown.
let pausedAt: number | null = null;
let pausedTotal = 0;

export const gameNow = () => (pausedAt ?? Date.now()) - pausedTotal;
export const isPaused = () => pausedAt !== null;

export function pauseClock() {
  if (pausedAt === null) pausedAt = Date.now();
}

export function resumeClock() {
  if (pausedAt === null) return;
  pausedTotal += Date.now() - pausedAt;
  pausedAt = null;
}
