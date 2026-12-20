import { AMERICAN_TEAMS } from "./data";
import type {
  AmericanTeam,
  CupInfo,
  CupRound,
  CupTournament,
  DivisionId,
  DivisionalLeagueInfo,
  DivisionalMovement,
  DivisionalTournament,
  LeagueInfo,
  LeagueKnockoutStage,
  LeagueStandingRow,
  LeagueTournament,
  MatchScore,
  RoundRobinRound,
  TeamRatings,
  ThreeDivisionId,
  ThreeDivisionLeagueInfo,
  ThreeDivisionMovement,
  ThreeDivisionalTournament,
} from "./types";
import { simulationWasm } from "./wasm";

export * from "./types";
export * from "./data";
export { initSimulationWasm } from "./wasm";
export { useSimulationWasmReady } from "./useSimulationWasmReady";

export const DEFAULT_MATCH_VARIANCE = 0.35;

export const AMERICAN_CUP_TEAM_COUNT = 51;
export const AMERICAN_CUP_AUTO_SEEDS = 13;
export const AMERICAN_CUP_QUALIFYING_TEAMS = 38;
export const AMERICAN_CUP_QUALIFYING_MATCHES = 19;
export const AMERICAN_CUP_TOTAL_MATCHES = 50;

export const AMERICAN_CUP_ROUND_SEQUENCE: readonly CupRound[] = [
  "QUALIFYING",
  "ROUND_OF_32",
  "ROUND_OF_16",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

export const AMERICAN_CUP_ROUND_LABELS: Record<CupRound, string> = {
  QUALIFYING: "Qualifying round",
  ROUND_OF_32: "Round of 32",
  ROUND_OF_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  FINAL: "Final",
};

export const DIVISION_IDS: readonly DivisionId[] = ["A", "B", "C", "D"];
export const DIVISION_SIZES = { A: 13, B: 13, C: 13, D: 12 } as const;
export const AMERICAN_LEAGUE_MATCH_COUNT = 300;
export const AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT = 26;

export const LEAGUE_KNOCKOUT_STAGE_LABELS: Record<LeagueKnockoutStage, string> =
  {
    PROMOTION_PLAYOFF: "Promotion playoffs",
    CHAMPIONSHIP_PLAYOFF: "Championship playoffs",
    RELEGATION_PLAYOFF: "Relegation playoffs",
    QUARTER_FINALS: "Quarter-finals",
    SEMI_FINALS: "Semi-finals",
    FINAL: "Final",
  };

export const THREE_DIVISION_IDS: readonly ThreeDivisionId[] = ["A", "B", "C"];
export const THREE_DIVISION_SIZES = { A: 16, B: 16, C: 19 } as const;
export const AMERICAN_THREE_DIVISION_LEAGUE_MATCH_COUNT = 411;
export const AMERICAN_THREE_DIVISION_KNOCKOUT_MATCH_COUNT = 24;

export const THREE_DIVISION_KNOCKOUT_STAGE_LABELS: Record<
  LeagueKnockoutStage,
  string
> = LEAGUE_KNOCKOUT_STAGE_LABELS;

const wasm = () => simulationWasm();

// ---- match primitives --------------------------------------------------------

export const hashString = (value: string): number => wasm().hashString(value);

export const ratingsFor = (team: AmericanTeam): TeamRatings =>
  wasm().ratingsFor(team) as TeamRatings;

export const simulateMatch = (
  first: AmericanTeam,
  second: AmericanTeam,
  matchId: string,
  tournamentSeed: string,
  variance = DEFAULT_MATCH_VARIANCE,
  decisive = false,
): MatchScore =>
  wasm().simulateMatch(
    first,
    second,
    matchId,
    tournamentSeed,
    variance,
    decisive,
  ) as MatchScore;

export const roundRobinSchedule = (
  teamIds: readonly string[],
): RoundRobinRound[] =>
  wasm().roundRobinSchedule([...teamIds]) as RoundRobinRound[];

// ---- round-robin league ------------------------------------------------------

export const createLeague = (
  teams: readonly AmericanTeam[] = AMERICAN_TEAMS,
  seed: string,
  name = "American Championship League",
): LeagueTournament =>
  wasm().createLeague([...teams], seed, name) as LeagueTournament;

export const simulateLeagueMatch = (
  tournament: LeagueTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  wasm().simulateLeagueMatch(tournament, matchId, variance) as LeagueTournament;

export const simulateLeagueRound = (
  tournament: LeagueTournament,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  wasm().simulateLeagueRound(
    tournament,
    roundNumber,
    variance,
  ) as LeagueTournament;

export const simulateWholeLeague = (
  tournament: LeagueTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  wasm().simulateWholeLeague(tournament, variance) as LeagueTournament;

export const leagueStandings = (
  tournament: LeagueTournament,
): LeagueStandingRow[] =>
  wasm().leagueStandings(tournament) as LeagueStandingRow[];

export const leagueChampion = (
  tournament: LeagueTournament,
): AmericanTeam | null =>
  wasm().leagueChampion(tournament) as AmericanTeam | null;

export const leagueInfo = (tournament: LeagueTournament): LeagueInfo =>
  wasm().leagueInfo(tournament) as LeagueInfo;

// ---- four-division league ----------------------------------------------------

export const createAmericanDivisionalLeague = (
  seed = "american-four-division-league-2026",
): DivisionalTournament =>
  wasm().createAmericanDivisionalLeague(seed) as DivisionalTournament;

export const simulateDivisionalLeagueMatch = (
  tournament: DivisionalTournament,
  divisionId: DivisionId,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  wasm().simulateDivisionalLeagueMatch(
    tournament,
    divisionId,
    matchId,
    variance,
  ) as DivisionalTournament;

export const simulateDivisionalLeagueRound = (
  tournament: DivisionalTournament,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  wasm().simulateDivisionalLeagueRound(
    tournament,
    roundNumber,
    variance,
  ) as DivisionalTournament;

export const simulateWholeDivisionalLeague = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  wasm().simulateWholeDivisionalLeague(
    tournament,
    variance,
  ) as DivisionalTournament;

export const simulateDivisionalKnockoutMatch = (
  tournament: DivisionalTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  wasm().simulateDivisionalKnockoutMatch(
    tournament,
    matchId,
    variance,
  ) as DivisionalTournament;

export const simulateEntireDivisionalKnockout = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  wasm().simulateEntireDivisionalKnockout(
    tournament,
    variance,
  ) as DivisionalTournament;

export const simulateWholeAmericanDivisionalLeague = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  wasm().simulateWholeAmericanDivisionalLeague(
    tournament,
    variance,
  ) as DivisionalTournament;

export const divisionalLeagueInfo = (
  tournament: DivisionalTournament,
): DivisionalLeagueInfo =>
  wasm().divisionalLeagueInfo(tournament) as DivisionalLeagueInfo;

export const divisionalMovement = (
  tournament: DivisionalTournament,
  divisionId: DivisionId,
): DivisionalMovement =>
  wasm().divisionalMovement(tournament, divisionId) as DivisionalMovement;

// ---- three-division league ---------------------------------------------------

export const createAmericanThreeDivisionLeague = (
  seed = "american-three-division-league-2026",
): ThreeDivisionalTournament =>
  wasm().createAmericanThreeDivisionLeague(seed) as ThreeDivisionalTournament;

export const simulateThreeDivisionLeagueMatch = (
  tournament: ThreeDivisionalTournament,
  divisionId: ThreeDivisionId,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): ThreeDivisionalTournament =>
  wasm().simulateThreeDivisionLeagueMatch(
    tournament,
    divisionId,
    matchId,
    variance,
  ) as ThreeDivisionalTournament;

export const simulateThreeDivisionLeagueRound = (
  tournament: ThreeDivisionalTournament,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE,
): ThreeDivisionalTournament =>
  wasm().simulateThreeDivisionLeagueRound(
    tournament,
    roundNumber,
    variance,
  ) as ThreeDivisionalTournament;

export const simulateWholeThreeDivisionLeague = (
  tournament: ThreeDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ThreeDivisionalTournament =>
  wasm().simulateWholeThreeDivisionLeague(
    tournament,
    variance,
  ) as ThreeDivisionalTournament;

export const simulateThreeDivisionKnockoutMatch = (
  tournament: ThreeDivisionalTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): ThreeDivisionalTournament =>
  wasm().simulateThreeDivisionKnockoutMatch(
    tournament,
    matchId,
    variance,
  ) as ThreeDivisionalTournament;

export const simulateEntireThreeDivisionKnockout = (
  tournament: ThreeDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ThreeDivisionalTournament =>
  wasm().simulateEntireThreeDivisionKnockout(
    tournament,
    variance,
  ) as ThreeDivisionalTournament;

export const simulateWholeAmericanThreeDivisionLeague = (
  tournament: ThreeDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ThreeDivisionalTournament =>
  wasm().simulateWholeAmericanThreeDivisionLeague(
    tournament,
    variance,
  ) as ThreeDivisionalTournament;

export const threeDivisionLeagueInfo = (
  tournament: ThreeDivisionalTournament,
): ThreeDivisionLeagueInfo =>
  wasm().threeDivisionLeagueInfo(tournament) as ThreeDivisionLeagueInfo;

export const threeDivisionMovement = (
  tournament: ThreeDivisionalTournament,
  divisionId: ThreeDivisionId,
): ThreeDivisionMovement =>
  wasm().threeDivisionMovement(tournament, divisionId) as ThreeDivisionMovement;

// ---- championship cup --------------------------------------------------------

export const createAmericanCup = (
  seed = "american-championship-cup-2026",
): CupTournament => wasm().createAmericanCup(seed) as CupTournament;

export const simulateAmericanCupMatch = (
  cup: CupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateAmericanCupMatch(cup, matchId, variance) as CupTournament;

export const simulateAmericanCupRound = (
  cup: CupTournament,
  round: CupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateAmericanCupRound(cup, round, variance) as CupTournament;

export const simulateWholeAmericanCup = (
  cup: CupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateWholeAmericanCup(cup, variance) as CupTournament;

export const americanCupInfo = (cup: CupTournament): CupInfo =>
  wasm().americanCupInfo(cup) as CupInfo;
