use crate::match_engine::simulate_match;
use crate::types::{
    AmericanTeam, CompetitionFormat, LeagueMatch, LeagueRound, LeagueStandingRow, LeagueTournament,
};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

const DEFAULT_LEAGUE_NAME: &str = "American Championship League";

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct RoundRobinRound {
    pub pairings: Vec<(String, String)>,
    pub bye_team_id: Option<String>,
}

/// Circle-method round robin. Odd team counts produce one bye per round.
pub fn round_robin_schedule(team_ids: &[String]) -> Vec<RoundRobinRound> {
    let mut teams = team_ids.to_vec();
    let has_bye = teams.len() % 2 == 1;
    if has_bye {
        teams.push("__bye__".to_string());
    }
    let size = teams.len();
    let rounds = size.saturating_sub(1);
    let half = size / 2;
    let mut schedule = Vec::new();

    for round in 0..rounds {
        let mut pairings = Vec::new();
        let mut bye_team_id = None;
        for i in 0..half {
            let a = teams[i].clone();
            let b = teams[size - 1 - i].clone();
            if a == "__bye__" {
                bye_team_id = Some(b);
            } else if b == "__bye__" {
                bye_team_id = Some(a);
            } else if round % 2 == 0 {
                pairings.push((a, b));
            } else {
                pairings.push((b, a));
            }
        }
        schedule.push(RoundRobinRound {
            pairings,
            bye_team_id: if has_bye { bye_team_id } else { None },
        });
        let last = teams.pop().expect("round robin requires at least one team");
        teams.insert(1, last);
    }
    schedule
}

pub fn create_league(teams: &[AmericanTeam], seed: &str, name: Option<&str>) -> LeagueTournament {
    let mut ordered = teams.to_vec();
    ordered.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    let ids = ordered
        .iter()
        .map(|team| team.id.clone())
        .collect::<Vec<_>>();
    let rounds = round_robin_schedule(&ids)
        .into_iter()
        .enumerate()
        .map(|(index, round)| LeagueRound {
            number: index as u32 + 1,
            bye_team_id: round.bye_team_id,
            matches: round
                .pairings
                .into_iter()
                .enumerate()
                .map(
                    |(match_index, (first_team_id, second_team_id))| LeagueMatch {
                        id: format!("r{}-m{}", index + 1, match_index + 1),
                        round: index as u32 + 1,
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
        format: CompetitionFormat::RoundRobinLeague,
        id: format!("league-{seed}"),
        name: name.unwrap_or(DEFAULT_LEAGUE_NAME).to_string(),
        seed: seed.to_string(),
        teams: ordered,
        rounds,
        champion_team_id: None,
    }
}

pub fn team_by_id<'a>(
    tournament: &'a LeagueTournament,
    team_id: &str,
) -> Result<&'a AmericanTeam, String> {
    tournament
        .teams
        .iter()
        .find(|team| team.id == team_id)
        .ok_or_else(|| format!("Unknown team id: {team_id}"))
}

pub fn simulate_league_match(
    tournament: &LeagueTournament,
    match_id: &str,
    variance: f64,
) -> Result<LeagueTournament, String> {
    let mut next = tournament.clone();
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
        return Ok(tournament.clone());
    }
    let first = team_by_id(tournament, &target.first_team_id)?;
    let second = team_by_id(tournament, &target.second_team_id)?;
    let score = simulate_match(first, second, &target.id, &tournament.seed, variance, false);
    let target = &mut next.rounds[round_index].matches[match_index];
    target.first_goals = Some(score.first_goals);
    target.second_goals = Some(score.second_goals);
    target.expected_goals_first = Some(score.expected_goals_first);
    target.expected_goals_second = Some(score.expected_goals_second);
    Ok(next)
}

pub fn simulate_league_round(
    tournament: &LeagueTournament,
    round_number: u32,
    variance: f64,
) -> Result<LeagueTournament, String> {
    let round = tournament
        .rounds
        .iter()
        .find(|round| round.number == round_number)
        .ok_or_else(|| format!("Unknown round: {round_number}"))?;
    let mut next = tournament.clone();
    for match_ in &round.matches {
        next = simulate_league_match(&next, &match_.id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_league(
    tournament: &LeagueTournament,
    variance: f64,
) -> Result<LeagueTournament, String> {
    let mut next = tournament.clone();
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

pub fn league_standings(tournament: &LeagueTournament) -> Vec<LeagueStandingRow> {
    let mut rows = HashMap::<String, LeagueStandingRow>::new();
    for team in &tournament.teams {
        rows.insert(
            team.id.clone(),
            LeagueStandingRow {
                rank: 0,
                team_id: team.id.clone(),
                team_name: team.name.clone(),
                country_code: team.country_code.clone(),
                confederation: team.confederation.clone(),
                fifa_rank: team.fifa_rank,
                ranking_type: team.ranking_type.clone(),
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

    for round in &tournament.rounds {
        for match_ in &round.matches {
            let (Some(first_goals), Some(second_goals)) = (match_.first_goals, match_.second_goals)
            else {
                continue;
            };
            let first_id = match_.first_team_id.clone();
            let second_id = match_.second_team_id.clone();
            if let Some(first) = rows.get_mut(&first_id) {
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
            if let Some(second) = rows.get_mut(&second_id) {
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

    let order = tournament
        .teams
        .iter()
        .enumerate()
        .map(|(index, team)| (team.id.clone(), index))
        .collect::<HashMap<_, _>>();
    let mut rows = rows.into_values().collect::<Vec<_>>();
    rows.sort_by(|a, b| {
        b.points
            .cmp(&a.points)
            .then(b.goal_difference.cmp(&a.goal_difference))
            .then(b.goals_for.cmp(&a.goals_for))
            .then(b.won.cmp(&a.won))
            .then(
                order
                    .get(&a.team_id)
                    .copied()
                    .unwrap_or_default()
                    .cmp(&order.get(&b.team_id).copied().unwrap_or_default()),
            )
    });
    for (index, row) in rows.iter_mut().enumerate() {
        row.rank = index as u32 + 1;
    }
    rows
}

pub fn league_champion(tournament: &LeagueTournament) -> Option<&AmericanTeam> {
    let complete = tournament.rounds.iter().all(|round| {
        round
            .matches
            .iter()
            .all(|match_| match_.first_goals.is_some())
    });
    if !complete {
        return None;
    }
    let top = league_standings(tournament).into_iter().next()?;
    team_by_id(tournament, &top.team_id).ok()
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueInfo {
    pub format: CompetitionFormat,
    pub team_count: usize,
    pub round_count: usize,
    pub match_count: usize,
    pub played_count: usize,
    pub matches_played: usize,
    pub matches_total: usize,
    pub rounds_total: usize,
    pub complete: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

pub fn league_info(tournament: &LeagueTournament) -> LeagueInfo {
    let match_count = tournament
        .rounds
        .iter()
        .map(|round| round.matches.len())
        .sum::<usize>();
    let played_count = tournament
        .rounds
        .iter()
        .flat_map(|round| &round.matches)
        .filter(|match_| match_.first_goals.is_some())
        .count();
    let complete = played_count == match_count;
    LeagueInfo {
        format: tournament.format.clone(),
        team_count: tournament.teams.len(),
        round_count: tournament.rounds.len(),
        match_count,
        played_count,
        matches_played: played_count,
        matches_total: match_count,
        rounds_total: tournament.rounds.len(),
        complete,
        champion_team_id: if complete {
            league_standings(tournament)
                .first()
                .map(|row| row.team_id.clone())
        } else {
            None
        },
    }
}
