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
