import { CONFIG } from '../game/config';

export const HUD_HEIGHT = 76;
export const SIDEWAYS_HUD_HEIGHT = 178;
export const CONTROLS_HEIGHT = 124; // the joystick or bomb button with a little air
/** On a computer the joystick and buttons are bigger. */
export const COMPUTER_CONTROLS_HEIGHT = 186;
const COMPUTER_SIDE_WIDTH = 340;
const MIN_HUD_WIDTH = 340;
const MIN_SIDE_WIDTH = 200; // bomb and remote button side by side

export interface BoardLayout {
  cellSize: number;
  width: number;
  height: number;
  hudWidth: number;
  /** A phone or tablet held sideways: top bar and joystick left of the board, buttons right of it. */
  sideways: boolean;
  /** A computer: top bar left of the board, joystick and buttons together right of it. */
  desktop: boolean;
}

/** Biggest board that still leaves the top bar and the controls on screen, on any screen shape. */
export function boardLayout(windowWidth: number, windowHeight: number, topInset: number, computer = false): BoardLayout {
  const fit = (freeWidth: number, freeHeight: number) =>
    Math.max(12, Math.floor(Math.min(freeWidth / CONFIG.GRID_WIDTH, freeHeight / CONFIG.GRID_HEIGHT)));
  const controlsHeight = computer ? COMPUTER_CONTROLS_HEIGHT : CONTROLS_HEIGHT;
  const stacked = fit(windowWidth, windowHeight - topInset - HUD_HEIGHT - controlsHeight);
  const between = fit(windowWidth - 2 * MIN_SIDE_WIDTH, windowHeight - topInset - 4);
  // Tablets go sideways too when that makes the board bigger; computers only in a very low window.
  const sideways = windowWidth > windowHeight && (windowHeight < 500 || (!computer && between > stacked));
  const handheld = sideways ? between : stacked;
  const beside = fit(windowWidth - 2 * COMPUTER_SIDE_WIDTH, windowHeight - topInset - 8);
  // A narrow browser window keeps the phone layout, because the board would be smaller.
  const desktop = computer && beside >= handheld;
  const cellSize = desktop ? beside : handheld;
  const width = cellSize * CONFIG.GRID_WIDTH;
  return {
    cellSize,
    width,
    height: cellSize * CONFIG.GRID_HEIGHT,
    hudWidth: sideways || desktop
      ? Math.min(300, Math.floor((windowWidth - width) / 2) - 8)
      : Math.min(windowWidth, Math.max(width, MIN_HUD_WIDTH)),
    sideways: sideways && !desktop,
    desktop,
  };
}
