// Challenges (one per level, done in order) and trophies (kept for ever).
import type { Career, GameFacts } from '../engine/Career';
import type { Tally } from '../types';

/** What is counted while playing. A `limit` must not be passed; anything else must be reached. */
interface Count { icon: string; goal: number; limit?: boolean; of: (tally: Tally, hitsBefore: number) => number }
export interface Challenge { text: string; met: (game: GameFacts) => boolean; count?: Count }

const crates = (goal: number): Count => ({ icon: '📦', goal, of: t => t.crates });
const pickups = (goal: number, limit = false): Count => ({ icon: '🎁', goal, limit, of: t => t.pickups });
const bombs = (goal: number): Count => ({ icon: '💣', goal, limit: true, of: t => t.bombs });
const seconds = (goal: number): Count => ({ icon: '⏱️', goal, limit: true, of: t => Math.floor(t.ms / 1000) });
const heartsLost = (goal: number, wholeMatch = false): Count => ({ icon: '💔', goal, limit: true, of: (t, before) => t.hits + (wholeMatch ? before : 0) });

/** For the counter on the board: "4/10", and whether the goal is reached or can no longer be. */
export function countOf({ count }: Challenge, tally: Tally, hitsBefore: number) {
  if (!count) return null;
  const have = count.of(tally, hitsBefore);
  // Time is up when the last second is full: "under 60" ends at 60.
  const failed = !!count.limit && (count.icon === '⏱️' ? have >= count.goal : have > count.goal);
  return { icon: count.icon, text: `${count.limit ? have : Math.min(have, count.goal)}/${count.goal}`, state: failed ? 'failed' as const : !count.limit && have >= count.goal ? 'done' as const : 'open' as const };
}

// They come in order, so none may be a wall: `npm run balance` plays whole careers to check that.
export const CHALLENGES: Challenge[] = [
  { text: 'Win a game', met: g => g.won },
  { text: 'Break 10 crates in one game', met: g => g.crates >= 10, count: crates(10) },
  { text: 'Collect 3 power-ups in one game', met: g => g.pickups >= 3, count: pickups(3) },
  { text: 'Win a game without losing a heart', met: g => g.won && g.hits === 0, count: heartsLost(0) },
  { text: 'Win a match', met: g => g.matchWon === true },
  { text: 'Break 15 crates in one game', met: g => g.crates >= 15, count: crates(15) },
  { text: 'Win a game in under 60 seconds', met: g => g.won && g.seconds < 60, count: seconds(60) },
  { text: 'Win with one of your own bombs', met: g => g.won && g.byOwnBomb },
  { text: 'Win a match 2–0', met: g => g.matchWon === true && g.round === 1 },
  { text: 'Win a game as the Granite Boss', met: g => g.won && g.character === 'boss' },
  { text: 'Collect 5 power-ups in one game', met: g => g.pickups >= 5, count: pickups(5) },
  { text: 'Win a game with 15 bombs or fewer', met: g => g.won && g.bombs <= 15, count: bombs(15) },
  { text: 'Win a game in Cyber City', met: g => g.won && g.arena === 'cyber-city' },
  { text: 'Break 20 crates in one game', met: g => g.crates >= 20, count: crates(20) },
  { text: 'Win a match in the Volcanic Arena', met: g => g.matchWon === true && g.arena === 'volcanic-arena' },
  { text: 'Win a game in under 40 seconds', met: g => g.won && g.seconds < 40, count: seconds(40) },
  { text: 'Win a game with 5 power-ups or fewer', met: g => g.won && g.pickups <= 5, count: pickups(5, true) },
  { text: 'Win a game on your last heart', met: g => g.won && g.heartsLeft === 1 },
  { text: 'Win a game with 12 bombs or fewer', met: g => g.won && g.bombs <= 12, count: bombs(12) },
  { text: 'Win a match and lose at most one heart', met: g => g.matchWon === true && g.matchHits <= 1, count: heartsLost(1, true) },
];
export const challengeXp = (number: number) => 300 + 100 * number;

export interface Trophy { id: string; icon: string; name: string; text: string; goal: number; have: (career: Career, level: number) => number }

export const TROPHIES: Trophy[] = [
  { id: 'first-game', icon: '💥', name: 'First Bang', text: 'Win your first game', goal: 1, have: c => c.gamesWon },
  { id: 'first-match', icon: '🏆', name: 'Champion', text: 'Win your first match', goal: 1, have: c => c.matchesWon },
  { id: 'streak', icon: '🔥', name: 'On Fire', text: 'Win 5 matches in a row', goal: 5, have: c => c.bestStreak },
  { id: 'games', icon: '🎮', name: 'Regular', text: 'Play 50 games', goal: 50, have: c => c.games },
  { id: 'crates', icon: '📦', name: 'Crate Crusher', text: 'Break 500 crates', goal: 500, have: c => c.crates },
  { id: 'pickups', icon: '🧲', name: 'Collector', text: 'Collect 150 power-ups', goal: 150, have: c => c.pickups },
  { id: 'untouched', icon: '🛡️', name: 'Untouchable', text: 'Win a match without losing a heart', goal: 1, have: c => c.untouched },
  { id: 'everyone', icon: '🎭', name: 'All-rounder', text: 'Win a match with every character', goal: 6, have: c => c.wonWith.length },
  { id: 'everywhere', icon: '🗺️', name: 'Traveller', text: 'Win a match in all 3 arenas', goal: 3, have: c => c.wonIn.length },
  { id: 'fast', icon: '⚡', name: 'Lightning', text: 'Win a game in under 30 seconds', goal: 1, have: c => c.fast },
  { id: 'decider', icon: '⚔️', name: 'Steel Nerves', text: 'Win a match in sudden death', goal: 1, have: c => c.deciders },
  { id: 'top', icon: '👑', name: 'Top of the Town', text: 'Reach level 20', goal: 20, have: (_, level) => level },
];
