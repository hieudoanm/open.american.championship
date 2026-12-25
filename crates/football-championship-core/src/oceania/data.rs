use crate::fifa::engine::{RANKING_SNAPSHOT_DATE, RANKING_SOURCE, associations};
use crate::fifa::types::Confederation as FifaConfederation;
use crate::types::{AmericanTeam, Confederation, RankingType};
use std::sync::OnceLock;

pub const OCEANIA_TEAM_COUNT: usize = 13;

static OCEANIA_TEAMS: OnceLock<Vec<AmericanTeam>> = OnceLock::new();

fn estimated_team(
    id: &str,
    name: &str,
    country_code: &str,
    fifa_rank: f64,
    total_points: f64,
) -> AmericanTeam {
    AmericanTeam {
        id: id.to_string(),
        fifa_team_id: country_code.to_ascii_lowercase(),
        name: name.to_string(),
        country_code: country_code.to_string(),
        confederation: Confederation::OFC,
        fifa_rank,
        previous_rank: fifa_rank,
        total_points,
        rated_matches: 0,
        flag_url: format!("https://api.fifa.com/api/v3/picture/flags-sq-2/{country_code}"),
        ranking_type: RankingType::ESTIMATED,
    }
}

fn load_teams() -> Vec<AmericanTeam> {
    let mut teams = associations()
        .iter()
        .filter(|association| association.confederation == FifaConfederation::OFC)
        .map(|association| AmericanTeam {
            id: association.id.clone(),
            fifa_team_id: association.fifa_team_id.clone(),
            name: association.name.clone(),
            country_code: association.country_code.clone(),
            confederation: Confederation::OFC,
            fifa_rank: association.fifa_rank,
            previous_rank: association.previous_rank,
            total_points: association.total_points,
            rated_matches: association.rated_matches,
            flag_url: association.flag_url.clone(),
            ranking_type: RankingType::FIFA,
        })
        .collect::<Vec<_>>();
    teams.push(estimated_team("ofc-tuv", "Tuvalu", "TUV", 212.0, 800.0));
    teams.push(estimated_team("ofc-kir", "Kiribati", "KIR", 213.0, 780.0));
    teams.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    teams
}

pub fn oceania_teams() -> &'static [AmericanTeam] {
    OCEANIA_TEAMS.get_or_init(load_teams)
}

pub fn oceania_ranking_source() -> &'static str {
    RANKING_SOURCE
}

pub fn oceania_ranking_snapshot_date() -> &'static str {
    RANKING_SNAPSHOT_DATE
}
