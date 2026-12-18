import {
  createLeague,
  leagueInfo,
  leagueStandings,
  simulateLeagueMatch,
  simulateLeagueRound,
  simulateWholeLeague
} from './league.js';
import { DEFAULT_MATCH_VARIANCE, simulateMatch } from './match.js';
import {
  AMERICAN_TEAMS,
  AMERICAN_TEAM_COUNT,
  RANKING_SNAPSHOT_DATE
} from './american-rankings.js';
import { hashString } from './random.js';
import type {
  AmericanTeam,
  DivisionId,
  DivisionLeague,
  DivisionPositionQualifier,
  LeagueKnockoutMatch,
  LeagueKnockoutStage,
  ThreeDivisionalTournament
} from './types.js';

export type ThreeDivisionId = 'A' | 'B' | 'C';
export const THREE_DIVISION_IDS: readonly ThreeDivisionId[] = ['A', 'B', 'C'];
export const THREE_DIVISION_SIZES = { A: 16, B: 16, C: 19 } as const;
export const AMERICAN_THREE_DIVISION_LEAGUE_MATCH_COUNT = 411;
export const AMERICAN_THREE_DIVISION_KNOCKOUT_MATCH_COUNT = 24;

export const THREE_DIVISION_KNOCKOUT_STAGE_LABELS: Record<
  LeagueKnockoutStage,
  string
> = {
  PROMOTION_PLAYOFF: 'Promotion playoffs',
  CHAMPIONSHIP_PLAYOFF: 'Championship playoffs',
  RELEGATION_PLAYOFF: 'Relegation playoffs',
  QUARTER_FINALS: 'Quarter-finals',
  SEMI_FINALS: 'Semi-finals',
  FINAL: 'Final'
};

const CHAMPIONSHIP_PLAYOFF_PAIRINGS = [
  [7, 10],
  [8, 9]
] as const;

const PROMOTION_PAIRINGS = [
  [3, 6],
  [4, 5]
] as const;

const relegationPairings = (divisionSize: number) =>
  [
    [divisionSize - 5, divisionSize - 2],
    [divisionSize - 4, divisionSize - 3]
  ] as const;

const ordered = (teams: readonly AmericanTeam[]): AmericanTeam[] =>
  [...teams].sort((a, b) => a.fifaRank - b.fifaRank);

const divisionLabel = (id: DivisionId): string => `Division ${id}`;

const createMatch = (
  id: string,
  stage: LeagueKnockoutStage,
  matchNumber: number,
  label: string,
  patch: Partial<LeagueKnockoutMatch> = {}
): LeagueKnockoutMatch => ({
  id,
  stage,
  matchNumber,
  label,
  status: 'SCHEDULED',
  ...patch
});

const qualifier = (
  divisionId: DivisionId,
  position: number
): DivisionPositionQualifier => ({ divisionId, position });

const buildKnockoutMatches = (): LeagueKnockoutMatch[] => {
  const matches: LeagueKnockoutMatch[] = [];

  for (const divisionId of ['B', 'C'] as const) {
    const label = divisionLabel(divisionId);
    PROMOTION_PAIRINGS.forEach(([firstPosition, secondPosition], index) => {
      matches.push(
        createMatch(
          `${divisionId.toLowerCase()}-pp-${index + 1}`,
          'PROMOTION_PLAYOFF',
          matches.length + 1,
          `${label} promotion playoff ${index + 1}`,
          {
            divisionId,
            firstQualifier: qualifier(divisionId, firstPosition),
            secondQualifier: qualifier(divisionId, secondPosition),
            firstSource: `${label} #${firstPosition}`,
            secondSource: `${label} #${secondPosition}`,
            winnerTarget: {
              matchId: `${divisionId.toLowerCase()}-pp-3`,
              slot: index === 0 ? 'first' : 'second'
            }
          }
        )
      );
    });
    matches.push(
      createMatch(
        `${divisionId.toLowerCase()}-pp-3`,
        'PROMOTION_PLAYOFF',
        matches.length + 1,
        `${label} promotion final`,
        {
          divisionId,
          firstSource: `Winner ${label} playoff 1`,
          secondSource: `Winner ${label} playoff 2`
        }
      )
    );
  }

  for (const divisionId of THREE_DIVISION_IDS) {
    const label = divisionLabel(divisionId);
    relegationPairings(THREE_DIVISION_SIZES[divisionId]).forEach(
      ([firstPosition, secondPosition], index) => {
        matches.push(
          createMatch(
            `${divisionId.toLowerCase()}-rp-${index + 1}`,
            'RELEGATION_PLAYOFF',
            matches.length + 1,
            `${label} relegation playoff ${index + 1}`,
            {
              divisionId,
              firstQualifier: qualifier(divisionId, firstPosition),
              secondQualifier: qualifier(divisionId, secondPosition),
              firstSource: `${label} #${firstPosition}`,
              secondSource: `${label} #${secondPosition}`,
              loserTarget: {
                matchId: `${divisionId.toLowerCase()}-rp-3`,
                slot: index === 0 ? 'first' : 'second'
              }
            }
          )
        );
      }
    );
    matches.push(
      createMatch(
        `${divisionId.toLowerCase()}-rp-3`,
        'RELEGATION_PLAYOFF',
        matches.length + 1,
        `${label} relegation final`,
        {
          divisionId,
          firstSource: `Loser ${label} relegation playoff 1`,
          secondSource: `Loser ${label} relegation playoff 2`
        }
      )
    );
  }

  CHAMPIONSHIP_PLAYOFF_PAIRINGS.forEach(
    ([firstPosition, secondPosition], index) => {
      matches.push(
        createMatch(
          `a-cp-${index + 1}`,
          'CHAMPIONSHIP_PLAYOFF',
          matches.length + 1,
          `Championship playoff ${index + 1}`,
          {
            divisionId: 'A',
            firstQualifier: qualifier('A', firstPosition),
            secondQualifier: qualifier('A', secondPosition),
            firstSource: `Division A #${firstPosition}`,
            secondSource: `Division A #${secondPosition}`
          }
        )
      );
    }
  );

  const quarterFinalQualifiers = [
    {
      firstPosition: 1,
      secondPosition: null,
      secondSource: 'Lower-seeded championship playoff winner'
    },
    { firstPosition: 4, secondPosition: 5, secondSource: 'Division A #5' },
    { firstPosition: 3, secondPosition: 6, secondSource: 'Division A #6' },
    {
      firstPosition: 2,
      secondPosition: null,
      secondSource: 'Higher-seeded championship playoff winner'
    }
  ] as const;

  quarterFinalQualifiers.forEach((quarterFinal, index) => {
    const semiFinal = index < 2 ? 1 : 2;
    matches.push(
      createMatch(
        `a-qf-${index + 1}`,
        'QUARTER_FINALS',
        matches.length + 1,
        `Quarter-final ${index + 1}`,
        {
          divisionId: 'A',
          firstQualifier: qualifier('A', quarterFinal.firstPosition),
          ...(quarterFinal.secondPosition
            ? { secondQualifier: qualifier('A', quarterFinal.secondPosition) }
            : {}),
          firstSource: `Division A #${quarterFinal.firstPosition}`,
          secondSource: quarterFinal.secondSource,
          winnerTarget: {
            matchId: `a-sf-${semiFinal}`,
            slot: index % 2 === 0 ? 'first' : 'second'
          }
        }
      )
    );
  });

  matches.push(
    createMatch('a-sf-1', 'SEMI_FINALS', matches.length + 1, 'Semi-final 1', {
      divisionId: 'A',
      firstSource: 'Winner quarter-final 1',
      secondSource: 'Winner quarter-final 2',
      winnerTarget: { matchId: 'a-f-1', slot: 'first' }
    }),
    createMatch('a-sf-2', 'SEMI_FINALS', matches.length + 1, 'Semi-final 2', {
      divisionId: 'A',
      firstSource: 'Winner quarter-final 3',
      secondSource: 'Winner quarter-final 4',
      winnerTarget: { matchId: 'a-f-1', slot: 'second' }
    }),
    createMatch('a-f-1', 'FINAL', matches.length + 1, 'Final', {
      divisionId: 'A',
      firstSource: 'Winner semi-final 1',
      secondSource: 'Winner semi-final 2'
    })
  );

  return matches;
};
const leagueComplete = (division: DivisionLeague): boolean =>
  leagueInfo(division.league).complete;

const propagateThreeDivisional = (
  tournament: ThreeDivisionalTournament
): ThreeDivisionalTournament => {
  for (const match of tournament.matches) {
    for (const side of ['first', 'second'] as const) {
      const qualifierReference =
        side === 'first' ? match.firstQualifier : match.secondQualifier;
      const slot = side === 'first' ? 'firstTeamId' : 'secondTeamId';
      if (!qualifierReference || match[slot]) continue;
      const division = tournament.divisions.find(
        (entry) => entry.id === qualifierReference.divisionId
      );
      if (!division || !leagueComplete(division)) continue;
      const row = leagueStandings(division.league)[
        qualifierReference.position - 1
      ];
      if (row) match[slot] = row.teamId;
    }
  }

  for (const match of tournament.matches) {
    if (match.status !== 'COMPLETED' || !match.winnerTeamId) continue;
    if (match.winnerTarget) {
      const target = tournament.matches.find(
        (entry) => entry.id === match.winnerTarget?.matchId
      );
      if (target) {
        if (match.winnerTarget.slot === 'first')
          target.firstTeamId ??= match.winnerTeamId;
        else target.secondTeamId ??= match.winnerTeamId;
      }
    }
    if (match.loserTarget) {
      const loserTeamId =
        match.winnerTeamId === match.firstTeamId
          ? match.secondTeamId
          : match.firstTeamId;
      const target = tournament.matches.find(
        (entry) => entry.id === match.loserTarget?.matchId
      );
      if (target && loserTeamId) {
        if (match.loserTarget.slot === 'first')
          target.firstTeamId ??= loserTeamId;
        else target.secondTeamId ??= loserTeamId;
      }
    }
  }

  const divisionA = tournament.divisions.find((entry) => entry.id === 'A');
  if (divisionA && leagueComplete(divisionA)) {
    const positions = new Map(
      leagueStandings(divisionA.league).map((row) => [row.teamId, row.rank])
    );
    const playoffWinners = tournament.matches
      .filter(
        (match) =>
          match.stage === 'CHAMPIONSHIP_PLAYOFF' &&
          match.divisionId === 'A' &&
          match.status === 'COMPLETED' &&
          Boolean(match.winnerTeamId)
      )
      .map((match) => match.winnerTeamId as string)
      .sort(
        (first, second) =>
          (positions.get(first) ?? Number.MAX_SAFE_INTEGER) -
          (positions.get(second) ?? Number.MAX_SAFE_INTEGER)
      );
    if (playoffWinners.length === 2) {
      const firstQuarterFinal = tournament.matches.find(
        (match) => match.id === 'a-qf-1'
      );
      const fourthQuarterFinal = tournament.matches.find(
        (match) => match.id === 'a-qf-4'
      );
      if (firstQuarterFinal)
        firstQuarterFinal.secondTeamId ??= playoffWinners[1];
      if (fourthQuarterFinal)
        fourthQuarterFinal.secondTeamId ??= playoffWinners[0];
    }
  }

  tournament.championTeamId = tournament.matches.find(
    (match) => match.id === 'a-f-1'
  )?.winnerTeamId;
  tournament.status =
    tournament.championTeamId &&
    tournament.matches.every((match) => match.status === 'COMPLETED')
      ? 'COMPLETED'
      : tournament.divisions.some((division) =>
            division.league.rounds.some((round) =>
              round.matches.some((match) => match.firstGoals !== null)
            )
          ) || tournament.matches.some((match) => match.status === 'COMPLETED')
        ? 'IN_PROGRESS'
        : 'SCHEDULED';
  return tournament;
};

export const createAmericanThreeDivisionLeague = (
  seed = 'american-three-division-league-2026',
  teams: readonly AmericanTeam[] = AMERICAN_TEAMS
): ThreeDivisionalTournament => {
  if (teams.length !== AMERICAN_TEAM_COUNT) {
    throw new Error(
      `Expected ${AMERICAN_TEAM_COUNT} American teams, received ${teams.length}`
    );
  }
  const list = ordered(teams);
  const divisions: DivisionLeague[] = [];
  let cursor = 0;
  for (const divisionId of THREE_DIVISION_IDS) {
    const size = THREE_DIVISION_SIZES[divisionId];
    const divisionTeams = list.slice(cursor, cursor + size);
    cursor += size;
    divisions.push({
      id: divisionId,
      label: divisionLabel(divisionId),
      league: createLeague(
        divisionTeams,
        `${seed}:division-${divisionId.toLowerCase()}`,
        `American Championship League — ${divisionLabel(divisionId)}`
      )
    });
  }

  return propagateThreeDivisional({
    format: 'THREE_DIVISION_LEAGUE',
    id: `american-three-division-league-${hashString(seed).toString(36)}`,
    name: 'American Championship League — Three Divisions',
    seed,
    rankingSnapshotDate: RANKING_SNAPSHOT_DATE,
    teams: list,
    divisions,
    matches: buildKnockoutMatches(),
    status: 'SCHEDULED'
  });
};

export const simulateThreeDivisionLeagueMatch = (
  tournament: ThreeDivisionalTournament,
  divisionId: ThreeDivisionId,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE
): ThreeDivisionalTournament => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId
  );
  if (!division) throw new Error(`Unknown division ${divisionId}`);
  const nextLeague = simulateLeagueMatch(division.league, matchId, variance);
  if (nextLeague === division.league) return tournament;
  return propagateThreeDivisional(
    structuredClone({
      ...tournament,
      divisions: tournament.divisions.map((entry) =>
        entry.id === divisionId ? { ...entry, league: nextLeague } : entry
      )
    })
  );
};

export const simulateThreeDivisionLeagueRound = (
  tournament: ThreeDivisionalTournament,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE
): ThreeDivisionalTournament => {
  const divisions = tournament.divisions.map((division) => {
    if (!division.league.rounds.some((round) => round.number === roundNumber))
      return division;
    return {
      ...division,
      league: simulateLeagueRound(division.league, roundNumber, variance)
    };
  });
  return propagateThreeDivisional(
    structuredClone({ ...tournament, divisions })
  );
};

export const simulateWholeThreeDivisionLeague = (
  tournament: ThreeDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE
): ThreeDivisionalTournament => {
  const divisions = tournament.divisions.map((division) => ({
    ...division,
    league: simulateWholeLeague(division.league, variance)
  }));
  return propagateThreeDivisional(
    structuredClone({ ...tournament, divisions })
  );
};

export const simulateThreeDivisionKnockoutMatch = (
  tournament: ThreeDivisionalTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE
): ThreeDivisionalTournament => {
  const source = tournament.matches.find((match) => match.id === matchId);
  if (!source) throw new Error(`Unknown knockout match ${matchId}`);
  if (source.status !== 'SCHEDULED') return tournament;
  if (!source.firstTeamId || !source.secondTeamId) return tournament;
  const first = tournament.teams.find((team) => team.id === source.firstTeamId);
  const second = tournament.teams.find(
    (team) => team.id === source.secondTeamId
  );
  if (!first || !second)
    throw new Error('Knockout match references an unknown team');

  const score = simulateMatch(
    first,
    second,
    matchId,
    tournament.seed,
    variance,
    true
  );
  const next = structuredClone(tournament);
  const match = next.matches.find((entry) => entry.id === matchId);
  if (!match) return tournament;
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
  return propagateThreeDivisional(next);
};

export const simulateEntireThreeDivisionKnockout = (
  tournament: ThreeDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE
): ThreeDivisionalTournament => {
  let next = tournament;
  for (let iteration = 0; iteration < 30; iteration += 1) {
    const ready = next.matches.find(
      (match) =>
        match.status === 'SCHEDULED' && match.firstTeamId && match.secondTeamId
    );
    if (!ready) break;
    next = simulateThreeDivisionKnockoutMatch(next, ready.id, variance);
  }
  return next;
};

export const simulateWholeAmericanThreeDivisionLeague = (
  tournament: ThreeDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE
): ThreeDivisionalTournament =>
  simulateEntireThreeDivisionKnockout(
    simulateWholeThreeDivisionLeague(tournament, variance),
    variance
  );

export const threeDivisionLeagueInfo = (
  tournament: ThreeDivisionalTournament
) => {
  const leaguePlayed = tournament.divisions.reduce(
    (sum, division) => sum + leagueInfo(division.league).playedCount,
    0
  );
  const leagueTotal = tournament.divisions.reduce(
    (sum, division) => sum + leagueInfo(division.league).matchCount,
    0
  );
  const knockoutPlayed = tournament.matches.filter(
    (match) => match.status === 'COMPLETED'
  ).length;
  const knockoutTotal = tournament.matches.length;
  return {
    leagueMatchesPlayed: leaguePlayed,
    leagueMatchesTotal: leagueTotal,
    knockoutMatchesPlayed: knockoutPlayed,
    knockoutMatchesTotal: knockoutTotal,
    matchesPlayed: leaguePlayed + knockoutPlayed,
    matchesTotal: leagueTotal + knockoutTotal,
    leagueComplete: leaguePlayed === leagueTotal,
    complete: tournament.status === 'COMPLETED',
    championTeamId: tournament.championTeamId
  };
};

export const threeDivisionMovement = (
  tournament: ThreeDivisionalTournament,
  divisionId: ThreeDivisionId
): {
  playoffTeamIds: string[];
  promotedTeamIds: string[];
  relegatedTeamIds: string[];
  relegationPlayoffTeamIds: string[];
  championshipPlayoffTeamIds: string[];
  championshipTeamIds: string[];
} => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId
  );
  if (!division) throw new Error(`Unknown division ${divisionId}`);
  const rows = leagueStandings(division.league);
  const idsAt = (start: number, end: number): string[] =>
    rows.slice(start - 1, end).map((row) => row.teamId);
  const promotionFinal = tournament.matches.find(
    (match) => match.id === `${divisionId.toLowerCase()}-pp-3`
  );
  const relegationFinal = tournament.matches.find(
    (match) => match.id === `${divisionId.toLowerCase()}-rp-3`
  );
  const loserOf = (match: LeagueKnockoutMatch | undefined): string | null => {
    if (!match || match.status !== 'COMPLETED' || !match.winnerTeamId)
      return null;
    return match.winnerTeamId === match.firstTeamId
      ? (match.secondTeamId ?? null)
      : (match.firstTeamId ?? null);
  };
  const relegationFinalLoser = loserOf(relegationFinal);
  const positions = new Map(rows.map((row) => [row.teamId, row.rank]));
  const championshipPlayoffWinners =
    divisionId === 'A'
      ? tournament.matches
          .filter(
            (match) =>
              match.stage === 'CHAMPIONSHIP_PLAYOFF' &&
              match.divisionId === 'A' &&
              match.status === 'COMPLETED' &&
              Boolean(match.winnerTeamId)
          )
          .map((match) => match.winnerTeamId as string)
          .sort(
            (first, second) =>
              (positions.get(first) ?? Number.MAX_SAFE_INTEGER) -
              (positions.get(second) ?? Number.MAX_SAFE_INTEGER)
          )
      : [];
  return {
    playoffTeamIds: divisionId === 'A' ? [] : idsAt(3, 6),
    promotedTeamIds:
      divisionId === 'A'
        ? []
        : [
            ...idsAt(1, 2),
            ...(promotionFinal?.winnerTeamId
              ? [promotionFinal.winnerTeamId]
              : [])
          ],
    relegatedTeamIds: [
      ...idsAt(rows.length - 1, rows.length),
      ...(relegationFinalLoser ? [relegationFinalLoser] : [])
    ],
    relegationPlayoffTeamIds: idsAt(rows.length - 5, rows.length - 2),
    championshipPlayoffTeamIds: divisionId === 'A' ? idsAt(7, 10) : [],
    championshipTeamIds:
      divisionId === 'A' ? [...idsAt(1, 6), ...championshipPlayoffWinners] : []
  };
};
