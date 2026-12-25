use crate::match_engine::{WinnerSide, simulate_match};
use crate::oceania::data::{OCEANIA_TEAM_COUNT, oceania_ranking_snapshot_date, oceania_teams};
use crate::random::{base36, hash_string};
use crate::types::{
    AmericanTeam, CompetitionFormat, CupMatch, CupRound, CupTournament, KnockoutStatus,
    TournamentStatus,
};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet};

pub const OCEANIA_CUP_TEAM_COUNT: usize = OCEANIA_TEAM_COUNT;
pub const OCEANIA_CUP_AUTO_SEEDS: usize = 3;
pub const OCEANIA_CUP_QUALIFYING_TEAMS: usize = 10;
pub const OCEANIA_CUP_QUALIFYING_MATCHES: usize = 5;
pub const OCEANIA_CUP_TOTAL_MATCHES: usize = 12;

pub const OCEANIA_CUP_ROUND_SEQUENCE: [CupRound; 4] = [
    CupRound::Qualifying,
    CupRound::QuarterFinals,
    CupRound::SemiFinals,
    CupRound::Final,
];

pub fn oceania_cup_round_label(round: CupRound) -> &'static str {
    match round {
        CupRound::Qualifying => "Qualifying round",
        CupRound::RoundOf32 => "Round of 32",
        CupRound::RoundOf16 => "Round of 16",
        CupRound::QuarterFinals => "Quarter-finals",
        CupRound::SemiFinals => "Semi-finals",
        CupRound::Final => "Final",
    }
}

#[derive(Clone, Copy)]
enum TargetSlot {
    First,
    Second,
}

struct Advancement {
    target: &'static str,
    slot: TargetSlot,
}

fn ordered(teams: &[AmericanTeam]) -> Vec<AmericanTeam> {
    let mut teams = teams.to_vec();
    teams.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    teams
}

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

fn empty_rounds() -> BTreeMap<CupRound, Vec<String>> {
    OCEANIA_CUP_ROUND_SEQUENCE
        .into_iter()
        .map(|round| (round, Vec::new()))
        .collect()
}

fn advancement_for(match_: &CupMatch) -> Option<Advancement> {
    match match_.round {
        CupRound::Qualifying => match match_.match_number {
            1 => Some(Advancement {
                target: "ofccup-qf-2",
                slot: TargetSlot::First,
            }),
            2 => Some(Advancement {
                target: "ofccup-qf-2",
                slot: TargetSlot::Second,
            }),
            3 => Some(Advancement {
                target: "ofccup-qf-3",
                slot: TargetSlot::Second,
            }),
            4 => Some(Advancement {
                target: "ofccup-qf-4",
                slot: TargetSlot::Second,
            }),
            5 => Some(Advancement {
                target: "ofccup-qf-1",
                slot: TargetSlot::Second,
            }),
            _ => None,
        },
        CupRound::QuarterFinals => match match_.match_number {
            1 => Some(Advancement {
                target: "ofccup-sf-1",
                slot: TargetSlot::First,
            }),
            2 => Some(Advancement {
                target: "ofccup-sf-1",
                slot: TargetSlot::Second,
            }),
            3 => Some(Advancement {
                target: "ofccup-sf-2",
                slot: TargetSlot::First,
            }),
            4 => Some(Advancement {
                target: "ofccup-sf-2",
                slot: TargetSlot::Second,
            }),
            _ => None,
        },
        CupRound::SemiFinals => match match_.match_number {
            1 => Some(Advancement {
                target: "ofccup-f-1",
                slot: TargetSlot::First,
            }),
            2 => Some(Advancement {
                target: "ofccup-f-1",
                slot: TargetSlot::Second,
            }),
            _ => None,
        },
        _ => None,
    }
}

fn assign_slot(cup: &mut CupTournament, advancement: Option<Advancement>, team_id: Option<&str>) {
    let (Some(advancement), Some(team_id)) = (advancement, team_id) else {
        return;
    };
    let Some(target) = cup
        .matches
        .iter_mut()
        .find(|match_| match_.id == advancement.target)
    else {
        return;
    };
    match advancement.slot {
        TargetSlot::First => target.first_team_id = Some(team_id.to_string()),
        TargetSlot::Second => target.second_team_id = Some(team_id.to_string()),
    }
}

fn propagate_cup(mut cup: CupTournament) -> CupTournament {
    let completed = cup
        .matches
        .iter()
        .filter(|match_| match_.status == KnockoutStatus::Completed)
        .filter_map(|match_| {
            match_
                .winner_team_id
                .clone()
                .map(|winner| (match_.clone(), winner))
        })
        .collect::<Vec<_>>();
    for (match_, winner) in completed {
        assign_slot(&mut cup, advancement_for(&match_), Some(&winner));
    }
    cup.champion_team_id = cup
        .matches
        .iter()
        .find(|match_| match_.id == "ofccup-f-1")
        .and_then(|match_| match_.winner_team_id.clone());
    cup.current_round = OCEANIA_CUP_ROUND_SEQUENCE
        .iter()
        .copied()
        .find(|round| {
            cup.rounds.get(round).is_some_and(|ids| {
                ids.iter().any(|id| {
                    cup.matches
                        .iter()
                        .find(|match_| match_.id == *id)
                        .is_none_or(|match_| match_.status != KnockoutStatus::Completed)
                })
            })
        })
        .unwrap_or(CupRound::Final);
    cup.status = if cup.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if cup
        .matches
        .iter()
        .any(|match_| match_.status == KnockoutStatus::Completed)
    {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    cup
}

pub fn create_oceania_cup(seed: &str, teams: &[AmericanTeam]) -> Result<CupTournament, String> {
    validate_teams(teams)?;
    let list = ordered(teams);
    let mut matches = Vec::new();
    let mut rounds = empty_rounds();
    let mut add = |match_: CupMatch| {
        rounds
            .get_mut(&match_.round)
            .expect("all Oceania cup rounds are initialized")
            .push(match_.id.clone());
        matches.push(match_);
    };

    for k in 1..=OCEANIA_CUP_QUALIFYING_MATCHES {
        let first_index = OCEANIA_CUP_AUTO_SEEDS + k - 1;
        let second_index = OCEANIA_TEAM_COUNT - k;
        let mut match_ = CupMatch::new(
            format!("ofccup-q-{k}"),
            CupRound::Qualifying,
            k as u32,
            format!("Qualifying round {k}"),
        );
        match_.first_team_id = Some(list[first_index].id.clone());
        match_.second_team_id = Some(list[second_index].id.clone());
        match_.first_source = Some(format!("Seed {}", first_index + 1));
        match_.second_source = Some(format!("Seed {}", second_index + 1));
        add(match_);
    }

    let quarterfinal_slots: [(Option<usize>, Option<usize>, &str, &str); 4] = [
        (Some(0usize), None, "Seed 1", "Winner qualifying 5"),
        (None, None, "Winner qualifying 1", "Winner qualifying 2"),
        (Some(2usize), None, "Seed 3", "Winner qualifying 3"),
        (Some(1usize), None, "Seed 2", "Winner qualifying 4"),
    ];
    for (index, (first_seed_index, second_seed_index, first_source, second_source)) in
        quarterfinal_slots.into_iter().enumerate()
    {
        let mut match_ = CupMatch::new(
            format!("ofccup-qf-{}", index + 1),
            CupRound::QuarterFinals,
            index as u32 + 1,
            format!("Quarter-finals {}", index + 1),
        );
        if let Some(seed_index) = first_seed_index {
            match_.first_team_id = Some(list[seed_index].id.clone());
        }
        if let Some(seed_index) = second_seed_index {
            match_.second_team_id = Some(list[seed_index].id.clone());
        }
        match_.first_source = Some(first_source.to_string());
        match_.second_source = Some(second_source.to_string());
        add(match_);
    }

    for index in 0..2usize {
        let mut match_ = CupMatch::new(
            format!("ofccup-sf-{}", index + 1),
            CupRound::SemiFinals,
            index as u32 + 1,
            format!("Semi-finals {}", index + 1),
        );
        match_.first_source = Some(format!("Winner quarter-finals {}", index * 2 + 1));
        match_.second_source = Some(format!("Winner quarter-finals {}", index * 2 + 2));
        add(match_);
    }

    let mut final_match = CupMatch::new("ofccup-f-1", CupRound::Final, 1, "Final");
    final_match.first_source = Some("Winner semi-final 1".to_string());
    final_match.second_source = Some("Winner semi-final 2".to_string());
    add(final_match);

    Ok(propagate_cup(CupTournament {
        format: CompetitionFormat::OceaniaCup,
        id: format!("oceania-cup-{}", base36(hash_string(seed))),
        name: "OFC Championship Cup — Single Elimination".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: oceania_ranking_snapshot_date().to_string(),
        teams: list,
        matches,
        rounds,
        status: TournamentStatus::Scheduled,
        current_round: CupRound::Qualifying,
        champion_team_id: None,
    }))
}

pub fn create_default_oceania_cup(seed: &str) -> Result<CupTournament, String> {
    create_oceania_cup(seed, oceania_teams())
}

pub fn simulate_oceania_cup_match(
    cup: &CupTournament,
    match_id: &str,
    variance: f64,
) -> Result<CupTournament, String> {
    let Some(source) = cup
        .matches
        .iter()
        .find(|match_| match_.id == match_id)
        .cloned()
    else {
        return Err(format!("Unknown cup match {match_id}"));
    };
    if source.status != KnockoutStatus::Scheduled {
        return Ok(cup.clone());
    }
    let (Some(first_team_id), Some(second_team_id)) =
        (source.first_team_id.clone(), source.second_team_id.clone())
    else {
        return Ok(cup.clone());
    };
    let first = cup
        .teams
        .iter()
        .find(|team| team.id == first_team_id)
        .ok_or_else(|| "Cup match references an unknown team".to_string())?;
    let second = cup
        .teams
        .iter()
        .find(|team| team.id == second_team_id)
        .ok_or_else(|| "Cup match references an unknown team".to_string())?;
    let score = simulate_match(first, second, match_id, &cup.seed, variance, true);
    let mut next = cup.clone();
    let Some(match_) = next.matches.iter_mut().find(|entry| entry.id == match_id) else {
        return Ok(cup.clone());
    };
    match_.status = KnockoutStatus::Completed;
    match_.first_score = Some(score.first_goals);
    match_.second_score = Some(score.second_goals);
    match_.extra_time_first_score = score.extra_time_first_goals;
    match_.extra_time_second_score = score.extra_time_second_goals;
    match_.penalty_first_score = score.penalty_first_goals;
    match_.penalty_second_score = score.penalty_second_goals;
    match_.expected_goals_first = Some(score.expected_goals_first);
    match_.expected_goals_second = Some(score.expected_goals_second);
    match_.decided_by = Some(score.decided_by);
    match_.winner_team_id = Some(match score.winner_side {
        Some(WinnerSide::First) => first_team_id,
        Some(WinnerSide::Second) => second_team_id,
        None => unreachable!("decisive cup matches always have a winner"),
    });
    Ok(propagate_cup(next))
}

pub fn simulate_oceania_cup_round(
    cup: &CupTournament,
    round: CupRound,
    variance: f64,
) -> Result<CupTournament, String> {
    let mut next = cup.clone();
    let ids = cup.rounds.get(&round).cloned().unwrap_or_default();
    for match_id in ids {
        next = simulate_oceania_cup_match(&next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_oceania_cup(
    cup: &CupTournament,
    variance: f64,
) -> Result<CupTournament, String> {
    let mut next = cup.clone();
    for round in OCEANIA_CUP_ROUND_SEQUENCE {
        next = simulate_oceania_cup_round(&next, round, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_default_oceania_cup(seed: &str) -> Result<CupTournament, String> {
    simulate_whole_oceania_cup(
        &create_default_oceania_cup(seed)?,
        crate::match_engine::DEFAULT_MATCH_VARIANCE,
    )
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct OceaniaCupInfo {
    pub matches_played: usize,
    pub matches_total: usize,
    pub current_round: CupRound,
    pub current_round_label: &'static str,
    pub complete: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
    pub goals: u32,
    pub average_goals: f64,
}

pub fn oceania_cup_info(cup: &CupTournament) -> OceaniaCupInfo {
    let completed = cup
        .matches
        .iter()
        .filter(|match_| match_.status == KnockoutStatus::Completed)
        .count();
    let goals = cup
        .matches
        .iter()
        .map(|match_| match_.first_score.unwrap_or(0) + match_.second_score.unwrap_or(0))
        .sum::<u32>();
    OceaniaCupInfo {
        matches_played: completed,
        matches_total: cup.matches.len(),
        current_round: cup.current_round,
        current_round_label: oceania_cup_round_label(cup.current_round),
        complete: cup.status == TournamentStatus::Completed,
        champion_team_id: cup.champion_team_id.clone(),
        goals,
        average_goals: if completed > 0 {
            goals as f64 / completed as f64
        } else {
            0.0
        },
    }
}
