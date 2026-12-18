import { createRng } from './random.js';
import type { AmericanTeam } from './types.js';

export const DEFAULT_MATCH_VARIANCE = 0.35;

const poisson = (lambda: number, rng: () => number): number => {
  const limit = Math.exp(-lambda);
  let count = 0;
  let product = 1;
  do {
    count += 1;
    product *= rng();
  } while (product > limit && count < 12);
  return count - 1;
};

const strength = (team: AmericanTeam): number =>
  Math.min(1.6, Math.max(0.55, 1.55 - team.fifaRank / 90));

export interface MatchScore {
  firstGoals: number;
  secondGoals: number;
}

/** Simulate a decisive neutral match. Higher FIFA rank number = weaker side. */
export const simulateMatch = (
  first: AmericanTeam,
  second: AmericanTeam,
  matchId: string,
  tournamentSeed: string,
  variance = DEFAULT_MATCH_VARIANCE
): MatchScore => {
  const rng = createRng(`${tournamentSeed}:${matchId}`);
  const edge = (strength(first) - strength(second)) * (1 + variance);
  const firstLambda = Math.max(0.15, 1.35 + edge);
  const secondLambda = Math.max(0.15, 1.35 - edge);
  return {
    firstGoals: poisson(firstLambda, rng),
    secondGoals: poisson(secondLambda, rng)
  };
};
