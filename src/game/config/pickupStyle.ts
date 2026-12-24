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

/** What each one does, in the words used on the board and in the help. */
export const PICKUP_INFO: Record<PickupType, { name: string; about: string }> = {
  EXTRA_BOMB:   { name: 'Extra bomb', about: 'One more bomb at the same time' },
  BOMB_RANGE:   { name: 'Bigger blast', about: 'Your bombs reach one tile further' },
  SPEED:        { name: 'Speed', about: 'You walk faster' },
  BOMB_CONTROL: { name: 'Remote', about: 'Your bombs wait until you press BOOM' },
  EXTRA_LIFE:   { name: 'Extra life', about: 'All hearts back when you run out' },
};
