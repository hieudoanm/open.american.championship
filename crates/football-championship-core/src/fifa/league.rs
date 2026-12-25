use crate::fifa::engine::ratings_for;
use crate::fifa::random::{clamp, create_rng, poisson};
use crate::fifa::types::{
    Association, LeagueInfo, LeagueMatch, LeagueRound, LeagueStandingRow, LeagueTournament,
};
use std::collections::HashMap;

pub const DEFAULT_LEAGUE_VARIANCE: f64 = 0.35;
const BASE_GOALS: f64 = 1.34;
const MAX_GOALS: u32 = 12;
const VARIANCE_SCALE: f64 = 0.9;

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct RoundRobinRound {
    pub pairings: Vec<(String, String)>,
    pub bye_team_id: Option<String>,
}

/// Circle-method double round robin. Odd team counts receive one bye per
/// round. The second half repeats the first-half sequence with reversed
/// fixture orientation, so every pair meets exactly twice.
pub fn round_robin_schedule(team_ids: &[String]) -> Vec<RoundRobinRound> {
    let mut teams = team_ids.to_vec();
    let has_bye = teams.len() % 2 == 1;
    if has_bye {
        teams.push("__bye__".to_string());
    }
    let size = teams.len();
    if size < 2 {
        return Vec::new();
    }
    let rounds = size - 1;
    let half = size / 2;
    let mut first_half = Vec::new();

    for round in 0..rounds {
        let mut pairings = Vec::new();
        let mut bye_team_id = None;
        for index in 0..half {
            let first = teams[index].clone();
            let second = teams[size - 1 - index].clone();
            if first == "__bye__" {
                bye_team_id = Some(second);
            } else if second == "__bye__" {
                bye_team_id = Some(first);
            } else if round % 2 == 0 {
                pairings.push((first, second));
            } else {
                pairings.push((second, first));
            }
        }
        first_half.push(RoundRobinRound {
            pairings,
            bye_team_id: if has_bye { bye_team_id } else { None },
        });
        let last = teams.pop().expect("round robin requires at least one team");
        teams.insert(1, last);
    }

    let mut schedule = first_half.clone();
    schedule.extend(first_half.iter().map(|round| {
        RoundRobinRound {
            pairings: round
                .pairings
                .iter()
                .map(|(first, second)| (second.clone(), first.clone()))
                .collect(),
            bye_team_id: round.bye_team_id.clone(),
        }
    }));
    schedule
}

pub fn create_round_robin_league(
    teams: &[Association],
    id: &str,
    name: &str,
    seed: &str,
) -> LeagueTournament {
    let mut ordered = teams.to_vec();
    ordered.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    let ids = ordered
        .iter()
        .map(|team| team.id.clone())
        .collect::<Vec<_>>();
    let rounds = round_robin_schedule(&ids)
        .into_iter()
        .enumerate()
        .map(|(round_index, round)| LeagueRound {
            number: round_index as u32 + 1,
            bye_team_id: round.bye_team_id,
            matches: round
                .pairings
                .into_iter()
                .enumerate()
                .map(
                    |(match_index, (first_team_id, second_team_id))| LeagueMatch {
                        id: format!("{id}-r{}-m{}", round_index + 1, match_index + 1),
                        round: round_index as u32 + 1,
                        first_team_id,
                        second_team_id,
                        first_goals: None,
                        second_goals: None,
                        expected_goals_first: None,
                        expected_goals_second: None,
                    },
                )
                .collect(),
        })
        .collect();
    LeagueTournament {
        id: id.to_string(),
        name: name.to_string(),
        seed: seed.to_string(),
        teams: ordered,
        rounds,
    }
}

pub fn league_team<'a>(
    league: &'a LeagueTournament,
    team_id: &str,
) -> Result<&'a Association, String> {
    league
        .teams
        .iter()
        .find(|team| team.id == team_id)
        .ok_or_else(|| format!("Unknown team id: {team_id}"))
}

fn expected_goals(attack_team: &Association, defending_team: &Association) -> f64 {
    let attack = ratings_for(attack_team);
    let defense = ratings_for(defending_team);
    clamp(
        BASE_GOALS * ((attack.attack - defense.defense) / 25.0).exp(),
        0.1,
        5.0,
    )
}

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct LeagueMatchScore {
    pub first_goals: u32,
    pub second_goals: u32,
    pub expected_goals_first: f64,
    pub expected_goals_second: f64,
}

/// Simulate a non-decisive neutral match deterministically. Draws are valid
/// league results; there is no extra time or penalty shootout.
pub fn simulate_neutral_league_match(
    first: &Association,
    second: &Association,
    match_id: &str,
    tournament_seed: &str,
    variance: f64,
) -> LeagueMatchScore {
    let mut rng = create_rng(&format!("{tournament_seed}:{match_id}"));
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
    LeagueMatchScore {
        first_goals: poisson(first_expected, &mut rng).min(MAX_GOALS),
        second_goals: poisson(second_expected, &mut rng).min(MAX_GOALS),
        expected_goals_first: (first_expected * 100.0).round() / 100.0,
        expected_goals_second: (second_expected * 100.0).round() / 100.0,
    }
}

pub fn simulate_league_match(
    league: &LeagueTournament,
    match_id: &str,
    variance: f64,
) -> Result<LeagueTournament, String> {
    let mut next = league.clone();
    let Some((round_index, match_index)) =
        next.rounds
            .iter()
            .enumerate()
            .find_map(|(round_index, round)| {
                round
                    .matches
                    .iter()
                    .position(|match_| match_.id == match_id)
                    .map(|match_index| (round_index, match_index))
            })
    else {
        return Err(format!("Unknown match id: {match_id}"));
    };
    let target = next.rounds[round_index].matches[match_index].clone();
    if target.first_goals.is_some() {
        return Ok(league.clone());
    }
    let first = league_team(league, &target.first_team_id)?;
    let second = league_team(league, &target.second_team_id)?;
    let score = simulate_neutral_league_match(first, second, &target.id, &league.seed, variance);
    let target = &mut next.rounds[round_index].matches[match_index];
    target.first_goals = Some(score.first_goals);
    target.second_goals = Some(score.second_goals);
    target.expected_goals_first = Some(score.expected_goals_first);
    target.expected_goals_second = Some(score.expected_goals_second);
    Ok(next)
}

pub fn simulate_league_round(
    league: &LeagueTournament,
    round_number: u32,
    variance: f64,
) -> Result<LeagueTournament, String> {
    if !league
        .rounds
        .iter()
        .any(|round| round.number == round_number)
    {
        return Err(format!("Unknown round: {round_number}"));
    }
    let match_ids = league
        .rounds
        .iter()
        .find(|round| round.number == round_number)
        .map(|round| {
            round
                .matches
                .iter()
                .map(|match_| match_.id.clone())
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    let mut next = league.clone();
    for match_id in match_ids {
        next = simulate_league_match(&next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_league(
    league: &LeagueTournament,
    variance: f64,
) -> Result<LeagueTournament, String> {
    let mut next = league.clone();
    let round_numbers = next
        .rounds
        .iter()
        .map(|round| round.number)
        .collect::<Vec<_>>();
    for round_number in round_numbers {
        next = simulate_league_round(&next, round_number, variance)?;
    }
    Ok(next)
}

pub fn league_standings(league: &LeagueTournament) -> Vec<LeagueStandingRow> {
    let mut rows = HashMap::<String, LeagueStandingRow>::new();
    for team in &league.teams {
        rows.insert(
            team.id.clone(),
            LeagueStandingRow {
                rank: 0,
                team_id: team.id.clone(),
                team_name: team.name.clone(),
                country_code: team.country_code.clone(),
                confederation: team.confederation,
                fifa_rank: team.fifa_rank,
                played: 0,
                won: 0,
                drawn: 0,
                lost: 0,
                goals_for: 0,
                goals_against: 0,
                goal_difference: 0,
                points: 0,
            },
        );
    }

    for round in &league.rounds {
        for match_ in &round.matches {
            let (Some(first_goals), Some(second_goals)) = (match_.first_goals, match_.second_goals)
            else {
                continue;
            };
            if let Some(first) = rows.get_mut(&match_.first_team_id) {
                first.played += 1;
                first.goals_for += first_goals;
                first.goals_against += second_goals;
                if first_goals > second_goals {
                    first.won += 1;
                    first.points += 3;
                } else if first_goals == second_goals {
                    first.drawn += 1;
                    first.points += 1;
                } else {
                    first.lost += 1;
                }
                first.goal_difference = first.goals_for as i32 - first.goals_against as i32;
            }
            if let Some(second) = rows.get_mut(&match_.second_team_id) {
                second.played += 1;
                second.goals_for += second_goals;
                second.goals_against += first_goals;
                if second_goals > first_goals {
                    second.won += 1;
                    second.points += 3;
                } else if first_goals == second_goals {
                    second.drawn += 1;
                    second.points += 1;
                } else {
                    second.lost += 1;
                }
                second.goal_difference = second.goals_for as i32 - second.goals_against as i32;
            }
        }
    }

    let mut rows = rows.into_values().collect::<Vec<_>>();
    rows.sort_by(|a, b| {
        b.points
            .cmp(&a.points)
            .then(b.goal_difference.cmp(&a.goal_difference))
            .then(b.goals_for.cmp(&a.goals_for))
            .then(b.won.cmp(&a.won))
            .then(a.fifa_rank.total_cmp(&b.fifa_rank))
            .then(a.team_name.cmp(&b.team_name))
    });
    for (index, row) in rows.iter_mut().enumerate() {
        row.rank = index as u32 + 1;
    }
    rows
}

pub fn league_info(league: &LeagueTournament) -> LeagueInfo {
    let match_count = league
        .rounds
        .iter()
        .map(|round| round.matches.len())
        .sum::<usize>();
    let played_count = league
        .rounds
        .iter()
        .flat_map(|round| &round.matches)
        .filter(|match_| match_.first_goals.is_some())
        .count();
    let complete = match_count > 0 && played_count == match_count;
    let champion_team_id = if complete {
        league_standings(league)
            .first()
            .map(|row| row.team_id.clone())
    } else {
        None
    };
    LeagueInfo {
        team_count: league.teams.len(),
        round_count: league.rounds.len(),
        match_count,
        played_count,
        complete,
        champion_team_id,
    }
}
