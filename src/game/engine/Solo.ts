// Solo run: five short stages with a break after each. Everything here is plain data and
// functions; the board itself is played by the normal engine with `gameState.solo` set.
import { CONFIG } from '../config';
import type { GameState, PickupType, Player, SoloFoe, SoloStage } from '../types';
import { readSaved, writeSaved } from './storage';

export const TIERS = ['Easy', 'Normal', 'Hard', 'Expert', 'Master'] as const;
export const STAGES = 5;

/** What the player takes along to the next stage. */
export type Gear = Pick<Player, 'health' | 'maxHealth' | 'lives' | 'speed' | 'maxBombs' | 'bombRange' | 'hasBombControl'>;
export type Upgrade = PickupType | 'HEAL';

export interface SoloRun {
  /** 1 to 5. */
  tier: number;
  stages: SoloStage[];
  /** The stage being played, from 0. */
  at: number;
  cleared: number;
  /** 'finished' when the boss is beaten. */
  state: 'on' | 'over' | 'finished';
  gear: Gear | null;
  score: number;
  xp: number;
  /** The part of `xp` that was paid for clearing stages. */
  stageXp: number;
  crates: number;
  pickups: number;
  ms: number;
}

/** Tougher, faster and more eager with every tier. */
function foe(kind: 'rookie' | 'fighter' | 'boss', tier: number): SoloFoe {
  const base = {
    rookie: { hearts: 1, speed: 0.45, cooldown: 6000, reaction: 700, range: 1 },
    fighter: { hearts: tier >= 4 ? 2 : 1, speed: 0.55, cooldown: 4500, reaction: 350, range: 1 },
    boss: { hearts: 2 + Math.floor(tier / 2), speed: 0.6, cooldown: 3500, reaction: 150, range: tier >= 4 ? 3 : 2 },
  }[kind];
  const step = tier - 1;
  return {
    hearts: base.hearts, bombRange: base.range, speedFactor: base.speed + 0.08 * step,
    bombCooldownMs: Math.round(base.cooldown * (1 - 0.15 * step)), reactionMs: Math.round(base.reaction * (1 - 0.25 * step)),
  };
}

/** The limits add up to 3 minutes 40 at most, so a whole run stays under four. */
export function newRun(tier: number, random: () => number = Math.random): SoloRun {
  const crates = (need: number): SoloStage => ({ goal: 'crates', need: need + tier, limitMs: 40_000, foes: [foe(tier >= 4 ? 'fighter' : 'rookie', tier)] });
  const pickups = (need: number): SoloStage => ({ goal: 'pickups', need: need + (tier >= 3 ? 1 : 0), limitMs: 40_000, foes: [foe('rookie', tier)] });
  const survive: SoloStage = { goal: 'survive', need: 25, limitMs: 25_000, foes: [foe('fighter', tier), foe('fighter', tier), ...(tier >= 3 ? [foe('fighter', tier)] : [])] };
  const cratesFirst = random() < 0.5;
  return {
    tier, stages: [
      cratesFirst ? crates(7) : pickups(3),
      { goal: 'knockout', need: 1, limitMs: 45_000, foes: [foe(tier >= 3 ? 'fighter' : 'rookie', tier)] },
      random() < 0.5 ? survive : cratesFirst ? pickups(4) : crates(10),
      { goal: 'knockout', need: 2, limitMs: 45_000, foes: [foe('fighter', tier), foe(tier >= 3 ? 'fighter' : 'rookie', tier)] },
      { goal: 'knockout', need: 1, limitMs: 50_000, foes: [foe('boss', tier)], boss: true },
    ],
    at: 0, cleared: 0, state: 'on', gear: null, score: 0, xp: 0, stageXp: 0, crates: 0, pickups: 0, ms: 0,
  };
}

export function goalText({ goal, need, boss }: SoloStage): string {
  if (boss) return 'Knock out the boss';
  if (goal === 'crates') return `Break ${need} crates`;
  if (goal === 'pickups') return `Collect ${need} power-ups`;
  if (goal === 'survive') return `Survive ${need} seconds`;
  return need === 1 ? 'Knock out the enemy' : `Knock out ${need} enemies`;
}
export const goalIcon = ({ goal, boss }: SoloStage) => (boss ? '👹' : { knockout: '🥊', crates: '📦', pickups: '🎁', survive: '🛡️' }[goal]);

type Played = Pick<GameState, 'tally' | 'enemies'>;

/** How far the goal of a stage is: for the top bar, and to know when it is reached. */
export function goalHave({ goal }: SoloStage, { tally, enemies }: Played): number {
  if (goal === 'crates') return tally.crates;
  if (goal === 'pickups') return tally.pickups;
  if (goal === 'survive') return Math.floor(tally.ms / 1000);
  return enemies.filter(e => e.isDead).length;
}
export const secondsLeft = (stage: SoloStage, ms: number) => Math.max(0, Math.ceil((stage.limitMs - ms) / 1000));

/** Later stages, time to spare, hearts kept and harder tiers all count. */
export function stageScore(run: SoloRun, ms: number, hearts: number): number {
  const stage = run.stages[run.at];
  const spare = stage.goal === 'survive' ? 0 : secondsLeft(stage, ms);
  return Math.round((100 * (run.at + 1) + 5 * spare + 20 * hearts) * (1 + 0.25 * (run.tier - 1)));
}

export type StageEnd = 'cleared' | 'time' | 'knocked out';

/** Adds the stage just played. Running out of time costs a heart, but only the last stage must be cleared. */
export function afterStage(run: SoloRun, { player, tally, progression }: Pick<GameState, 'player' | 'tally' | 'progression'>, end: StageEnd): SoloRun {
  let { health, lives } = player;
  const { maxHealth, speed, maxBombs, bombRange, hasBombControl } = player;
  if (end === 'time' && --health === 0 && lives > 1) { lives--; health = maxHealth; }
  const last = run.at === run.stages.length - 1;
  return {
    ...run,
    state: last && end === 'cleared' ? 'finished' : last || end === 'knocked out' || health <= 0 ? 'over' : 'on',
    score: run.score + (end === 'cleared' ? stageScore(run, tally.ms, health) : 0),
    at: last ? run.at : run.at + 1, cleared: run.cleared + (end === 'cleared' ? 1 : 0),
    gear: { health, maxHealth, lives, speed, maxBombs, bombRange, hasBombControl },
    xp: run.xp + progression.xpEarnedThisMatch, crates: run.crates + tally.crates, pickups: run.pickups + tally.pickups, ms: run.ms + tally.ms,
  };
}

/** Three things to choose from in a break. A hurt player can always heal. */
export function offers(gear: Gear, random: () => number = Math.random): Upgrade[] {
  const useful: Upgrade[] = [];
  if (gear.maxBombs < CONFIG.MAX_BOMBS) useful.push('EXTRA_BOMB');
  if (gear.bombRange < CONFIG.MAX_BOMB_RANGE) useful.push('BOMB_RANGE');
  if (gear.speed < CONFIG.MAX_SPEED) useful.push('SPEED');
  if (!gear.hasBombControl) useful.push('BOMB_CONTROL');
  if (gear.lives < 2) useful.push('EXTRA_LIFE');
  const picked: Upgrade[] = gear.health < gear.maxHealth ? ['HEAL'] : [];
  while (picked.length < 3 && useful.length > 0) picked.push(...useful.splice(Math.floor(random() * useful.length), 1));
  return picked;
}

export function withUpgrade(gear: Gear, upgrade: Upgrade): Gear {
  switch (upgrade) {
    case 'HEAL': return { ...gear, health: gear.maxHealth };
    case 'EXTRA_BOMB': return { ...gear, maxBombs: Math.min(gear.maxBombs + 1, CONFIG.MAX_BOMBS) };
    case 'BOMB_RANGE': return { ...gear, bombRange: Math.min(gear.bombRange + 1, CONFIG.MAX_BOMB_RANGE) };
    case 'SPEED': return { ...gear, speed: Math.min(gear.speed + 0.8, CONFIG.MAX_SPEED) };
    case 'BOMB_CONTROL': return { ...gear, hasBombControl: true };
    case 'EXTRA_LIFE': return { ...gear, lives: gear.lives + 1 };
  }
}

// ─── The player's record ──────────────────────────────────────────────────────

const SAVED_AS = 'solo';
export interface SoloRecord { best: number; bestStage: number; runs: number; /** The hardest tier finished, 0 for none. */ finished: number }
export const NO_RECORD: SoloRecord = { best: 0, bestStage: 0, runs: 0, finished: 0 };

/** The next tier opens when the one before it is finished. */
export const openTiers = (record: SoloRecord) => Math.min(record.finished + 1, TIERS.length);

export const withRun = (record: SoloRecord, run: SoloRun): SoloRecord => ({
  best: Math.max(record.best, run.score), bestStage: Math.max(record.bestStage, run.cleared), runs: record.runs + 1,
  finished: run.state === 'finished' ? Math.max(record.finished, run.tier) : record.finished,
});

const count = (n: unknown, most = Number.MAX_SAFE_INTEGER) => (typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? Math.min(n, most) : 0);

export async function loadRecord(): Promise<SoloRecord> {
  try {
    const saved = JSON.parse((await readSaved(SAVED_AS)) ?? 'null') ?? {};
    return { best: count(saved.best), bestStage: count(saved.bestStage, STAGES), runs: count(saved.runs), finished: count(saved.finished, TIERS.length) };
  } catch {
    return NO_RECORD;
  }
}

export async function saveRecord(record: SoloRecord): Promise<void> {
  try {
    await writeSaved(SAVED_AS, JSON.stringify(record));
  } catch {
    // Best effort, like the other saves.
  }
}
