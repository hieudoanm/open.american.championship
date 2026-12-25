use crate::asian::types::{AseanTeam, DecisionType, Scoreline, TeamRatings, WinnerSide};
use crate::match_engine;
use crate::types::{AmericanTeam, Confederation, RankingType};

pub const DEFAULT_MATCH_VARIANCE: f64 = match_engine::DEFAULT_MATCH_VARIANCE;

fn unified_team(team: &AseanTeam) -> AmericanTeam {
    AmericanTeam {
        id: team.id.clone(),
        fifa_team_id: team.fifa_team_id.clone(),
        name: team.name.clone(),
        country_code: team.country_code.clone(),
        confederation: Confederation::AFC,
        fifa_rank: f64::from(team.fifa_rank),
        previous_rank: f64::from(team.previous_rank),
        total_points: team.total_points,
        rated_matches: team.rated_matches,
        flag_url: team.flag_url.clone(),
        ranking_type: RankingType::FIFA,
    }
}

fn ratings_out(ratings: match_engine::TeamRatings) -> TeamRatings {
    TeamRatings {
        overall: ratings.overall,
        attack: ratings.attack,
        defense: ratings.defense,
        goalkeeper: ratings.goalkeeper,
    }
}

fn decision_out(value: crate::types::DecisionType) -> DecisionType {
    match value {
        crate::types::DecisionType::Regulation => DecisionType::Regulation,
        crate::types::DecisionType::ExtraTime => DecisionType::ExtraTime,
        crate::types::DecisionType::Penalties => DecisionType::Penalties,
    }
}

fn winner_out(value: match_engine::WinnerSide) -> WinnerSide {
    match value {
        match_engine::WinnerSide::First => WinnerSide::First,
        match_engine::WinnerSide::Second => WinnerSide::Second,
    }
}

pub fn ratings_for(team: &AseanTeam) -> TeamRatings {
    ratings_out(match_engine::ratings_for(&unified_team(team)))
}

pub fn expected_goals(attack_team: &AseanTeam, defending_team: &AseanTeam) -> f64 {
    match_engine::expected_goals(&unified_team(attack_team), &unified_team(defending_team))
}

pub fn simulate_penalty_shootout(first: &AseanTeam, second: &AseanTeam, seed: &str) -> (u16, u16) {
    let (first, second) =
        match_engine::simulate_penalty_shootout(&unified_team(first), &unified_team(second), seed);
    (first as u16, second as u16)
}

pub fn simulate_match(
    first: &AseanTeam,
    second: &AseanTeam,
    seed: &str,
    decisive: bool,
    variance: f64,
) -> Scoreline {
    let score = match_engine::simulate_match_with_seed(
        &unified_team(first),
        &unified_team(second),
        seed,
        variance,
        decisive,
    );
    Scoreline {
        first_goals: score.first_goals as u16,
        second_goals: score.second_goals as u16,
        extra_time_first_goals: score.extra_time_first_goals.map(|value| value as u16),
        extra_time_second_goals: score.extra_time_second_goals.map(|value| value as u16),
        penalty_first_goals: score.penalty_first_goals.map(|value| value as u16),
        penalty_second_goals: score.penalty_second_goals.map(|value| value as u16),
        expected_goals_first: score.expected_goals_first,
        expected_goals_second: score.expected_goals_second,
        winner_side: score.winner_side.map(winner_out),
        decided_by: decision_out(score.decided_by),
    }
}
