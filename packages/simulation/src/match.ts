import { createRng, hashString } from './random.js';
import type { AmericanTeam, DecisionType } from './types.js';

export const DEFAULT_MATCH_VARIANCE = 0.35;

const BASE_GOALS = 1.34;
const MAX_GOALS = 12;
const VARIANCE_SCALE = 0.9;

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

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

export interface TeamRatings {
  overall: number;
  attack: number;
  defense: number;
  goalkeeper: number;
}

export const ratingsFor = (team: AmericanTeam): TeamRatings => {
  const rankStrength = 96 - ((team.fifaRank - 1) / 216) * 38;
  const pointsStrength = 58 + ((team.totalPoints - 700) / 1320) * 38;
  const overall = clamp(rankStrength * 0.45 + pointsStrength * 0.55, 52, 97);
  const variance = (hashString(team.id) % 9) - 4;
  return {
    overall,
    attack: clamp(overall + variance * 0.7, 48, 99),
    defense: clamp(overall - variance * 0.45, 48, 99),
    goalkeeper: clamp(overall + ((hashString(`${team.id}-gk`) % 7) - 3), 48, 99)
  };
};

const expectedGoals = (
  attackTeam: AmericanTeam,
  defendingTeam: AmericanTeam
): number => {
  const attack = ratingsFor(attackTeam);
  const defense = ratingsFor(defendingTeam);
  return clamp(
    BASE_GOALS * Math.exp((attack.attack - defense.defense) / 25),
    0.1,
    5
  );
};

const simulatePenalties = (
  firstGoalkeeper: number,
  secondGoalkeeper: number,
  rng: () => number
): { first: number; second: number } => {
  const firstChance = clamp(
    0.73 + (secondGoalkeeper - firstGoalkeeper) / 400,
    0.66,
    0.8
  );
  const secondChance = clamp(
    0.73 + (firstGoalkeeper - secondGoalkeeper) / 400,
    0.66,
    0.8
  );
  let first = 0;
  let second = 0;
  for (let kick = 0; kick < 5; kick += 1) {
    if (rng() < firstChance) first += 1;
    if (rng() < secondChance) second += 1;
    const remaining = 4 - kick;
    if (first > second + remaining + 1 || second > first + remaining + 1) break;
  }
  while (first === second) {
    if (rng() < firstChance) first += 1;
    if (rng() < secondChance) second += 1;
  }
  return { first, second };
};

export interface MatchScore {
  firstGoals: number;
  secondGoals: number;
  extraTimeFirstGoals?: number;
  extraTimeSecondGoals?: number;
  penaltyFirstGoals?: number;
  penaltySecondGoals?: number;
  expectedGoalsFirst: number;
  expectedGoalsSecond: number;
  winnerSide?: 'FIRST' | 'SECOND';
  decidedBy: DecisionType;
}

/** Simulate a neutral match deterministically. League callers use the default
 * non-decisive mode; knockout callers pass decisive=true for extra time and
 * penalties when required. */
export const simulateMatch = (
  first: AmericanTeam,
  second: AmericanTeam,
  matchId: string,
  tournamentSeed: string,
  variance = DEFAULT_MATCH_VARIANCE,
  decisive = false
): MatchScore => {
  const rng = createRng(`${tournamentSeed}:${matchId}`);
  const swing = variance > 0 ? variance * VARIANCE_SCALE : 0;
  const firstJitter = swing === 0 ? 1 : Math.exp((rng() * 2 - 1) * swing);
  const secondJitter = swing === 0 ? 1 : Math.exp((rng() * 2 - 1) * swing);
  const firstExpected = clamp(
    expectedGoals(first, second) * firstJitter,
    0.05,
    6.5
  );
  const secondExpected = clamp(
    expectedGoals(second, first) * secondJitter,
    0.05,
    6.5
  );
  let firstGoals = Math.min(poisson(firstExpected, rng), MAX_GOALS);
  let secondGoals = Math.min(poisson(secondExpected, rng), MAX_GOALS);
  let extraTimeFirstGoals: number | undefined;
  let extraTimeSecondGoals: number | undefined;
  let penaltyFirstGoals: number | undefined;
  let penaltySecondGoals: number | undefined;
  let decidedBy: DecisionType = 'REGULATION';

  if (decisive && firstGoals === secondGoals) {
    extraTimeFirstGoals = poisson(firstExpected * 0.34, rng);
    extraTimeSecondGoals = poisson(secondExpected * 0.34, rng);
    firstGoals += extraTimeFirstGoals;
    secondGoals += extraTimeSecondGoals;
    if (firstGoals !== secondGoals) decidedBy = 'EXTRA_TIME';
  }

  if (decisive && firstGoals === secondGoals) {
    const penalties = simulatePenalties(
      ratingsFor(first).goalkeeper,
      ratingsFor(second).goalkeeper,
      rng
    );
    penaltyFirstGoals = penalties.first;
    penaltySecondGoals = penalties.second;
    decidedBy = 'PENALTIES';
  }

  return {
    firstGoals,
    secondGoals,
    extraTimeFirstGoals,
    extraTimeSecondGoals,
    penaltyFirstGoals,
    penaltySecondGoals,
    expectedGoalsFirst: Number(firstExpected.toFixed(2)),
    expectedGoalsSecond: Number(secondExpected.toFixed(2)),
    winnerSide: decisive
      ? penaltyFirstGoals !== undefined && penaltySecondGoals !== undefined
        ? penaltyFirstGoals > penaltySecondGoals
          ? 'FIRST'
          : 'SECOND'
        : firstGoals > secondGoals
          ? 'FIRST'
          : 'SECOND'
      : undefined,
    decidedBy
  };
};
