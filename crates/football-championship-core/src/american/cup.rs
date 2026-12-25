use crate::american::rankings::{RANKING_SNAPSHOT_DATE, american_teams};
use crate::match_engine::{DEFAULT_MATCH_VARIANCE, WinnerSide, simulate_match};
use crate::random::{base36, hash_string};
use crate::types::{
    AmericanTeam, CompetitionFormat, CupMatch, CupRound, CupTournament, KnockoutStatus,
    TournamentStatus,
};
use serde::Serialize;
use std::collections::BTreeMap;

pub const AMERICAN_CUP_TEAM_COUNT: usize = 51;
pub const AMERICAN_CUP_AUTO_SEEDS: usize = 13;
pub const AMERICAN_CUP_QUALIFYING_TEAMS: usize = 38;
pub const AMERICAN_CUP_QUALIFYING_MATCHES: usize = 19;
pub const AMERICAN_CUP_TOTAL_MATCHES: usize = 50;

pub const AMERICAN_CUP_ROUND_SEQUENCE: [CupRound; 6] = [
    CupRound::Qualifying,
    CupRound::RoundOf32,
    CupRound::RoundOf16,
    CupRound::QuarterFinals,
    CupRound::SemiFinals,
    CupRound::Final,
];

pub fn american_cup_round_label(round: CupRound) -> &'static str {
    match round {
        CupRound::Qualifying => "Qualifying round",
        CupRound::RoundOf32 => "Round of 32",
        CupRound::RoundOf16 => "Round of 16",
        CupRound::QuarterFinals => "Quarter-finals",
        CupRound::SemiFinals => "Semi-finals",
        CupRound::Final => "Final",
    }
}

const R32_SEED_ORDER: [usize; 32] = [
    1, 32, 16, 17, 8, 25, 9, 24, 4, 29, 13, 20, 5, 28, 12, 21, 3, 30, 14, 19, 7, 26, 10, 23, 6, 27,
    11, 22, 2, 31, 15, 18,
];

fn ordered(teams: &[AmericanTeam]) -> Vec<AmericanTeam> {
    let mut teams = teams.to_vec();
    teams.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    teams
}

fn empty_rounds() -> BTreeMap<CupRound, Vec<String>> {
    AMERICAN_CUP_ROUND_SEQUENCE
        .into_iter()
        .map(|round| (round, Vec::new()))
        .collect()
}

fn qualifying_winner_seed(match_number: u32) -> usize {
    AMERICAN_CUP_AUTO_SEEDS + match_number as usize
}

fn r32_slot_for_seed(seed: usize) -> Result<(usize, TargetSlot), String> {
    let Some(position) = R32_SEED_ORDER.iter().position(|entry| *entry == seed) else {
        return Err(format!("Seed {seed} is not in the round of 32"));
    };
    Ok((
        position / 2 + 1,
        if position % 2 == 0 {
            TargetSlot::First
        } else {
            TargetSlot::Second
        },
    ))
}

#[derive(Clone, Copy)]
enum TargetSlot {
    First,
    Second,
}

struct Advancement {
    target: String,
    slot: TargetSlot,
}

fn prefix_for_round(round: CupRound) -> &'static str {
    match round {
        CupRound::RoundOf32 => "amcup-r32",
        CupRound::RoundOf16 => "amcup-r16",
        CupRound::QuarterFinals => "amcup-qf",
        CupRound::SemiFinals => "amcup-sf",
        CupRound::Final => "amcup-f",
        CupRound::Qualifying => "amcup-q",
    }
}

fn advancement_for(match_: &CupMatch) -> Option<Advancement> {
    let index = AMERICAN_CUP_ROUND_SEQUENCE
        .iter()
        .position(|round| *round == match_.round)?;
    let next_round = AMERICAN_CUP_ROUND_SEQUENCE.get(index + 1).copied();
    if next_round.is_none() || match_.round == CupRound::Final {
        return None;
    }
    if match_.round == CupRound::Qualifying {
        let (match_number, slot) =
            r32_slot_for_seed(qualifying_winner_seed(match_.match_number)).ok()?;
        return Some(Advancement {
            target: format!("amcup-r32-{match_number}"),
            slot,
        });
    }
    let next_round = next_round?;
    let target_number = match_.match_number.div_ceil(2);
    Some(Advancement {
        target: format!("{}-{target_number}", prefix_for_round(next_round)),
        slot: if match_.match_number % 2 == 1 {
            TargetSlot::First
        } else {
            TargetSlot::Second
        },
    })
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
        .find(|match_| match_.id == "amcup-f-1")
        .and_then(|match_| match_.winner_team_id.clone());
    cup.current_round = AMERICAN_CUP_ROUND_SEQUENCE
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

pub fn create_american_cup(seed: &str, teams: &[AmericanTeam]) -> Result<CupTournament, String> {
    if teams.len() != AMERICAN_CUP_TEAM_COUNT {
        return Err(format!(
            "Expected {AMERICAN_CUP_TEAM_COUNT} American teams, received {}",
            teams.len()
        ));
    }
    let list = ordered(teams);
    let mut matches = Vec::new();
    let mut rounds = empty_rounds();
    let mut add = |match_: CupMatch| {
        rounds
            .get_mut(&match_.round)
            .expect("all cup rounds are initialized")
            .push(match_.id.clone());
        matches.push(match_);
    };

    for k in 1..=AMERICAN_CUP_QUALIFYING_MATCHES {
        let first_index = AMERICAN_CUP_AUTO_SEEDS + k - 1;
        let second_index = AMERICAN_CUP_TEAM_COUNT - k;
        let mut match_ = CupMatch::new(
            format!("amcup-q-{k}"),
            CupRound::Qualifying,
            k as u32,
            format!("{} {k}", american_cup_round_label(CupRound::Qualifying)),
        );
        match_.first_team_id = Some(list[first_index].id.clone());
        match_.second_team_id = Some(list[second_index].id.clone());
        match_.first_source = Some(format!("Seed {}", first_index + 1));
        match_.second_source = Some(format!("Seed {}", second_index + 1));
        add(match_);
    }

    for index in 0..16usize {
        let first_seed = R32_SEED_ORDER[index * 2];
        let second_seed = R32_SEED_ORDER[index * 2 + 1];
        let first_is_qualifier = first_seed > AMERICAN_CUP_AUTO_SEEDS;
        let second_is_qualifier = second_seed > AMERICAN_CUP_AUTO_SEEDS;
        let mut match_ = CupMatch::new(
            format!("amcup-r32-{}", index + 1),
            CupRound::RoundOf32,
            index as u32 + 1,
            format!(
                "{} {}",
                american_cup_round_label(CupRound::RoundOf32),
                index + 1
            ),
        );
        if !first_is_qualifier {
            match_.first_team_id = Some(list[first_seed - 1].id.clone());
        }
        if !second_is_qualifier {
            match_.second_team_id = Some(list[second_seed - 1].id.clone());
        }
        match_.first_source = Some(if first_is_qualifier {
            format!("Winner qualifying {}", first_seed - AMERICAN_CUP_AUTO_SEEDS)
        } else {
            format!("Seed {first_seed}")
        });
        match_.second_source = Some(if second_is_qualifier {
            format!(
                "Winner qualifying {}",
                second_seed - AMERICAN_CUP_AUTO_SEEDS
            )
        } else {
            format!("Seed {second_seed}")
        });
        add(match_);
    }

    let stage_specs = [
        (
            CupRound::RoundOf16,
            "amcup-r16",
            8usize,
            CupRound::RoundOf32,
        ),
        (CupRound::QuarterFinals, "amcup-qf", 4, CupRound::RoundOf16),
        (CupRound::SemiFinals, "amcup-sf", 2, CupRound::QuarterFinals),
    ];
    for (round, prefix, count, feeder_round) in stage_specs {
        for index in 0..count {
            let feeder_label = american_cup_round_label(feeder_round).to_lowercase();
            let mut match_ = CupMatch::new(
                format!("{}-{}", prefix, index + 1),
                round,
                index as u32 + 1,
                format!("{} {}", american_cup_round_label(round), index + 1),
            );
            match_.first_source = Some(format!("Winner {} {}", feeder_label, index * 2 + 1));
            match_.second_source = Some(format!("Winner {} {}", feeder_label, index * 2 + 2));
            add(match_);
        }
    }

    let mut final_match = CupMatch::new(
        "amcup-f-1",
        CupRound::Final,
        1,
        american_cup_round_label(CupRound::Final),
    );
    final_match.first_source = Some("Winner semi-final 1".to_string());
    final_match.second_source = Some("Winner semi-final 2".to_string());
    add(final_match);

    Ok(propagate_cup(CupTournament {
        format: CompetitionFormat::AmericanCup,
        id: format!("football-cup-{}", base36(hash_string(seed))),
        name: "Football Championship Cup — Single Elimination".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: RANKING_SNAPSHOT_DATE.to_string(),
        teams: list,
        matches,
        rounds,
        status: TournamentStatus::Scheduled,
        current_round: CupRound::Qualifying,
        champion_team_id: None,
    }))
}

pub fn create_default_american_cup(seed: &str) -> Result<CupTournament, String> {
    create_american_cup(seed, american_teams())
}

pub fn simulate_american_cup_match(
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

pub fn simulate_american_cup_round(
    cup: &CupTournament,
    round: CupRound,
    variance: f64,
) -> Result<CupTournament, String> {
    let mut next = cup.clone();
    let ids = cup.rounds.get(&round).cloned().unwrap_or_default();
    for match_id in ids {
        next = simulate_american_cup_match(&next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_american_cup(
    cup: &CupTournament,
    variance: f64,
) -> Result<CupTournament, String> {
    let mut next = cup.clone();
    for round in AMERICAN_CUP_ROUND_SEQUENCE {
        next = simulate_american_cup_round(&next, round, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_default_american_cup(seed: &str) -> Result<CupTournament, String> {
    simulate_whole_american_cup(&create_default_american_cup(seed)?, DEFAULT_MATCH_VARIANCE)
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AmericanCupInfo {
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

pub fn american_cup_info(cup: &CupTournament) -> AmericanCupInfo {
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
    AmericanCupInfo {
        matches_played: completed,
        matches_total: cup.matches.len(),
        current_round: cup.current_round,
        current_round_label: american_cup_round_label(cup.current_round),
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
