import { Direction } from '../types';
import { gameNow } from './clock';

/** How long a quick swipe or key tap is remembered while the character finishes its step. */
export const SWIPE_MEMORY_MS = 250;


export const inputState = {
  currentDirection: null as Direction | null,
  /** Second choice when currentDirection is blocked: a diagonal thumb or a second held key. */
  fallbackDirection: null as Direction | null,
  /** The newest push, kept for a moment even if it was already let go. */
  remembered: null as { dir: Direction; at: number } | null,
  wantsToPlaceBomb: false,
  wantsToDetonate: false,  // bomb-control power-up
};

/** `isNewPush` is false when an older key takes over again, so it cannot erase a fresh swipe. */
export function setInputDirection(dir: Direction | null, fallback: Direction | null = null, isNewPush = true) {
  inputState.currentDirection = dir;
  inputState.fallbackDirection = fallback;
  if (dir && isNewPush) inputState.remembered = { dir, at: gameNow() };
}

/**
 * Where to step next, asked each time the character stands on a tile: the newest push if
 * the way is open, else the held direction, else the second choice. When all are blocked
 * it returns the direction to look at.
 */
export function nextDirection(isOpen: (dir: Direction) => boolean): Direction | null {
  const { currentDirection, fallbackDirection, remembered } = inputState;
  const recent = remembered && gameNow() - remembered.at <= SWIPE_MEMORY_MS ? remembered.dir : null;
  const wishes = [recent, currentDirection, currentDirection && fallbackDirection];
  const open = wishes.find(dir => dir && isOpen(dir)) ?? null;
  if (open && open === recent) inputState.remembered = null; // one swipe, one step
  return open ?? recent ?? currentDirection;
}

export function requestBombPlacement() {
  inputState.wantsToPlaceBomb = true;
}

/** Forget taps and swipes made while no round is running. */
export function clearActionRequests() {
  inputState.wantsToPlaceBomb = false;
  inputState.wantsToDetonate = false;
  inputState.remembered = null;
}

export function requestDetonate() {
  inputState.wantsToDetonate = true;
}
