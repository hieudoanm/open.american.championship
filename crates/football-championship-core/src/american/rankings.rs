use crate::types::AmericanTeam;
use std::sync::OnceLock;

pub const RANKING_SOURCE: &str = "https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule?rankingScheduleId=FRS_Male_Football_20261118&language=en";
pub const RANKING_SNAPSHOT_DATE: &str = "2026-11-18";
pub const AMERICAN_TEAM_COUNT: usize = 51;

static AMERICAN_TEAMS: OnceLock<Vec<AmericanTeam>> = OnceLock::new();

fn load_teams() -> Vec<AmericanTeam> {
    serde_json::from_str(include_str!("../../data/american_teams.json"))
        .expect("embedded American ranking snapshot must be valid JSON")
}

pub fn american_teams() -> &'static [AmericanTeam] {
    AMERICAN_TEAMS.get_or_init(load_teams)
}
