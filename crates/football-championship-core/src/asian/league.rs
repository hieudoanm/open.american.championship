use crate::asian::data::{asean_teams, ranking_snapshot_date};
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, LeagueMatch, LeagueRound, LeagueStanding, LeagueTournament, TieredLeagueTournament,
};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, anyhow, bail};
use serde_json::json;

pub const ASEAN_LEAGUE_TEAMS: usize = 11;
pub const ASEAN_LEAGUE_ROUNDS: usize = 11;
pub const ASEAN_LEAGUE_MATCHES: usize = 55;

#[derive(Debug, Clone)]
pub struct RoundRobinRound {
    pub matches: Vec<(usize, usize)>,
    pub bye: Option<usize>,
}

fn orientations(count: usize, first: usize, second: usize) -> (usize, usize) {
    let low = first.min(second);
    let high = first.max(second);
    let distance = (high - low) % count;
    if count % 2 == 1 {
        if distance >= 1 && distance <= count / 2 {
            (low, high)
        } else {
            (high, low)
        }
    } else if distance < count / 2 {
        (low, high)
    } else if distance > count / 2 {
        (high, low)
    } else if (low + high).is_multiple_of(2) {
        (low, high)
    } else {
        (high, low)
    }
}

pub fn round_robin_schedule(count: usize) -> Result<Vec<RoundRobinRound>> {
    if count < 2 {
        bail!("Round robin requires at least two teams");
    }
    let slots = if count.is_multiple_of(2) {
        count
    } else {
        count + 1
    };
    let mut ring: Vec<usize> = (1..slots).collect();
    let mut rounds = Vec::new();

    for _round in 0..slots - 1 {
        let half = (slots - 2) / 2;
        let mut left = vec![0usize];
        left.extend(ring.iter().take(half).copied());
        let right: Vec<usize> = ring.iter().skip(half).rev().copied().collect();
        let mut matches = Vec::new();
        let mut bye = None;

        for index in 0..left.len() {
            let first = left[index];
            let second = right[index];
            if first >= count || second >= count {
                bye = Some(if first >= count { second } else { first });
                continue;
            }
            matches.push(orientations(count, first, second));
        }

        rounds.push(RoundRobinRound { matches, bye });
        if let Some(last) = ring.pop() {
            ring.insert(0, last);
        }
    }

    Ok(rounds)
}

/// Double round robin: the single-RR fixture list followed by the mirrored
/// second leg (reversed round order, swapped sides).
pub fn double_round_robin_schedule(count: usize) -> Result<Vec<RoundRobinRound>> {
    let legs = round_robin_schedule(count)?;
    let mut second_leg: Vec<RoundRobinRound> = legs
        .iter()
        .rev()
        .map(|round| RoundRobinRound {
            matches: round
                .matches
                .iter()
                .map(|(first, second)| (*second, *first))
                .collect(),
            bye: round.bye,
        })
        .collect();
    let mut all = legs;
    all.append(&mut second_leg);
    Ok(all)
}

pub fn ordered_teams(teams: &[AseanTeam]) -> Vec<AseanTeam> {
    let mut ordered = teams.to_vec();
    ordered.sort_by_key(|team| team.fifa_rank);
    ordered
}

pub fn create_round_robin_league(
    seed: &str,
    teams: &[AseanTeam],
    name: &str,
    tournament_id_prefix: &str,
    match_id_prefix: &str,
    schedule: Option<Vec<RoundRobinRound>>,
) -> Result<LeagueTournament> {
    let ordered = ordered_teams(teams);
    let schedule = match schedule {
        Some(schedule) => schedule,
        None => round_robin_schedule(ordered.len())?,
    };
    let rounds = schedule
        .iter()
        .enumerate()
        .map(|(round_index, round)| LeagueRound {
            number: round_index as u32 + 1,
            bye_team_id: round.bye.map(|index| ordered[index].id.clone()),
            matches: round
                .matches
                .iter()
                .enumerate()
                .map(|(match_index, (first_index, second_index))| LeagueMatch {
                    id: format!(
                        "{}-r{}-m{}",
                        match_id_prefix,
                        round_index + 1,
                        match_index + 1
                    ),
                    round_number: round_index as u32 + 1,
                    match_number: match_index as u32 + 1,
                    first_team_id: ordered[*first_index].id.clone(),
                    second_team_id: ordered[*second_index].id.clone(),
                    first_goals: None,
                    second_goals: None,
                    expected_goals_first: None,
                    expected_goals_second: None,
                })
                .collect(),
        })
        .collect();

    Ok(LeagueTournament {
        format: "LEAGUE".to_string(),
        id: format!("{}-{}", tournament_id_prefix, to_base36(hash_string(seed))),
        name: name.to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: ordered,
        rounds,
    })
}

pub fn create_league(seed: Option<&str>, teams: Option<&[AseanTeam]>) -> Result<LeagueTournament> {
    let seed = seed.unwrap_or("football-asean-league-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = asean_teams();
            &default_teams
        }
    };
    if teams.len() != ASEAN_LEAGUE_TEAMS {
        bail!(
            "Expected {} ASEAN teams, received {}",
            ASEAN_LEAGUE_TEAMS,
            teams.len()
        );
    }
    create_round_robin_league(
        seed,
        teams,
        "ASEAN Championship League — All",
        "football-asean-league",
        "league",
        None,
    )
}

pub fn create_tiered_league(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<TieredLeagueTournament> {
    let seed = seed.unwrap_or("football-asean-tiered-league-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = asean_teams();
            &default_teams
        }
    };
    if teams.len() != ASEAN_LEAGUE_TEAMS {
        bail!(
            "Expected {} ASEAN teams, received {}",
            ASEAN_LEAGUE_TEAMS,
            teams.len()
        );
    }
    let ordered = ordered_teams(teams);
    let tier1 = create_round_robin_league(
        &format!("{seed}:tier1"),
        &ordered[0..6],
        "ASEAN Championship League — Elite",
        "asean-tier-1",
        "tier1",
        Some(double_round_robin_schedule(6)?),
    )?;
    let tier2 = create_round_robin_league(
        &format!("{seed}:tier2"),
        &ordered[6..],
        "ASEAN Championship League — Challenger",
        "asean-tier-2",
        "tier2",
        Some(double_round_robin_schedule(5)?),
    )?;
    Ok(TieredLeagueTournament {
        format: "TIERED_LEAGUE".to_string(),
        id: format!(
            "football-asean-tiered-league-{}",
            to_base36(hash_string(seed))
        ),
        name: "ASEAN Championship League — Tiers".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: ordered,
        tier1,
        tier2,
    })
}

fn team<'a>(league: &'a LeagueTournament, id: &str) -> Result<&'a AseanTeam> {
    league
        .teams
        .iter()
        .find(|team| team.id == id)
        .ok_or_else(|| anyhow!("League match references an unknown team"))
}

pub fn simulate_league_match(
    league: LeagueTournament,
    round_index: usize,
    match_index: usize,
    variance: Option<f64>,
) -> Result<LeagueTournament> {
    let variance = variance.unwrap_or(DEFAULT_MATCH_VARIANCE);
    let Some(source) = league
        .rounds
        .get(round_index)
        .and_then(|round| round.matches.get(match_index))
    else {
        bail!(
            "Unknown league match r{} m{}",
            round_index + 1,
            match_index + 1
        );
    };
    if source.first_goals.is_some() {
        return Ok(league);
    }
    let first = team(&league, &source.first_team_id)?.clone();
    let second = team(&league, &source.second_team_id)?.clone();
    let match_id = source.id.clone();
    let score = simulate_match(
        &first,
        &second,
        &format!("{}:{}", league.seed, match_id),
        false,
        variance,
    );
    let mut next = league;
    let target = &mut next.rounds[round_index].matches[match_index];
    target.first_goals = Some(score.first_goals);
    target.second_goals = Some(score.second_goals);
    target.expected_goals_first = Some(score.expected_goals_first);
    target.expected_goals_second = Some(score.expected_goals_second);
    Ok(next)
}

pub fn simulate_league_round(
    league: LeagueTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<LeagueTournament> {
    let match_count = league
        .rounds
        .get(round_index)
        .ok_or_else(|| anyhow!("Unknown league round r{}", round_index + 1))?
        .matches
        .len();
    let mut next = league;
    for match_index in 0..match_count {
        next = simulate_league_match(next, round_index, match_index, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_league(
    league: LeagueTournament,
    variance: Option<f64>,
) -> Result<LeagueTournament> {
    let mut next = league.clone();
    for round_index in 0..league.rounds.len() {
        next = simulate_league_round(next, round_index, variance)?;
    }
    Ok(next)
}

/// Classic 3–1–0 table. Tiebreaks: goal difference, goals for, better FIFA
/// rank, then name for complete determinism.
pub fn league_standings(league: &LeagueTournament) -> Vec<LeagueStanding> {
    let mut rows: Vec<LeagueStanding> = league
        .teams
        .iter()
        .map(|team| LeagueStanding {
            rank: 0,
            team_id: team.id.clone(),
            team_name: team.name.clone(),
            country_code: team.country_code.clone(),
            fifa_rank: team.fifa_rank,
            played: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            goals_for: 0,
            goals_against: 0,
            goal_difference: 0,
            points: 0,
        })
        .collect();

    for round in &league.rounds {
        for match_entry in &round.matches {
            let (Some(first_goals), Some(second_goals)) =
                (match_entry.first_goals, match_entry.second_goals)
            else {
                continue;
            };
            let first_index = rows
                .iter()
                .position(|row| row.team_id == match_entry.first_team_id);
            let second_index = rows
                .iter()
                .position(|row| row.team_id == match_entry.second_team_id);
            let (Some(first_index), Some(second_index)) = (first_index, second_index) else {
                continue;
            };
            rows[first_index].played += 1;
            rows[second_index].played += 1;
            rows[first_index].goals_for += u32::from(first_goals);
            rows[first_index].goals_against += u32::from(second_goals);
            rows[second_index].goals_for += u32::from(second_goals);
            rows[second_index].goals_against += u32::from(first_goals);
            if first_goals > second_goals {
                rows[first_index].wins += 1;
                rows[first_index].points += 3;
                rows[second_index].losses += 1;
            } else if first_goals < second_goals {
                rows[second_index].wins += 1;
                rows[second_index].points += 3;
                rows[first_index].losses += 1;
            } else {
                rows[first_index].draws += 1;
                rows[second_index].draws += 1;
                rows[first_index].points += 1;
                rows[second_index].points += 1;
            }
        }
    }

    for row in &mut rows {
        row.goal_difference = row.goals_for as i32 - row.goals_against as i32;
    }
    rows.sort_by(|a, b| {
        b.points
            .cmp(&a.points)
            .then_with(|| b.goal_difference.cmp(&a.goal_difference))
            .then_with(|| b.goals_for.cmp(&a.goals_for))
            .then_with(|| a.fifa_rank.cmp(&b.fifa_rank))
            .then_with(|| a.team_name.cmp(&b.team_name))
    });
    for (index, row) in rows.iter_mut().enumerate() {
        row.rank = index as u32 + 1;
    }
    rows
}

pub fn league_info(league: &LeagueTournament) -> serde_json::Value {
    let matches_total: usize = league.rounds.iter().map(|round| round.matches.len()).sum();
    let played = league
        .rounds
        .iter()
        .flat_map(|round| &round.matches)
        .filter(|match_entry| match_entry.first_goals.is_some())
        .count();
    let current_round_index = league.rounds.iter().position(|round| {
        round
            .matches
            .iter()
            .any(|match_entry| match_entry.first_goals.is_none())
    });
    let complete = played == matches_total;
    let champion = if complete {
        league_standings(league)
            .first()
            .map(|row| row.team_id.clone())
    } else {
        None
    };
    json!({
        "matchesPlayed": played,
        "matchesTotal": matches_total,
        "roundsTotal": league.rounds.len(),
        "currentRoundIndex": current_round_index,
        "complete": complete,
        "championTeamId": champion,
    })
}

pub fn simulate_tiered_league_round(
    tiered: TieredLeagueTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<TieredLeagueTournament> {
    let mut next = tiered;
    next.tier1 = simulate_league_round(next.tier1, round_index, variance)?;
    next.tier2 = simulate_league_round(next.tier2, round_index, variance)?;
    Ok(next)
}

pub fn simulate_whole_tiered_league(
    tiered: TieredLeagueTournament,
    variance: Option<f64>,
) -> Result<TieredLeagueTournament> {
    let mut next = tiered.clone();
    let rounds = tiered.tier1.rounds.len().max(tiered.tier2.rounds.len());
    for round_index in 0..rounds {
        next = simulate_tiered_league_round(next, round_index, variance)?;
    }
    Ok(next)
}

pub fn tiered_league_info(tiered: &TieredLeagueTournament) -> serde_json::Value {
    let tier1_info = league_info(&tiered.tier1);
    let tier2_info = league_info(&tiered.tier2);
    let rounds_total = tier1_info["roundsTotal"]
        .as_u64()
        .unwrap_or(0)
        .max(tier2_info["roundsTotal"].as_u64().unwrap_or(0)) as usize;
    let mut current_round_index: Option<usize> = None;
    for round_index in 0..rounds_total {
        let tier1_incomplete = tiered
            .tier1
            .rounds
            .get(round_index)
            .map(|round| round.matches.iter().any(|m| m.first_goals.is_none()))
            .unwrap_or(false);
        let tier2_incomplete = tiered
            .tier2
            .rounds
            .get(round_index)
            .map(|round| round.matches.iter().any(|m| m.first_goals.is_none()))
            .unwrap_or(false);
        if tier1_incomplete || tier2_incomplete {
            current_round_index = Some(round_index);
            break;
        }
    }
    let complete = tier1_info["complete"].as_bool().unwrap_or(false)
        && tier2_info["complete"].as_bool().unwrap_or(false);
    let champion = if complete {
        league_standings(&tiered.tier1)
            .first()
            .map(|row| row.team_id.clone())
    } else {
        None
    };
    let tier2_winner = if complete {
        league_standings(&tiered.tier2)
            .first()
            .map(|row| row.team_id.clone())
    } else {
        None
    };
    json!({
        "matchesPlayed": tier1_info["matchesPlayed"].as_u64().unwrap_or(0) + tier2_info["matchesPlayed"].as_u64().unwrap_or(0),
        "matchesTotal": tier1_info["matchesTotal"].as_u64().unwrap_or(0) + tier2_info["matchesTotal"].as_u64().unwrap_or(0),
        "roundsTotal": rounds_total,
        "currentRoundIndex": current_round_index,
        "complete": complete,
        "championTeamId": champion,
        "tier2WinnerTeamId": tier2_winner,
        "tier1Info": tier1_info,
        "tier2Info": tier2_info,
    })
}
