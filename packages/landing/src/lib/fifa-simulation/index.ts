import { ASSOCIATIONS } from "./data";
import type {
  Association,
  DivisionalLeagueConstants,
  DivisionalLeagueInfo,
  DivisionalLeagueTournament,
  DivisionMovement,
  LeagueInfo,
  LeagueStandingRow,
  LeagueTournament,
  Match,
  MatchResult,
  PositionedMatch,
  PreliminaryAllocation,
  Quarter,
  Round,
  SimulationSettings,
  TeamRatings,
  Tournament,
  TournamentConfiguration,
  TournamentStatistics,
  ValidationResult,
} from "./types";
import { simulationWasm } from "./wasm";

export * from "./types";
export * from "./data";
export { initSimulationWasm } from "./wasm";
export { useSimulationWasmReady } from "./useSimulationWasmReady";

export const RANKING_SNAPSHOT_DATE = "2026-11-18";
export const RANKING_SOURCE =
  "https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule?rankingScheduleId=FRS_Male_Football_20261118&language=en";

export const ROUND_SEQUENCE: readonly Round[] = [
  "PRELIMINARY",
  "ROUND_128",
  "ROUND_64",
  "ROUND_32",
  "ROUND_16",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

export const ROUND_LABELS: Record<Round, string> = {
  PRELIMINARY: "Preliminary round",
  ROUND_128: "Round of 128",
  ROUND_64: "Round of 64",
  ROUND_32: "Round of 32",
  ROUND_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  FINAL: "Final",
};

export const ROUND_CALENDAR: Record<
  Round,
  { month: number; yearOffset: number; teams: number; fixtures: number }
> = {
  PRELIMINARY: { month: 9, yearOffset: 0, teams: 166, fixtures: 83 },
  ROUND_128: { month: 10, yearOffset: 0, teams: 128, fixtures: 64 },
  ROUND_64: { month: 11, yearOffset: 0, teams: 64, fixtures: 32 },
  ROUND_32: { month: 12, yearOffset: 0, teams: 32, fixtures: 16 },
  ROUND_16: { month: 2, yearOffset: 1, teams: 16, fixtures: 8 },
  QUARTER_FINALS: { month: 3, yearOffset: 1, teams: 8, fixtures: 4 },
  SEMI_FINALS: { month: 4, yearOffset: 1, teams: 4, fixtures: 2 },
  FINAL: { month: 5, yearOffset: 1, teams: 2, fixtures: 1 },
};

export const KNOCKOUT_ROUNDS: readonly Round[] = [
  "ROUND_128",
  "ROUND_64",
  "ROUND_32",
  "ROUND_16",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

export const DEFAULT_SETTINGS: SimulationSettings = {
  realism: "BALANCED",
  upsetFrequency: "NORMAL",
  homeAdvantage: "NORMAL",
  teamForm: true,
  extraTime: true,
  penalties: true,
};

export const CONFEDERATION_ORDER = [
  "UEFA",
  "CAF",
  "AFC",
  "CONCACAF",
  "CONMEBOL",
  "OFC",
] as const;

export const randomSeedString = (): string =>
  `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`;

const wasm = () => simulationWasm();

// ---- primitives --------------------------------------------------------------

export const hashString = (value: string): number =>
  wasm().fifaHashString(value);

export const matchId = (
  tournamentId: string,
  round: Round,
  matchNumber: number,
): string => wasm().fifaMatchId(tournamentId, round, matchNumber);

export const seededPositions = (size: number): number[] =>
  wasm().fifaSeededPositions(size) as number[];

export const ratingsFor = (association: Association): TeamRatings =>
  wasm().fifaRatingsFor(association) as TeamRatings;

export const allocatePreliminary = (
  associations: readonly Association[] = ASSOCIATIONS,
  tournamentId: string,
  competitionYear: number,
): PreliminaryAllocation =>
  wasm().fifaAllocatePreliminary(
    [...associations],
    tournamentId,
    competitionYear,
  ) as PreliminaryAllocation;

export const defaultConfiguration = (
  competitionYear = 2026,
  randomSeed = "open-world-cup-2026",
): TournamentConfiguration =>
  wasm().fifaDefaultConfiguration(
    competitionYear,
    randomSeed,
  ) as TournamentConfiguration;

export const createTournament = (
  associations: readonly Association[] = ASSOCIATIONS,
  configuration: TournamentConfiguration = defaultConfiguration(),
): Tournament =>
  wasm().fifaCreateTournament([...associations], configuration) as Tournament;

// ---- match simulation --------------------------------------------------------

export const simulateFootballMatch = (
  home: Association,
  away: Association,
  settings: SimulationSettings,
  seed: string,
  neutralVenue = false,
): MatchResult =>
  wasm().fifaSimulateFootballMatch(
    home,
    away,
    settings,
    seed,
    neutralVenue,
  ) as MatchResult;

export const simulateMatch = (
  input: Tournament,
  matchIdToSimulate: string,
  associations: readonly Association[] = ASSOCIATIONS,
): Tournament =>
  wasm().fifaSimulateMatch(input, matchIdToSimulate, [
    ...associations,
  ]) as Tournament;

export const simulateRound = (
  input: Tournament,
  associations: readonly Association[] = ASSOCIATIONS,
  round: Round = input.currentRound,
): Tournament =>
  wasm().fifaSimulateRound(input, [...associations], round) as Tournament;

export const simulateWholeTournament = (
  input: Tournament,
  associations: readonly Association[] = ASSOCIATIONS,
): Tournament =>
  wasm().fifaSimulateWholeTournament(input, [...associations]) as Tournament;

/**
 * Simulates every remaining match. The WASM engine cannot mutate the caller's
 * object across the boundary, so this returns a new `Tournament` — use the
 * return value rather than expecting in-place mutation.
 */
export const simulateTournamentInPlace = (
  state: Tournament,
  associations: readonly Association[] = ASSOCIATIONS,
): Tournament =>
  wasm().fifaSimulateTournamentInPlace(state, [...associations]) as Tournament;

export const resetRound = (input: Tournament, round: Round): Tournament =>
  wasm().fifaResetRound(input, round) as Tournament;

export const resetTournament = (
  input: Tournament,
  associations: readonly Association[] = ASSOCIATIONS,
  randomSeed = input.randomSeed,
): Tournament =>
  wasm().fifaResetTournament(
    input,
    [...associations],
    randomSeed,
  ) as Tournament;

export const postponeMatch = (
  input: Tournament,
  matchIdToPostpone: string,
): Tournament =>
  wasm().fifaPostponeMatch(input, matchIdToPostpone) as Tournament;

export const resumePostponedMatch = (
  input: Tournament,
  matchIdToResume: string,
): Tournament =>
  wasm().fifaResumePostponedMatch(input, matchIdToResume) as Tournament;

export const validateTournament = (state: Tournament): ValidationResult =>
  wasm().fifaValidateTournament(state) as ValidationResult;

// ---- statistics ---------------------------------------------------------------

export const computeStatistics = (
  tournament: Tournament,
  associations: readonly Association[] = ASSOCIATIONS,
): TournamentStatistics =>
  wasm().fifaComputeStatistics(tournament, [
    ...associations,
  ]) as TournamentStatistics;

// ---- export -------------------------------------------------------------------

export const exportTournamentJson = (tournament: Tournament): string =>
  wasm().fifaExportTournamentJson(tournament);

export const exportMatchesCsv = (
  tournament: Tournament,
  associations: readonly Association[] = ASSOCIATIONS,
): string => wasm().fifaExportMatchesCsv(tournament, [...associations]);

// ---- bracket geometry ---------------------------------------------------------

export const leafRangeFor = (round: Round, matchNumber: number) =>
  wasm().fifaLeafRangeFor(round, matchNumber) as { start: number; end: number };

export const positionedMatches = (
  tournament: Tournament,
  round: Round,
): PositionedMatch[] =>
  wasm().fifaPositionedMatches(tournament, round) as PositionedMatch[];

export const quarterRange = (quarter: Quarter) =>
  wasm().fifaQuarterRange(quarter) as { start: number; end: number };

export const matchesInWindow = (
  tournament: Tournament,
  round: Round,
  window: { start: number; end: number },
): PositionedMatch[] =>
  wasm().fifaMatchesInWindow(tournament, round, window) as PositionedMatch[];

export const seedToLeafIndex = (): Map<number, number> =>
  new Map(wasm().fifaSeedToLeafIndex() as [number, number][]);

export const nextMatchIdFor = (
  tournamentId: string,
  match: Match,
): string | undefined =>
  wasm().fifaNextMatchIdFor(tournamentId, match) as string | undefined;

// ---- divisional league pyramid ------------------------------------------------

export const createDivisionalLeague = (
  associations: readonly Association[] = ASSOCIATIONS,
  seed = "open-world-divisions-2026",
): DivisionalLeagueTournament =>
  wasm().fifaCreateDivisionalLeague(
    [...associations],
    seed,
  ) as DivisionalLeagueTournament;

export const divisionalLeagueConstants = (): DivisionalLeagueConstants =>
  wasm().fifaDivisionalLeagueConstants() as DivisionalLeagueConstants;

export const divisionalLeagueInfo = (
  tournament: DivisionalLeagueTournament,
): DivisionalLeagueInfo =>
  wasm().fifaDivisionalLeagueInfo(tournament) as DivisionalLeagueInfo;

export const leagueInfo = (league: LeagueTournament): LeagueInfo =>
  wasm().fifaLeagueInfo(league) as LeagueInfo;

export const leagueStandings = (
  league: LeagueTournament,
): LeagueStandingRow[] =>
  wasm().fifaLeagueStandings(league) as LeagueStandingRow[];

export const simulateDivisionalMatch = (
  tournament: DivisionalLeagueTournament,
  divisionId: number,
  leagueMatchId: string,
  variance: number,
): DivisionalLeagueTournament =>
  wasm().fifaSimulateDivisionalMatch(
    tournament,
    divisionId,
    leagueMatchId,
    variance,
  ) as DivisionalLeagueTournament;

export const simulateDivisionalRound = (
  tournament: DivisionalLeagueTournament,
  divisionId: number,
  roundNumber: number,
  variance: number,
): DivisionalLeagueTournament =>
  wasm().fifaSimulateDivisionalRound(
    tournament,
    divisionId,
    roundNumber,
    variance,
  ) as DivisionalLeagueTournament;

export const simulateWholeDivision = (
  tournament: DivisionalLeagueTournament,
  divisionId: number,
  variance: number,
): DivisionalLeagueTournament =>
  wasm().fifaSimulateWholeDivision(
    tournament,
    divisionId,
    variance,
  ) as DivisionalLeagueTournament;

export const simulateWholeDivisionalLeague = (
  tournament: DivisionalLeagueTournament,
  variance: number,
): DivisionalLeagueTournament =>
  wasm().fifaSimulateWholeDivisionalLeague(
    tournament,
    variance,
  ) as DivisionalLeagueTournament;

export const divisionMovement = (
  tournament: DivisionalLeagueTournament,
  divisionId: number,
): DivisionMovement =>
  wasm().fifaDivisionMovement(tournament, divisionId) as DivisionMovement;

export const divisionalMovement = (
  tournament: DivisionalLeagueTournament,
): DivisionMovement[] =>
  wasm().fifaDivisionalMovement(tournament) as DivisionMovement[];

export const advanceDivisionalSeason = (
  tournament: DivisionalLeagueTournament,
  randomSeed?: string,
): DivisionalLeagueTournament =>
  wasm().fifaAdvanceDivisionalSeason(
    tournament,
    randomSeed ?? null,
  ) as DivisionalLeagueTournament;

export const validateDivisionalLeague = (
  tournament: DivisionalLeagueTournament,
): boolean => wasm().fifaValidateDivisionalLeague(tournament);

export const exportDivisionalLeagueJson = (
  tournament: DivisionalLeagueTournament,
): string => JSON.stringify(tournament, null, 2);
