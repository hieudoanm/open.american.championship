import { ASEAN_TEAMS, CONFERENCE_TEAMS, EAST_ASIA_TEAMS } from "./data";
import type {
  AseanTeam,
  ConferenceCupRound,
  ConferenceCupTournament,
  ConferenceLayout,
  ConferenceStage,
  ConferenceTournament,
  CupMatch,
  CupRound,
  CupTournament,
  DivisionId,
  DivisionalTournament,
  EastAsiaCupRound,
  EastAsiaCupTournament,
  LeaguePhaseCupTournament,
  LeagueStanding,
  LeagueTournament,
  TeamRatings,
  TieredLeagueTournament,
  TopEightTournament,
} from "./types";
import { simulationWasm } from "./wasm";

export * from "./types";
export * from "./data";
export { initSimulationWasm } from "./wasm";
export { useSimulationWasmReady } from "./useSimulationWasmReady";

export const DEFAULT_MATCH_VARIANCE = 0.35;

export interface LeagueInfo {
  matchesPlayed: number;
  matchesTotal: number;
  roundsTotal: number;
  currentRoundIndex: number | null;
  complete: boolean;
  championTeamId?: string;
}

export interface TieredLeagueInfo {
  matchesPlayed: number;
  matchesTotal: number;
  roundsTotal: number;
  currentRoundIndex: number | null;
  complete: boolean;
  championTeamId?: string;
  tier2WinnerTeamId?: string;
  tier1Info: LeagueInfo;
  tier2Info: LeagueInfo;
}

export interface CupInfo<Round extends string = CupRound> {
  matchesPlayed: number;
  matchesTotal: number;
  currentRound: Round;
  currentRoundLabel: string;
  complete: boolean;
  championTeamId?: string;
  goals: number;
  averageGoals: number;
}

export interface LeaguePhaseCupInfo {
  league: LeagueInfo;
  legsPlayed: number;
  legsTotal: number;
  tiesDecided: number;
  tiesTotal: number;
  knockoutStarted: boolean;
  complete: boolean;
  championTeamId?: string;
}

export interface TopEightInfo {
  playoff: LeagueInfo;
  final?: LeagueInfo;
  qualifiedCount: number;
  finalStarted: boolean;
  complete: boolean;
  championTeamId?: string;
}

export interface ConferenceChampionshipInfo {
  leagueMatchesPlayed: number;
  leagueMatchesTotal: number;
  knockoutMatchesPlayed: number;
  knockoutMatchesTotal: number;
  roundsTotal: number;
  currentRoundIndex: number | null;
  leagueComplete: boolean;
  currentStage?: ConferenceStage;
  currentStageLabel: string;
  complete: boolean;
  championTeamId?: string;
}

const json = (value: unknown): string => JSON.stringify(value);
const parse = <T>(value: string): T => JSON.parse(value) as T;
const wasm = () => simulationWasm();

// ---- constants used by bracket views ----------------------------------------

export const SINGLE_CUP_ROUND_SEQUENCE: readonly CupRound[] = [
  "PRELIMINARY",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

export const CUP_ROUND_SEQUENCE = SINGLE_CUP_ROUND_SEQUENCE;

export const DOUBLE_CUP_ROUND_SEQUENCE: readonly CupRound[] = [
  "PRELIMINARY",
  "QUARTER_FINALS",
  "LOSERS_ROUND_1",
  "SEMI_FINALS",
  "LOSERS_ROUND_2",
  "LOSERS_ROUND_3",
  "WINNERS_FINAL",
  "LOSERS_FINAL",
  "GRAND_FINAL",
  "BRACKET_RESET",
] as const;

export const CUP_ROUND_LABELS: Record<CupRound, string> = {
  PRELIMINARY: "Preliminary round",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  FINAL: "Final",
  WINNERS_FINAL: "Winners final",
  LOSERS_ROUND_1: "Losers round 1",
  LOSERS_ROUND_2: "Losers round 2",
  LOSERS_ROUND_3: "Losers round 3",
  LOSERS_FINAL: "Losers final",
  GRAND_FINAL: "Grand final",
  BRACKET_RESET: "Bracket reset",
};

export const EAST_ASIA_CUP_ROUND_SEQUENCE: readonly EastAsiaCupRound[] = [
  "QUALIFYING",
  "ROUND_OF_16",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

export const EAST_ASIA_CUP_ROUND_LABELS: Record<EastAsiaCupRound, string> = {
  QUALIFYING: "Qualifying round",
  ROUND_OF_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  FINAL: "Final",
};

export const CONFERENCE_CUP_ROUND_SEQUENCE: readonly ConferenceCupRound[] = [
  "QUALIFYING",
  "ROUND_OF_32",
  "ROUND_OF_16",
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "FINAL",
] as const;

export const CONFERENCE_CUP_ROUND_LABELS: Record<ConferenceCupRound, string> = {
  QUALIFYING: "Qualifying round",
  ROUND_OF_32: "Round of 32",
  ROUND_OF_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  FINAL: "Final",
};

export const CONFERENCE_STAGE_LABELS: Record<ConferenceStage, string> = {
  PLAYOFF: "Playoffs",
  ROUND_OF_16: "Round of 16",
  QUARTER_FINALS: "Quarter-finals",
  SEMI_FINALS: "Semi-finals",
  CONFERENCE_FINAL: "Conference final",
  CHAMPIONSHIP_SEMI_FINAL: "Championship semi-finals",
  FINAL: "Final",
};

export const DIVISIONAL_STAGE_LABELS = CONFERENCE_STAGE_LABELS;

export const CONFERENCE_STAGE_SEQUENCE: Record<
  ConferenceLayout,
  readonly ConferenceStage[]
> = {
  EAST_WEST: [
    "PLAYOFF",
    "ROUND_OF_16",
    "QUARTER_FINALS",
    "SEMI_FINALS",
    "CONFERENCE_FINAL",
    "FINAL",
  ],
  EAST_WEST_SOUTH_CENTRAL: [
    "PLAYOFF",
    "QUARTER_FINALS",
    "SEMI_FINALS",
    "CONFERENCE_FINAL",
    "CHAMPIONSHIP_SEMI_FINAL",
    "FINAL",
  ],
} as const;

export const ASEAN_LEAGUE_TEAMS = 11;
export const ASEAN_LEAGUE_ROUNDS = 11;
export const ASEAN_LEAGUE_MATCHES = 55;
export const LEAGUE_PHASE_TEAMS = 12;
export const LEAGUE_PHASE_GROUP_SIZE = 6;
export const LEAGUE_PHASE_AUTO_ADVANCE = 2;
export const LEAGUE_PHASE_QUALIFIERS = 6;
export const TOP_EIGHT_AUTO = 7;
export const TOP_EIGHT_TOTAL = 8;
export const CONFERENCE_CHAMPIONSHIP_TEAM_COUNT = 47;
export const CONFERENCE_CUP_TEAM_COUNT = 47;
export const CONFERENCE_CUP_AUTO_SEEDS = 17;
export const CONFERENCE_CUP_QUALIFYING_TEAMS = 30;

// ---- match primitives --------------------------------------------------------

export const ratingsFor = (team: AseanTeam): TeamRatings =>
  parse<TeamRatings>(wasm().ratings_for_json(json(team)));

export const expectedGoals = (
  attackTeam: AseanTeam,
  defendingTeam: AseanTeam,
): number => wasm().expected_goals_json(json(attackTeam), json(defendingTeam));

// ---- round-robin and tiered leagues ------------------------------------------

export const createLeague = (
  seed = "football-asean-league-2026",
  teams: readonly AseanTeam[] = ASEAN_TEAMS,
): LeagueTournament => parse(wasm().new_league(seed, json(teams)));

export const createTieredLeague = (
  seed = "football-asean-tiered-league-2026",
  teams: readonly AseanTeam[] = ASEAN_TEAMS,
): TieredLeagueTournament => parse(wasm().new_tiered_league(seed, json(teams)));

export const simulateLeagueMatch = (
  league: LeagueTournament,
  roundIndex: number,
  matchIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  parse(
    wasm().simulate_league_match_json(
      json(league),
      roundIndex,
      matchIndex,
      variance,
    ),
  );

export const simulateLeagueRound = (
  league: LeagueTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  parse(wasm().simulate_league_round_json(json(league), roundIndex, variance));

export const simulateWholeLeague = (
  league: LeagueTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): LeagueTournament =>
  parse(wasm().simulate_whole_league_json(json(league), variance));

export const leagueStandings = (league: LeagueTournament): LeagueStanding[] =>
  parse(wasm().league_standings_json(json(league)));

export const leagueInfo = (league: LeagueTournament): LeagueInfo =>
  parse(wasm().league_info_json(json(league)));

export const simulateTieredLeagueRound = (
  tiered: TieredLeagueTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): TieredLeagueTournament =>
  parse(
    wasm().simulate_tiered_league_round_json(
      json(tiered),
      roundIndex,
      variance,
    ),
  );

export const simulateWholeTieredLeague = (
  tiered: TieredLeagueTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): TieredLeagueTournament =>
  parse(wasm().simulate_whole_tiered_league_json(json(tiered), variance));

export const tieredLeagueInfo = (
  tiered: TieredLeagueTournament,
): TieredLeagueInfo => parse(wasm().tiered_league_info_json(json(tiered)));

// ---- ASEAN cups ---------------------------------------------------------------

export const cupRoundSequence = (cup: CupTournament): readonly CupRound[] =>
  parse<CupRound[]>(wasm().cup_round_sequence_json(json(cup)));

export const createCup = (
  seed = "football-asean-cup-2026",
  teams: readonly AseanTeam[] = ASEAN_TEAMS,
): CupTournament => parse(wasm().new_cup(seed, json(teams)));

export const createSingleEliminationCup = createCup;

export const createDoubleEliminationCup = (
  seed = "football-asean-double-cup-2026",
  teams: readonly AseanTeam[] = ASEAN_TEAMS,
): CupTournament => parse(wasm().new_double_elimination_cup(seed, json(teams)));

export const cupMatchReady = (match: CupMatch): boolean =>
  wasm().cup_match_ready_json(json(match));

export const simulateCupMatch = (
  cup: CupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  parse(wasm().simulate_cup_match_json(json(cup), matchId, variance));

export const simulateCupRound = (
  cup: CupTournament,
  round: CupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament =>
  parse(wasm().simulate_cup_round_json(json(cup), round, variance));

export const simulateWholeCup = (
  cup: CupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): CupTournament => parse(wasm().simulate_whole_cup_json(json(cup), variance));

export const cupInfo = (cup: CupTournament): CupInfo<CupRound> =>
  parse(wasm().cup_info_json(json(cup)));

// ---- league-phase cup ----------------------------------------------------------

export const leaguePhaseGroups = (
  teams: readonly AseanTeam[],
): { id: string; label: string; teams: AseanTeam[] }[] =>
  parse(wasm().league_phase_groups_json(json(teams)));

export const createLeaguePhaseCup = (
  seed = "football-asean-league-phase-cup-2026",
  teams: readonly AseanTeam[] = ASEAN_TEAMS,
): LeaguePhaseCupTournament =>
  parse(wasm().new_league_phase_cup(seed, json(teams)));

export const simulateLeaguePhaseMatch = (
  cup: LeaguePhaseCupTournament,
  roundIndex: number,
  matchIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeaguePhaseCupTournament =>
  parse(
    wasm().simulate_league_phase_match_json(
      json(cup),
      roundIndex,
      matchIndex,
      variance,
    ),
  );

export const simulateLeaguePhaseRound = (
  cup: LeaguePhaseCupTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeaguePhaseCupTournament =>
  parse(
    wasm().simulate_league_phase_round_json(json(cup), roundIndex, variance),
  );

export const simulateWholeLeaguePhase = (
  cup: LeaguePhaseCupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): LeaguePhaseCupTournament =>
  parse(wasm().simulate_whole_league_phase_json(json(cup), variance));

export const simulateLeaguePhaseLeg = (
  cup: LeaguePhaseCupTournament,
  tieId: string,
  legIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): LeaguePhaseCupTournament =>
  parse(
    wasm().simulate_league_phase_leg_json(json(cup), tieId, legIndex, variance),
  );

export const simulateLeaguePhaseTie = (
  cup: LeaguePhaseCupTournament,
  tieId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): LeaguePhaseCupTournament =>
  parse(wasm().simulate_league_phase_tie_json(json(cup), tieId, variance));

export const simulateEntireLeaguePhaseKnockout = (
  cup: LeaguePhaseCupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): LeaguePhaseCupTournament =>
  parse(wasm().simulate_entire_league_phase_knockout_json(json(cup), variance));

export const leaguePhaseCupInfo = (
  cup: LeaguePhaseCupTournament,
): LeaguePhaseCupInfo => parse(wasm().league_phase_cup_info_json(json(cup)));

// ---- top eight ------------------------------------------------------------------

export const createTopEight = (
  seed = "football-asean-top-eight-2026",
  teams: readonly AseanTeam[] = ASEAN_TEAMS,
): TopEightTournament => parse(wasm().new_top_eight(seed, json(teams)));

export const simulateTopEightMatch = (
  tournament: TopEightTournament,
  roundIndex: number,
  matchIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(
    wasm().simulate_top_eight_match_json(
      json(tournament),
      roundIndex,
      matchIndex,
      variance,
    ),
  );

export const simulateTopEightRound = (
  tournament: TopEightTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(
    wasm().simulate_top_eight_round_json(
      json(tournament),
      roundIndex,
      variance,
    ),
  );

export const simulateWholeTopEight = (
  tournament: TopEightTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(wasm().simulate_whole_top_eight_json(json(tournament), variance));

export const simulateTopEightFinalMatch = (
  tournament: TopEightTournament,
  roundIndex: number,
  matchIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(
    wasm().simulate_top_eight_final_match_json(
      json(tournament),
      roundIndex,
      matchIndex,
      variance,
    ),
  );

export const simulateTopEightFinalRound = (
  tournament: TopEightTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(
    wasm().simulate_top_eight_final_round_json(
      json(tournament),
      roundIndex,
      variance,
    ),
  );

export const simulateWholeTopEightFinal = (
  tournament: TopEightTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(wasm().simulate_whole_top_eight_final_json(json(tournament), variance));

export const simulateEntireTopEight = (
  tournament: TopEightTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): TopEightTournament =>
  parse(wasm().simulate_entire_top_eight_json(json(tournament), variance));

export const topEightInfo = (tournament: TopEightTournament): TopEightInfo =>
  parse(wasm().top_eight_info_json(json(tournament)));

// ---- East Asia formats ------------------------------------------------------------

export const createEastAsiaLeague = (
  seed = "football-east-asia-league-2026",
  teams: readonly AseanTeam[] = EAST_ASIA_TEAMS,
): LeagueTournament => parse(wasm().new_east_asia_league(seed, json(teams)));

export const createEastAsiaTieredLeague = (
  seed = "football-east-asia-tiered-league-2026",
  teams: readonly AseanTeam[] = EAST_ASIA_TEAMS,
): TieredLeagueTournament =>
  parse(wasm().new_east_asia_tiered_league(seed, json(teams)));

export const createEastAsiaCup = (
  seed = "football-east-asia-cup-2026",
  teams: readonly AseanTeam[] = EAST_ASIA_TEAMS,
): EastAsiaCupTournament => parse(wasm().new_east_asia_cup(seed, json(teams)));

export const simulateEastAsiaCupMatch = (
  cup: EastAsiaCupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): EastAsiaCupTournament =>
  parse(wasm().simulate_east_asia_cup_match_json(json(cup), matchId, variance));

export const simulateEastAsiaCupRound = (
  cup: EastAsiaCupTournament,
  round: EastAsiaCupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): EastAsiaCupTournament =>
  parse(wasm().simulate_east_asia_cup_round_json(json(cup), round, variance));

export const simulateWholeEastAsiaCup = (
  cup: EastAsiaCupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): EastAsiaCupTournament =>
  parse(wasm().simulate_whole_east_asia_cup_json(json(cup), variance));

export const eastAsiaCupInfo = (
  cup: EastAsiaCupTournament,
): CupInfo<EastAsiaCupRound> =>
  parse(wasm().east_asia_cup_info_json(json(cup)));

// ---- four-conference cup ------------------------------------------------------------

export const createFourConferenceCup = (
  seed = "football-afc-four-conference-cup-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): ConferenceCupTournament =>
  parse(wasm().new_four_conference_cup(seed, json(teams)));

export const simulateConferenceCupMatch = (
  cup: ConferenceCupTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceCupTournament =>
  parse(
    wasm().simulate_conference_cup_match_json(json(cup), matchId, variance),
  );

export const simulateConferenceCupRound = (
  cup: ConferenceCupTournament,
  round: ConferenceCupRound,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceCupTournament =>
  parse(wasm().simulate_conference_cup_round_json(json(cup), round, variance));

export const simulateWholeConferenceCup = (
  cup: ConferenceCupTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceCupTournament =>
  parse(wasm().simulate_whole_conference_cup_json(json(cup), variance));

export const conferenceCupInfo = (
  cup: ConferenceCupTournament,
): CupInfo<ConferenceCupRound> =>
  parse(wasm().conference_cup_info_json(json(cup)));

// ---- conference championships ---------------------------------------------------------

export const createEastWestConferenceChampionship = (
  seed = "football-afc-east-west-conferences-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): ConferenceTournament =>
  parse(wasm().new_east_west_conference_championship(seed, json(teams)));

export const createFourConferenceChampionship = (
  seed = "football-afc-four-conferences-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): ConferenceTournament =>
  parse(wasm().new_four_conference_championship(seed, json(teams)));

export const simulateConferenceLeagueMatch = (
  tournament: ConferenceTournament,
  conferenceId: string,
  roundIndex: number,
  matchIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_conference_league_match_json(
      json(tournament),
      conferenceId,
      roundIndex,
      matchIndex,
      variance,
    ),
  );

export const simulateConferenceLeagueRound = (
  tournament: ConferenceTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_conference_league_round_json(
      json(tournament),
      roundIndex,
      variance,
    ),
  );

export const simulateWholeConferenceLeague = (
  tournament: ConferenceTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_whole_conference_league_json(json(tournament), variance),
  );

export const simulateConferenceMatch = (
  tournament: ConferenceTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_conference_match_json(json(tournament), matchId, variance),
  );

export const simulateConferenceStage = (
  tournament: ConferenceTournament,
  stage: ConferenceStage,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_conference_stage_json(json(tournament), stage, variance),
  );

export const simulateEntireConferenceKnockout = (
  tournament: ConferenceTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_entire_conference_knockout_json(json(tournament), variance),
  );

export const simulateWholeConferenceChampionship = (
  tournament: ConferenceTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): ConferenceTournament =>
  parse(
    wasm().simulate_whole_conference_championship_json(
      json(tournament),
      variance,
    ),
  );

export const conferenceChampionshipInfo = (
  tournament: ConferenceTournament,
): ConferenceChampionshipInfo =>
  parse(wasm().conference_championship_info_json(json(tournament)));

// ---- divisional conference championships ----------------------------------------------

export const divisionalStageSequence = (
  tournament: DivisionalTournament,
): ConferenceStage[] =>
  parse<ConferenceStage[]>(
    wasm().divisional_stage_sequence_json(json(tournament)),
  );

const createDivisional = (
  kind: string,
  seed: string,
  teams: readonly AseanTeam[],
): DivisionalTournament =>
  parse(wasm().new_divisional_championship(kind, seed, json(teams)));

export const createEastWestDivisionChampionship = (
  seed = "football-afc-east-west-divisions-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): DivisionalTournament => createDivisional("ewd", seed, teams);

export const createEastWestFourDivisionChampionship = (
  seed = "football-afc-east-west-four-divisions-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): DivisionalTournament => createDivisional("ew4", seed, teams);

export const createEastWestTwoDivisionChampionship = (
  seed = "football-afc-east-west-two-divisions-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): DivisionalTournament => createDivisional("ew2", seed, teams);

export const createSouthCentralTwoDivisionChampionship = (
  seed = "football-afc-four-conferences-two-divisions-2026",
  teams: readonly AseanTeam[] = CONFERENCE_TEAMS,
): DivisionalTournament => createDivisional("sc2", seed, teams);

export const simulateDivisionalLeagueMatch = (
  tournament: DivisionalTournament,
  conferenceId: string,
  divisionId: DivisionId,
  roundIndex: number,
  matchIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_divisional_league_match_json(
      json(tournament),
      conferenceId,
      divisionId,
      roundIndex,
      matchIndex,
      variance,
    ),
  );

export const simulateDivisionalLeagueRound = (
  tournament: DivisionalTournament,
  roundIndex: number,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_divisional_league_round_json(
      json(tournament),
      roundIndex,
      variance,
    ),
  );

export const simulateWholeDivisionalLeague = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_whole_divisional_league_json(json(tournament), variance),
  );

export const simulateDivisionalMatch = (
  tournament: DivisionalTournament,
  matchId: string,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_divisional_match_json(json(tournament), matchId, variance),
  );

export const simulateDivisionalStage = (
  tournament: DivisionalTournament,
  stage: ConferenceStage,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_divisional_stage_json(json(tournament), stage, variance),
  );

export const simulateEntireDivisionalKnockout = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_entire_divisional_knockout_json(json(tournament), variance),
  );

export const simulateWholeDivisionalChampionship = (
  tournament: DivisionalTournament,
  variance = DEFAULT_MATCH_VARIANCE,
): DivisionalTournament =>
  parse(
    wasm().simulate_whole_divisional_championship_json(
      json(tournament),
      variance,
    ),
  );

export const divisionalChampionshipInfo = (
  tournament: DivisionalTournament,
): ConferenceChampionshipInfo =>
  parse(wasm().divisional_championship_info_json(json(tournament)));
