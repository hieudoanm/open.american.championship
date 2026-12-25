use crate::asian::data::{ASEAN_TEAM_COUNT, asean_teams, ranking_snapshot_date};
use crate::asian::league::{
    create_round_robin_league, league_info, league_standings, ordered_teams, simulate_league_match,
    simulate_league_round, simulate_whole_league,
};
use crate::asian::types::{AseanTeam, TopEightTournament};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, bail};
use serde_json::json;

pub const TOP_EIGHT_AUTO: usize = 7;
pub const TOP_EIGHT_TOTAL: usize = 8;

/// Top-eight format: FIFA ranks 1–7 auto-qualify; ranks 8–11 play a single
/// round-robin playoff and the winner takes the eighth berth.
pub fn create_top_eight(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<TopEightTournament> {
    let seed = seed.unwrap_or("football-asean-top-eight-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = asean_teams();
            &default_teams
        }
    };
    if teams.len() != ASEAN_TEAM_COUNT {
        bail!(
            "Expected {} ASEAN teams, received {}",
            ASEAN_TEAM_COUNT,
            teams.len()
        );
    }
    let ordered = ordered_teams(teams);
    let playoff = create_round_robin_league(
        &format!("{seed}:playoff"),
        &ordered[TOP_EIGHT_AUTO..],
        "ASEAN Championship — Top Eight Playoff",
        "asean-top8-playoff",
        "top8",
        None,
    )?;

    Ok(TopEightTournament {
        format: "TOP_EIGHT".to_string(),
        id: format!("football-asean-top-eight-{}", to_base36(hash_string(seed))),
        name: "ASEAN Championship — Top Eight".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        auto_qualified: ordered[..TOP_EIGHT_AUTO].to_vec(),
        teams: ordered,
        playoff,
        playoff_winner_team_id: None,
        final_: None,
        champion_team_id: None,
    })
}

fn ensure_final(mut tournament: TopEightTournament) -> TopEightTournament {
    if tournament.final_.is_some() || tournament.playoff_winner_team_id.is_none() {
        return tournament;
    }
    let Some(winner_id) = tournament.playoff_winner_team_id.clone() else {
        return tournament;
    };
    let Some(winner) = tournament
        .teams
        .iter()
        .find(|team| team.id == winner_id)
        .cloned()
    else {
        return tournament;
    };
    let mut final_teams = tournament.auto_qualified.clone();
    final_teams.push(winner);
    final_teams.sort_by_key(|team| team.fifa_rank);
    if let Ok(final_league) = create_round_robin_league(
        &format!("{}:final", tournament.seed),
        &final_teams,
        "ASEAN Championship — Top Eight Final",
        "asean-top8-final",
        "top8f",
        None,
    ) {
        tournament.final_ = Some(final_league);
    }
    tournament
}

fn settle(mut tournament: TopEightTournament) -> TopEightTournament {
    tournament = ensure_final(tournament);
    if tournament.final_.as_ref().is_some_and(|final_league| {
        league_info(final_league)["complete"]
            .as_bool()
            .unwrap_or(false)
    }) && tournament.champion_team_id.is_none()
    {
        tournament.champion_team_id = tournament.final_.as_ref().and_then(|final_league| {
            league_standings(final_league)
                .first()
                .map(|row| row.team_id.clone())
        });
    }
    tournament
}

fn with_playoff_winner(mut tournament: TopEightTournament) -> TopEightTournament {
    let complete = league_info(&tournament.playoff)["complete"]
        .as_bool()
        .unwrap_or(false);
    if complete && tournament.playoff_winner_team_id.is_none() {
        tournament.playoff_winner_team_id = league_standings(&tournament.playoff)
            .first()
            .map(|row| row.team_id.clone());
    }
    settle(tournament)
}

pub fn simulate_top_eight_match(
    tournament: TopEightTournament,
    round_index: usize,
    match_index: usize,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    let playoff = simulate_league_match(
        tournament.playoff.clone(),
        round_index,
        match_index,
        variance,
    )?;
    let mut next = settle(tournament);
    next.playoff = playoff;
    Ok(with_playoff_winner(next))
}

pub fn simulate_top_eight_round(
    tournament: TopEightTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    let playoff = simulate_league_round(tournament.playoff.clone(), round_index, variance)?;
    let mut next = settle(tournament);
    next.playoff = playoff;
    Ok(with_playoff_winner(next))
}

pub fn simulate_whole_top_eight(
    tournament: TopEightTournament,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    let playoff = simulate_whole_league(tournament.playoff.clone(), variance)?;
    let mut next = tournament;
    next.playoff = playoff;
    Ok(with_playoff_winner(next))
}

pub fn simulate_top_eight_final_match(
    tournament: TopEightTournament,
    round_index: usize,
    match_index: usize,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    let prepared = settle(tournament);
    let Some(final_league) = prepared.final_.clone() else {
        return Ok(prepared);
    };
    let mut next = prepared;
    next.final_ = Some(simulate_league_match(
        final_league,
        round_index,
        match_index,
        variance,
    )?);
    Ok(settle(next))
}

pub fn simulate_top_eight_final_round(
    tournament: TopEightTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    let prepared = settle(tournament);
    let Some(final_league) = prepared.final_.clone() else {
        return Ok(prepared);
    };
    let mut next = prepared;
    next.final_ = Some(simulate_league_round(final_league, round_index, variance)?);
    Ok(settle(next))
}

pub fn simulate_whole_top_eight_final(
    tournament: TopEightTournament,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    let prepared = settle(tournament);
    let Some(final_league) = prepared.final_.clone() else {
        return Ok(prepared);
    };
    let mut next = prepared;
    next.final_ = Some(simulate_whole_league(final_league, variance)?);
    Ok(settle(next))
}

pub fn simulate_entire_top_eight(
    tournament: TopEightTournament,
    variance: Option<f64>,
) -> Result<TopEightTournament> {
    simulate_whole_top_eight_final(simulate_whole_top_eight(tournament, variance)?, variance)
}

pub fn top_eight_info(tournament: &TopEightTournament) -> serde_json::Value {
    let prepared = ensure_final(tournament.clone());
    let playoff = league_info(&prepared.playoff);
    let final_info = prepared.final_.as_ref().map(league_info);
    let playoff_complete = playoff["complete"].as_bool().unwrap_or(false);
    json!({
        "playoff": playoff,
        "final": final_info,
        "qualifiedCount": TOP_EIGHT_AUTO + usize::from(playoff_complete),
        "finalStarted": prepared.final_.is_some(),
        "complete": prepared.champion_team_id.is_some(),
        "championTeamId": prepared.champion_team_id,
    })
}
