use crate::fifa::engine::{RANKING_SNAPSHOT_DATE, RANKING_SOURCE, associations};
use crate::fifa::types::Confederation as FifaConfederation;
use crate::types::{AmericanTeam, Confederation, RankingType};
use std::sync::OnceLock;

pub const AFRICAN_TEAM_COUNT: usize = 54;

static AFRICAN_TEAMS: OnceLock<Vec<AmericanTeam>> = OnceLock::new();

fn load_teams() -> Vec<AmericanTeam> {
    let mut teams = associations()
        .iter()
        .filter(|association| association.confederation == FifaConfederation::CAF)
        .map(|association| AmericanTeam {
            id: association.id.clone(),
            fifa_team_id: association.fifa_team_id.clone(),
            name: association.name.clone(),
            country_code: association.country_code.clone(),
            confederation: Confederation::CAF,
            fifa_rank: association.fifa_rank,
            previous_rank: association.previous_rank,
            total_points: association.total_points,
            rated_matches: association.rated_matches,
            flag_url: association.flag_url.clone(),
            ranking_type: RankingType::FIFA,
        })
        .collect::<Vec<_>>();
    teams.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    teams
}

pub fn african_teams() -> &'static [AmericanTeam] {
    AFRICAN_TEAMS.get_or_init(load_teams)
}

pub fn african_ranking_source() -> &'static str {
    RANKING_SOURCE
}

pub fn african_ranking_snapshot_date() -> &'static str {
    RANKING_SNAPSHOT_DATE
}
