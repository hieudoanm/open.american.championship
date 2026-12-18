import { DEFAULT_MATCH_VARIANCE, simulateMatch } from './match.js';
import { hashString } from './random.js';
import { AMERICAN_TEAMS, RANKING_SNAPSHOT_DATE } from './american-rankings.js';
import type {
  AmericanTeam,
  CupMatch,
  CupRound,
  CupTournament
} from './types.js';

export const AMERICAN_CUP_TEAM_COUNT = 51;
export const AMERICAN_CUP_AUTO_SEEDS = 13;
export const AMERICAN_CUP_QUALIFYING_TEAMS = 38;
export const AMERICAN_CUP_QUALIFYING_MATCHES = 19;
export const AMERICAN_CUP_TOTAL_MATCHES = 50;

export const AMERICAN_CUP_ROUND_SEQUENCE: readonly CupRound[] = [
  'QUALIFYING',
  'ROUND_OF_32',
  'ROUND_OF_16',
  'QUARTER_FINALS',
  'SEMI_FINALS',
  'FINAL'
] as const;

export const AMERICAN_CUP_ROUND_LABELS: Record<CupRound, string> = {
  QUALIFYING: 'Qualifying round',
  ROUND_OF_32: 'Round of 32',
  ROUND_OF_16: 'Round of 16',
  QUARTER_FINALS: 'Quarter-finals',
  SEMI_FINALS: 'Semi-finals',
  FINAL: 'Final'
};

const R32_SEED_ORDER = [
  1, 32, 16, 17, 8, 25, 9, 24, 4, 29, 13, 20, 5, 28, 12, 21, 3, 30, 14, 19, 7,
  26, 10, 23, 6, 27, 11, 22, 2, 31, 15, 18
] as const;

const ordered = (teams: readonly AmericanTeam[]): AmericanTeam[] =>
  [...teams].sort((a, b) => a.fifaRank - b.fifaRank);

const createMatch = (
  id: string,
  round: CupRound,
  matchNumber: number,
  label: string,
  patch: Partial<CupMatch> = {}
): CupMatch => ({
  id,
  round,
  matchNumber,
  label,
  status: 'SCHEDULED',
  ...patch
});

const emptyRounds = (): Record<CupRound, string[]> => ({
  QUALIFYING: [],
  ROUND_OF_32: [],
  ROUND_OF_16: [],
  QUARTER_FINALS: [],
  SEMI_FINALS: [],
  FINAL: []
});

const qualifyingWinnerSeed = (matchNumber: number): number =>
  AMERICAN_CUP_AUTO_SEEDS + matchNumber;

const r32SlotForSeed = (
  seed: number
): { matchNumber: number; slot: 'first' | 'second' } => {
  const position = R32_SEED_ORDER.indexOf(
    seed as (typeof R32_SEED_ORDER)[number]
  );
  if (position === -1)
    throw new Error(`Seed ${seed} is not in the round of 32`);
  return {
    matchNumber: Math.floor(position / 2) + 1,
    slot: position % 2 === 0 ? 'first' : 'second'
  };
};

type Slot = 'first' | 'second';
interface Advancement {
  target: string;
  slot: Slot;
}

const prefixForRound = (round: CupRound): string => {
  switch (round) {
    case 'ROUND_OF_32':
      return 'amcup-r32';
    case 'ROUND_OF_16':
      return 'amcup-r16';
    case 'QUARTER_FINALS':
      return 'amcup-qf';
    case 'SEMI_FINALS':
      return 'amcup-sf';
    case 'FINAL':
      return 'amcup-f';
    default:
      return 'amcup-q';
  }
};

const advancementFor = (match: CupMatch): Advancement | undefined => {
  const nextRound =
    AMERICAN_CUP_ROUND_SEQUENCE[
      AMERICAN_CUP_ROUND_SEQUENCE.indexOf(match.round) + 1
    ];
  if (!nextRound || match.round === 'FINAL') return undefined;
  if (match.round === 'QUALIFYING') {
    const slot = r32SlotForSeed(qualifyingWinnerSeed(match.matchNumber));
    return { target: `amcup-r32-${slot.matchNumber}`, slot: slot.slot };
  }
  const targetNumber = Math.ceil(match.matchNumber / 2);
  const slot: Slot = match.matchNumber % 2 === 1 ? 'first' : 'second';
  return {
    target: `${prefixForRound(nextRound)}-${targetNumber}`,
    slot
  };
};

const assignSlot = (
  cup: CupTournament,
  advancement: Advancement | undefined,
  teamId: string | undefined
): void => {
  if (!advancement || !teamId) return;
  const target = cup.matches.find((match) => match.id === advancement.target);
  if (!target) return;
  if (advancement.slot === 'first') target.firstTeamId = teamId;
  else target.secondTeamId = teamId;
};

const propagateCup = (cup: CupTournament): CupTournament => {
  for (const match of cup.matches) {
    if (match.status !== 'COMPLETED' || !match.winnerTeamId) continue;
    assignSlot(cup, advancementFor(match), match.winnerTeamId);
  }
  cup.championTeamId = cup.matches.find(
    (match) => match.id === 'amcup-f-1'
  )?.winnerTeamId;
  cup.currentRound =
    AMERICAN_CUP_ROUND_SEQUENCE.find((round) =>
      (cup.rounds[round] ?? []).some((id) => {
        const status = cup.matches.find((match) => match.id === id)?.status;
        return status !== 'COMPLETED';
      })
    ) ?? 'FINAL';
  cup.status = cup.championTeamId
    ? 'COMPLETED'
    : cup.matches.some((match) => match.status === 'COMPLETED')
      ? 'IN_PROGRESS'
      : 'SCHEDULED';
  return cup;
};

export const createAmericanCup = (
  seed = 'american-championship-cup-2026',
  teams: readonly AmericanTeam[] = AMERICAN_TEAMS
): CupTournament => {
  if (teams.length !== AMERICAN_CUP_TEAM_COUNT) {
    throw new Error(
      `Expected ${AMERICAN_CUP_TEAM_COUNT} American teams, received ${teams.length}`
    );
  }
  const list = ordered(teams);
  const matches: CupMatch[] = [];
  const rounds = emptyRounds();
  const add = (match: CupMatch): void => {
    matches.push(match);
    rounds[match.round].push(match.id);
  };

  for (let k = 1; k <= AMERICAN_CUP_QUALIFYING_MATCHES; k += 1) {
    const firstIndex = AMERICAN_CUP_AUTO_SEEDS + k - 1;
    const secondIndex = AMERICAN_CUP_TEAM_COUNT - k;
    add(
      createMatch(
        `amcup-q-${k}`,
        'QUALIFYING',
        k,
        `${AMERICAN_CUP_ROUND_LABELS.QUALIFYING} ${k}`,
        {
          firstTeamId: list[firstIndex].id,
          secondTeamId: list[secondIndex].id,
          firstSource: `Seed ${firstIndex + 1}`,
          secondSource: `Seed ${secondIndex + 1}`
        }
      )
    );
  }

  const teamBySeed = (seedNumber: number): AmericanTeam => {
    const team = list[seedNumber - 1];
    if (!team) throw new Error(`Missing seed ${seedNumber}`);
    return team;
  };

  for (let index = 0; index < 16; index += 1) {
    const firstSeed = R32_SEED_ORDER[index * 2];
    const secondSeed = R32_SEED_ORDER[index * 2 + 1];
    const firstIsQualifier = firstSeed > AMERICAN_CUP_AUTO_SEEDS;
    const secondIsQualifier = secondSeed > AMERICAN_CUP_AUTO_SEEDS;
    add(
      createMatch(
        `amcup-r32-${index + 1}`,
        'ROUND_OF_32',
        index + 1,
        `${AMERICAN_CUP_ROUND_LABELS.ROUND_OF_32} ${index + 1}`,
        {
          firstTeamId: firstIsQualifier ? undefined : teamBySeed(firstSeed).id,
          secondTeamId: secondIsQualifier
            ? undefined
            : teamBySeed(secondSeed).id,
          firstSource: firstIsQualifier
            ? `Winner qualifying ${firstSeed - AMERICAN_CUP_AUTO_SEEDS}`
            : `Seed ${firstSeed}`,
          secondSource: secondIsQualifier
            ? `Winner qualifying ${secondSeed - AMERICAN_CUP_AUTO_SEEDS}`
            : `Seed ${secondSeed}`
        }
      )
    );
  }

  const stageSpecs: {
    round: CupRound;
    prefix: string;
    count: number;
    feederRound: CupRound;
  }[] = [
    {
      round: 'ROUND_OF_16',
      prefix: 'amcup-r16',
      count: 8,
      feederRound: 'ROUND_OF_32'
    },
    {
      round: 'QUARTER_FINALS',
      prefix: 'amcup-qf',
      count: 4,
      feederRound: 'ROUND_OF_16'
    },
    {
      round: 'SEMI_FINALS',
      prefix: 'amcup-sf',
      count: 2,
      feederRound: 'QUARTER_FINALS'
    }
  ];

  for (const spec of stageSpecs) {
    for (let index = 0; index < spec.count; index += 1) {
      const feederLabel =
        AMERICAN_CUP_ROUND_LABELS[spec.feederRound].toLowerCase();
      add(
        createMatch(
          `${spec.prefix}-${index + 1}`,
          spec.round,
          index + 1,
          `${AMERICAN_CUP_ROUND_LABELS[spec.round]} ${index + 1}`,
          {
            firstSource: `Winner ${feederLabel} ${index * 2 + 1}`,
            secondSource: `Winner ${feederLabel} ${index * 2 + 2}`
          }
        )
      );
    }
  }

  add(
    createMatch('amcup-f-1', 'FINAL', 1, AMERICAN_CUP_ROUND_LABELS.FINAL, {
      firstSource: 'Winner semi-final 1',
      secondSource: 'Winner semi-final 2'
    })
  );

  return propagateCup({
    format: 'AMERICAN_CUP',
    id: `american-cup-${hashString(seed).toString(36)}`,
    name: 'American Championship Cup — Single Elimination',
    seed,
    rankingSnapshotDate: RANKING_SNAPSHOT_DATE,
    teams: list,
    matches,
    rounds,
    status: 'SCHEDULED',
    currentRound: 'QUALIFYING'
  });
};

export const simulateAmericanCupMatch = (
  cup: CupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE
): CupTournament => {
  const source = cup.matches.find((match) => match.id === matchId);
  if (!source) throw new Error(`Unknown cup match ${matchId}`);
  if (source.status !== 'SCHEDULED') return cup;
  if (!source.firstTeamId || !source.secondTeamId) return cup;
  const first = cup.teams.find((team) => team.id === source.firstTeamId);
  const second = cup.teams.find((team) => team.id === source.secondTeamId);
  if (!first || !second)
    throw new Error('Cup match references an unknown team');

  const score = simulateMatch(first, second, matchId, cup.seed, variance, true);
  const next = structuredClone(cup);
  const match = next.matches.find((entry) => entry.id === matchId);
  if (!match) return cup;
  match.status = 'COMPLETED';
  match.firstScore = score.firstGoals;
  match.secondScore = score.secondGoals;
  match.extraTimeFirstScore = score.extraTimeFirstGoals;
  match.extraTimeSecondScore = score.extraTimeSecondGoals;
  match.penaltyFirstScore = score.penaltyFirstGoals;
  match.penaltySecondScore = score.penaltySecondGoals;
  match.expectedGoalsFirst = score.expectedGoalsFirst;
  match.expectedGoalsSecond = score.expectedGoalsSecond;
  match.decidedBy = score.decidedBy;
  match.winnerTeamId =
    score.winnerSide === 'FIRST' ? source.firstTeamId : source.secondTeamId;
  return propagateCup(next);
};

export const simulateAmericanCupRound = (
  cup: CupTournament,
  round: CupRound,
  variance = DEFAULT_MATCH_VARIANCE
): CupTournament => {
  let next = cup;
  for (const matchId of cup.rounds[round] ?? [])
    next = simulateAmericanCupMatch(next, matchId, variance);
  return next;
};

export const simulateWholeAmericanCup = (
  cup: CupTournament,
  variance = DEFAULT_MATCH_VARIANCE
): CupTournament => {
  let next = cup;
  for (const round of AMERICAN_CUP_ROUND_SEQUENCE)
    next = simulateAmericanCupRound(next, round, variance);
  return next;
};

export const americanCupInfo = (cup: CupTournament) => {
  const completed = cup.matches.filter(
    (match) => match.status === 'COMPLETED'
  ).length;
  const goals = cup.matches.reduce(
    (total, match) =>
      total + (match.firstScore ?? 0) + (match.secondScore ?? 0),
    0
  );
  return {
    matchesPlayed: completed,
    matchesTotal: cup.matches.length,
    currentRound: cup.currentRound,
    currentRoundLabel: AMERICAN_CUP_ROUND_LABELS[cup.currentRound],
    complete: cup.status === 'COMPLETED',
    championTeamId: cup.championTeamId,
    goals,
    averageGoals: completed > 0 ? goals / completed : 0
  };
};
