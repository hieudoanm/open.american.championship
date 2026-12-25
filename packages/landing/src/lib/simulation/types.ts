export interface AmericanTeam {
  id: string;
  fifaTeamId: string;
  name: string;
  countryCode: string;
  confederation: "CONCACAF" | "CONMEBOL" | "AFC" | "CAF" | "OFC" | "UEFA";
  fifaRank: number;
  previousRank: number;
  totalPoints: number;
  ratedMatches: number;
  flagUrl: string;
  rankingType: "FIFA" | "ESTIMATED";
}

export interface LeagueMatch {
  id: string;
  round: number;
  firstTeamId: string;
  secondTeamId: string;
  firstGoals: number | null;
  secondGoals: number | null;
  expectedGoalsFirst?: number;
  expectedGoalsSecond?: number;
}

export interface LeagueRound {
  number: number;
  matches: LeagueMatch[];
  byeTeamId: string | null;
}

export interface LeagueTournament {
  format: "ROUND_ROBIN_LEAGUE" | "OCEANIA_LEAGUE";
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
  countryCode: string;
  confederation: AmericanTeam["confederation"];
  fifaRank: number;
  rankingType: AmericanTeam["rankingType"];
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export type DecisionType = "REGULATION" | "EXTRA_TIME" | "PENALTIES";
export type DivisionId = "A" | "B" | "C" | "D";
export type KnockoutStatus = "SCHEDULED" | "COMPLETED";

export interface DivisionLeague {
  id: DivisionId;
  label: string;
  league: LeagueTournament;
}

export interface DivisionPositionQualifier {
  divisionId: DivisionId;
  position: number;
}

export type LeagueKnockoutStage =
  | "PROMOTION_PLAYOFF"
  | "CHAMPIONSHIP_PLAYOFF"
  | "RELEGATION_PLAYOFF"
  | "QUARTER_FINALS"
  | "SEMI_FINALS"
  | "FINAL";

export interface LeagueKnockoutMatch {
  id: string;
  stage: LeagueKnockoutStage;
  divisionId?: DivisionId;
  matchNumber: number;
  label: string;
  status: KnockoutStatus;
  firstTeamId?: string;
  secondTeamId?: string;
  firstSource?: string;
  secondSource?: string;
  firstQualifier?: DivisionPositionQualifier;
  secondQualifier?: DivisionPositionQualifier;
  winnerTarget?: { matchId: string; slot: "first" | "second" };
  loserTarget?: { matchId: string; slot: "first" | "second" };
  firstScore?: number;
  secondScore?: number;
  extraTimeFirstScore?: number;
  extraTimeSecondScore?: number;
  penaltyFirstScore?: number;
  penaltySecondScore?: number;
  expectedGoalsFirst?: number;
  expectedGoalsSecond?: number;
  winnerTeamId?: string;
  decidedBy?: DecisionType;
}

export interface DivisionalTournament {
  format: "FOUR_DIVISION_LEAGUE";
  id: string;
  name: string;
  seed: string;
  rankingSnapshotDate: string;
  teams: AmericanTeam[];
  divisions: DivisionLeague[];
  matches: LeagueKnockoutMatch[];
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  championTeamId?: string;
}

export interface ThreeDivisionalTournament {
  format: "THREE_DIVISION_LEAGUE";
  id: string;
  name: string;
  seed: string;
  rankingSnapshotDate: string;
  teams: AmericanTeam[];
  divisions: DivisionLeague[];
  matches: LeagueKnockoutMatch[];
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  championTeamId?: string;
}

export type AfricanDivisionId = "A" | "B" | "C";

export interface AfricanDivisionalTournament {
  format: "AFRICAN_THREE_DIVISION_LEAGUE";
  id: string;
  name: string;
  season: number;
  seed: string;
  rankingSnapshotDate: string;
  teams: AmericanTeam[];
  divisions: DivisionLeague[];
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  championTeamId?: string;
}

export interface AfricanDivisionalLeagueInfo {
  season: number;
  teamCount: number;
  divisionCount: number;
  matchCount: number;
  playedCount: number;
  complete: boolean;
  completedDivisions: number;
  championTeamId?: string;
}

export interface AfricanDivisionMovement {
  divisionId: AfricanDivisionId;
  championTeamId?: string;
  promotedTeamIds: string[];
  relegatedTeamIds: string[];
}

export type UefaDivisionId = "A" | "B" | "C";

export interface UefaDivisionalTournament {
  format: "UEFA_THREE_DIVISION_LEAGUE";
  id: string;
  name: string;
  season: number;
  seed: string;
  rankingSnapshotDate: string;
  teams: AmericanTeam[];
  divisions: DivisionLeague[];
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  championTeamId?: string;
}

export interface UefaDivisionalLeagueInfo {
  season: number;
  teamCount: number;
  divisionCount: number;
  matchCount: number;
  playedCount: number;
  complete: boolean;
  completedDivisions: number;
  championTeamId?: string;
}

export interface UefaDivisionMovement {
  divisionId: UefaDivisionId;
  championTeamId?: string;
  promotedTeamIds: string[];
  relegatedTeamIds: string[];
}

export type CupRound =
  | "QUALIFYING"
  | "ROUND_OF_32"
  | "ROUND_OF_16"
  | "QUARTER_FINALS"
  | "SEMI_FINALS"
  | "FINAL";

export interface CupMatch {
  id: string;
  round: CupRound;
  matchNumber: number;
  label: string;
  status: KnockoutStatus;
  firstTeamId?: string;
  secondTeamId?: string;
  firstSource?: string;
  secondSource?: string;
  firstScore?: number;
  secondScore?: number;
  extraTimeFirstScore?: number;
  extraTimeSecondScore?: number;
  penaltyFirstScore?: number;
  penaltySecondScore?: number;
  expectedGoalsFirst?: number;
  expectedGoalsSecond?: number;
  winnerTeamId?: string;
  decidedBy?: DecisionType;
}

export interface CupTournament {
  format: "AMERICAN_CUP" | "AFRICAN_CUP" | "OCEANIA_CUP" | "UEFA_CUP";
  id: string;
  name: string;
  seed: string;
  rankingSnapshotDate: string;
  teams: AmericanTeam[];
  matches: CupMatch[];
  rounds: Partial<Record<CupRound, string[]>>;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  currentRound: CupRound;
  championTeamId?: string;
}

export type ThreeDivisionId = "A" | "B" | "C";

export interface TeamRatings {
  overall: number;
  attack: number;
  defense: number;
  goalkeeper: number;
}

export interface MatchScore {
  firstGoals: number;
  secondGoals: number;
  extraTimeFirstGoals?: number;
  extraTimeSecondGoals?: number;
  penaltyFirstGoals?: number;
  penaltySecondGoals?: number;
  expectedGoalsFirst: number;
  expectedGoalsSecond: number;
  winnerSide?: "FIRST" | "SECOND";
  decidedBy: DecisionType;
}

export interface LeagueInfo {
  format: LeagueTournament["format"];
  teamCount: number;
  roundCount: number;
  matchCount: number;
  playedCount: number;
  matchesPlayed: number;
  matchesTotal: number;
  roundsTotal: number;
  complete: boolean;
  championTeamId?: string;
}

export interface CupInfo {
  matchesPlayed: number;
  matchesTotal: number;
  currentRound: CupRound;
  currentRoundLabel: string;
  complete: boolean;
  championTeamId?: string;
  goals: number;
  averageGoals: number;
}

export interface DivisionalLeagueInfo {
  leagueMatchesPlayed: number;
  leagueMatchesTotal: number;
  knockoutMatchesPlayed: number;
  knockoutMatchesTotal: number;
  matchesPlayed: number;
  matchesTotal: number;
  leagueComplete: boolean;
  complete: boolean;
  championTeamId?: string;
}

export interface ThreeDivisionLeagueInfo {
  leagueMatchesPlayed: number;
  leagueMatchesTotal: number;
  knockoutMatchesPlayed: number;
  knockoutMatchesTotal: number;
  matchesPlayed: number;
  matchesTotal: number;
  leagueComplete: boolean;
  complete: boolean;
  championTeamId?: string;
}

export interface DivisionalMovement {
  automaticPromotionTeamIds: string[];
  playoffTeamIds: string[];
  relegatedTeamIds: string[];
  relegationPlayoffTeamIds: string[];
  championshipAutoTeamIds: string[];
}

export interface ThreeDivisionMovement {
  playoffTeamIds: string[];
  promotedTeamIds: string[];
  relegatedTeamIds: string[];
  relegationPlayoffTeamIds: string[];
  championshipPlayoffTeamIds: string[];
  championshipTeamIds: string[];
}

export interface RoundRobinRound {
  pairings: [string, string][];
  byeTeamId: string | null;
}
