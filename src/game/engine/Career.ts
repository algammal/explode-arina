import { readSaved, writeSaved } from './storage';
import { CHARACTER_KEYS } from '../assets/characterSprites';
import { ARENAS } from '../config/arenas';
import { CHALLENGES, TROPHIES } from '../config/goals';

// Everything about a player that is not level, XP or settings: challenges, trophies and what they count.
const SAVED_AS = 'career';

export interface Career {
  /** Played before levels unlocked things. */
  veteran: boolean;
  /** The level up to which new things were already announced. */
  seenLevel: number;
  /** How many challenges are done; they come in order. */
  challenges: number;
  trophies: string[];
  games: number;
  gamesWon: number;
  matchesWon: number;
  streak: number;
  bestStreak: number;
  crates: number;
  pickups: number;
  untouched: number;
  fast: number;
  deciders: number;
  wonWith: string[];
  wonIn: string[];
}

/** One finished game, as challenges and trophies see it. */
export interface GameFacts {
  won: boolean;
  byOwnBomb: boolean;
  crates: number;
  pickups: number;
  bombs: number;
  hits: number;
  heartsLeft: number;
  seconds: number;
  character: string;
  arena: string;
  /** Null while the match goes on. */
  matchWon: boolean | null;
  /** 1 to 3; 3 is sudden death. */
  round: number;
  /** Hearts lost in the whole match, this game included. */
  matchHits: number;
}

const COUNTS = ['games', 'gamesWon', 'matchesWon', 'streak', 'bestStreak', 'crates', 'pickups', 'untouched', 'fast', 'deciders'] as const;

export const newCareer = (before?: { level: number; matchesWon: number }): Career => ({
  veteran: before !== undefined, seenLevel: before?.level ?? 1, challenges: 0, trophies: [],
  games: 0, gamesWon: 2 * (before?.matchesWon ?? 0), matchesWon: before?.matchesWon ?? 0, streak: 0, bestStreak: 0, crates: 0, pickups: 0, untouched: 0, fast: 0, deciders: 0,
  wonWith: [], wonIn: [],
});

const count = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : 0);
const among = (list: unknown, ids: readonly string[]) => (Array.isArray(list) ? ids.filter(id => list.includes(id)) : []);

/** `before` is what an older version saved, for a player who has no career yet. */
export async function loadCareer(before?: { level: number; matchesWon: number }): Promise<Career> {
  try {
    const saved = JSON.parse((await readSaved(SAVED_AS)) ?? 'null');
    if (saved && typeof saved === 'object' && typeof saved.veteran === 'boolean') {
      const career = newCareer();
      for (const key of COUNTS) career[key] = count(saved[key]);
      return {
        ...career, veteran: saved.veteran, seenLevel: Math.max(1, count(saved.seenLevel)), challenges: Math.min(count(saved.challenges), CHALLENGES.length),
        trophies: among(saved.trophies, TROPHIES.map(t => t.id)), wonWith: among(saved.wonWith, CHARACTER_KEYS), wonIn: among(saved.wonIn, ARENAS.map(a => a.id)),
      };
    }
  } catch {
    // Unreadable: start again below.
  }
  const career = newCareer(before);
  // At once, so somebody who starts playing now is not taken for an old player next time.
  await saveCareer(career);
  return career;
}

export async function saveCareer(career: Career): Promise<void> {
  try {
    await writeSaved(SAVED_AS, JSON.stringify(career));
  } catch {
    // Best effort, like the other saves.
  }
}

/** The number (from 1) of the challenge to do now, or null when the next one needs a higher level. */
export const currentChallenge = (career: Career, level: number): number | null =>
  (career.challenges < Math.min(level, CHALLENGES.length) ? career.challenges + 1 : null);

const with_ = (list: string[], id: string) => (list.includes(id) ? list : [...list, id]);

/** Adds one finished game. `level` is the level before any challenge reward. */
export function recordGame(career: Career, game: GameFacts, level: number): { career: Career; challenge: number | null } {
  const next: Career = {
    ...career,
    games: career.games + 1, gamesWon: career.gamesWon + (game.won ? 1 : 0),
    crates: career.crates + game.crates, pickups: career.pickups + game.pickups,
    fast: career.fast + (game.won && game.seconds < 30 ? 1 : 0),
  };
  if (game.matchWon !== null) {
    next.streak = game.matchWon ? career.streak + 1 : 0;
    next.bestStreak = Math.max(career.bestStreak, next.streak);
  }
  if (game.matchWon) {
    next.matchesWon++;
    next.wonWith = with_(career.wonWith, game.character);
    next.wonIn = with_(career.wonIn, game.arena);
    if (game.matchHits === 0) next.untouched++;
    if (game.round === 3) next.deciders++;
  }
  const number = currentChallenge(career, level);
  const challenge = number !== null && CHALLENGES[number - 1].met(game) ? number : null;
  if (challenge) next.challenges = challenge;
  return { career: next, challenge };
}

/** Leaving a match that has begun loses it, so it ends a winning streak. */
export const leaveMatch = (career: Career): Career => ({ ...career, streak: 0 });

/** Trophies earned since the last look, already added to the career. */
export function awardTrophies(career: Career, level: number): { career: Career; trophies: string[] } {
  const trophies = TROPHIES.filter(t => !career.trophies.includes(t.id) && t.have(career, level) >= t.goal).map(t => t.id);
  return { career: trophies.length ? { ...career, trophies: [...career.trophies, ...trophies] } : career, trophies };
}
