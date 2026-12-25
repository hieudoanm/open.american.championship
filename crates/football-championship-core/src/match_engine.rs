use crate::random::{Rng, clamp, create_rng, hash_string, poisson};
use crate::types::{AmericanTeam, DecisionType};
use serde::{Deserialize, Serialize};

pub const DEFAULT_MATCH_VARIANCE: f64 = 0.35;
const BASE_GOALS: f64 = 1.34;
const MAX_GOALS: u32 = 12;
const VARIANCE_SCALE: f64 = 0.9;

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq)]
pub struct TeamRatings {
    pub overall: f64,
    pub attack: f64,
    pub defense: f64,
    pub goalkeeper: f64,
}

pub fn ratings_for(team: &AmericanTeam) -> TeamRatings {
    let rank_strength = 96.0 - ((team.fifa_rank - 1.0) / 216.0) * 38.0;
    let points_strength = 58.0 + ((team.total_points - 700.0) / 1320.0) * 38.0;
    let overall = clamp(rank_strength * 0.45 + points_strength * 0.55, 52.0, 97.0);
    let variance = (hash_string(&team.id) % 9) as f64 - 4.0;
    TeamRatings {
        overall,
        attack: clamp(overall + variance * 0.7, 48.0, 99.0),
        defense: clamp(overall - variance * 0.45, 48.0, 99.0),
        goalkeeper: clamp(
            overall + ((hash_string(&format!("{}-gk", team.id)) % 7) as f64 - 3.0),
            48.0,
            99.0,
        ),
    }
}

pub fn expected_goals(attack_team: &AmericanTeam, defending_team: &AmericanTeam) -> f64 {
    let attack = ratings_for(attack_team);
    let defense = ratings_for(defending_team);
    clamp(
        BASE_GOALS * ((attack.attack - defense.defense) / 25.0).exp(),
        0.1,
        5.0,
    )
}

fn simulate_penalties(first_goalkeeper: f64, second_goalkeeper: f64, rng: &mut Rng) -> (u32, u32) {
    let first_chance = clamp(
        0.73 + (second_goalkeeper - first_goalkeeper) / 400.0,
        0.66,
        0.8,
    );
    let second_chance = clamp(
        0.73 + (first_goalkeeper - second_goalkeeper) / 400.0,
        0.66,
        0.8,
    );
    let mut first = 0u32;
    let mut second = 0u32;
    for kick in 0..5u32 {
        if rng.next_f64() < first_chance {
            first += 1;
        }
        if rng.next_f64() < second_chance {
            second += 1;
        }
        let remaining = 4 - kick;
        if first > second + remaining + 1 || second > first + remaining + 1 {
            break;
        }
    }
    while first == second {
        if rng.next_f64() < first_chance {
            first += 1;
        }
        if rng.next_f64() < second_chance {
            second += 1;
        }
    }
    (first, second)
}

pub fn simulate_penalty_shootout(
    first: &AmericanTeam,
    second: &AmericanTeam,
    seed: &str,
) -> (u32, u32) {
    simulate_penalties(
        ratings_for(first).goalkeeper,
        ratings_for(second).goalkeeper,
        &mut create_rng(&format!("{seed}:pens")),
    )
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum WinnerSide {
    First,
    Second,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MatchScore {
    pub first_goals: u32,
    pub second_goals: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_first_goals: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_second_goals: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_first_goals: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_second_goals: Option<u32>,
    pub expected_goals_first: f64,
    pub expected_goals_second: f64,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub winner_side: Option<WinnerSide>,
    pub decided_by: DecisionType,
}

fn rounded_xg(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

/// Simulate a neutral match deterministically from an already-composed seed.
/// League callers use non-decisive mode; knockout callers pass `decisive=true`
/// for extra time and penalties.
pub fn simulate_match_with_seed(
    first: &AmericanTeam,
    second: &AmericanTeam,
    seed: &str,
    variance: f64,
    decisive: bool,
) -> MatchScore {
    let mut rng = create_rng(seed);
    let swing = if variance > 0.0 {
        variance * VARIANCE_SCALE
    } else {
        0.0
    };
    let first_jitter = if swing == 0.0 {
        1.0
    } else {
        ((rng.next_f64() * 2.0 - 1.0) * swing).exp()
    };
    let second_jitter = if swing == 0.0 {
        1.0
    } else {
        ((rng.next_f64() * 2.0 - 1.0) * swing).exp()
    };
    let first_expected = clamp(expected_goals(first, second) * first_jitter, 0.05, 6.5);
    let second_expected = clamp(expected_goals(second, first) * second_jitter, 0.05, 6.5);
    let mut first_goals = poisson(first_expected, &mut rng).min(MAX_GOALS);
    let mut second_goals = poisson(second_expected, &mut rng).min(MAX_GOALS);
    let mut extra_time_first_goals = None;
    let mut extra_time_second_goals = None;
    let mut penalty_first_goals = None;
    let mut penalty_second_goals = None;
    let mut decided_by = DecisionType::Regulation;

    if decisive && first_goals == second_goals {
        let et_first = poisson(first_expected * 0.34, &mut rng);
        let et_second = poisson(second_expected * 0.34, &mut rng);
        extra_time_first_goals = Some(et_first);
        extra_time_second_goals = Some(et_second);
        first_goals += et_first;
        second_goals += et_second;
        if first_goals != second_goals {
            decided_by = DecisionType::ExtraTime;
        }
    }

    if decisive && first_goals == second_goals {
        let (first, second) = simulate_penalties(
            ratings_for(first).goalkeeper,
            ratings_for(second).goalkeeper,
            &mut rng,
        );
        penalty_first_goals = Some(first);
        penalty_second_goals = Some(second);
        decided_by = DecisionType::Penalties;
    }

    let winner_side = if decisive {
        Some(
            if let (Some(first_pen), Some(second_pen)) = (penalty_first_goals, penalty_second_goals)
            {
                if first_pen > second_pen {
                    WinnerSide::First
                } else {
                    WinnerSide::Second
                }
            } else if first_goals > second_goals {
                WinnerSide::First
            } else {
                WinnerSide::Second
            },
        )
    } else {
        None
    };

    MatchScore {
        first_goals,
        second_goals,
        extra_time_first_goals,
        extra_time_second_goals,
        penalty_first_goals,
        penalty_second_goals,
        expected_goals_first: rounded_xg(first_expected),
        expected_goals_second: rounded_xg(second_expected),
        winner_side,
        decided_by,
    }
}

/// Simulate a neutral match using the canonical tournament-seed/match-id seed
/// composition used by the American championship formats.
pub fn simulate_match(
    first: &AmericanTeam,
    second: &AmericanTeam,
    match_id: &str,
    tournament_seed: &str,
    variance: f64,
    decisive: bool,
) -> MatchScore {
    simulate_match_with_seed(
        first,
        second,
        &format!("{tournament_seed}:{match_id}"),
        variance,
        decisive,
    )
}
