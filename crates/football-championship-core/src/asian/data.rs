use crate::asian::types::AseanTeam;
use serde::Deserialize;
use std::sync::OnceLock;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
struct RankingMetadata {
    source: String,
    snapshot_date: String,
}

fn ranking_metadata() -> &'static RankingMetadata {
    static METADATA: OnceLock<RankingMetadata> = OnceLock::new();
    METADATA.get_or_init(|| {
        serde_json::from_str(include_str!("../../data/ranking_metadata.json"))
            .expect("embedded ranking metadata must be valid")
    })
}

pub fn ranking_source() -> &'static str {
    &ranking_metadata().source
}

pub fn ranking_snapshot_date() -> &'static str {
    &ranking_metadata().snapshot_date
}

pub const ASEAN_TEAM_COUNT: usize = 11;
pub const ASIAN_TEAM_COUNT: usize = 46;
pub const EAST_ASIA_TEAM_COUNT: usize = 20;
pub const CONFERENCE_TEAM_COUNT: usize = 47;

fn parse_embedded(json: &str) -> Vec<AseanTeam> {
    serde_json::from_str(json).expect("embedded ranking JSON must be valid")
}

fn cached(json: &str, cell: &'static OnceLock<Vec<AseanTeam>>) -> Vec<AseanTeam> {
    cell.get_or_init(|| parse_embedded(json)).clone()
}

pub fn asean_teams() -> Vec<AseanTeam> {
    static TEAMS: OnceLock<Vec<AseanTeam>> = OnceLock::new();
    cached(include_str!("../../data/asean_teams.json"), &TEAMS)
}

pub fn asian_teams() -> Vec<AseanTeam> {
    static TEAMS: OnceLock<Vec<AseanTeam>> = OnceLock::new();
    cached(include_str!("../../data/asian_teams.json"), &TEAMS)
}

pub fn east_asia_teams() -> Vec<AseanTeam> {
    static TEAMS: OnceLock<Vec<AseanTeam>> = OnceLock::new();
    cached(include_str!("../../data/east_asia_teams.json"), &TEAMS)
}

pub fn conference_teams() -> Vec<AseanTeam> {
    static TEAMS: OnceLock<Vec<AseanTeam>> = OnceLock::new();
    cached(include_str!("../../data/conference_teams.json"), &TEAMS)
}
