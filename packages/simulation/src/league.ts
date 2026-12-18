import { simulateMatch } from './match.js';
import type {
  AmericanTeam,
  LeagueMatch,
  LeagueRound,
  LeagueStandingRow,
  LeagueTournament
} from './types.js';

const DEFAULT_LEAGUE_NAME = 'American Championship League';

/** Circle-method round robin. Odd team counts produce one bye per round. */
export const roundRobinSchedule = (
  teamIds: readonly string[]
): { pairings: [string, string][]; byeTeamId: string | null }[] => {
  const teams = [...teamIds];
  const hasBye = teams.length % 2 === 1;
  if (hasBye) teams.push('__bye__');
  const size = teams.length;
  const rounds = size - 1;
  const half = size / 2;
  const schedule: {
    pairings: [string, string][];
    byeTeamId: string | null;
  }[] = [];

  for (let round = 0; round < rounds; round += 1) {
    const pairings: [string, string][] = [];
    let byeTeamId: string | null = null;
    for (let i = 0; i < half; i += 1) {
      const a = teams[i];
      const b = teams[size - 1 - i];
      if (a === '__bye__') byeTeamId = b;
      else if (b === '__bye__') byeTeamId = a;
      else pairings.push(round % 2 === 0 ? [a, b] : [b, a]);
    }
    schedule.push({ pairings, byeTeamId: hasBye ? byeTeamId : null });
    teams.splice(1, 0, teams.pop()!);
  }
  return schedule;
};

export const createLeague = (
  teams: readonly AmericanTeam[],
  seed: string,
  name = DEFAULT_LEAGUE_NAME
): LeagueTournament => {
  const ordered = [...teams].sort((a, b) => a.fifaRank - b.fifaRank);
  const schedule = roundRobinSchedule(ordered.map((t) => t.id));
  const rounds: LeagueRound[] = schedule.map(
    ({ pairings, byeTeamId }, index) => ({
      number: index + 1,
      byeTeamId,
      matches: pairings.map(([firstTeamId, secondTeamId], matchIndex) => ({
        id: `r${index + 1}-m${matchIndex + 1}`,
        round: index + 1,
        firstTeamId,
        secondTeamId,
        firstGoals: null,
        secondGoals: null
      }))
    })
  );
  return {
    format: 'ROUND_ROBIN_LEAGUE',
    id: `league-${seed}`,
    name,
    seed,
    teams: ordered,
    rounds,
    championTeamId: null
  };
};

const teamById = (
  tournament: LeagueTournament,
  teamId: string
): AmericanTeam => {
  const team = tournament.teams.find((t) => t.id === teamId);
  if (!team) throw new Error(`Unknown team id: ${teamId}`);
  return team;
};

export const simulateLeagueMatch = (
  tournament: LeagueTournament,
  matchId: string,
  variance?: number
): LeagueTournament => {
  let target: LeagueMatch | undefined;
  for (const round of tournament.rounds) {
    target = round.matches.find((m) => m.id === matchId);
    if (target) break;
  }
  if (!target) throw new Error(`Unknown match id: ${matchId}`);
  if (target.firstGoals !== null || target.secondTeamId === null) {
    return tournament;
  }
  const score = simulateMatch(
    teamById(tournament, target.firstTeamId),
    teamById(tournament, target.secondTeamId),
    target.id,
    tournament.seed,
    variance
  );
  return {
    ...tournament,
    rounds: tournament.rounds.map((round) => ({
      ...round,
      matches: round.matches.map((m) =>
        m.id === matchId
          ? {
              ...m,
              firstGoals: score.firstGoals,
              secondGoals: score.secondGoals,
              expectedGoalsFirst: score.expectedGoalsFirst,
              expectedGoalsSecond: score.expectedGoalsSecond
            }
          : m
      )
    }))
  };
};

export const simulateLeagueRound = (
  tournament: LeagueTournament,
  roundNumber: number,
  variance?: number
): LeagueTournament => {
  const round = tournament.rounds.find((r) => r.number === roundNumber);
  if (!round) throw new Error(`Unknown round: ${roundNumber}`);
  return round.matches.reduce(
    (acc, match) => simulateLeagueMatch(acc, match.id, variance),
    tournament
  );
};

export const simulateWholeLeague = (
  tournament: LeagueTournament,
  variance?: number
): LeagueTournament =>
  tournament.rounds.reduce(
    (acc, round) => simulateLeagueRound(acc, round.number, variance),
    tournament
  );

const standingsFor = (tournament: LeagueTournament): LeagueStandingRow[] => {
  const rows = new Map<string, LeagueStandingRow>();
  for (const team of tournament.teams) {
    rows.set(team.id, {
      rank: 0,
      teamId: team.id,
      teamName: team.name,
      countryCode: team.countryCode,
      confederation: team.confederation,
      fifaRank: team.fifaRank,
      rankingType: team.rankingType,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0
    });
  }
  for (const round of tournament.rounds) {
    for (const match of round.matches) {
      if (
        match.firstGoals === null ||
        match.secondGoals === null ||
        match.secondTeamId === null
      ) {
        continue;
      }
      const first = rows.get(match.firstTeamId)!;
      const second = rows.get(match.secondTeamId)!;
      first.played += 1;
      second.played += 1;
      first.goalsFor += match.firstGoals;
      first.goalsAgainst += match.secondGoals;
      second.goalsFor += match.secondGoals;
      second.goalsAgainst += match.firstGoals;
      first.goalDifference = first.goalsFor - first.goalsAgainst;
      second.goalDifference = second.goalsFor - second.goalsAgainst;
      if (match.firstGoals > match.secondGoals) {
        first.won += 1;
        first.points += 3;
        second.lost += 1;
      } else if (match.firstGoals < match.secondGoals) {
        second.won += 1;
        second.points += 3;
        first.lost += 1;
      } else {
        first.drawn += 1;
        second.drawn += 1;
        first.points += 1;
        second.points += 1;
      }
    }
  }
  const order = new Map(tournament.teams.map((t, i) => [t.id, i]));
  return [...rows.values()]
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        b.won - a.won ||
        (order.get(a.teamId) ?? 0) - (order.get(b.teamId) ?? 0)
    )
    .map((row, index) => ({ ...row, rank: index + 1 }));
};

export const leagueStandings = (
  tournament: LeagueTournament
): LeagueStandingRow[] => standingsFor(tournament);

export const leagueChampion = (
  tournament: LeagueTournament
): AmericanTeam | null => {
  const complete = tournament.rounds.every((round) =>
    round.matches.every((m) => m.firstGoals !== null)
  );
  if (!complete) return null;
  const top = standingsFor(tournament)[0];
  return top ? teamById(tournament, top.teamId) : null;
};

export const leagueInfo = (tournament: LeagueTournament) => {
  const matchCount = tournament.rounds.reduce(
    (count, round) => count + round.matches.length,
    0
  );
  const playedCount = tournament.rounds.reduce(
    (sum, round) =>
      sum + round.matches.filter((match) => match.firstGoals !== null).length,
    0
  );
  const complete = playedCount === matchCount;
  return {
    format: tournament.format,
    teamCount: tournament.teams.length,
    roundCount: tournament.rounds.length,
    matchCount,
    playedCount,
    matchesPlayed: playedCount,
    matchesTotal: matchCount,
    roundsTotal: tournament.rounds.length,
    complete,
    championTeamId: complete
      ? leagueStandings(tournament)[0]?.teamId
      : undefined
  };
};
