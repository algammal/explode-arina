// ─── Match progress — best-of-2 legs, escalating to sudden death ──────────────
//
// Leg 1: first to 2 round-wins takes the match outright.
// If leg 1 splits 1-1 → leg 2, another 2 rounds, same rule.
// If leg 2 ALSO splits 1-1 → leg 3, a single sudden-death round decides it.

export type RoundWinner = 'PLAYER' | 'ENEMY';

export interface LegScore {
  playerWins: number;
  enemyWins: number;
}

export interface MatchProgress {
  leg: 1 | 2 | 3;
  legScore: LegScore;
  roundNumber: number; // overall round count across the whole match, for display
}

export interface MatchAdvanceResult {
  progress: MatchProgress;
  matchWinner: RoundWinner | null; // set once the whole match is decided
}

export function createMatchProgress(): MatchProgress {
  return { leg: 1, legScore: { playerWins: 0, enemyWins: 0 }, roundNumber: 1 };
}

/** Apply one round's outcome. Returns the next progress, and the match winner if decided. */
export function advanceMatch(progress: MatchProgress, roundWinner: RoundWinner): MatchAdvanceResult {
  const legScore: LegScore = { ...progress.legScore };
  if (roundWinner === 'PLAYER') legScore.playerWins++;
  else legScore.enemyWins++;

  // Leg 3 is sudden death — the single round's winner takes the whole match.
  if (progress.leg === 3) {
    return { progress: { ...progress, legScore }, matchWinner: roundWinner };
  }

  if (legScore.playerWins === 2) return { progress: { ...progress, legScore }, matchWinner: 'PLAYER' };
  if (legScore.enemyWins === 2) return { progress: { ...progress, legScore }, matchWinner: 'ENEMY' };

  const roundsPlayedInLeg = legScore.playerWins + legScore.enemyWins;
  if (roundsPlayedInLeg >= 2) {
    // Leg tied 1-1 — escalate to the next leg with a clean score.
    const nextLeg = (progress.leg + 1) as 1 | 2 | 3;
    return {
      progress: { leg: nextLeg, legScore: { playerWins: 0, enemyWins: 0 }, roundNumber: progress.roundNumber + 1 },
      matchWinner: null,
    };
  }

  // Mid-leg (1-0) — keep playing this leg.
  return {
    progress: { ...progress, legScore, roundNumber: progress.roundNumber + 1 },
    matchWinner: null,
  };
}

/** What this game means for the match, said before it begins. */
export function matchLine({ leg, legScore: { playerWins, enemyWins } }: MatchProgress): string {
  if (leg === 3) return '1–1 again! This game decides the match';
  if (playerWins > enemyWins) return '1–0: win this one and the match is yours';
  if (enemyWins > playerWins) return '0–1: win this one to stay in the match';
  return leg === 2 ? '1–1! New round from 0–0: first to 2 wins' : 'First to 2 wins takes the match';
}
