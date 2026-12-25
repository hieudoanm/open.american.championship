export type Confederation =
  "UEFA" | "CAF" | "AFC" | "CONCACAF" | "CONMEBOL" | "OFC";

export interface Association {
  id: string;
  fifaTeamId: string;
  name: string;
  countryCode: string;
  confederation: Confederation;
  fifaRank: number;
  previousRank: number;
  totalPoints: number;
  ratedMatches: number;
  flagUrl: string;
}

export type Round =
  | "PRELIMINARY"
  | "ROUND_128"
  | "ROUND_64"
  | "ROUND_32"
  | "ROUND_16"
  | "QUARTER_FINALS"
  | "SEMI_FINALS"
  | "FINAL";

export type MatchStatus =
  "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "POSTPONED";

export type EntryStatus = "ACTIVE" | "ELIMINATED" | "CHAMPION";
export type EntryType = "DIRECT" | "PRELIMINARY";
export type DecisionType = "REGULATION" | "EXTRA_TIME" | "PENALTIES";

export interface SimulationSettings {
  realism: "SIMPLE" | "BALANCED" | "ADVANCED";
  upsetFrequency: "LOW" | "NORMAL" | "HIGH";
  homeAdvantage: "OFF" | "NORMAL" | "STRONG";
  teamForm: boolean;
  extraTime: boolean;
  penalties: boolean;
}

export interface TournamentConfiguration {
  edition: string;
  competitionYear: number;
  randomSeed: string;
  settings: SimulationSettings;
}

export interface TeamRatings {
  overall: number;
  attack: number;
  defense: number;
  goalkeeper: number;
}

export interface TournamentEntry {
  id: string;
  tournamentId: string;
  associationId: string;
  originalFifaRank: number;
  mainBracketSeed?: number;
  entryType: EntryType;
  status: EntryStatus;
  eliminatedInRound?: Round;
}

export interface MatchStatistics {
  possessionHome: number;
  possessionAway: number;
  shotsHome: number;
  shotsAway: number;
  shotsOnTargetHome: number;
  shotsOnTargetAway: number;
  expectedGoalsHome: number;
  expectedGoalsAway: number;
}

export interface SimulationDetails {
  seed: string;
  upset: boolean;
  rankingGap: number;
  homeExpectedGoals: number;
  awayExpectedGoals: number;
}

export interface Match {
  id: string;
  tournamentId: string;
  round: Round;
  matchNumber: number;
  label: string;
  region?: string;
  scheduledDate: string;
  scheduledMonth: number;
  scheduledYear: number;
  status: MatchStatus;
  firstEntryId?: string;
  secondEntryId?: string;
  homeEntryId?: string;
  awayEntryId?: string;
  neutralVenue: boolean;
  stadium: string;
  homeScore?: number;
  awayScore?: number;
  extraTimeHomeScore?: number;
  extraTimeAwayScore?: number;
  penaltyHomeScore?: number;
  penaltyAwayScore?: number;
  winnerEntryId?: string;
  decidedBy?: DecisionType;
  statistics?: MatchStatistics;
  simulation?: SimulationDetails;
}

export interface PreliminaryGroup {
  confederation: Confederation | "CROSS_CONFEDERATION";
  entrantIds: string[];
  matchIds: string[];
}

export interface TournamentCore {
  id: string;
  name: string;
  edition: string;
  competitionYear: number;
  rankingSnapshotDate: string;
  randomSeed: string;
  configuration: TournamentConfiguration;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  currentRound: Round;
  entries: Record<string, TournamentEntry>;
  matches: Record<string, Match>;
  rounds: Record<Round, string[]>;
  preliminaryGroups: PreliminaryGroup[];
  championEntryId?: string;
}

export interface Tournament extends TournamentCore {
  roundSnapshots: Partial<Record<Round, TournamentCore>>;
}

export interface Upset {
  matchId: string;
  round: Round;
  winnerEntryId: string;
  loserEntryId: string;
  winnerRank: number;
  loserRank: number;
  rankingGap: number;
}

export interface TournamentStatistics {
  completedMatches: number;
  totalGoals: number;
  averageGoalsPerMatch: number;
  homeWins: number;
  awayWins: number;
  penaltyShootouts: number;
  extraTimeMatches: number;
  biggestWins: {
    matchId: string;
    winnerEntryId: string;
    loserEntryId: string;
    margin: number;
    score: string;
  }[];
  upsets: Upset[];
  goalsByEntry: {
    entryId: string;
    scored: number;
    conceded: number;
    wins: number;
    losses: number;
  }[];
  confederationWins: Record<string, number>;
  seedSurvival: {
    top10: number;
    top20: number;
    top50: number;
  };
  preliminaryQualifiersByRound: Record<string, number>;
}

export interface ValidationCounts {
  associations: number;
  preliminaryEntrants: number;
  directQualifiers: number;
  preliminaryMatches: number;
  knockoutMatches: number;
  totalMatches: number;
  champion: number;
  eliminated: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  counts: ValidationCounts;
}

export interface LeafRange {
  start: number;
  end: number;
}

export type Quarter = 1 | 2 | 3 | 4 | "FULL";

export interface PositionedMatch {
  match: Match;
  leafStart: number;
  leafEnd: number;
}

export interface PreliminaryAllocation {
  matches: Match[];
  groups: PreliminaryGroup[];
}

export interface MatchResult {
  homeScore: number;
  awayScore: number;
  extraTimeHomeScore?: number;
  extraTimeAwayScore?: number;
  penaltyHomeScore?: number;
  penaltyAwayScore?: number;
  winnerSide: "HOME" | "AWAY";
  decidedBy: DecisionType;
  statistics: MatchStatistics;
  simulation: SimulationDetails;
}

export interface LeagueMatch {
  id: string;
  round: number;
  firstTeamId: string;
  secondTeamId: string;
  firstGoals?: number;
  secondGoals?: number;
  expectedGoalsFirst?: number;
  expectedGoalsSecond?: number;
}

export interface LeagueRound {
  number: number;
  matches: LeagueMatch[];
  byeTeamId?: string;
}

export interface LeagueTournament {
  id: string;
  name: string;
  seed: string;
  teams: Association[];
  rounds: LeagueRound[];
}

export interface LeagueStandingRow {
  rank: number;
  teamId: string;
  teamName: string;
  countryCode: string;
  confederation: Confederation;
  fifaRank: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}

export interface DivisionLeague {
  id: number;
  label: string;
  league: LeagueTournament;
}

export interface DivisionalLeagueTournament {
  id: string;
  name: string;
  season: number;
  seed: string;
  rankingSnapshotDate: string;
  teams: Association[];
  divisions: DivisionLeague[];
}

export interface DivisionMovement {
  divisionId: number;
  championTeamId?: string;
  promotedTeamIds: string[];
  relegatedTeamIds: string[];
}

export interface LeagueInfo {
  teamCount: number;
  roundCount: number;
  matchCount: number;
  playedCount: number;
  complete: boolean;
  championTeamId?: string;
}

export interface DivisionalLeagueInfo {
  season: number;
  teamCount: number;
  divisionCount: number;
  matchCount: number;
  playedCount: number;
  complete: boolean;
  completedDivisions: number;
  championTeamId?: string;
}

export interface DivisionalLeagueConstants {
  divisionCount: number;
  standardDivisionSize: number;
  promotionCount: number;
  relegationCount: number;
  initialDivisionSizes: number[];
  firstSeasonMatchCount: number;
  defaultVariance: number;
}
