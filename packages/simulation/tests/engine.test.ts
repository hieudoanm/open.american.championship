import { describe, expect, it } from 'vitest';
import {
  createLeague,
  createRng,
  hashString,
  leagueChampion,
  leagueInfo,
  leagueStandings,
  simulateMatch,
  simulateWholeLeague,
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
  flagUrl: ''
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
});

describe('league', () => {
  it('creates a full round robin for even team counts', () => {
    const league = createLeague(TEAMS, 'seed-1');
    expect(leagueInfo(league)).toEqual({
      format: 'ROUND_ROBIN_LEAGUE',
      teamCount: 6,
      roundCount: 5,
      matchCount: 15,
      playedCount: 0
    });
    expect(league.rounds.every((r) => r.matches.length === 3)).toBe(true);
    expect(league.rounds.every((r) => r.byeTeamId === null)).toBe(true);
  });

  it('gives each odd-count team exactly one bye', () => {
    const league = createLeague([...TEAMS, team('chi', 'Chile', 20)], 's');
    expect(leagueInfo(league).roundCount).toBe(7);
    const byes = league.rounds.map((r) => r.byeTeamId).filter(Boolean);
    expect(new Set(byes).size).toBe(7);
  });

  it('simulates the full league deterministically to a champion', () => {
    const a = simulateWholeLeague(createLeague(TEAMS, 'champ'));
    const b = simulateWholeLeague(createLeague(TEAMS, 'champ'));
    expect(a).toEqual(b);
    const standings = leagueStandings(a);
    expect(standings).toHaveLength(6);
    expect(standings[0].rank).toBe(1);
    expect(standings.every((r) => r.played === 5)).toBe(true);
    const champion = leagueChampion(a);
    expect(champion?.id).toBe(standings[0].teamId);
    expect(leagueInfo(a).playedCount).toBe(15);
  });
});
