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

export function requestDetonate() {
  inputState.wantsToDetonate = true;
}
