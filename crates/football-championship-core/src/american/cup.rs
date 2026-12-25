use crate::american::rankings::{RANKING_SNAPSHOT_DATE, american_teams};
use crate::match_engine::DEFAULT_MATCH_VARIANCE;
use crate::seeded_cup::{
    SEEDED_CUP_ROUND_SEQUENCE, SeededCupConfig, SeededCupFormat, SeededCupInfo, create_seeded_cup,
    seeded_cup_info, seeded_cup_round_label, simulate_seeded_cup_match, simulate_seeded_cup_round,
    simulate_whole_seeded_cup,
};
use crate::types::{AmericanTeam, CompetitionFormat, CupRound, CupTournament};

pub const AMERICAN_CUP_TEAM_COUNT: usize = 51;
pub const AMERICAN_CUP_AUTO_SEEDS: usize = 13;
pub const AMERICAN_CUP_QUALIFYING_TEAMS: usize = 38;
pub const AMERICAN_CUP_QUALIFYING_MATCHES: usize = 19;
pub const AMERICAN_CUP_TOTAL_MATCHES: usize = 50;

pub const AMERICAN_CUP_ROUND_SEQUENCE: [CupRound; 6] = SEEDED_CUP_ROUND_SEQUENCE;

const AMERICAN_CUP_FORMAT: SeededCupFormat = SeededCupFormat {
    team_count: AMERICAN_CUP_TEAM_COUNT,
    auto_seeds: AMERICAN_CUP_AUTO_SEEDS,
    qualifying_matches: AMERICAN_CUP_QUALIFYING_MATCHES,
    prefix: "amcup",
};

fn american_cup_config() -> SeededCupConfig {
    SeededCupConfig {
        cup_format: AMERICAN_CUP_FORMAT,
        competition_format: CompetitionFormat::AmericanCup,
        tournament_name: "Football Championship Cup — Single Elimination",
        ranking_snapshot_date: RANKING_SNAPSHOT_DATE,
        team_description: "American teams",
    }
}

pub fn american_cup_round_label(round: CupRound) -> &'static str {
    seeded_cup_round_label(round)
}

pub fn create_american_cup(seed: &str, teams: &[AmericanTeam]) -> Result<CupTournament, String> {
    create_seeded_cup(seed, teams, &american_cup_config())
}

pub fn create_default_american_cup(seed: &str) -> Result<CupTournament, String> {
    create_american_cup(seed, american_teams())
}

pub fn simulate_american_cup_match(
    cup: &CupTournament,
    match_id: &str,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_seeded_cup_match(cup, match_id, variance, AMERICAN_CUP_FORMAT)
}

pub fn simulate_american_cup_round(
    cup: &CupTournament,
    round: CupRound,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_seeded_cup_round(cup, round, variance, AMERICAN_CUP_FORMAT)
}

pub fn simulate_whole_american_cup(
    cup: &CupTournament,
    variance: f64,
) -> Result<CupTournament, String> {
    simulate_whole_seeded_cup(cup, variance, AMERICAN_CUP_FORMAT)
}

pub fn simulate_whole_default_american_cup(seed: &str) -> Result<CupTournament, String> {
    simulate_whole_american_cup(&create_default_american_cup(seed)?, DEFAULT_MATCH_VARIANCE)
}

pub type AmericanCupInfo = SeededCupInfo;

pub fn american_cup_info(cup: &CupTournament) -> AmericanCupInfo {
    seeded_cup_info(cup)
}
