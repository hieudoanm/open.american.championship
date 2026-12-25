use crate::asian::data::{conference_teams, ranking_snapshot_date};
use crate::asian::league::ordered_teams;
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, ConferenceCupMatch, ConferenceCupRound, ConferenceCupTournament, CupMatchStatus,
    TournamentStatus, WinnerSide,
};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, anyhow, bail};
use serde_json::json;
use std::collections::BTreeMap;

pub const CONFERENCE_CUP_TEAM_COUNT: usize = 47;
pub const CONFERENCE_CUP_AUTO_SEEDS: usize = 17;
pub const CONFERENCE_CUP_QUALIFYING_TEAMS: usize = 30;

fn expect_teams(teams: &[AseanTeam]) -> Result<()> {
    if teams.len() != CONFERENCE_CUP_TEAM_COUNT {
        bail!(
            "Expected {} conference teams, received {}",
            CONFERENCE_CUP_TEAM_COUNT,
            teams.len()
        );
    }
    Ok(())
}

pub fn conference_cup_round_sequence() -> [ConferenceCupRound; 6] {
    [
        ConferenceCupRound::Qualifying,
        ConferenceCupRound::RoundOf32,
        ConferenceCupRound::RoundOf16,
        ConferenceCupRound::QuarterFinals,
        ConferenceCupRound::SemiFinals,
        ConferenceCupRound::Final,
    ]
}

pub fn conference_cup_round_label(round: ConferenceCupRound) -> &'static str {
    match round {
        ConferenceCupRound::Qualifying => "Qualifying round",
        ConferenceCupRound::RoundOf32 => "Round of 32",
        ConferenceCupRound::RoundOf16 => "Round of 16",
        ConferenceCupRound::QuarterFinals => "Quarter-finals",
        ConferenceCupRound::SemiFinals => "Semi-finals",
        ConferenceCupRound::Final => "Final",
    }
}

#[allow(clippy::too_many_arguments)]
fn create_match(
    id: &str,
    round: ConferenceCupRound,
    match_number: u32,
    label: &str,
    first_team_id: Option<String>,
    second_team_id: Option<String>,
    first_source: Option<String>,
    second_source: Option<String>,
) -> ConferenceCupMatch {
    ConferenceCupMatch {
        id: id.to_string(),
        round,
        match_number,
        label: label.to_string(),
        status: CupMatchStatus::Scheduled,
        first_team_id,
        second_team_id,
        first_source,
        second_source,
        first_score: None,
        second_score: None,
        extra_time_first_score: None,
        extra_time_second_score: None,
        penalty_first_score: None,
        penalty_second_score: None,
        expected_goals_first: None,
        expected_goals_second: None,
        winner_team_id: None,
        decided_by: None,
    }
}

fn empty_rounds() -> BTreeMap<ConferenceCupRound, Vec<String>> {
    conference_cup_round_sequence()
        .into_iter()
        .map(|round| (round, Vec::new()))
        .collect()
}

const R32_SEED_ORDER: [usize; 32] = [
    1, 32, 16, 17, 8, 25, 9, 24, 4, 29, 13, 20, 5, 28, 12, 21, 3, 30, 14, 19, 7, 26, 10, 23, 6, 27,
    11, 22, 2, 31, 15, 18,
];

fn qualifying_winner_seed(match_number: u32) -> usize {
    CONFERENCE_CUP_AUTO_SEEDS + match_number as usize
}

#[derive(Clone, Copy)]
enum Slot {
    First,
    Second,
}

struct Advancement {
    target: String,
    slot: Slot,
}

fn r32_slot_for_seed(seed: usize) -> Result<(usize, Slot)> {
    let Some(position) = R32_SEED_ORDER.iter().position(|value| *value == seed) else {
        bail!("Seed {seed} is not in the round of 32");
    };
    Ok((
        position / 2 + 1,
        if position % 2 == 0 {
            Slot::First
        } else {
            Slot::Second
        },
    ))
}

fn round_prefix(round: ConferenceCupRound) -> &'static str {
    match round {
        ConferenceCupRound::Qualifying => "afccup-q",
        ConferenceCupRound::RoundOf32 => "afccup-r32",
        ConferenceCupRound::RoundOf16 => "afccup-r16",
        ConferenceCupRound::QuarterFinals => "afccup-qf",
        ConferenceCupRound::SemiFinals => "afccup-sf",
        ConferenceCupRound::Final => "afccup-f",
    }
}

/// Compute where a completed match's winner lands.
fn advancement_for(match_entry: &ConferenceCupMatch) -> Option<Advancement> {
    let sequence = conference_cup_round_sequence();
    let index = sequence
        .iter()
        .position(|round| *round == match_entry.round)?;
    let next_round = sequence.get(index + 1).copied()?;
    if match_entry.round == ConferenceCupRound::Qualifying {
        let (match_number, slot) =
            r32_slot_for_seed(qualifying_winner_seed(match_entry.match_number)).ok()?;
        return Some(Advancement {
            target: format!("afccup-r32-{match_number}"),
            slot,
        });
    }
    if match_entry.round == ConferenceCupRound::Final {
        return None;
    }
    let target_number = match_entry.match_number.div_ceil(2);
    let slot = if match_entry.match_number % 2 == 1 {
        Slot::First
    } else {
        Slot::Second
    };
    Some(Advancement {
        target: format!("{}-{}", round_prefix(next_round), target_number),
        slot,
    })
}

fn assign_slot(
    cup: &mut ConferenceCupTournament,
    advancement: Option<Advancement>,
    team_id: Option<String>,
) {
    let (Some(advancement), Some(team_id)) = (advancement, team_id) else {
        return;
    };
    let Some(target) = cup
        .matches
        .iter_mut()
        .find(|match_entry| match_entry.id == advancement.target)
    else {
        return;
    };
    match advancement.slot {
        Slot::First => target.first_team_id = Some(team_id),
        Slot::Second => target.second_team_id = Some(team_id),
    }
}

fn propagate_cup(mut cup: ConferenceCupTournament) -> ConferenceCupTournament {
    let completed: Vec<(ConferenceCupMatch, String)> = cup
        .matches
        .iter()
        .filter(|match_entry| match_entry.status == CupMatchStatus::Completed)
        .filter_map(|match_entry| {
            match_entry
                .winner_team_id
                .clone()
                .map(|winner| (match_entry.clone(), winner))
        })
        .collect();
    for (match_entry, winner) in completed {
        assign_slot(&mut cup, advancement_for(&match_entry), Some(winner));
    }
    cup.champion_team_id = cup
        .matches
        .iter()
        .find(|match_entry| match_entry.id == "afccup-f-1")
        .and_then(|match_entry| match_entry.winner_team_id.clone());
    cup.current_round = conference_cup_round_sequence()
        .into_iter()
        .find(|round| {
            cup.rounds.get(round).is_some_and(|ids| {
                ids.iter().any(|id| {
                    cup.matches
                        .iter()
                        .find(|match_entry| &match_entry.id == id)
                        .is_some_and(|match_entry| match_entry.status != CupMatchStatus::Completed)
                })
            })
        })
        .unwrap_or(ConferenceCupRound::Final);
    cup.status = if cup.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if cup
        .matches
        .iter()
        .any(|match_entry| match_entry.status == CupMatchStatus::Completed)
    {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    cup
}

/// Create the 47-team four-conference single-elimination cup.
pub fn create_four_conference_cup(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<ConferenceCupTournament> {
    let seed = seed.unwrap_or("football-afc-four-conference-cup-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    expect_teams(teams)?;
    let list = ordered_teams(teams);
    let mut matches = Vec::new();
    let mut rounds = empty_rounds();
    let mut add = |match_entry: ConferenceCupMatch| {
        rounds
            .entry(match_entry.round)
            .or_default()
            .push(match_entry.id.clone());
        matches.push(match_entry);
    };

    for k in 1..=(CONFERENCE_CUP_QUALIFYING_TEAMS / 2) {
        let first_index = CONFERENCE_CUP_AUTO_SEEDS + k - 1;
        let second_index = CONFERENCE_CUP_TEAM_COUNT - k;
        let label = format!(
            "{} {}",
            conference_cup_round_label(ConferenceCupRound::Qualifying),
            k
        );
        add(create_match(
            &format!("afccup-q-{k}"),
            ConferenceCupRound::Qualifying,
            k as u32,
            &label,
            Some(list[first_index].id.clone()),
            Some(list[second_index].id.clone()),
            Some(format!("Seed {}", first_index + 1)),
            Some(format!("Seed {}", second_index + 1)),
        ));
    }

    for i in 0..16usize {
        let first_seed = R32_SEED_ORDER[i * 2];
        let second_seed = R32_SEED_ORDER[i * 2 + 1];
        let first_is_qualifier = first_seed > CONFERENCE_CUP_AUTO_SEEDS;
        let second_is_qualifier = second_seed > CONFERENCE_CUP_AUTO_SEEDS;
        let first_team = (!first_is_qualifier).then(|| list[first_seed - 1].id.clone());
        let second_team = (!second_is_qualifier).then(|| list[second_seed - 1].id.clone());
        let first_source = if first_is_qualifier {
            format!(
                "Winner qualifying {}",
                first_seed - CONFERENCE_CUP_AUTO_SEEDS
            )
        } else {
            format!("Seed {first_seed}")
        };
        let second_source = if second_is_qualifier {
            format!(
                "Winner qualifying {}",
                second_seed - CONFERENCE_CUP_AUTO_SEEDS
            )
        } else {
            format!("Seed {second_seed}")
        };
        let number = i as u32 + 1;
        let label = format!(
            "{} {}",
            conference_cup_round_label(ConferenceCupRound::RoundOf32),
            number
        );
        add(create_match(
            &format!("afccup-r32-{number}"),
            ConferenceCupRound::RoundOf32,
            number,
            &label,
            first_team,
            second_team,
            Some(first_source),
            Some(second_source),
        ));
    }

    let stage_specs = [
        (
            ConferenceCupRound::RoundOf16,
            "afccup-r16",
            8usize,
            ConferenceCupRound::RoundOf32,
        ),
        (
            ConferenceCupRound::QuarterFinals,
            "afccup-qf",
            4,
            ConferenceCupRound::RoundOf16,
        ),
        (
            ConferenceCupRound::SemiFinals,
            "afccup-sf",
            2,
            ConferenceCupRound::QuarterFinals,
        ),
    ];
    for (round, prefix, count, feeder_round) in stage_specs {
        for i in 0..count {
            let number = i as u32 + 1;
            let feeder_label = conference_cup_round_label(feeder_round).to_lowercase();
            let label = format!("{} {}", conference_cup_round_label(round), number);
            add(create_match(
                &format!("{prefix}-{number}"),
                round,
                number,
                &label,
                None,
                None,
                Some(format!("Winner {} {}", feeder_label, i * 2 + 1)),
                Some(format!("Winner {} {}", feeder_label, i * 2 + 2)),
            ));
        }
    }
    add(create_match(
        "afccup-f-1",
        ConferenceCupRound::Final,
        1,
        conference_cup_round_label(ConferenceCupRound::Final),
        None,
        None,
        Some("Winner semi-final 1".to_string()),
        Some("Winner semi-final 2".to_string()),
    ));

    Ok(propagate_cup(ConferenceCupTournament {
        format: "CONFERENCE_CUP".to_string(),
        id: format!(
            "football-afc-four-conference-cup-{}",
            to_base36(hash_string(seed))
        ),
        name: "AFC Four-Conference Championship Cup — Single Elimination".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: list,
        matches,
        rounds,
        status: TournamentStatus::Scheduled,
        current_round: ConferenceCupRound::Qualifying,
        champion_team_id: None,
    }))
}

pub fn simulate_conference_cup_match(
    cup: ConferenceCupTournament,
    match_id: &str,
    variance: Option<f64>,
) -> Result<ConferenceCupTournament> {
    let variance = variance.unwrap_or(DEFAULT_MATCH_VARIANCE);
    let Some(source) = cup
        .matches
        .iter()
        .find(|match_entry| match_entry.id == match_id)
        .cloned()
    else {
        return Err(anyhow!("Unknown cup match {match_id}"));
    };
    if source.status != CupMatchStatus::Scheduled
        || source.first_team_id.is_none()
        || source.second_team_id.is_none()
    {
        return Ok(cup);
    }
    let first_id = source.first_team_id.clone().unwrap_or_default();
    let second_id = source.second_team_id.clone().unwrap_or_default();
    let first = cup
        .teams
        .iter()
        .find(|team| team.id == first_id)
        .cloned()
        .ok_or_else(|| anyhow!("Cup match references an unknown team"))?;
    let second = cup
        .teams
        .iter()
        .find(|team| team.id == second_id)
        .cloned()
        .ok_or_else(|| anyhow!("Cup match references an unknown team"))?;
    let score = simulate_match(
        &first,
        &second,
        &format!("{}:{}", cup.seed, match_id),
        true,
        variance,
    );
    let mut next = cup;
    let winner = if score.winner_side == Some(WinnerSide::First) {
        first_id
    } else {
        second_id
    };
    if let Some(match_entry) = next.matches.iter_mut().find(|entry| entry.id == match_id) {
        match_entry.status = CupMatchStatus::Completed;
        match_entry.first_score = Some(score.first_goals);
        match_entry.second_score = Some(score.second_goals);
        match_entry.extra_time_first_score = score.extra_time_first_goals;
        match_entry.extra_time_second_score = score.extra_time_second_goals;
        match_entry.penalty_first_score = score.penalty_first_goals;
        match_entry.penalty_second_score = score.penalty_second_goals;
        match_entry.expected_goals_first = Some(score.expected_goals_first);
        match_entry.expected_goals_second = Some(score.expected_goals_second);
        match_entry.decided_by = Some(score.decided_by);
        match_entry.winner_team_id = Some(winner);
    }
    Ok(propagate_cup(next))
}

pub fn simulate_conference_cup_round(
    cup: ConferenceCupTournament,
    round: ConferenceCupRound,
    variance: Option<f64>,
) -> Result<ConferenceCupTournament> {
    let ids = cup.rounds.get(&round).cloned().unwrap_or_default();
    let mut next = cup;
    for match_id in ids {
        next = simulate_conference_cup_match(next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_conference_cup(
    cup: ConferenceCupTournament,
    variance: Option<f64>,
) -> Result<ConferenceCupTournament> {
    let mut next = cup.clone();
    for round in conference_cup_round_sequence() {
        next = simulate_conference_cup_round(next, round, variance)?;
    }
    Ok(next)
}

pub fn conference_cup_info(cup: &ConferenceCupTournament) -> serde_json::Value {
    let completed = cup
        .matches
        .iter()
        .filter(|match_entry| match_entry.status == CupMatchStatus::Completed)
        .count();
    let goals: u32 = cup
        .matches
        .iter()
        .map(|match_entry| {
            u32::from(match_entry.first_score.unwrap_or(0))
                + u32::from(match_entry.second_score.unwrap_or(0))
        })
        .sum();
    json!({
        "matchesPlayed": completed,
        "matchesTotal": cup.matches.len(),
        "currentRound": cup.current_round,
        "currentRoundLabel": conference_cup_round_label(cup.current_round),
        "complete": cup.status == TournamentStatus::Completed,
        "championTeamId": cup.champion_team_id,
        "goals": goals,
        "averageGoals": if completed == 0 { 0.0 } else { goals as f64 / completed as f64 },
    })
}

pub fn conference_cup_round_labels() -> serde_json::Value {
    let labels = conference_cup_round_sequence()
        .into_iter()
        .map(|round| (round, conference_cup_round_label(round)))
        .collect::<BTreeMap<_, _>>();
    serde_json::to_value(labels).unwrap_or_else(|_| json!({}))
}
