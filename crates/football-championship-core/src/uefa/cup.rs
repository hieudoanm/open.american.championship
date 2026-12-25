use crate::match_engine::DEFAULT_MATCH_VARIANCE;
use crate::seeded_cup::{
    SEEDED_CUP_ROUND_SEQUENCE, SeededCupConfig, SeededCupFormat, SeededCupInfo, create_seeded_cup,
    seeded_cup_info, seeded_cup_round_label, simulate_seeded_cup_match, simulate_seeded_cup_round,
    simulate_whole_seeded_cup,
};
use crate::types::{AmericanTeam, CompetitionFormat, CupRound, CupTournament};
use crate::uefa::data::{UEFA_TEAM_COUNT, uefa_ranking_snapshot_date, uefa_teams};

pub const UEFA_CUP_TEAM_COUNT: usize = UEFA_TEAM_COUNT;
pub const UEFA_CUP_AUTO_SEEDS: usize = 9;
pub const UEFA_CUP_QUALIFYING_TEAMS: usize = 46;
pub const UEFA_CUP_QUALIFYING_MATCHES: usize = 23;
pub const UEFA_CUP_TOTAL_MATCHES: usize = 54;

pub const UEFA_CUP_ROUND_SEQUENCE: [CupRound; 6] = SEEDED_CUP_ROUND_SEQUENCE;

const UEFA_CUP_FORMAT: SeededCupFormat = SeededCupFormat {
    team_count: UEFA_CUP_TEAM_COUNT,
    auto_seeds: UEFA_CUP_AUTO_SEEDS,
    qualifying_matches: UEFA_CUP_QUALIFYING_MATCHES,
    prefix: "uefacup",
};

fn uefa_cup_config() -> SeededCupConfig {
    SeededCupConfig {
        cup_format: UEFA_CUP_FORMAT,
        competition_format: CompetitionFormat::UefaCup,
        tournament_name: "UEFA Championship Cup — Single Elimination",
        ranking_snapshot_date: uefa_ranking_snapshot_date(),
        team_description: "UEFA teams",
    }
}

pub fn uefa_cup_round_label(round: CupRound) -> &'static str {
    seeded_cup_round_label(round)
}

pub fn create_uefa_cup(seed: &str, teams: &[AmericanTeam]) -> Result<CupTournament, String> {
    create_seeded_cup(seed, teams, &uefa_cup_config())
}

pub fn create_default_uefa_cup(seed: &str) -> Result<CupTournament, String> {
    create_uefa_cup(seed, uefa_teams())
}

pub fn simulate_uefa_cup_match(
    cup: &CupTournament,
    match_id: &str,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_seeded_cup_match(cup, match_id, variance, UEFA_CUP_FORMAT)
}

pub fn simulate_uefa_cup_round(
    cup: &CupTournament,
    round: CupRound,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_seeded_cup_round(cup, round, variance, UEFA_CUP_FORMAT)
}

pub fn simulate_whole_uefa_cup(
    cup: &CupTournament,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_whole_seeded_cup(cup, variance, UEFA_CUP_FORMAT)
}

pub fn simulate_whole_default_uefa_cup(seed: &str) -> Result<CupTournament, String> {
    simulate_whole_uefa_cup(&create_default_uefa_cup(seed)?, DEFAULT_MATCH_VARIANCE)
}

pub type UefaCupInfo = SeededCupInfo;

pub fn uefa_cup_info(cup: &CupTournament) -> UefaCupInfo {
    seeded_cup_info(cup)
}
