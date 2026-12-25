// Compact-league adapter. All fixture creation, match simulation, standings,
// and completion logic is evaluated by the Rust/WASM engine; this module
// supplies only serializable types and participant mapping.

import leagueParticipants from "@/data/europe_league_participants.json";
import { simulationWasm } from "@/lib/simulation/wasm";
import type { Participant } from "../participants";

export interface RatedClub {
  id: string;
  name: string;
  country: string;
  rating: number;
}

export const LEAGUE_CLUBS = 16;
export const LEAGUE_ROUNDS = 15;
export const LEAGUE_PARTICIPANTS = leagueParticipants as Participant[];

export interface LeagueMatch {
  home: number;
  away: number;
  homeGoals: number | null;
  awayGoals: number | null;
}

export interface LeagueRound {
  number: number;
  matches: LeagueMatch[];
}

export interface League {
  seed: number;
  clubs: RatedClub[];
  rounds: LeagueRound[];
}

export interface LeagueStanding {
  rank: number;
  club: number;
  name: string;
  country: string;
  rating: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  gf: number;
  ga: number;
  gd: number;
  points: number;
  homePlayed: number;
  awayPlayed: number;
}

export interface LeagueInfo {
  seed: number;
  clubs: number;
  roundsTotal: number;
  matchesPlayed: number;
  matchesTotal: number;
  currentRound: number | null;
  complete: boolean;
  champion: string | null;
}

function parse<T>(json: string): T {
  return JSON.parse(json) as T;
}

function state(league: League): string {
  return JSON.stringify(league);
}

/** The 16 league participants as rated clubs (strongest first). */
export function leagueClubs(
  list: Participant[] = LEAGUE_PARTICIPANTS,
): RatedClub[] {
  return [...list]
    .sort((a, b) => b.rating - a.rating)
    .slice(0, LEAGUE_CLUBS)
    .map((participant) => ({
      id: participant.id,
      name: participant.name,
      country: participant.association,
      rating: participant.rating,
    }));
}

export function createLeague(
  seed: number,
  clubs?: RatedClub[],
  double = false,
): League {
  return parse(
    simulationWasm().europeNewLeague(
      JSON.stringify(clubs ?? leagueClubs()),
      BigInt(seed),
      double,
    ),
  );
}

export function simulateLeagueMatchAt(
  league: League,
  round: number,
  m: number,
): League {
  return parse(
    simulationWasm().europeSimulateLeagueMatch(state(league), round, m),
  );
}

export function simulateLeagueRound(league: League, round: number): League {
  return parse(
    simulationWasm().europeSimulateLeagueRound(state(league), round),
  );
}

export function recordLeagueResult(
  league: League,
  round: number,
  m: number,
  homeGoals: number,
  awayGoals: number,
): League {
  return parse(
    simulationWasm().europeRecordLeagueResult(
      state(league),
      round,
      m,
      homeGoals,
      awayGoals,
    ),
  );
}

export function leagueStandings(league: League): LeagueStanding[] {
  return parse(simulationWasm().europeLeagueStandings(state(league)));
}

export function leagueInfo(league: League): LeagueInfo {
  return parse(simulationWasm().europeLeagueInfo(state(league)));
}
