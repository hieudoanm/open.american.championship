import { describe, expect, it } from 'vitest';
import {
  AMERICAN_CUP_AUTO_SEEDS,
  AMERICAN_CUP_QUALIFYING_MATCHES,
  AMERICAN_CUP_TEAM_COUNT,
  AMERICAN_CUP_TOTAL_MATCHES,
  AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT,
  AMERICAN_LEAGUE_MATCH_COUNT,
  AMERICAN_THREE_DIVISION_KNOCKOUT_MATCH_COUNT,
  AMERICAN_THREE_DIVISION_LEAGUE_MATCH_COUNT,
  AMERICAN_TEAMS,
  AMERICAN_TEAM_COUNT,
  createAmericanCup,
  createAmericanDivisionalLeague,
  createAmericanThreeDivisionLeague,
  createLeague,
  createRng,
  divisionalLeagueInfo,
  divisionalMovement,
  hashString,
  leagueChampion,
  leagueInfo,
  leagueStandings,
  simulateAmericanCupRound,
  simulateMatch,
  simulateWholeAmericanCup,
  simulateWholeAmericanDivisionalLeague,
  simulateWholeAmericanThreeDivisionLeague,
  simulateWholeThreeDivisionLeague,
  simulateWholeDivisionalLeague,
  simulateWholeLeague,
  threeDivisionLeagueInfo,
  threeDivisionMovement,
  type AmericanTeam
} from '../src/index.js';

const team = (
  id: string,
  name: string,
  fifaRank: number,
  confederation: AmericanTeam['confederation'] = 'CONMEBOL'
): AmericanTeam => ({
  id,
  fifaTeamId: id,
  name,
  countryCode: id.toUpperCase(),
  confederation,
  fifaRank,
  previousRank: fifaRank,
  totalPoints: 0,
  ratedMatches: 0,
  flagUrl: '',
  rankingType: 'FIFA'
});

const TEAMS = [
  team('bra', 'Brazil', 5),
  team('arg', 'Argentina', 3),
  team('uru', 'Uruguay', 11),
  team('col', 'Colombia', 13),
  team('usa', 'United States', 14, 'CONCACAF'),
  team('mex', 'Mexico', 15, 'CONCACAF')
];

describe('random', () => {
  it('is deterministic for the same seed', () => {
    const a = createRng('seed-1');
    const b = createRng('seed-1');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('hashes strings stably', () => {
    expect(hashString('abc')).toBe(hashString('abc'));
    expect(hashString('abc')).not.toBe(hashString('abd'));
  });
});

describe('match', () => {
  it('is deterministic per match id and seed', () => {
    const first = simulateMatch(TEAMS[0], TEAMS[1], 'm1', 's1');
    const second = simulateMatch(TEAMS[0], TEAMS[1], 'm1', 's1');
    expect(first).toEqual(second);
    expect(first.firstGoals).toBeGreaterThanOrEqual(0);
  });

  it('always produces a winner in decisive mode', () => {
    for (let index = 0; index < 20; index += 1) {
      const score = simulateMatch(
        TEAMS[0],
        TEAMS[1],
        `decisive-${index}`,
        's1',
        0.35,
        true
      );
      expect(score.winnerSide).toMatch(/FIRST|SECOND/);
      if (score.decidedBy === 'PENALTIES') {
        expect(score.penaltyFirstGoals).not.toBe(score.penaltySecondGoals);
      } else {
        expect(score.firstGoals).not.toBe(score.secondGoals);
      }
    }
  });
});

describe('round-robin league', () => {
  it('creates a full round robin for even team counts', () => {
    const league = createLeague(TEAMS, 'seed-1');
    expect(leagueInfo(league)).toMatchObject({
      format: 'ROUND_ROBIN_LEAGUE',
      teamCount: 6,
      roundCount: 5,
      matchCount: 15,
      playedCount: 0,
      complete: false
    });
    expect(league.rounds.every((round) => round.matches.length === 3)).toBe(
      true
    );
    expect(league.rounds.every((round) => round.byeTeamId === null)).toBe(true);
  });

  it('gives each odd-count team exactly one bye', () => {
    const league = createLeague([...TEAMS, team('chi', 'Chile', 20)], 's');
    expect(leagueInfo(league).roundCount).toBe(7);
    const byes = league.rounds.map((round) => round.byeTeamId).filter(Boolean);
    expect(new Set(byes).size).toBe(7);
  });

  it('simulates the full league deterministically to a champion', () => {
    const first = simulateWholeLeague(createLeague(TEAMS, 'champ'));
    const second = simulateWholeLeague(createLeague(TEAMS, 'champ'));
    expect(first).toEqual(second);
    const standings = leagueStandings(first);
    expect(standings).toHaveLength(6);
    expect(standings[0].rank).toBe(1);
    expect(standings.every((row) => row.played === 5)).toBe(true);
    expect(
      standings.every(
        (row) => row.goalDifference === row.goalsFor - row.goalsAgainst
      )
    ).toBe(true);
    const champion = leagueChampion(first);
    expect(champion?.id).toBe(standings[0].teamId);
    expect(leagueInfo(first).playedCount).toBe(15);
  });
});

describe('American ranking snapshot', () => {
  it('contains 51 associations: 41 CONCACAF and 10 CONMEBOL', () => {
    expect(AMERICAN_TEAMS).toHaveLength(AMERICAN_TEAM_COUNT);
    expect(AMERICAN_TEAM_COUNT).toBe(51);
    expect(
      AMERICAN_TEAMS.filter((entry) => entry.confederation === 'CONCACAF')
    ).toHaveLength(41);
    expect(
      AMERICAN_TEAMS.filter((entry) => entry.confederation === 'CONMEBOL')
    ).toHaveLength(10);
    expect(
      AMERICAN_TEAMS.filter((entry) => entry.rankingType === 'ESTIMATED')
    ).toHaveLength(6);
    for (let index = 1; index < AMERICAN_TEAMS.length; index += 1) {
      expect(AMERICAN_TEAMS[index].fifaRank).toBeGreaterThan(
        AMERICAN_TEAMS[index - 1].fifaRank
      );
    }
  });
});

describe('four-division American league', () => {
  it('splits 51 teams into seeded 13/13/13/12 divisions', () => {
    const tournament = createAmericanDivisionalLeague('division-shape');
    expect(tournament.divisions.map((division) => division.id)).toEqual([
      'A',
      'B',
      'C',
      'D'
    ]);
    expect(
      tournament.divisions.map((division) => division.league.teams.length)
    ).toEqual([13, 13, 13, 12]);
    expect(tournament.divisions[0].league.teams[0].name).toBe('Argentina');
    expect(tournament.divisions[3].league.teams.at(-1)?.name).toBe('Anguilla');
    expect(divisionalLeagueInfo(tournament)).toMatchObject({
      leagueMatchesPlayed: 0,
      leagueMatchesTotal: AMERICAN_LEAGUE_MATCH_COUNT,
      knockoutMatchesPlayed: 0,
      knockoutMatchesTotal: AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT
    });
  });

  it('uses a single round robin in every division', () => {
    const tournament = createAmericanDivisionalLeague('division-round-robin');
    for (const division of tournament.divisions) {
      const count = division.league.teams.length;
      const pairings = new Set<string>();
      const appearances = new Map<string, number>();
      for (const round of division.league.rounds) {
        for (const match of round.matches) {
          if (!match.secondTeamId) continue;
          const key = [match.firstTeamId, match.secondTeamId].sort().join(':');
          expect(pairings.has(key)).toBe(false);
          pairings.add(key);
          appearances.set(
            match.firstTeamId,
            (appearances.get(match.firstTeamId) ?? 0) + 1
          );
          appearances.set(
            match.secondTeamId,
            (appearances.get(match.secondTeamId) ?? 0) + 1
          );
        }
      }
      expect(pairings.size).toBe((count * (count - 1)) / 2);
      for (const divisionTeam of division.league.teams) {
        expect(appearances.get(divisionTeam.id)).toBe(count - 1);
      }
    }
  });

  it('resolves qualifiers, playoffs, movement markers and a champion deterministically', () => {
    const first = simulateWholeAmericanDivisionalLeague(
      createAmericanDivisionalLeague('division-complete')
    );
    const second = simulateWholeAmericanDivisionalLeague(
      createAmericanDivisionalLeague('division-complete')
    );
    expect(first).toEqual(second);
    const info = divisionalLeagueInfo(first);
    expect(info.leagueMatchesPlayed).toBe(AMERICAN_LEAGUE_MATCH_COUNT);
    expect(info.knockoutMatchesPlayed).toBe(
      AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT
    );
    expect(info.complete).toBe(true);
    expect(info.championTeamId).toBeDefined();
    expect(first.matches.every((match) => match.status === 'COMPLETED')).toBe(
      true
    );

    const divisionA = first.divisions[0];
    const table = leagueStandings(divisionA.league);
    const semiFinalists = new Set(
      first.matches
        .filter((match) => match.stage === 'SEMI_FINALS')
        .flatMap((match) => [match.firstTeamId, match.secondTeamId])
    );
    expect(semiFinalists.size).toBe(4);
    expect(semiFinalists.has(table[0].teamId)).toBe(true);
    expect(semiFinalists.has(table[1].teamId)).toBe(true);

    for (const divisionId of ['B', 'C', 'D'] as const) {
      const movement = divisionalMovement(first, divisionId);
      expect(movement.automaticPromotionTeamIds).toHaveLength(2);
      expect(movement.playoffTeamIds).toHaveLength(4);
      const playoffMatches = first.matches.filter(
        (match) =>
          match.stage === 'PROMOTION_PLAYOFF' && match.divisionId === divisionId
      );
      expect(playoffMatches).toHaveLength(3);
    }
    for (const divisionId of ['A', 'B', 'C', 'D'] as const) {
      const movement = divisionalMovement(first, divisionId);
      expect(movement.relegatedTeamIds).toHaveLength(3);
      expect(movement.relegationPlayoffTeamIds).toHaveLength(4);
      const relegationMatches = first.matches.filter(
        (match) =>
          match.stage === 'RELEGATION_PLAYOFF' &&
          match.divisionId === divisionId
      );
      expect(relegationMatches).toHaveLength(3);
      expect(
        relegationMatches.every((match) => match.status === 'COMPLETED')
      ).toBe(true);
    }
  });

  it('does not assign knockout teams before division A finishes', () => {
    const tournament = createAmericanDivisionalLeague('division-gating');
    expect(
      tournament.matches.every(
        (match) =>
          match.firstTeamId === undefined && match.secondTeamId === undefined
      )
    ).toBe(true);
    const leagueOnly = simulateWholeDivisionalLeague(tournament);
    const aPlayoff = leagueOnly.matches.find((match) => match.id === 'a-cp-1');
    expect(aPlayoff?.firstTeamId).toBeDefined();
    expect(aPlayoff?.secondTeamId).toBeDefined();
  });
});

describe('three-division American league', () => {
  it('splits 51 teams into seeded 16/16/19 divisions', () => {
    const tournament = createAmericanThreeDivisionLeague('division3-shape');
    expect(tournament.divisions.map((division) => division.id)).toEqual([
      'A',
      'B',
      'C'
    ]);
    expect(
      tournament.divisions.map((division) => division.league.teams.length)
    ).toEqual([16, 16, 19]);
    expect(tournament.divisions[0].league.teams[0].name).toBe('Argentina');
    expect(tournament.divisions[2].league.teams.at(-1)?.name).toBe('Anguilla');
    expect(threeDivisionLeagueInfo(tournament)).toMatchObject({
      leagueMatchesPlayed: 0,
      leagueMatchesTotal: AMERICAN_THREE_DIVISION_LEAGUE_MATCH_COUNT,
      knockoutMatchesPlayed: 0,
      knockoutMatchesTotal: AMERICAN_THREE_DIVISION_KNOCKOUT_MATCH_COUNT
    });
  });

  it('uses a single round robin in every division', () => {
    const tournament = createAmericanThreeDivisionLeague('division3-rr');
    for (const division of tournament.divisions) {
      const count = division.league.teams.length;
      const pairings = new Set<string>();
      const appearances = new Map<string, number>();
      for (const round of division.league.rounds) {
        for (const match of round.matches) {
          const key = [match.firstTeamId, match.secondTeamId].sort().join(':');
          expect(pairings.has(key)).toBe(false);
          pairings.add(key);
          appearances.set(
            match.firstTeamId,
            (appearances.get(match.firstTeamId) ?? 0) + 1
          );
          appearances.set(
            match.secondTeamId,
            (appearances.get(match.secondTeamId) ?? 0) + 1
          );
        }
      }
      expect(pairings.size).toBe((count * (count - 1)) / 2);
      for (const divisionTeam of division.league.teams) {
        expect(appearances.get(divisionTeam.id)).toBe(count - 1);
      }
    }
  });

  it('resolves promotion playoffs, the championship bracket and movement deterministically', () => {
    const first = simulateWholeAmericanThreeDivisionLeague(
      createAmericanThreeDivisionLeague('division3-complete')
    );
    const second = simulateWholeAmericanThreeDivisionLeague(
      createAmericanThreeDivisionLeague('division3-complete')
    );
    expect(first).toEqual(second);
    const info = threeDivisionLeagueInfo(first);
    expect(info.leagueMatchesPlayed).toBe(
      AMERICAN_THREE_DIVISION_LEAGUE_MATCH_COUNT
    );
    expect(info.knockoutMatchesPlayed).toBe(
      AMERICAN_THREE_DIVISION_KNOCKOUT_MATCH_COUNT
    );
    expect(info.complete).toBe(true);
    expect(info.championTeamId).toBeDefined();
    expect(first.matches.every((match) => match.status === 'COMPLETED')).toBe(
      true
    );

    const tableA = leagueStandings(first.divisions[0].league);
    const quarterFinalTeams = new Set(
      first.matches
        .filter((match) => match.stage === 'QUARTER_FINALS')
        .flatMap((match) => [match.firstTeamId, match.secondTeamId])
    );
    expect(quarterFinalTeams.size).toBe(8);
    for (const row of tableA.slice(0, 6)) {
      expect(quarterFinalTeams.has(row.teamId)).toBe(true);
    }

    const championshipPlayoffs = first.matches.filter(
      (match) => match.stage === 'CHAMPIONSHIP_PLAYOFF'
    );
    expect(championshipPlayoffs).toHaveLength(2);
    expect(
      championshipPlayoffs.every((match) => match.status === 'COMPLETED')
    ).toBe(true);
    const playoffPositions = new Map(
      tableA.map((row) => [row.teamId, row.rank])
    );
    const playoffWinners = championshipPlayoffs
      .map((match) => match.winnerTeamId as string)
      .sort(
        (firstId, secondId) =>
          (playoffPositions.get(firstId) ?? 99) -
          (playoffPositions.get(secondId) ?? 99)
      );
    for (const winner of playoffWinners) {
      expect(quarterFinalTeams.has(winner)).toBe(true);
    }
    expect(
      first.matches.find((match) => match.id === 'a-qf-1')?.secondTeamId
    ).toBe(playoffWinners[1]);
    expect(
      first.matches.find((match) => match.id === 'a-qf-4')?.secondTeamId
    ).toBe(playoffWinners[0]);

    expect(
      first.matches.filter((match) => match.stage === 'QUARTER_FINALS')
    ).toHaveLength(4);
    expect(
      first.matches.filter((match) => match.stage === 'SEMI_FINALS')
    ).toHaveLength(2);
    expect(
      first.matches.filter((match) => match.stage === 'FINAL')
    ).toHaveLength(1);

    for (const divisionId of ['B', 'C'] as const) {
      const movement = threeDivisionMovement(first, divisionId);
      expect(movement.playoffTeamIds).toHaveLength(4);
      expect(movement.promotedTeamIds).toHaveLength(3);
      expect(movement.relegatedTeamIds).toHaveLength(3);
      expect(movement.relegationPlayoffTeamIds).toHaveLength(4);
      const playoffMatches = first.matches.filter(
        (match) =>
          match.stage === 'PROMOTION_PLAYOFF' && match.divisionId === divisionId
      );
      expect(playoffMatches).toHaveLength(3);
      expect(
        playoffMatches.every((match) => match.status === 'COMPLETED')
      ).toBe(true);
    }
    for (const divisionId of ['A', 'B', 'C'] as const) {
      const relegationMatches = first.matches.filter(
        (match) =>
          match.stage === 'RELEGATION_PLAYOFF' &&
          match.divisionId === divisionId
      );
      expect(relegationMatches).toHaveLength(3);
      expect(
        relegationMatches.every((match) => match.status === 'COMPLETED')
      ).toBe(true);
      expect(
        threeDivisionMovement(first, divisionId).relegatedTeamIds
      ).toHaveLength(3);
    }
    const movementA = threeDivisionMovement(first, 'A');
    expect(movementA.championshipPlayoffTeamIds).toHaveLength(4);
    expect(movementA.championshipTeamIds).toHaveLength(8);
  });

  it('does not assign knockout teams before divisions finish', () => {
    const tournament = createAmericanThreeDivisionLeague('division3-gating');
    expect(
      tournament.matches.every(
        (match) =>
          match.firstTeamId === undefined && match.secondTeamId === undefined
      )
    ).toBe(true);
    const leagueOnly = simulateWholeThreeDivisionLeague(tournament);
    const championshipPlayoff = leagueOnly.matches.find(
      (match) => match.id === 'a-cp-1'
    );
    expect(championshipPlayoff?.firstTeamId).toBeDefined();
    expect(championshipPlayoff?.secondTeamId).toBeDefined();
    const quarterFinal = leagueOnly.matches.find(
      (match) => match.id === 'a-qf-1'
    );
    expect(quarterFinal?.firstTeamId).toBeDefined();
    expect(quarterFinal?.secondTeamId).toBeUndefined();
  });
});

describe('American cup', () => {
  it('creates 19 qualifying ties and a 32-team knockout bracket', () => {
    const cup = createAmericanCup('cup-shape');
    expect(cup.teams).toHaveLength(AMERICAN_CUP_TEAM_COUNT);
    expect(cup.rounds.QUALIFYING).toHaveLength(AMERICAN_CUP_QUALIFYING_MATCHES);
    expect(cup.rounds.ROUND_OF_32).toHaveLength(16);
    expect(cup.rounds.ROUND_OF_16).toHaveLength(8);
    expect(cup.rounds.QUARTER_FINALS).toHaveLength(4);
    expect(cup.rounds.SEMI_FINALS).toHaveLength(2);
    expect(cup.rounds.FINAL).toHaveLength(1);
    expect(cup.matches).toHaveLength(AMERICAN_CUP_TOTAL_MATCHES);

    const qualifying = cup.rounds.QUALIFYING.map((id) =>
      cup.matches.find((match) => match.id === id)!
    );
    expect(qualifying[0].firstTeamId).toBe(
      cup.teams[AMERICAN_CUP_AUTO_SEEDS].id
    );
    expect(qualifying[0].secondTeamId).toBe(cup.teams[50].id);
    expect(qualifying[18].firstTeamId).toBe(cup.teams[31].id);
    expect(qualifying[18].secondTeamId).toBe(cup.teams[32].id);
  });

  it('advances 19 qualifying winners into the round of 32', () => {
    let cup = createAmericanCup('cup-qualifying');
    cup = simulateAmericanCupRound(cup, 'QUALIFYING');
    const qualifiers = cup.rounds.QUALIFYING.map((id) =>
      cup.matches.find((match) => match.id === id)!
    );
    expect(qualifiers.every((match) => match.status === 'COMPLETED')).toBe(
      true
    );
    const r32 = cup.rounds.ROUND_OF_32.map((id) =>
      cup.matches.find((match) => match.id === id)!
    );
    expect(
      r32.every((match) => Boolean(match.firstTeamId && match.secondTeamId))
    ).toBe(true);
  });

  it('simulates the cup deterministically to a champion', () => {
    const first = simulateWholeAmericanCup(createAmericanCup('cup-complete'));
    const second = simulateWholeAmericanCup(createAmericanCup('cup-complete'));
    expect(first).toEqual(second);
    expect(first.status).toBe('COMPLETED');
    expect(first.championTeamId).toBeDefined();
    expect(first.matches.every((match) => match.status === 'COMPLETED')).toBe(
      true
    );
    expect(first.matches.every((match) => Boolean(match.winnerTeamId))).toBe(
      true
    );
  });
});
