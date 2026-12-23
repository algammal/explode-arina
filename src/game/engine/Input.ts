import { Direction } from '../types';

export const inputState = {
  currentDirection: null as Direction | null,
  wantsToPlaceBomb: false,
  wantsToDetonate: false,  // bomb-control power-up
};

export function setInputDirection(dir: Direction | null) {
  inputState.currentDirection = dir;
}

export function requestBombPlacement() {
  inputState.wantsToPlaceBomb = true;
}

/** Forget bomb/detonate taps made while no round is running. */
export function clearActionRequests() {
  inputState.wantsToPlaceBomb = false;
  inputState.wantsToDetonate = false;
}

export function requestDetonate() {
  inputState.wantsToDetonate = true;
}
