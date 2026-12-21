import { PickupType } from '../types';

// Each pickup gets its own color so type is readable by color + icon + shape
// together (redundant coding), not just a tiny emoji — the same colors are
// reused on the HUD stat pills so a player learns one palette for both.
export const PICKUP_COLORS: Record<PickupType, string> = {
  EXTRA_LIFE:   '#ec4899', // pink
  BOMB_RANGE:   '#f97316', // orange
  BOMB_CONTROL: '#a855f7', // purple
  SPEED:        '#facc15', // yellow
  EXTRA_BOMB:   '#3b82f6', // blue
};
