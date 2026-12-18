export interface AmericanTeam {
  id: string;
  fifaTeamId: string;
  name: string;
  countryCode: string;
  confederation: 'CONCACAF' | 'CONMEBOL';
  fifaRank: number;
  previousRank: number;
  totalPoints: number;
  ratedMatches: number;
  flagUrl: string;
}

export interface LeagueMatch {
  id: string;
  round: number;
  firstTeamId: string;
  secondTeamId: string | null;
  firstGoals: number | null;
  secondGoals: number | null;
}

export interface LeagueRound {
  number: number;
  matches: LeagueMatch[];
  byeTeamId: string | null;
}

export interface LeagueTournament {
  format: 'ROUND_ROBIN_LEAGUE';
  id: string;
  name: string;
  seed: string;
  teams: AmericanTeam[];
  rounds: LeagueRound[];
  championTeamId: string | null;
}

export interface LeagueStandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}
