import { XP_AWARDS } from '../config';
import { Tally } from '../types';

export interface XpPart { name: string; xp: number }

/** Where the XP of a game came from, for the result card. The parts always add up to `total`. */
export function xpParts(total: number, tally: Pick<Tally, 'crates' | 'pickups'>, won: boolean, challenge: number): XpPart[] {
  const parts: XpPart[] = [
    { name: 'Crates', xp: tally.crates * XP_AWARDS.DESTROY_BLOCK },
    { name: 'Power-ups', xp: tally.pickups * XP_AWARDS.COLLECT_PICKUP },
    { name: 'Challenge', xp: challenge },
    { name: won ? 'Win' : 'Fighting on', xp: 0 },
  ];
  parts[3].xp = total - parts.reduce((sum, p) => sum + p.xp, 0);
  return parts.filter(p => p.xp > 0);
}

/** The same for a whole solo run. */
export function soloXpParts(total: number, run: { crates: number; pickups: number }, stages: number): XpPart[] {
  const crates = run.crates * XP_AWARDS.DESTROY_BLOCK, pickups = run.pickups * XP_AWARDS.COLLECT_PICKUP;
  return [
    { name: 'Crates', xp: crates }, { name: 'Power-ups', xp: pickups }, { name: 'Stages', xp: stages }, { name: 'Knock-outs', xp: total - crates - pickups - stages },
  ].filter(p => p.xp > 0);
}
