use crate::american::league::{
    LeagueInfo, create_league, league_info, league_standings, simulate_league_match,
    simulate_league_round, simulate_whole_league,
};
use crate::match_engine::DEFAULT_MATCH_VARIANCE;
use crate::oceania::data::{OCEANIA_TEAM_COUNT, oceania_teams};
use crate::random::{base36, hash_string};
use crate::types::{AmericanTeam, CompetitionFormat, LeagueStandingRow, LeagueTournament};
use std::collections::BTreeSet;

pub const OCEANIA_LEAGUE_TEAM_COUNT: usize = OCEANIA_TEAM_COUNT;
pub const OCEANIA_LEAGUE_ROUNDS: usize = 13;
pub const OCEANIA_LEAGUE_MATCH_COUNT: usize = 78;

fn validate_teams(teams: &[AmericanTeam]) -> Result<(), String> {
    if teams.len() != OCEANIA_TEAM_COUNT {
        return Err(format!(
            "Expected exactly {OCEANIA_TEAM_COUNT} OFC teams, received {}",
            teams.len()
        ));
    }
    let ids = teams
        .iter()
        .map(|team| team.id.as_str())
        .collect::<BTreeSet<_>>();
    if ids.len() != teams.len() {
        return Err("Duplicate OFC team identifiers".to_string());
    }
    let ranks = teams
        .iter()
        .map(|team| team.fifa_rank.to_bits())
        .collect::<BTreeSet<_>>();
    if ranks.len() != teams.len() {
        return Err("Duplicate OFC rankings".to_string());
    }
    Ok(())
}

pub fn create_oceania_league(
    seed: &str,
    teams: &[AmericanTeam],
) -> Result<LeagueTournament, String> {
    validate_teams(teams)?;
    let mut league = create_league(
        teams,
        seed,
        Some("OFC Championship League — Single Division"),
    );
    league.format = CompetitionFormat::OceaniaLeague;
    league.id = format!("oceania-league-{}", base36(hash_string(seed)));
    Ok(league)
}

pub fn create_default_oceania_league(seed: &str) -> Result<LeagueTournament, String> {
    create_oceania_league(seed, oceania_teams())
}

pub fn simulate_oceania_league_match(
    league: &LeagueTournament,
    match_id: &str,
    variance: f64,
) -> Result<LeagueTournament, String> {
    simulate_league_match(league, match_id, variance)
}

pub fn simulate_oceania_league_round(
    league: &LeagueTournament,
    round_number: u32,
    variance: f64,
) -> Result<LeagueTournament, String> {
    simulate_league_round(league, round_number, variance)
}

pub fn simulate_whole_oceania_league(
    league: &LeagueTournament,
    variance: f64,
) -> Result<LeagueTournament, String> {
    simulate_whole_league(league, variance)
}

pub fn simulate_whole_default_oceania_league(seed: &str) -> Result<LeagueTournament, String> {
    simulate_whole_oceania_league(
        &create_default_oceania_league(seed)?,
        DEFAULT_MATCH_VARIANCE,
    )
}

pub fn oceania_league_standings(league: &LeagueTournament) -> Vec<LeagueStandingRow> {
    league_standings(league)
}

pub fn oceania_league_info(league: &LeagueTournament) -> LeagueInfo {
    league_info(league)
}
