import { CONFIG } from '../game/config';

export const HUD_HEIGHT = 112;
export const CONTROLS_HEIGHT = 150; // the joystick or bomb button with a little air
const MIN_HUD_WIDTH = 340;

/** Biggest board that still leaves the top bar and the controls on screen, on any screen shape. */
export function boardLayout(windowWidth: number, windowHeight: number, topInset: number) {
  const freeHeight = windowHeight - topInset - HUD_HEIGHT - CONTROLS_HEIGHT;
  const cellSize = Math.max(16, Math.floor(Math.min(windowWidth / CONFIG.GRID_WIDTH, freeHeight / CONFIG.GRID_HEIGHT)));
  const width = cellSize * CONFIG.GRID_WIDTH;
  return {
    cellSize,
    width,
    height: cellSize * CONFIG.GRID_HEIGHT,
    hudWidth: Math.min(windowWidth, Math.max(width, MIN_HUD_WIDTH)),
  };
}
