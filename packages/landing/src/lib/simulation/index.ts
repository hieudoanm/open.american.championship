import { AMERICAN_TEAMS } from "./data";
import type {
  AfricanDivisionId,
  AfricanDivisionMovement,
  AfricanDivisionalLeagueInfo,
  AfricanDivisionalTournament,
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
  UefaDivisionId,
  UefaDivisionMovement,
  UefaDivisionalLeagueInfo,
  UefaDivisionalTournament,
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

export const AFRICAN_CUP_TEAM_COUNT = 54;
export const AFRICAN_CUP_AUTO_SEEDS = 10;
export const AFRICAN_CUP_QUALIFYING_TEAMS = 44;
export const AFRICAN_CUP_QUALIFYING_MATCHES = 22;
export const AFRICAN_CUP_TOTAL_MATCHES = 53;
export const AFRICAN_CUP_ROUND_SEQUENCE = AMERICAN_CUP_ROUND_SEQUENCE;
export const AFRICAN_CUP_ROUND_LABELS = AMERICAN_CUP_ROUND_LABELS;

export const OCEANIA_CUP_TEAM_COUNT = 13;
export const OCEANIA_CUP_AUTO_SEEDS = 3;
export const OCEANIA_CUP_QUALIFYING_TEAMS = 10;
export const OCEANIA_CUP_QUALIFYING_MATCHES = 5;
export const OCEANIA_CUP_TOTAL_MATCHES = 12;
export const OCEANIA_CUP_ROUND_SEQUENCE: readonly CupRound[] = [
  "QUALIFYING",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;
export const OCEANIA_CUP_ROUND_LABELS: Record<CupRound, string> =
  AMERICAN_CUP_ROUND_LABELS;

export const OCEANIA_LEAGUE_TEAM_COUNT = 13;
export const OCEANIA_LEAGUE_ROUNDS = 13;
export const OCEANIA_LEAGUE_MATCH_COUNT = 78;

export const AFRICAN_DIVISION_IDS: readonly AfricanDivisionId[] = [
  "A",
  "B",
  "C",
];
export const AFRICAN_DIVISION_SIZE = 18;
export const AFRICAN_DIVISION_ROUNDS = 34;
export const AFRICAN_DIVISION_MATCH_COUNT = 306;
export const AFRICAN_DIVISIONAL_MATCH_COUNT = 918;
export const AFRICAN_PROMOTION_COUNT = 3;
export const AFRICAN_RELEGATION_COUNT = 3;

export const UEFA_CUP_TEAM_COUNT = 55;
export const UEFA_CUP_AUTO_SEEDS = 9;
export const UEFA_CUP_QUALIFYING_TEAMS = 46;
export const UEFA_CUP_QUALIFYING_MATCHES = 23;
export const UEFA_CUP_TOTAL_MATCHES = 54;
export const UEFA_CUP_ROUND_SEQUENCE = AMERICAN_CUP_ROUND_SEQUENCE;
export const UEFA_CUP_ROUND_LABELS = AMERICAN_CUP_ROUND_LABELS;

export const UEFA_DIVISION_IDS: readonly UefaDivisionId[] = ["A", "B", "C"];
export const UEFA_DIVISION_SIZES = [20, 20, 15] as const;
export const UEFA_DIVISION_ROUNDS = [38, 38, 30] as const;
export const UEFA_DIVISION_MATCH_COUNTS = [380, 380, 210] as const;
export const UEFA_DIVISIONAL_MATCH_COUNT = 970;
export const UEFA_PROMOTION_COUNT = 3;
export const UEFA_RELEGATION_COUNT = 3;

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
  name = "Football Championship League",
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
  seed = "football-four-division-league-2026",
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
  seed = "football-three-division-league-2026",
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
  seed = "football-championship-cup-2026",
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

// ---- CAF / African championship formats --------------------------------------

export const createAfricanCup = (
  seed = "caf-championship-cup-2026",
): CupTournament => wasm().createAfricanCup(seed) as CupTournament;

export const simulateAfricanCupMatch = (
  cup: CupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateAfricanCupMatch(cup, matchId, variance) as CupTournament;

export const simulateAfricanCupRound = (
  cup: CupTournament,
  round: CupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateAfricanCupRound(cup, round, variance) as CupTournament;

export const simulateWholeAfricanCup = (
  cup: CupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateWholeAfricanCup(cup, variance) as CupTournament;

export const africanCupInfo = (cup: CupTournament): CupInfo =>
  wasm().africanCupInfo(cup) as CupInfo;

export const createAfricanDivisionalLeague = (
  seed = "caf-three-division-league-2026",
): AfricanDivisionalTournament =>
  wasm().createAfricanDivisionalLeague(seed) as AfricanDivisionalTournament;

export const simulateAfricanDivisionalMatch = (
  tournament: AfricanDivisionalTournament,
  divisionId: AfricanDivisionId,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): AfricanDivisionalTournament =>
  wasm().simulateAfricanDivisionalMatch(
    tournament,
    divisionId,
    matchId,
    variance,
  ) as AfricanDivisionalTournament;

export const simulateAfricanDivisionalRound = (
  tournament: AfricanDivisionalTournament,
  divisionId: AfricanDivisionId,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE,
): AfricanDivisionalTournament =>
  wasm().simulateAfricanDivisionalRound(
    tournament,
    divisionId,
    roundNumber,
    variance,
  ) as AfricanDivisionalTournament;

export const simulateWholeAfricanDivision = (
  tournament: AfricanDivisionalTournament,
  divisionId: AfricanDivisionId,
  variance = DEFAULT_MATCH_VARIANCE,
): AfricanDivisionalTournament =>
  wasm().simulateWholeAfricanDivision(
    tournament,
    divisionId,
    variance,
  ) as AfricanDivisionalTournament;

export const simulateWholeAfricanDivisionalLeague = (
  tournament: AfricanDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): AfricanDivisionalTournament =>
  wasm().simulateWholeAfricanDivisionalLeague(
    tournament,
    variance,
  ) as AfricanDivisionalTournament;

export const africanDivisionalLeagueInfo = (
  tournament: AfricanDivisionalTournament,
): AfricanDivisionalLeagueInfo =>
  wasm().africanDivisionalLeagueInfo(tournament) as AfricanDivisionalLeagueInfo;

export const africanDivisionMovement = (
  tournament: AfricanDivisionalTournament,
  divisionId: AfricanDivisionId,
): AfricanDivisionMovement =>
  wasm().africanDivisionMovement(
    tournament,
    divisionId,
  ) as AfricanDivisionMovement;

export const africanDivisionalMovement = (
  tournament: AfricanDivisionalTournament,
): AfricanDivisionMovement[] =>
  wasm().africanDivisionalMovement(tournament) as AfricanDivisionMovement[];

export const advanceAfricanDivisionalSeason = (
  tournament: AfricanDivisionalTournament,
  seed?: string,
): AfricanDivisionalTournament =>
  wasm().advanceAfricanDivisionalSeason(
    tournament,
    seed,
  ) as AfricanDivisionalTournament;

// ---- UEFA championship formats --------------------------------------

export const createUefaCup = (
  seed = "uefa-championship-cup-2026",
): CupTournament => wasm().createUefaCup(seed) as CupTournament;

export const simulateUefaCupMatch = (
  cup: CupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateUefaCupMatch(cup, matchId, variance) as CupTournament;

export const simulateUefaCupRound = (
  cup: CupTournament,
  round: CupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateUefaCupRound(cup, round, variance) as CupTournament;

export const simulateWholeUefaCup = (
  cup: CupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament => wasm().simulateWholeUefaCup(cup, variance) as CupTournament;

export const uefaCupInfo = (cup: CupTournament): CupInfo =>
  wasm().uefaCupInfo(cup) as CupInfo;

export const createUefaDivisionalLeague = (
  seed = "uefa-three-division-league-2026",
): UefaDivisionalTournament =>
  wasm().createUefaDivisionalLeague(seed) as UefaDivisionalTournament;

export const simulateUefaDivisionalMatch = (
  tournament: UefaDivisionalTournament,
  divisionId: UefaDivisionId,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): UefaDivisionalTournament =>
  wasm().simulateUefaDivisionalMatch(
    tournament,
    divisionId,
    matchId,
    variance,
  ) as UefaDivisionalTournament;

export const simulateUefaDivisionalRound = (
  tournament: UefaDivisionalTournament,
  divisionId: UefaDivisionId,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE,
): UefaDivisionalTournament =>
  wasm().simulateUefaDivisionalRound(
    tournament,
    divisionId,
    roundNumber,
    variance,
  ) as UefaDivisionalTournament;

export const simulateWholeUefaDivision = (
  tournament: UefaDivisionalTournament,
  divisionId: UefaDivisionId,
  variance = DEFAULT_MATCH_VARIANCE,
): UefaDivisionalTournament =>
  wasm().simulateWholeUefaDivision(
    tournament,
    divisionId,
    variance,
  ) as UefaDivisionalTournament;

export const simulateWholeUefaDivisionalLeague = (
  tournament: UefaDivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): UefaDivisionalTournament =>
  wasm().simulateWholeUefaDivisionalLeague(
    tournament,
    variance,
  ) as UefaDivisionalTournament;

export const uefaDivisionalLeagueInfo = (
  tournament: UefaDivisionalTournament,
): UefaDivisionalLeagueInfo =>
  wasm().uefaDivisionalLeagueInfo(tournament) as UefaDivisionalLeagueInfo;

export const uefaDivisionMovement = (
  tournament: UefaDivisionalTournament,
  divisionId: UefaDivisionId,
): UefaDivisionMovement =>
  wasm().uefaDivisionMovement(tournament, divisionId) as UefaDivisionMovement;

export const uefaDivisionalMovement = (
  tournament: UefaDivisionalTournament,
): UefaDivisionMovement[] =>
  wasm().uefaDivisionalMovement(tournament) as UefaDivisionMovement[];

export const advanceUefaDivisionalSeason = (
  tournament: UefaDivisionalTournament,
  seed?: string,
): UefaDivisionalTournament =>
  wasm().advanceUefaDivisionalSeason(
    tournament,
    seed,
  ) as UefaDivisionalTournament;

// ---- OFC / Oceania championship formats --------------------------------------

export const createOceaniaCup = (
  seed = "ofc-championship-cup-2026",
): CupTournament => wasm().createOceaniaCup(seed) as CupTournament;

export const simulateOceaniaCupMatch = (
  cup: CupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateOceaniaCupMatch(cup, matchId, variance) as CupTournament;

export const simulateOceaniaCupRound = (
  cup: CupTournament,
  round: CupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateOceaniaCupRound(cup, round, variance) as CupTournament;

export const simulateWholeOceaniaCup = (
  cup: CupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  wasm().simulateWholeOceaniaCup(cup, variance) as CupTournament;

export const oceaniaCupInfo = (cup: CupTournament): CupInfo =>
  wasm().oceaniaCupInfo(cup) as CupInfo;

export const createOceaniaLeague = (
  seed = "ofc-single-division-league-2026",
): LeagueTournament => wasm().createOceaniaLeague(seed) as LeagueTournament;

export const simulateOceaniaLeagueMatch = (
  league: LeagueTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  wasm().simulateOceaniaLeagueMatch(
    league,
    matchId,
    variance,
  ) as LeagueTournament;

export const simulateOceaniaLeagueRound = (
  league: LeagueTournament,
  roundNumber: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  wasm().simulateOceaniaLeagueRound(
    league,
    roundNumber,
    variance,
  ) as LeagueTournament;

export const simulateWholeOceaniaLeague = (
  league: LeagueTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  wasm().simulateWholeOceaniaLeague(league, variance) as LeagueTournament;

export const oceaniaLeagueInfo = (league: LeagueTournament): LeagueInfo =>
  wasm().oceaniaLeagueInfo(league) as LeagueInfo;

export const oceaniaLeagueStandings = (
  league: LeagueTournament,
): LeagueStandingRow[] =>
  wasm().oceaniaLeagueStandings(league) as LeagueStandingRow[];
