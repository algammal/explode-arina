import { Direction } from '../game/types';
import { CENTERED, steer, Steering } from './joystick';

/** The parts of a browser Gamepad the game uses. */
export interface PadState { axes: readonly number[]; buttons: readonly { pressed: boolean }[] }

const ARROWS: [number, Direction][] = [[12, 'UP'], [13, 'DOWN'], [14, 'LEFT'], [15, 'RIGHT']];
// The stick counts as a thumb this many pixels from the centre, so it steers like the one on screen
// and a worn stick that rests slightly off the middle does nothing.
const FULL_PUSH = 40;

/** Arrow buttons first, then the left stick. */
export function steerPad({ axes: [x = 0, y = 0], buttons }: PadState, current: Steering): Steering {
  const pressed = ARROWS.filter(([button]) => buttons[button]?.pressed).map(([, dir]) => dir);
  if (pressed.length) {
    // Two arrows at once: the newer one leads and the older one helps when that way is blocked.
    const known = [current.dir, current.fallback];
    const dir = pressed.find(d => !known.includes(d)) ?? pressed.find(d => d === current.dir) ?? pressed[0];
    return { dir, fallback: pressed.find(d => d !== dir) ?? null };
  }
  return Math.hypot(x, y) < 0.2 ? CENTERED : steer(x * FULL_PUSH, y * FULL_PUSH, current.dir);
}

/** A drops a bomb, B or X fires the remote, Start pauses. */
export const PAD_BUTTONS = { bomb: [0], detonate: [1, 2], start: [9] };
export type PadButton = keyof typeof PAD_BUTTONS;
export const isPressed = (pad: PadState, name: PadButton) => PAD_BUTTONS[name].some(b => pad.buttons[b]?.pressed);
