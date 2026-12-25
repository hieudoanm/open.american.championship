//! Europe compact round-robin league — 16 clubs, single or double round robin.
//!
//! This is a Rust port of the former deterministic TypeScript league engine.

use anyhow::bail;
use serde::{Deserialize, Serialize};

use super::format::FormatDecidedBy;
use super::format::{RatedClub, Scoreline, simulate_league_match};

pub const LEAGUE_CLUBS: usize = 16;
pub const LEAGUE_ROUNDS: usize = 15;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueMatch {
    pub home: usize,
    pub away: usize,
    pub home_goals: Option<u16>,
    pub away_goals: Option<u16>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LeagueRound {
    pub number: u32,
    pub matches: Vec<LeagueMatch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct League {
    pub seed: u64,
    pub clubs: Vec<RatedClub>,
    pub rounds: Vec<LeagueRound>,
}

/// Circle-method round robin: fix club 0, rotate the rest. Home/away
/// alternates by round parity and position — the standard Berger arrangement.
pub fn round_robin_schedule(n: usize) -> Vec<Vec<(usize, usize)>> {
    let mut rounds = Vec::new();
    let mut ring: Vec<usize> = (1..n).collect();
    for r in 0..n - 1 {
        let mut left = vec![0usize];
        left.extend_from_slice(&ring[..(n - 2) / 2]);
        let mut right: Vec<usize> = ring[(n - 2) / 2..].to_vec();
        right.reverse();
        let mut matches = Vec::new();
        for i in 0..n / 2 {
            let a = left[i];
            let b = right[i];
            if (r + i) % 2 == 0 {
                matches.push((a, b));
            } else {
                matches.push((b, a));
            }
        }
        rounds.push(matches);
        if let Some(last) = ring.pop() {
            ring.insert(0, last);
        }
    }
    rounds
}

/// Single round robin; when `double` is set the reverse fixtures are appended
/// as a second half — 30 rounds, 240 matches.
pub fn create_league(seed: u64, clubs: Vec<RatedClub>, double: bool) -> anyhow::Result<League> {
    if clubs.len() != LEAGUE_CLUBS {
        bail!(
            "league requires {} clubs, got {}",
            LEAGUE_CLUBS,
            clubs.len()
        );
    }
    let first = round_robin_schedule(LEAGUE_CLUBS);
    let mut schedule = first.clone();
    if double {
        schedule.extend(first.iter().map(|round| {
            round
                .iter()
                .map(|(home, away)| (*away, *home))
                .collect::<Vec<_>>()
        }));
    }
    Ok(League {
        seed,
        clubs,
        rounds: schedule
            .into_iter()
            .enumerate()
            .map(|(r, matches)| LeagueRound {
                number: r as u32 + 1,
                matches: matches
                    .into_iter()
                    .map(|(home, away)| LeagueMatch {
                        home,
                        away,
                        home_goals: None,
                        away_goals: None,
                    })
                    .collect(),
            })
            .collect(),
    })
}

fn apply_result(
    league: &mut League,
    round: usize,
    m: usize,
    score: Scoreline,
) -> anyhow::Result<()> {
    let Some(round_ref) = league.rounds.get_mut(round) else {
        bail!("league round {round} does not exist");
    };
    let Some(match_ref) = round_ref.matches.get_mut(m) else {
        bail!("league match {m} does not exist in round {round}");
    };
    match_ref.home_goals = Some(score.home_goals);
    match_ref.away_goals = Some(score.away_goals);
    Ok(())
}

pub fn simulate_league_match_at(league: &mut League, round: usize, m: usize) -> anyhow::Result<()> {
    let (seed, home, away, already_played) = {
        let round_ref = league
            .rounds
            .get(round)
            .ok_or_else(|| anyhow::anyhow!("league round {round} does not exist"))?;
        let match_ref = round_ref
            .matches
            .get(m)
            .ok_or_else(|| anyhow::anyhow!("league match {m} does not exist in round {round}"))?;
        (
            league.seed,
            league.clubs[match_ref.home].clone(),
            league.clubs[match_ref.away].clone(),
            match_ref.home_goals.is_some(),
        )
    };
    if already_played {
        return Ok(());
    }
    let score = simulate_league_match(&home, &away, &format!("{seed}:r{round}:m{m}"));
    apply_result(league, round, m, score)
}

pub fn simulate_league_round(league: &mut League, round: usize) -> anyhow::Result<()> {
    let count = league
        .rounds
        .get(round)
        .ok_or_else(|| anyhow::anyhow!("league round {round} does not exist"))?
        .matches
        .len();
    for m in 0..count {
        simulate_league_match_at(league, round, m)?;
    }
    Ok(())
}

pub fn record_league_result(
    league: &mut League,
    round: usize,
    m: usize,
    home_goals: u16,
    away_goals: u16,
) -> anyhow::Result<()> {
    apply_result(
        league,
        round,
        m,
        Scoreline {
            home_goals,
            away_goals,
            et_home_goals: None,
            et_away_goals: None,
            pen_home_goals: None,
            pen_away_goals: None,
            decided_by: FormatDecidedBy::Regulation,
        },
    )
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueStanding {
    pub rank: usize,
    pub club: usize,
    pub name: String,
    pub country: String,
    pub rating: f64,
    pub played: u32,
    pub wins: u32,
    pub draws: u32,
    pub losses: u32,
    pub gf: u32,
    pub ga: u32,
    pub gd: i32,
    pub points: u32,
    pub home_played: u32,
    pub away_played: u32,
}

/// 3-1-0 scoring; tiebreaks: goal difference, goals for, rating.
pub fn league_standings(league: &League) -> Vec<LeagueStanding> {
    let mut rows: Vec<LeagueStanding> = league
        .clubs
        .iter()
        .enumerate()
        .map(|(i, club)| LeagueStanding {
            rank: 0,
            club: i,
            name: club.name.clone(),
            country: club.country.clone(),
            rating: club.rating,
            played: 0,
            wins: 0,
            draws: 0,
            losses: 0,
            gf: 0,
            ga: 0,
            gd: 0,
            points: 0,
            home_played: 0,
            away_played: 0,
        })
        .collect();

    for round in &league.rounds {
        for match_ref in &round.matches {
            let (Some(home_goals), Some(away_goals)) = (match_ref.home_goals, match_ref.away_goals)
            else {
                continue;
            };
            let home_index = match_ref.home;
            let away_index = match_ref.away;
            rows[home_index].played += 1;
            rows[away_index].played += 1;
            rows[home_index].home_played += 1;
            rows[away_index].away_played += 1;
            rows[home_index].gf += u32::from(home_goals);
            rows[home_index].ga += u32::from(away_goals);
            rows[away_index].gf += u32::from(away_goals);
            rows[away_index].ga += u32::from(home_goals);
            if home_goals > away_goals {
                rows[home_index].wins += 1;
                rows[home_index].points += 3;
                rows[away_index].losses += 1;
            } else if home_goals < away_goals {
                rows[away_index].wins += 1;
                rows[away_index].points += 3;
                rows[home_index].losses += 1;
            } else {
                rows[home_index].draws += 1;
                rows[away_index].draws += 1;
                rows[home_index].points += 1;
                rows[away_index].points += 1;
            }
        }
    }

    for row in &mut rows {
        row.gd = row.gf as i32 - row.ga as i32;
    }
    rows.sort_by(|x, y| {
        y.points
            .cmp(&x.points)
            .then_with(|| y.gd.cmp(&x.gd))
            .then_with(|| y.gf.cmp(&x.gf))
            .then_with(|| {
                y.rating
                    .partial_cmp(&x.rating)
                    .unwrap_or(std::cmp::Ordering::Equal)
            })
            .then_with(|| x.name.cmp(&y.name))
    });
    for (index, row) in rows.iter_mut().enumerate() {
        row.rank = index + 1;
    }
    rows
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LeagueInfo {
    pub seed: u64,
    pub matches_played: usize,
    pub matches_total: usize,
    pub rounds_total: usize,
    pub current_round: Option<usize>,
    pub complete: bool,
    pub champion: Option<String>,
}

pub fn league_info(league: &League) -> LeagueInfo {
    let played = league
        .rounds
        .iter()
        .flat_map(|round| round.matches.iter())
        .filter(|match_ref| match_ref.home_goals.is_some())
        .count();
    let total = league
        .rounds
        .iter()
        .map(|round| round.matches.len())
        .sum::<usize>();
    let complete = played == total;
    let first_unplayed = league
        .rounds
        .iter()
        .position(|round| round.matches.iter().any(|m| m.home_goals.is_none()));
    LeagueInfo {
        seed: league.seed,
        matches_played: played,
        matches_total: total,
        rounds_total: league.rounds.len(),
        current_round: first_unplayed,
        complete,
        champion: if complete {
            league_standings(league).first().map(|row| row.name.clone())
        } else {
            None
        },
    }
}
