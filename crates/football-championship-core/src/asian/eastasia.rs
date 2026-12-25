use crate::asian::data::{EAST_ASIA_TEAM_COUNT, east_asia_teams, ranking_snapshot_date};
use crate::asian::league::{create_round_robin_league, ordered_teams};
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, CupMatchStatus, EastAsiaCupMatch, EastAsiaCupRound, EastAsiaCupTournament,
    LeagueTournament, TieredLeagueTournament, TournamentStatus, WinnerSide,
};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, anyhow, bail};
use serde_json::json;
use std::collections::BTreeMap;

fn expect_teams(teams: &[AseanTeam]) -> Result<()> {
    if teams.len() != EAST_ASIA_TEAM_COUNT {
        bail!(
            "Expected {} East Asia + ASEAN teams, received {}",
            EAST_ASIA_TEAM_COUNT,
            teams.len()
        );
    }
    Ok(())
}

/// Single round robin across all 20 teams: 19 rounds, 190 matches.
pub fn create_east_asia_league(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<LeagueTournament> {
    let seed = seed.unwrap_or("football-east-asia-league-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = east_asia_teams();
            &default_teams
        }
    };
    expect_teams(teams)?;
    create_round_robin_league(
        seed,
        teams,
        "East Asia Championship League — All",
        "football-east-asia-league",
        "football-east-asia-league",
        None,
    )
}

/// Two single round robins: Elite = top 10 seeds, Challengers = bottom 10.
pub fn create_east_asia_tiered_league(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<TieredLeagueTournament> {
    let seed = seed.unwrap_or("football-east-asia-tiered-league-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = east_asia_teams();
            &default_teams
        }
    };
    expect_teams(teams)?;
    let ordered = ordered_teams(teams);
    let tier1 = create_round_robin_league(
        &format!("{seed}:tier1"),
        &ordered[..10],
        "East Asia Championship League — Elite",
        "east-asia-tier-1",
        "east-asia-tier1",
        None,
    )?;
    let tier2 = create_round_robin_league(
        &format!("{seed}:tier2"),
        &ordered[10..],
        "East Asia Championship League — Challenger",
        "east-asia-tier-2",
        "east-asia-tier2",
        None,
    )?;
    Ok(TieredLeagueTournament {
        format: "TIERED_LEAGUE".to_string(),
        id: format!(
            "football-east-asia-tiered-league-{}",
            to_base36(hash_string(seed))
        ),
        name: "East Asia Championship League — Tiers".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: ordered,
        tier1,
        tier2,
    })
}

pub fn east_asia_cup_round_sequence() -> [EastAsiaCupRound; 5] {
    [
        EastAsiaCupRound::Qualifying,
        EastAsiaCupRound::RoundOf16,
        EastAsiaCupRound::QuarterFinals,
        EastAsiaCupRound::SemiFinals,
        EastAsiaCupRound::Final,
    ]
}

pub fn east_asia_cup_round_label(round: EastAsiaCupRound) -> &'static str {
    match round {
        EastAsiaCupRound::Qualifying => "Qualifying round",
        EastAsiaCupRound::RoundOf16 => "Round of 16",
        EastAsiaCupRound::QuarterFinals => "Quarter-finals",
        EastAsiaCupRound::SemiFinals => "Semi-finals",
        EastAsiaCupRound::Final => "Final",
    }
}

#[allow(clippy::too_many_arguments)]
fn create_match(
    id: &str,
    round: EastAsiaCupRound,
    match_number: u32,
    label: &str,
    first_team_id: Option<String>,
    second_team_id: Option<String>,
    first_source: Option<String>,
    second_source: Option<String>,
) -> EastAsiaCupMatch {
    EastAsiaCupMatch {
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

fn empty_rounds() -> BTreeMap<EastAsiaCupRound, Vec<String>> {
    east_asia_cup_round_sequence()
        .into_iter()
        .map(|round| (round, Vec::new()))
        .collect()
}

#[derive(Clone, Copy)]
enum Slot {
    First,
    Second,
}

#[derive(Clone, Copy)]
struct Advancement {
    target: &'static str,
    slot: Slot,
}

fn advancement_for(match_id: &str) -> Option<Advancement> {
    Some(match match_id {
        "ea-q-1" => Advancement {
            target: "ea-r16-4",
            slot: Slot::Second,
        },
        "ea-q-2" => Advancement {
            target: "ea-r16-5",
            slot: Slot::Second,
        },
        "ea-q-3" => Advancement {
            target: "ea-r16-8",
            slot: Slot::Second,
        },
        "ea-q-4" => Advancement {
            target: "ea-r16-1",
            slot: Slot::Second,
        },
        "ea-r16-1" => Advancement {
            target: "ea-qf-1",
            slot: Slot::First,
        },
        "ea-r16-2" => Advancement {
            target: "ea-qf-1",
            slot: Slot::Second,
        },
        "ea-r16-3" => Advancement {
            target: "ea-qf-2",
            slot: Slot::First,
        },
        "ea-r16-4" => Advancement {
            target: "ea-qf-2",
            slot: Slot::Second,
        },
        "ea-r16-5" => Advancement {
            target: "ea-qf-3",
            slot: Slot::First,
        },
        "ea-r16-6" => Advancement {
            target: "ea-qf-3",
            slot: Slot::Second,
        },
        "ea-r16-7" => Advancement {
            target: "ea-qf-4",
            slot: Slot::First,
        },
        "ea-r16-8" => Advancement {
            target: "ea-qf-4",
            slot: Slot::Second,
        },
        "ea-qf-1" => Advancement {
            target: "ea-sf-1",
            slot: Slot::First,
        },
        "ea-qf-2" => Advancement {
            target: "ea-sf-1",
            slot: Slot::Second,
        },
        "ea-qf-3" => Advancement {
            target: "ea-sf-2",
            slot: Slot::First,
        },
        "ea-qf-4" => Advancement {
            target: "ea-sf-2",
            slot: Slot::Second,
        },
        "ea-sf-1" => Advancement {
            target: "ea-f-1",
            slot: Slot::First,
        },
        "ea-sf-2" => Advancement {
            target: "ea-f-1",
            slot: Slot::Second,
        },
        _ => return None,
    })
}

fn assign_slot(
    cup: &mut EastAsiaCupTournament,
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

fn propagate_cup(mut cup: EastAsiaCupTournament) -> EastAsiaCupTournament {
    let completed: Vec<(String, String)> = cup
        .matches
        .iter()
        .filter(|match_entry| match_entry.status == CupMatchStatus::Completed)
        .filter_map(|match_entry| {
            match_entry
                .winner_team_id
                .clone()
                .map(|winner| (match_entry.id.clone(), winner))
        })
        .collect();
    for (match_id, winner) in completed {
        assign_slot(&mut cup, advancement_for(&match_id), Some(winner));
    }
    cup.champion_team_id = cup
        .matches
        .iter()
        .find(|match_entry| match_entry.id == "ea-f-1")
        .and_then(|match_entry| match_entry.winner_team_id.clone());
    cup.current_round = east_asia_cup_round_sequence()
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
        .unwrap_or(EastAsiaCupRound::Final);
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

/// Create the 20-team East Asia + ASEAN single-elimination cup.
pub fn create_east_asia_cup(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<EastAsiaCupTournament> {
    let seed = seed.unwrap_or("football-east-asia-cup-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = east_asia_teams();
            &default_teams
        }
    };
    expect_teams(teams)?;
    let list = ordered_teams(teams);
    let mut matches = Vec::new();
    let mut rounds = empty_rounds();
    let mut add = |match_entry: EastAsiaCupMatch| {
        rounds
            .entry(match_entry.round)
            .or_default()
            .push(match_entry.id.clone());
        matches.push(match_entry);
    };

    for (index, (first_index, second_index)) in [(12usize, 19usize), (13, 18), (14, 17), (15, 16)]
        .into_iter()
        .enumerate()
    {
        let number = index as u32 + 1;
        add(create_match(
            &format!("ea-q-{number}"),
            EastAsiaCupRound::Qualifying,
            number,
            &format!(
                "{} {}",
                east_asia_cup_round_label(EastAsiaCupRound::Qualifying),
                number
            ),
            Some(list[first_index].id.clone()),
            Some(list[second_index].id.clone()),
            Some(format!("Seed {}", first_index + 1)),
            Some(format!("Seed {}", second_index + 1)),
        ));
    }

    enum SeedRef {
        Seed(usize),
        Qualifier(u32),
    }
    let r16_pairs = [
        (SeedRef::Seed(0), SeedRef::Qualifier(4)),
        (SeedRef::Seed(7), SeedRef::Seed(8)),
        (SeedRef::Seed(4), SeedRef::Seed(11)),
        (SeedRef::Seed(3), SeedRef::Qualifier(1)),
        (SeedRef::Seed(2), SeedRef::Qualifier(2)),
        (SeedRef::Seed(5), SeedRef::Seed(10)),
        (SeedRef::Seed(6), SeedRef::Seed(9)),
        (SeedRef::Seed(1), SeedRef::Qualifier(3)),
    ];
    for (index, (first, second)) in r16_pairs.into_iter().enumerate() {
        let resolve = |value: SeedRef| -> (Option<String>, String) {
            match value {
                SeedRef::Seed(seed_index) => (
                    Some(list[seed_index].id.clone()),
                    format!("Seed {}", seed_index + 1),
                ),
                SeedRef::Qualifier(number) => (None, format!("Winner qualifying {number}")),
            }
        };
        let first_side = resolve(first);
        let second_side = resolve(second);
        let number = index as u32 + 1;
        add(create_match(
            &format!("ea-r16-{number}"),
            EastAsiaCupRound::RoundOf16,
            number,
            &format!(
                "{} {}",
                east_asia_cup_round_label(EastAsiaCupRound::RoundOf16),
                number
            ),
            first_side.0,
            second_side.0,
            Some(first_side.1),
            Some(second_side.1),
        ));
    }

    for index in 0..4usize {
        let number = index as u32 + 1;
        add(create_match(
            &format!("ea-qf-{number}"),
            EastAsiaCupRound::QuarterFinals,
            number,
            &format!(
                "{} {}",
                east_asia_cup_round_label(EastAsiaCupRound::QuarterFinals),
                number
            ),
            None,
            None,
            Some(format!("Winner round of 16 {}", index * 2 + 1)),
            Some(format!("Winner round of 16 {}", index * 2 + 2)),
        ));
    }
    for index in 0..2usize {
        let number = index as u32 + 1;
        add(create_match(
            &format!("ea-sf-{number}"),
            EastAsiaCupRound::SemiFinals,
            number,
            &format!(
                "{} {}",
                east_asia_cup_round_label(EastAsiaCupRound::SemiFinals),
                number
            ),
            None,
            None,
            Some(format!("Winner quarter-final {}", index * 2 + 1)),
            Some(format!("Winner quarter-final {}", index * 2 + 2)),
        ));
    }
    add(create_match(
        "ea-f-1",
        EastAsiaCupRound::Final,
        1,
        east_asia_cup_round_label(EastAsiaCupRound::Final),
        None,
        None,
        Some("Winner semi-final 1".to_string()),
        Some("Winner semi-final 2".to_string()),
    ));

    Ok(propagate_cup(EastAsiaCupTournament {
        format: "EAST_ASIA_CUP".to_string(),
        id: format!("football-east-asia-cup-{}", to_base36(hash_string(seed))),
        name: "East Asia Championship Cup — Single Elimination".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: list,
        matches,
        rounds,
        status: TournamentStatus::Scheduled,
        current_round: EastAsiaCupRound::Qualifying,
        champion_team_id: None,
    }))
}

pub fn simulate_east_asia_cup_match(
    cup: EastAsiaCupTournament,
    match_id: &str,
    variance: Option<f64>,
) -> Result<EastAsiaCupTournament> {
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

pub fn simulate_east_asia_cup_round(
    cup: EastAsiaCupTournament,
    round: EastAsiaCupRound,
    variance: Option<f64>,
) -> Result<EastAsiaCupTournament> {
    let ids = cup.rounds.get(&round).cloned().unwrap_or_default();
    let mut next = cup;
    for match_id in ids {
        next = simulate_east_asia_cup_match(next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_east_asia_cup(
    cup: EastAsiaCupTournament,
    variance: Option<f64>,
) -> Result<EastAsiaCupTournament> {
    let mut next = cup.clone();
    for round in east_asia_cup_round_sequence() {
        next = simulate_east_asia_cup_round(next, round, variance)?;
    }
    Ok(next)
}

pub fn east_asia_cup_info(cup: &EastAsiaCupTournament) -> serde_json::Value {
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
        "currentRoundLabel": east_asia_cup_round_label(cup.current_round),
        "complete": cup.status == TournamentStatus::Completed,
        "championTeamId": cup.champion_team_id,
        "goals": goals,
        "averageGoals": if completed == 0 { 0.0 } else { goals as f64 / completed as f64 },
    })
}

pub fn east_asia_cup_round_labels() -> serde_json::Value {
    let labels = east_asia_cup_round_sequence()
        .into_iter()
        .map(|round| (round, east_asia_cup_round_label(round)))
        .collect::<BTreeMap<_, _>>();
    serde_json::to_value(labels).unwrap_or_else(|_| json!({}))
}
