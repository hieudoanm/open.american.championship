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
  DivisionalTournament,
  LeagueKnockoutMatch,
  LeagueKnockoutStage
} from './types.js';

export const DIVISION_IDS: readonly DivisionId[] = ['A', 'B', 'C', 'D'];
export const DIVISION_SIZES = { A: 13, B: 13, C: 13, D: 12 } as const;
export const AMERICAN_LEAGUE_MATCH_COUNT = 300;
export const AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT = 26;

export const LEAGUE_KNOCKOUT_STAGE_LABELS: Record<LeagueKnockoutStage, string> =
  {
    PROMOTION_PLAYOFF: 'Promotion playoffs',
    CHAMPIONSHIP_PLAYOFF: 'Championship playoffs',
    RELEGATION_PLAYOFF: 'Relegation playoffs',
    QUARTER_FINALS: 'Quarter-finals',
    SEMI_FINALS: 'Semi-finals',
    FINAL: 'Final'
  };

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

const relegationPairings = (divisionSize: number) =>
  [
    [divisionSize - 5, divisionSize - 2],
    [divisionSize - 4, divisionSize - 3]
  ] as const;

const buildKnockoutMatches = (): LeagueKnockoutMatch[] => {
  const matches: LeagueKnockoutMatch[] = [];

  for (const divisionId of ['B', 'C', 'D'] as const) {
    const label = divisionLabel(divisionId);
    const playoffPairings = [
      {
        matchNumber: 1,
        firstPosition: 3,
        secondPosition: 6,
        slot: 'first' as const
      },
      {
        matchNumber: 2,
        firstPosition: 4,
        secondPosition: 5,
        slot: 'second' as const
      }
    ];
    for (const pairing of playoffPairings) {
      matches.push(
        createMatch(
          `${divisionId.toLowerCase()}-po-${pairing.matchNumber}`,
          'PROMOTION_PLAYOFF',
          matches.length + 1,
          `${label} playoff ${pairing.matchNumber}`,
          {
            divisionId,
            firstQualifier: qualifier(divisionId, pairing.firstPosition),
            secondQualifier: qualifier(divisionId, pairing.secondPosition),
            firstSource: `${label} #${pairing.firstPosition}`,
            secondSource: `${label} #${pairing.secondPosition}`,
            winnerTarget: {
              matchId: `${divisionId.toLowerCase()}-po-3`,
              slot: pairing.slot
            }
          }
        )
      );
    }
    matches.push(
      createMatch(
        `${divisionId.toLowerCase()}-po-3`,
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

  for (const divisionId of DIVISION_IDS) {
    const label = divisionLabel(divisionId);
    relegationPairings(DIVISION_SIZES[divisionId]).forEach(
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

  matches.push(
    createMatch(
      'a-cp-1',
      'CHAMPIONSHIP_PLAYOFF',
      matches.length + 1,
      'A playoff 1',
      {
        divisionId: 'A',
        firstQualifier: qualifier('A', 3),
        secondQualifier: qualifier('A', 6),
        firstSource: 'Division A #3',
        secondSource: 'Division A #6',
        winnerTarget: { matchId: 'a-sf-2', slot: 'second' }
      }
    )
  );
  matches.push(
    createMatch(
      'a-cp-2',
      'CHAMPIONSHIP_PLAYOFF',
      matches.length + 1,
      'A playoff 2',
      {
        divisionId: 'A',
        firstQualifier: qualifier('A', 4),
        secondQualifier: qualifier('A', 5),
        firstSource: 'Division A #4',
        secondSource: 'Division A #5',
        winnerTarget: { matchId: 'a-sf-1', slot: 'second' }
      }
    )
  );
  matches.push(
    createMatch('a-sf-1', 'SEMI_FINALS', matches.length + 1, 'Semi-final 1', {
      divisionId: 'A',
      firstQualifier: qualifier('A', 1),
      firstSource: 'Division A #1',
      secondSource: 'Winner A playoff 2',
      winnerTarget: { matchId: 'a-f-1', slot: 'first' }
    })
  );
  matches.push(
    createMatch('a-sf-2', 'SEMI_FINALS', matches.length + 1, 'Semi-final 2', {
      divisionId: 'A',
      firstQualifier: qualifier('A', 2),
      firstSource: 'Division A #2',
      secondSource: 'Winner A playoff 1',
      winnerTarget: { matchId: 'a-f-1', slot: 'second' }
    })
  );
  matches.push(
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

const propagateDivisional = (
  tournament: DivisionalTournament
): DivisionalTournament => {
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

  tournament.championTeamId = tournament.matches.find(
    (match) => match.id === 'a-f-1'
  )?.winnerTeamId;
  tournament.status = tournament.championTeamId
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

export const createAmericanDivisionalLeague = (
  seed = 'american-four-division-league-2026',
  teams: readonly AmericanTeam[] = AMERICAN_TEAMS
): DivisionalTournament => {
  if (teams.length !== AMERICAN_TEAM_COUNT) {
    throw new Error(
      `Expected ${AMERICAN_TEAM_COUNT} American teams, received ${teams.length}`
    );
  }
  const list = ordered(teams);
  const divisions: DivisionLeague[] = [];
  let cursor = 0;
  for (const divisionId of DIVISION_IDS) {
    const size = DIVISION_SIZES[divisionId];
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

  return propagateDivisional({
    format: 'FOUR_DIVISION_LEAGUE',
    id: `american-four-division-league-${hashString(seed).toString(36)}`,
    name: 'American Championship League — Four Divisions',
    seed,
    rankingSnapshotDate: RANKING_SNAPSHOT_DATE,
    teams: list,
    divisions,
    matches: buildKnockoutMatches(),
    status: 'SCHEDULED'
  });
};

export const simulateDivisionalLeagueMatch = (
  tournament: DivisionalTournament,
  divisionId: DivisionId,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE
): DivisionalTournament => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId
  );
  if (!division) throw new Error(`Unknown division ${divisionId}`);
  const nextLeague = simulateLeagueMatch(division.league, matchId, variance);
  if (nextLeague === division.league) return tournament;
  return propagateDivisional(
    structuredClone({
      ...tournament,
      divisions: tournament.divisions.map((entry) =>
        entry.id === divisionId ? { ...entry, league: nextLeague } : entry
      )
    })
  );
};

export const simulateDivisionalLeagueRound = (
  tournament: DivisionalTournament,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE
): DivisionalTournament => {
  const divisions = tournament.divisions.map((division) => {
    if (!division.league.rounds.some((round) => round.number === roundNumber))
      return division;
    return {
      ...division,
      league: simulateLeagueRound(division.league, roundNumber, variance)
    };
  });
  return propagateDivisional(structuredClone({ ...tournament, divisions }));
};

export const simulateWholeDivisionalLeague = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE
): DivisionalTournament => {
  const divisions = tournament.divisions.map((division) => ({
    ...division,
    league: simulateWholeLeague(division.league, variance)
  }));
  return propagateDivisional(structuredClone({ ...tournament, divisions }));
};

export const simulateDivisionalKnockoutMatch = (
  tournament: DivisionalTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE
): DivisionalTournament => {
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
  return propagateDivisional(next);
};

export const simulateEntireDivisionalKnockout = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE
): DivisionalTournament => {
  let next = tournament;
  for (let iteration = 0; iteration < 32; iteration += 1) {
    const ready = next.matches.find(
      (match) =>
        match.status === 'SCHEDULED' && match.firstTeamId && match.secondTeamId
    );
    if (!ready) break;
    next = simulateDivisionalKnockoutMatch(next, ready.id, variance);
  }
  return next;
};

export const simulateWholeAmericanDivisionalLeague = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE
): DivisionalTournament =>
  simulateEntireDivisionalKnockout(
    simulateWholeDivisionalLeague(tournament, variance),
    variance
  );

export const divisionalLeagueInfo = (tournament: DivisionalTournament) => {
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

export const divisionalMovement = (
  tournament: DivisionalTournament,
  divisionId: DivisionId
): {
  automaticPromotionTeamIds: string[];
  playoffTeamIds: string[];
  relegatedTeamIds: string[];
  relegationPlayoffTeamIds: string[];
  championshipAutoTeamIds: string[];
} => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId
  );
  if (!division) throw new Error(`Unknown division ${divisionId}`);
  const rows = leagueStandings(division.league);
  const idsAt = (start: number, end: number): string[] =>
    rows.slice(start - 1, end).map((row) => row.teamId);
  const relegationFinal = tournament.matches.find(
    (match) => match.id === `${divisionId.toLowerCase()}-rp-3`
  );
  const relegationFinalLoser =
    relegationFinal?.status === 'COMPLETED' && relegationFinal.winnerTeamId
      ? relegationFinal.winnerTeamId === relegationFinal.firstTeamId
        ? relegationFinal.secondTeamId
        : relegationFinal.firstTeamId
      : undefined;
  return {
    automaticPromotionTeamIds: divisionId === 'A' ? [] : idsAt(1, 2),
    playoffTeamIds: idsAt(3, 6),
    relegatedTeamIds: [
      ...idsAt(rows.length - 1, rows.length),
      ...(relegationFinalLoser ? [relegationFinalLoser] : [])
    ],
    relegationPlayoffTeamIds: idsAt(rows.length - 5, rows.length - 2),
    championshipAutoTeamIds: divisionId === 'A' ? idsAt(1, 2) : []
  };
};
