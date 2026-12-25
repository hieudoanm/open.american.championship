use crate::african::data::{AFRICAN_TEAM_COUNT, african_ranking_snapshot_date, african_teams};
use crate::match_engine::DEFAULT_MATCH_VARIANCE;
use crate::seeded_cup::{
    SEEDED_CUP_ROUND_SEQUENCE, SeededCupConfig, SeededCupFormat, SeededCupInfo, create_seeded_cup,
    seeded_cup_info, seeded_cup_round_label, simulate_seeded_cup_match, simulate_seeded_cup_round,
    simulate_whole_seeded_cup,
};
use crate::types::{AmericanTeam, CompetitionFormat, CupRound, CupTournament};

pub const AFRICAN_CUP_TEAM_COUNT: usize = AFRICAN_TEAM_COUNT;
pub const AFRICAN_CUP_AUTO_SEEDS: usize = 10;
pub const AFRICAN_CUP_QUALIFYING_TEAMS: usize = 44;
pub const AFRICAN_CUP_QUALIFYING_MATCHES: usize = 22;
pub const AFRICAN_CUP_TOTAL_MATCHES: usize = 53;

pub const AFRICAN_CUP_ROUND_SEQUENCE: [CupRound; 6] = SEEDED_CUP_ROUND_SEQUENCE;

const AFRICAN_CUP_FORMAT: SeededCupFormat = SeededCupFormat {
    team_count: AFRICAN_CUP_TEAM_COUNT,
    auto_seeds: AFRICAN_CUP_AUTO_SEEDS,
    qualifying_matches: AFRICAN_CUP_QUALIFYING_MATCHES,
    prefix: "cafcup",
};

fn african_cup_config() -> SeededCupConfig {
    SeededCupConfig {
        cup_format: AFRICAN_CUP_FORMAT,
        competition_format: CompetitionFormat::AfricanCup,
        tournament_name: "CAF Championship Cup — Single Elimination",
        ranking_snapshot_date: african_ranking_snapshot_date(),
        team_description: "CAF teams",
    }
}

pub fn african_cup_round_label(round: CupRound) -> &'static str {
    seeded_cup_round_label(round)
}

pub fn create_african_cup(seed: &str, teams: &[AmericanTeam]) -> Result<CupTournament, String> {
    create_seeded_cup(seed, teams, &african_cup_config())
}

pub fn create_default_african_cup(seed: &str) -> Result<CupTournament, String> {
    create_african_cup(seed, african_teams())
}

pub fn simulate_african_cup_match(
    cup: &CupTournament,
    match_id: &str,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_seeded_cup_match(cup, match_id, variance, AFRICAN_CUP_FORMAT)
}

pub fn simulate_african_cup_round(
    cup: &CupTournament,
    round: CupRound,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_seeded_cup_round(cup, round, variance, AFRICAN_CUP_FORMAT)
}

pub fn simulate_whole_african_cup(
    cup: &CupTournament,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_whole_seeded_cup(cup, variance, AFRICAN_CUP_FORMAT)
}

pub fn simulate_whole_default_african_cup(seed: &str) -> Result<CupTournament, String> {
    simulate_whole_african_cup(&create_default_african_cup(seed)?, DEFAULT_MATCH_VARIANCE)
}

pub type AfricanCupInfo = SeededCupInfo;

pub fn african_cup_info(cup: &CupTournament) -> AfricanCupInfo {
    seeded_cup_info(cup)
}
