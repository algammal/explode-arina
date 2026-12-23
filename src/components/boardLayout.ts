import { CONFIG } from '../game/config';

export const HUD_HEIGHT = 112;
export const SIDEWAYS_HUD_HEIGHT = 178;
export const CONTROLS_HEIGHT = 150; // the joystick or bomb button with a little air
const MIN_HUD_WIDTH = 340;
const MIN_SIDE_WIDTH = 180;

export interface BoardLayout {
  cellSize: number;
  width: number;
  height: number;
  hudWidth: number;
  /** A phone held sideways: top bar and joystick left of the board, buttons right of it. */
  sideways: boolean;
}

/** Biggest board that still leaves the top bar and the controls on screen, on any screen shape. */
export function boardLayout(windowWidth: number, windowHeight: number, topInset: number): BoardLayout {
  const sideways = windowWidth > windowHeight && windowHeight < 500;
  const freeHeight = windowHeight - topInset - (sideways ? 4 : HUD_HEIGHT + CONTROLS_HEIGHT);
  const freeWidth = sideways ? windowWidth - 2 * MIN_SIDE_WIDTH : windowWidth;
  const cellSize = Math.max(12, Math.floor(Math.min(freeWidth / CONFIG.GRID_WIDTH, freeHeight / CONFIG.GRID_HEIGHT)));
  const width = cellSize * CONFIG.GRID_WIDTH;
  return {
    cellSize,
    width,
    height: cellSize * CONFIG.GRID_HEIGHT,
    hudWidth: sideways
      ? Math.min(300, Math.floor((windowWidth - width) / 2) - 8)
      : Math.min(windowWidth, Math.max(width, MIN_HUD_WIDTH)),
    sideways,
  };
}
