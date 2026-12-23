import { Direction } from '../game/types';

export interface Steering { dir: Direction | null; fallback: Direction | null }
export const CENTERED: Steering = { dir: null, fallback: null };

// It takes a clear push to start and a clear return to stop, so a resting thumb never flickers.
const START_AT = 12;
const STOP_AT = 8;
// The other axis must win by this much to take over, so a thumb near a diagonal stays on course.
const SWITCH_AT = 1.2;
// Between roughly 30° and 60° the second axis is used when the first one is blocked.
const DIAGONAL_FROM = 0.577;

const isHorizontal = (dir: Direction) => dir === 'LEFT' || dir === 'RIGHT';

/** Turns the thumb's distance from the centre into a direction, knowing the one in use now. */
export function steer(dx: number, dy: number, current: Direction | null): Steering {
  if (Math.hypot(dx, dy) < (current ? STOP_AT : START_AT)) return CENTERED;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  const horizontal = !current ? ax > ay : isHorizontal(current) ? ax * SWITCH_AT >= ay : ax > ay * SWITCH_AT;
  const x: Direction = dx > 0 ? 'RIGHT' : 'LEFT';
  const y: Direction = dy > 0 ? 'DOWN' : 'UP';
  const [major, minor] = horizontal ? [ax, ay] : [ay, ax];
  return { dir: horizontal ? x : y, fallback: minor > major * DIAGONAL_FROM ? (horizontal ? y : x) : null };
}
