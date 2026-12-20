import { describe, expect, it } from 'vitest';
import {
  americanCupInfo,
  createAmericanCup,
  createAmericanDivisionalLeague,
  createAmericanThreeDivisionLeague,
  createLeague,
  divisionalMovement,
  leagueChampion,
  pick,
  simulateAmericanCupMatch,
  simulateDivisionalKnockoutMatch,
  simulateDivisionalLeagueMatch,
  simulateLeagueMatch,
  simulateLeagueRound,
  simulateMatch,
  simulateThreeDivisionKnockoutMatch,
  simulateThreeDivisionLeagueMatch,
  threeDivisionMovement,
  type AmericanTeam,
  type DivisionId,
  type ThreeDivisionId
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

describe('random and match edge cases', () => {
  it('picks deterministic indexes across the full unit interval', () => {
    expect(pick(() => 0, ['first', 'second'])).toBe('first');
    expect(pick(() => 0.999999, ['first', 'second'])).toBe('second');
  });

  it('supports zero-variance matches without consuming jitter randomness', () => {
    const first = simulateMatch(TEAMS[0], TEAMS[1], 'zero-variance', 'seed', 0);
    const second = simulateMatch(
      TEAMS[0],
      TEAMS[1],
      'zero-variance',
      'seed',
      0
    );
    expect(first).toEqual(second);
    expect(first.expectedGoalsFirst).toBeGreaterThan(0);
    expect(first.expectedGoalsSecond).toBeGreaterThan(0);
  });

  it('covers extra-time and penalty outcomes explicitly', () => {
    const penalties = simulateMatch(
      TEAMS[0],
      TEAMS[1],
      'decisive-0',
      's1',
      0.35,
      true
    );
    expect(penalties.decidedBy).toBe('PENALTIES');
    expect(penalties.penaltyFirstGoals).toBeDefined();
    expect(penalties.penaltySecondGoals).toBeDefined();

    const extraTime = simulateMatch(
      TEAMS[0],
      TEAMS[1],
      'decisive-8',
      's1',
      0.35,
      true
    );
    expect(extraTime.decidedBy).toBe('EXTRA_TIME');
    expect(extraTime.extraTimeFirstGoals).toBeDefined();
    expect(extraTime.extraTimeSecondGoals).toBeDefined();
    expect(extraTime.penaltyFirstGoals).toBeUndefined();
  });
});

describe('generic league edge cases', () => {
  it('rejects unknown matches and rounds', () => {
    const league = createLeague(TEAMS, 'league-errors');
    expect(() => simulateLeagueMatch(league, 'missing')).toThrow(
      'Unknown match id: missing'
    );
    expect(() => simulateLeagueRound(league, 99)).toThrow('Unknown round: 99');
  });

  it('returns played matches unchanged and has no champion before completion', () => {
    const league = createLeague(TEAMS, 'league-noop');
    const matchId = league.rounds[0].matches[0].id;
    const played = simulateLeagueMatch(league, matchId);
    expect(simulateLeagueMatch(played, matchId)).toBe(played);
    expect(leagueChampion(league)).toBeNull();
  });

  it('handles an empty league without inventing a champion', () => {
    const empty = createLeague([], 'empty-league');
    expect(empty.rounds).toHaveLength(0);
    expect(leagueChampion(empty)).toBeNull();
  });
});

describe('American cup edge cases', () => {
  it('rejects an incorrect team count and unknown cup match', () => {
    expect(() => createAmericanCup('bad-cup', TEAMS)).toThrow(
      'Expected 51 American teams, received 6'
    );
    const cup = createAmericanCup('cup-errors');
    expect(() => simulateAmericanCupMatch(cup, 'missing')).toThrow(
      'Unknown cup match missing'
    );
  });

  it('returns incomplete or already-played cup matches unchanged', () => {
    const cup = createAmericanCup('cup-noop');
    expect(simulateAmericanCupMatch(cup, 'amcup-r32-1')).toBe(cup);

    const firstQualifying = cup.rounds.QUALIFYING[0];
    const played = simulateAmericanCupMatch(cup, firstQualifying);
    expect(simulateAmericanCupMatch(played, firstQualifying)).toBe(played);
  });

  it('reports zero average goals before any cup match is played', () => {
    const info = americanCupInfo(createAmericanCup('cup-info'));
    expect(info.matchesPlayed).toBe(0);
    expect(info.goals).toBe(0);
    expect(info.averageGoals).toBe(0);
    expect(info.complete).toBe(false);
  });
});

describe('four-division league edge cases', () => {
  it('rejects wrong team counts, unknown divisions and unknown match ids', () => {
    expect(() => createAmericanDivisionalLeague('bad-four', TEAMS)).toThrow(
      'Expected 51 American teams, received 6'
    );
    const tournament = createAmericanDivisionalLeague('four-errors');
    expect(() =>
      simulateDivisionalLeagueMatch(tournament, 'X' as DivisionId, 'r1-m1')
    ).toThrow('Unknown division X');
    expect(() =>
      simulateDivisionalLeagueMatch(tournament, 'A', 'missing')
    ).toThrow('Unknown match id: missing');
    expect(() =>
      simulateDivisionalKnockoutMatch(tournament, 'missing')
    ).toThrow('Unknown knockout match missing');
  });

  it('returns knockout matches unchanged when incomplete or already played', () => {
    const tournament = createAmericanDivisionalLeague('four-noop');
    expect(simulateDivisionalKnockoutMatch(tournament, 'a-cp-1')).toBe(
      tournament
    );

    const leagueDone = structuredClone(tournament);
    for (const division of leagueDone.divisions) {
      for (const round of division.league.rounds) {
        for (const match of round.matches) {
          match.firstGoals = 1;
          match.secondGoals = 0;
        }
      }
    }
    const movement = divisionalMovement(leagueDone, 'B');
    expect(movement.relegatedTeamIds).toHaveLength(2);
    expect(movement.automaticPromotionTeamIds).toHaveLength(2);
  });
});

describe('three-division league edge cases', () => {
  it('rejects wrong team counts, unknown divisions and unknown match ids', () => {
    expect(() => createAmericanThreeDivisionLeague('bad-three', TEAMS)).toThrow(
      'Expected 51 American teams, received 6'
    );
    const tournament = createAmericanThreeDivisionLeague('three-errors');
    expect(() =>
      simulateThreeDivisionLeagueMatch(
        tournament,
        'D' as ThreeDivisionId,
        'r1-m1'
      )
    ).toThrow('Unknown division D');
    expect(() =>
      simulateThreeDivisionLeagueMatch(tournament, 'A', 'missing')
    ).toThrow('Unknown match id: missing');
    expect(() =>
      simulateThreeDivisionKnockoutMatch(tournament, 'missing')
    ).toThrow('Unknown knockout match missing');
  });

  it('returns knockout matches unchanged when incomplete and reports incomplete movement', () => {
    const tournament = createAmericanThreeDivisionLeague('three-noop');
    expect(simulateThreeDivisionKnockoutMatch(tournament, 'a-cp-1')).toBe(
      tournament
    );

    const leagueDone = structuredClone(tournament);
    for (const division of leagueDone.divisions) {
      for (const round of division.league.rounds) {
        for (const match of round.matches) {
          match.firstGoals = 1;
          match.secondGoals = 0;
        }
      }
    }
    const movement = threeDivisionMovement(leagueDone, 'A');
    expect(movement.relegatedTeamIds).toHaveLength(2);
    expect(movement.championshipTeamIds).toHaveLength(6);
    expect(movement.championshipPlayoffTeamIds).toHaveLength(4);
  });
});
