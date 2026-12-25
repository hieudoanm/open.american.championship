use crate::asian::data::{asean_teams, ranking_snapshot_date};
use crate::asian::league::{
    RoundRobinRound, create_round_robin_league, league_info, league_standings, ordered_teams,
    round_robin_schedule, simulate_league_match, simulate_league_round, simulate_whole_league,
};
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, DecisionType, LeaguePhaseCupTournament, LeaguePhaseLeg, LeaguePhaseTie,
};
use crate::random::{hash_string, to_base36};
use anyhow::Result;
use serde_json::json;
use std::collections::HashMap;

/// The invited guest side: Australia (AFC, strongest non-ASEAN association).
pub fn league_phase_invitee() -> AseanTeam {
    AseanTeam {
        id: "fifa-43976".to_string(),
        fifa_team_id: "43976".to_string(),
        name: "Australia".to_string(),
        country_code: "AUS".to_string(),
        confederation: "AFC".to_string(),
        fifa_rank: 27,
        previous_rank: 27,
        total_points: 1576.9,
        rated_matches: 63,
        flag_url: "https://api.fifa.com/api/v3/picture/flags-sq-2/AUS".to_string(),
    }
}

pub const LEAGUE_PHASE_TEAMS: usize = 12;
pub const LEAGUE_PHASE_GROUP_SIZE: usize = 6;
pub const LEAGUE_PHASE_AUTO_ADVANCE: usize = 2;
pub const LEAGUE_PHASE_QUALIFIERS: usize = 6;

/// Split the ordered field by odd/even seeds into Group A and Group B.
pub fn league_phase_groups(teams: &[AseanTeam]) -> serde_json::Value {
    let ordered = ordered_teams(teams);
    let group_a: Vec<AseanTeam> = ordered
        .iter()
        .enumerate()
        .filter(|(index, _)| index % 2 == 0)
        .map(|(_, team)| team.clone())
        .collect();
    let group_b: Vec<AseanTeam> = ordered
        .iter()
        .enumerate()
        .filter(|(index, _)| index % 2 == 1)
        .map(|(_, team)| team.clone())
        .collect();
    json!([
        {"id":"group-a","label":"Group A","teams":group_a},
        {"id":"group-b","label":"Group B","teams":group_b}
    ])
}

fn empty_leg(id: &str) -> LeaguePhaseLeg {
    LeaguePhaseLeg {
        id: id.to_string(),
        first_team_id: None,
        second_team_id: None,
        first_goals: None,
        second_goals: None,
        extra_time_first_goals: None,
        extra_time_second_goals: None,
        penalty_first_goals: None,
        penalty_second_goals: None,
        expected_goals_first: None,
        expected_goals_second: None,
    }
}

fn empty_tie(id: &str, label: &str, legs: usize) -> LeaguePhaseTie {
    LeaguePhaseTie {
        id: id.to_string(),
        label: label.to_string(),
        legs: (1..=legs)
            .map(|index| empty_leg(&format!("{id}-l{index}")))
            .collect(),
        winner_team_id: None,
        decided_by: None,
    }
}

pub fn create_league_phase_cup(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<LeaguePhaseCupTournament> {
    let seed = seed.unwrap_or("football-asean-league-phase-cup-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = asean_teams();
            &default_teams
        }
    };
    if teams.len() != crate::asian::data::ASEAN_TEAM_COUNT {
        anyhow::bail!(
            "Expected {} ASEAN teams, received {}",
            crate::asian::data::ASEAN_TEAM_COUNT,
            teams.len()
        );
    }
    let mut field = teams.to_vec();
    field.push(league_phase_invitee());
    field.sort_by_key(|team| team.fifa_rank);

    let ordered = ordered_teams(&field);
    let positions: HashMap<String, usize> = ordered
        .iter()
        .enumerate()
        .map(|(index, team)| (team.id.clone(), index))
        .collect();
    let group_a: Vec<&AseanTeam> = ordered.iter().step_by(2).collect();
    let group_b: Vec<&AseanTeam> = ordered.iter().skip(1).step_by(2).collect();
    let group_schedule = round_robin_schedule(LEAGUE_PHASE_GROUP_SIZE)?;
    let mut schedule: Vec<RoundRobinRound> = Vec::new();
    for round in &group_schedule {
        let mut matches = Vec::new();
        for group in [&group_a[..], &group_b[..]] {
            for (first_index, second_index) in &round.matches {
                matches.push((
                    positions[&group[*first_index].id],
                    positions[&group[*second_index].id],
                ));
            }
        }
        schedule.push(RoundRobinRound { bye: None, matches });
    }

    let league = create_round_robin_league(
        &format!("{seed}:league"),
        &field,
        "ASEAN Championship — League Phase",
        "football-asean-league-phase",
        "lp",
        Some(schedule),
    )?;

    Ok(LeaguePhaseCupTournament {
        format: "LEAGUE_PHASE_CUP".to_string(),
        id: format!(
            "football-asean-league-phase-cup-{}",
            to_base36(hash_string(seed))
        ),
        name: "ASEAN Championship Cup — League Phase".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: field,
        league,
        ties: vec![
            empty_tie("playoff-1", "Playoff 1 · 3v6", 1),
            empty_tie("playoff-2", "Playoff 2 · 4v5", 1),
            empty_tie("sf-1", "Semi-final 1", 1),
            empty_tie("sf-2", "Semi-final 2", 1),
            empty_tie("final", "Final", 1),
        ],
        champion_team_id: None,
    })
}

fn leg_played(leg: &LeaguePhaseLeg) -> bool {
    leg.first_goals.is_some()
}

fn fill_tie(
    cup: &mut LeaguePhaseCupTournament,
    tie_id: &str,
    first_team_id: Option<String>,
    second_team_id: Option<String>,
) {
    let Some(tie) = cup.ties.iter_mut().find(|tie| tie.id == tie_id) else {
        return;
    };
    for leg in &mut tie.legs {
        if leg.first_team_id.is_none()
            && let Some(team_id) = &first_team_id
        {
            leg.first_team_id = Some(team_id.clone());
        }
        if leg.second_team_id.is_none()
            && let Some(team_id) = &second_team_id
        {
            leg.second_team_id = Some(team_id.clone());
        }
    }
}

fn resolve_tie(cup: &mut LeaguePhaseCupTournament, tie_id: &str) {
    let Some(tie_index) = cup.ties.iter().position(|tie| tie.id == tie_id) else {
        return;
    };
    if cup.ties[tie_index].winner_team_id.is_some() {
        return;
    }
    let Some(leg) = cup.ties[tie_index].legs.first() else {
        return;
    };
    if !leg_played(leg) || leg.first_team_id.is_none() || leg.second_team_id.is_none() {
        return;
    }
    let first_id = leg.first_team_id.clone().unwrap_or_default();
    let second_id = leg.second_team_id.clone().unwrap_or_default();
    let has_pens = leg.penalty_first_goals.is_some() && leg.penalty_second_goals.is_some();
    let winner = if let (Some(first_penalties), Some(second_penalties)) =
        (leg.penalty_first_goals, leg.penalty_second_goals)
    {
        if first_penalties > second_penalties {
            first_id
        } else {
            second_id
        }
    } else if leg.first_goals.unwrap_or(0) > leg.second_goals.unwrap_or(0) {
        first_id
    } else {
        second_id
    };
    let decided_by = if has_pens {
        DecisionType::Penalties
    } else if leg.extra_time_first_goals.is_some() {
        DecisionType::ExtraTime
    } else {
        DecisionType::Regulation
    };
    let tie = &mut cup.ties[tie_index];
    tie.decided_by = Some(decided_by);
    tie.winner_team_id = Some(winner.clone());
    if tie.id == "final" {
        cup.champion_team_id = Some(winner);
    }
}

fn tie_winner(cup: &LeaguePhaseCupTournament, tie_id: &str) -> Option<String> {
    cup.ties
        .iter()
        .find(|tie| tie.id == tie_id)
        .and_then(|tie| tie.winner_team_id.clone())
}

/// Fill bracket slots and resolve completed ties after every state change.
fn advance(mut cup: LeaguePhaseCupTournament) -> LeaguePhaseCupTournament {
    if !league_info(&cup.league)["complete"]
        .as_bool()
        .unwrap_or(false)
    {
        return cup;
    }
    let qualifiers: Vec<String> = league_standings(&cup.league)
        .iter()
        .take(LEAGUE_PHASE_QUALIFIERS)
        .map(|row| row.team_id.clone())
        .collect();
    if qualifiers.len() < LEAGUE_PHASE_QUALIFIERS {
        return cup;
    }
    let first = qualifiers[0].clone();
    let second = qualifiers[1].clone();
    let third = qualifiers[2].clone();
    let fourth = qualifiers[3].clone();
    let fifth = qualifiers[4].clone();
    let sixth = qualifiers[5].clone();

    fill_tie(&mut cup, "playoff-1", Some(third), Some(sixth));
    fill_tie(&mut cup, "playoff-2", Some(fourth), Some(fifth));
    resolve_tie(&mut cup, "playoff-1");
    resolve_tie(&mut cup, "playoff-2");

    let playoff1_winner = tie_winner(&cup, "playoff-1");
    let playoff2_winner = tie_winner(&cup, "playoff-2");
    fill_tie(&mut cup, "sf-1", Some(first), playoff2_winner);
    fill_tie(&mut cup, "sf-2", Some(second), playoff1_winner);
    resolve_tie(&mut cup, "sf-1");
    resolve_tie(&mut cup, "sf-2");

    let semi1_winner = tie_winner(&cup, "sf-1");
    let semi2_winner = tie_winner(&cup, "sf-2");
    fill_tie(&mut cup, "final", semi1_winner, semi2_winner);
    resolve_tie(&mut cup, "final");
    cup
}

pub fn simulate_league_phase_match(
    cup: LeaguePhaseCupTournament,
    round_index: usize,
    match_index: usize,
    variance: Option<f64>,
) -> Result<LeaguePhaseCupTournament> {
    let mut next = cup.clone();
    next.league = simulate_league_match(cup.league, round_index, match_index, variance)?;
    Ok(advance(next))
}

pub fn simulate_league_phase_round(
    cup: LeaguePhaseCupTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<LeaguePhaseCupTournament> {
    let mut next = cup.clone();
    next.league = simulate_league_round(cup.league, round_index, variance)?;
    Ok(advance(next))
}

pub fn simulate_whole_league_phase(
    cup: LeaguePhaseCupTournament,
    variance: Option<f64>,
) -> Result<LeaguePhaseCupTournament> {
    let mut next = cup.clone();
    next.league = simulate_whole_league(cup.league, variance)?;
    Ok(advance(next))
}

pub fn simulate_league_phase_leg(
    cup: LeaguePhaseCupTournament,
    tie_id: &str,
    leg_index: usize,
    variance: Option<f64>,
) -> Result<LeaguePhaseCupTournament> {
    let variance = variance.unwrap_or(DEFAULT_MATCH_VARIANCE);
    let Some(tie) = cup.ties.iter().find(|entry| entry.id == tie_id) else {
        return Ok(cup);
    };
    let Some(leg) = tie.legs.get(leg_index) else {
        return Ok(cup);
    };
    if leg.first_goals.is_some() || leg.first_team_id.is_none() || leg.second_team_id.is_none() {
        return Ok(cup);
    }
    let first_id = leg.first_team_id.clone().unwrap_or_default();
    let second_id = leg.second_team_id.clone().unwrap_or_default();
    let Some(first) = cup.teams.iter().find(|team| team.id == first_id).cloned() else {
        return Ok(cup);
    };
    let Some(second) = cup.teams.iter().find(|team| team.id == second_id).cloned() else {
        return Ok(cup);
    };
    let leg_id = leg.id.clone();
    let single_leg = tie.legs.len() == 1;
    let score = simulate_match(
        &first,
        &second,
        &format!("{}:{}", cup.seed, leg_id),
        single_leg,
        variance,
    );
    let mut next = cup;
    let Some(target) = next
        .ties
        .iter_mut()
        .find(|entry| entry.id == tie_id)
        .and_then(|entry| entry.legs.get_mut(leg_index))
    else {
        return Ok(next);
    };
    target.first_goals = Some(score.first_goals);
    target.second_goals = Some(score.second_goals);
    target.extra_time_first_goals = score.extra_time_first_goals;
    target.extra_time_second_goals = score.extra_time_second_goals;
    target.penalty_first_goals = score.penalty_first_goals;
    target.penalty_second_goals = score.penalty_second_goals;
    target.expected_goals_first = Some(score.expected_goals_first);
    target.expected_goals_second = Some(score.expected_goals_second);
    Ok(advance(next))
}

pub fn simulate_league_phase_tie(
    cup: LeaguePhaseCupTournament,
    tie_id: &str,
    variance: Option<f64>,
) -> Result<LeaguePhaseCupTournament> {
    let leg_count = cup
        .ties
        .iter()
        .find(|entry| entry.id == tie_id)
        .map(|tie| tie.legs.len())
        .unwrap_or(0);
    let mut next = cup;
    for leg_index in 0..leg_count {
        next = simulate_league_phase_leg(next, tie_id, leg_index, variance)?;
    }
    Ok(next)
}

pub fn simulate_entire_league_phase_knockout(
    cup: LeaguePhaseCupTournament,
    variance: Option<f64>,
) -> Result<LeaguePhaseCupTournament> {
    let mut next = cup;
    for tie_id in ["playoff-1", "playoff-2", "sf-1", "sf-2", "final"] {
        next = simulate_league_phase_tie(next, tie_id, variance)?;
    }
    Ok(next)
}

pub fn league_phase_cup_info(cup: &LeaguePhaseCupTournament) -> serde_json::Value {
    let league = league_info(&cup.league);
    let legs_total: usize = cup.ties.iter().map(|tie| tie.legs.len()).sum();
    let played_legs = cup
        .ties
        .iter()
        .flat_map(|tie| &tie.legs)
        .filter(|leg| leg_played(leg))
        .count();
    let decided_ties = cup
        .ties
        .iter()
        .filter(|tie| tie.winner_team_id.is_some())
        .count();
    let knockout_started = cup
        .ties
        .first()
        .and_then(|tie| tie.legs.first())
        .is_some_and(|leg| leg.first_team_id.is_some());
    json!({
        "league": league,
        "legsPlayed": played_legs,
        "legsTotal": legs_total,
        "tiesDecided": decided_ties,
        "tiesTotal": cup.ties.len(),
        "knockoutStarted": knockout_started,
        "complete": cup.champion_team_id.is_some(),
        "championTeamId": cup.champion_team_id,
    })
}
