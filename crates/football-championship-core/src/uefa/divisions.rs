use crate::american::league::{
    league_info, league_standings, round_robin_schedule, simulate_league_match,
    simulate_league_round, simulate_whole_league,
};
use crate::random::{base36, hash_string};
use crate::types::{
    AmericanTeam, CompetitionFormat, DivisionId, DivisionLeague, LeagueMatch, LeagueRound,
    LeagueTournament, TournamentStatus,
};
use crate::uefa::data::{UEFA_TEAM_COUNT, uefa_ranking_snapshot_date, uefa_teams};
use serde::{Deserialize, Serialize};
use std::collections::BTreeSet;

pub const UEFA_DIVISION_COUNT: usize = 3;
pub const UEFA_DIVISION_SIZES: [usize; 3] = [20, 20, 15];
pub const UEFA_PROMOTION_COUNT: usize = 3;
pub const UEFA_RELEGATION_COUNT: usize = 3;
pub const UEFA_DIVISION_ROUNDS: [usize; 3] = [38, 38, 30];
pub const UEFA_DIVISION_MATCH_COUNTS: [usize; 3] = [380, 380, 210];
pub const UEFA_DIVISIONAL_MATCH_COUNT: usize = 970;
pub const UEFA_DIVISION_IDS: [DivisionId; 3] = [DivisionId::A, DivisionId::B, DivisionId::C];

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct UefaDivisionalTournament {
    pub format: CompetitionFormat,
    pub id: String,
    pub name: String,
    pub season: u32,
    pub seed: String,
    pub ranking_snapshot_date: String,
    pub teams: Vec<AmericanTeam>,
    pub divisions: Vec<DivisionLeague>,
    pub status: TournamentStatus,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UefaDivisionalLeagueInfo {
    pub season: u32,
    pub team_count: usize,
    pub division_count: usize,
    pub match_count: usize,
    pub played_count: usize,
    pub complete: bool,
    pub completed_divisions: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UefaDivisionMovement {
    pub division_id: DivisionId,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
    pub promoted_team_ids: Vec<String>,
    pub relegated_team_ids: Vec<String>,
}

fn ordered(teams: &[AmericanTeam]) -> Vec<AmericanTeam> {
    let mut ordered = teams.to_vec();
    ordered.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    ordered
}

fn validate_teams(teams: &[AmericanTeam]) -> Result<(), String> {
    if teams.len() != UEFA_TEAM_COUNT {
        return Err(format!(
            "Expected exactly {UEFA_TEAM_COUNT} UEFA teams, received {}",
            teams.len()
        ));
    }
    let ids = teams
        .iter()
        .map(|team| team.id.as_str())
        .collect::<BTreeSet<_>>();
    if ids.len() != teams.len() {
        return Err("Duplicate UEFA team identifiers".to_string());
    }
    let ranks = teams
        .iter()
        .map(|team| team.fifa_rank.to_bits())
        .collect::<BTreeSet<_>>();
    if ranks.len() != teams.len() {
        return Err("Duplicate FIFA rankings".to_string());
    }
    Ok(())
}

fn division_id(index: usize) -> DivisionId {
    UEFA_DIVISION_IDS[index]
}

fn division_label(id: DivisionId) -> String {
    format!("Division {}", id.as_str())
}

fn double_round_robin(team_ids: &[String]) -> Vec<crate::american::league::RoundRobinRound> {
    let first_half = round_robin_schedule(team_ids);
    let mut schedule = first_half.clone();
    schedule.extend(first_half.iter().map(|round| {
        crate::american::league::RoundRobinRound {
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

fn create_double_round_robin_league(
    teams: &[AmericanTeam],
    id: &str,
    name: &str,
    seed: &str,
) -> LeagueTournament {
    let ordered = ordered(teams);
    let ids = ordered
        .iter()
        .map(|team| team.id.clone())
        .collect::<Vec<_>>();
    let rounds = double_round_robin(&ids)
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
        format: CompetitionFormat::RoundRobinLeague,
        id: id.to_string(),
        name: name.to_string(),
        seed: seed.to_string(),
        teams: ordered,
        rounds,
        champion_team_id: None,
    }
}

fn create_divisions(
    memberships: Vec<Vec<AmericanTeam>>,
    tournament_id: &str,
    seed: &str,
    season: u32,
) -> Result<Vec<DivisionLeague>, String> {
    if memberships.len() != UEFA_DIVISION_COUNT {
        return Err(format!(
            "Expected {UEFA_DIVISION_COUNT} division memberships, received {}",
            memberships.len()
        ));
    }
    memberships
        .into_iter()
        .enumerate()
        .map(|(index, teams)| {
            let expected_size = UEFA_DIVISION_SIZES[index];
            if teams.len() != expected_size {
                return Err(format!(
                    "Division {} must contain exactly {expected_size} teams, received {}",
                    index + 1,
                    teams.len()
                ));
            }
            let id = division_id(index);
            let label = division_label(id);
            let league_id = format!("{tournament_id}-d{}", id.as_str().to_ascii_lowercase());
            Ok(DivisionLeague {
                id,
                label: label.clone(),
                league: create_double_round_robin_league(
                    &teams,
                    &league_id,
                    &format!("{label} season {season}"),
                    seed,
                ),
            })
        })
        .collect()
}

fn refresh_tournament(mut tournament: UefaDivisionalTournament) -> UefaDivisionalTournament {
    let info = uefa_divisional_league_info(&tournament);
    tournament.champion_team_id = info.champion_team_id;
    tournament.status = if info.complete {
        TournamentStatus::Completed
    } else if info.played_count > 0 {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    tournament
}

fn create_from_memberships(
    teams: &[AmericanTeam],
    memberships: Vec<Vec<AmericanTeam>>,
    seed: &str,
    season: u32,
) -> Result<UefaDivisionalTournament, String> {
    validate_teams(teams)?;
    let ordered = ordered(teams);
    let tournament_id = format!(
        "uefa-divisions-s{}-{}",
        season,
        base36(hash_string(&format!("{seed}:season-{season}")))
    );
    let divisions = create_divisions(memberships, &tournament_id, seed, season)?;
    Ok(refresh_tournament(UefaDivisionalTournament {
        format: CompetitionFormat::UefaThreeDivisionLeague,
        id: tournament_id,
        name: "UEFA Three-Division League".to_string(),
        season,
        seed: seed.to_string(),
        ranking_snapshot_date: uefa_ranking_snapshot_date().to_string(),
        teams: ordered,
        divisions,
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

/// Create a season with FIFA-ranked seeds 1–20 in Division A, 21–40 in
/// Division B, and 41–55 in Division C. Divisions A/B play 38 rounds and 380
/// matches; Division C plays 30 rounds and 210 matches.
pub fn create_uefa_divisional_league(
    seed: &str,
    teams: &[AmericanTeam],
) -> Result<UefaDivisionalTournament, String> {
    let ordered = ordered(teams);
    validate_teams(&ordered)?;
    let mut memberships = Vec::with_capacity(UEFA_DIVISION_COUNT);
    let mut start = 0usize;
    for expected_size in UEFA_DIVISION_SIZES {
        memberships.push(ordered[start..start + expected_size].to_vec());
        start += expected_size;
    }
    create_from_memberships(&ordered, memberships, seed, 1)
}

pub fn create_default_uefa_divisional_league(
    seed: &str,
) -> Result<UefaDivisionalTournament, String> {
    create_uefa_divisional_league(seed, uefa_teams())
}

pub fn uefa_divisional_league_info(
    tournament: &UefaDivisionalTournament,
) -> UefaDivisionalLeagueInfo {
    let mut match_count = 0usize;
    let mut played_count = 0usize;
    let mut completed_divisions = 0usize;
    for division in &tournament.divisions {
        let info = league_info(&division.league);
        match_count += info.match_count;
        played_count += info.played_count;
        completed_divisions += usize::from(info.complete);
    }
    let complete = match_count > 0 && played_count == match_count;
    UefaDivisionalLeagueInfo {
        season: tournament.season,
        team_count: tournament.teams.len(),
        division_count: tournament.divisions.len(),
        match_count,
        played_count,
        complete,
        completed_divisions,
        champion_team_id: if complete {
            tournament
                .divisions
                .first()
                .and_then(|division| league_info(&division.league).champion_team_id)
        } else {
            None
        },
    }
}

fn find_division_mut(
    tournament: &mut UefaDivisionalTournament,
    division_id: DivisionId,
) -> Result<&mut DivisionLeague, String> {
    tournament
        .divisions
        .iter_mut()
        .find(|division| division.id == division_id)
        .ok_or_else(|| format!("Unknown division: {}", division_id.as_str()))
}

fn find_division(
    tournament: &UefaDivisionalTournament,
    division_id: DivisionId,
) -> Result<&DivisionLeague, String> {
    tournament
        .divisions
        .iter()
        .find(|division| division.id == division_id)
        .ok_or_else(|| format!("Unknown division: {}", division_id.as_str()))
}

pub fn simulate_uefa_divisional_match(
    tournament: &UefaDivisionalTournament,
    division_id: DivisionId,
    match_id: &str,
    variance: f64,
) -> Result<UefaDivisionalTournament, String> {
    let mut next = tournament.clone();
    let division = find_division_mut(&mut next, division_id)?;
    division.league = simulate_league_match(&division.league, match_id, variance)?;
    Ok(refresh_tournament(next))
}

pub fn simulate_uefa_divisional_round(
    tournament: &UefaDivisionalTournament,
    division_id: DivisionId,
    round_number: u32,
    variance: f64,
) -> Result<UefaDivisionalTournament, String> {
    let mut next = tournament.clone();
    let division = find_division_mut(&mut next, division_id)?;
    division.league = simulate_league_round(&division.league, round_number, variance)?;
    Ok(refresh_tournament(next))
}

pub fn simulate_whole_uefa_division(
    tournament: &UefaDivisionalTournament,
    division_id: DivisionId,
    variance: f64,
) -> Result<UefaDivisionalTournament, String> {
    let mut next = tournament.clone();
    let division = find_division_mut(&mut next, division_id)?;
    division.league = simulate_whole_league(&division.league, variance)?;
    Ok(refresh_tournament(next))
}

pub fn simulate_whole_uefa_divisional_league(
    tournament: &UefaDivisionalTournament,
    variance: f64,
) -> Result<UefaDivisionalTournament, String> {
    let mut next = tournament.clone();
    for division_id in UEFA_DIVISION_IDS {
        next = simulate_whole_uefa_division(&next, division_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_default_uefa_divisional_league(
    seed: &str,
) -> Result<UefaDivisionalTournament, String> {
    simulate_whole_uefa_divisional_league(
        &create_default_uefa_divisional_league(seed)?,
        crate::match_engine::DEFAULT_MATCH_VARIANCE,
    )
}

/// Direct movement: positions 1–3 promote where a higher division exists, and
/// the bottom three relegate where a lower division exists.
pub fn uefa_division_movement(
    tournament: &UefaDivisionalTournament,
    division_id: DivisionId,
) -> Result<UefaDivisionMovement, String> {
    let division = find_division(tournament, division_id)?;
    let rows = league_standings(&division.league);
    if !league_info(&division.league).complete {
        return Ok(UefaDivisionMovement {
            division_id,
            champion_team_id: None,
            promoted_team_ids: Vec::new(),
            relegated_team_ids: Vec::new(),
        });
    }
    let index = UEFA_DIVISION_IDS
        .iter()
        .position(|id| *id == division_id)
        .ok_or_else(|| format!("Unknown division: {}", division_id.as_str()))?;
    Ok(UefaDivisionMovement {
        division_id,
        champion_team_id: rows.first().map(|row| row.team_id.clone()),
        promoted_team_ids: if index == 0 {
            Vec::new()
        } else {
            rows.iter()
                .take(UEFA_PROMOTION_COUNT)
                .map(|row| row.team_id.clone())
                .collect()
        },
        relegated_team_ids: if index + 1 == UEFA_DIVISION_COUNT {
            Vec::new()
        } else {
            rows.iter()
                .skip(rows.len() - UEFA_RELEGATION_COUNT)
                .map(|row| row.team_id.clone())
                .collect()
        },
    })
}

pub fn uefa_divisional_movement(
    tournament: &UefaDivisionalTournament,
) -> Result<Vec<UefaDivisionMovement>, String> {
    UEFA_DIVISION_IDS
        .into_iter()
        .map(|division_id| uefa_division_movement(tournament, division_id))
        .collect()
}

fn team_by_id(
    tournament: &UefaDivisionalTournament,
    team_id: &str,
) -> Result<AmericanTeam, String> {
    tournament
        .teams
        .iter()
        .find(|team| team.id == team_id)
        .cloned()
        .ok_or_else(|| format!("Unknown team id: {team_id}"))
}

/// Build the next season by applying direct three-up/three-down movement at
/// both divisional boundaries. The 20/20/15 division sizes are preserved.
pub fn advance_uefa_divisional_season(
    tournament: &UefaDivisionalTournament,
    random_seed: Option<&str>,
) -> Result<UefaDivisionalTournament, String> {
    if !uefa_divisional_league_info(tournament).complete {
        return Err("Cannot start the next season before every division is complete".to_string());
    }
    let standings = tournament
        .divisions
        .iter()
        .map(|division| league_standings(&division.league))
        .collect::<Vec<_>>();
    if standings.len() != UEFA_DIVISION_COUNT {
        return Err(format!(
            "Expected {UEFA_DIVISION_COUNT} divisions, received {}",
            standings.len()
        ));
    }
    let mut memberships = vec![Vec::<AmericanTeam>::new(); UEFA_DIVISION_COUNT];

    for (index, rows) in standings.iter().enumerate() {
        let expected_size = UEFA_DIVISION_SIZES[index];
        if rows.len() != expected_size {
            return Err(format!(
                "Division {} must contain exactly {expected_size} teams, received {}",
                index + 1,
                rows.len()
            ));
        }
        let promotion_start = if index == 0 { 0 } else { UEFA_PROMOTION_COUNT };
        let relegation_end = if index + 1 == standings.len() {
            rows.len()
        } else {
            rows.len() - UEFA_RELEGATION_COUNT
        };
        for row in &rows[promotion_start..relegation_end] {
            memberships[index].push(team_by_id(tournament, &row.team_id)?);
        }
        if index > 0 {
            for row in rows.iter().take(UEFA_PROMOTION_COUNT) {
                memberships[index - 1].push(team_by_id(tournament, &row.team_id)?);
            }
        }
        if index + 1 < standings.len() {
            for row in rows.iter().skip(rows.len() - UEFA_RELEGATION_COUNT) {
                memberships[index + 1].push(team_by_id(tournament, &row.team_id)?);
            }
        }
    }

    for (index, membership) in memberships.iter_mut().enumerate() {
        membership.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
        let expected_size = UEFA_DIVISION_SIZES[index];
        if membership.len() != expected_size {
            return Err(format!(
                "Next-season division {} size must be {expected_size}, received {}",
                index + 1,
                membership.len()
            ));
        }
    }
    let next_season = tournament.season + 1;
    let seed = random_seed
        .map(str::to_string)
        .unwrap_or_else(|| format!("{}-season-{}", tournament.seed, next_season));
    create_from_memberships(&tournament.teams, memberships, &seed, next_season)
}

pub fn validate_uefa_divisional_league(
    tournament: &UefaDivisionalTournament,
) -> Result<(), String> {
    if tournament.divisions.len() != UEFA_DIVISION_COUNT {
        return Err(format!(
            "Expected {UEFA_DIVISION_COUNT} divisions, received {}",
            tournament.divisions.len()
        ));
    }
    let mut ids = BTreeSet::new();
    let mut match_count = 0usize;
    for (index, division) in tournament.divisions.iter().enumerate() {
        let expected_size = UEFA_DIVISION_SIZES[index];
        if division.league.teams.len() != expected_size {
            return Err(format!(
                "Division {} must contain exactly {expected_size} teams, received {}",
                division.id.as_str(),
                division.league.teams.len()
            ));
        }
        let expected_rounds = UEFA_DIVISION_ROUNDS[index];
        if division.league.rounds.len() != expected_rounds {
            return Err(format!(
                "Division {} must contain exactly {expected_rounds} rounds, received {}",
                division.id.as_str(),
                division.league.rounds.len()
            ));
        }
        for team in &division.league.teams {
            if !ids.insert(team.id.as_str()) {
                return Err(format!("Duplicate divisional team {}", team.id));
            }
        }
        match_count += division
            .league
            .rounds
            .iter()
            .map(|round| round.matches.len())
            .sum::<usize>();
    }
    if ids.len() != UEFA_TEAM_COUNT {
        return Err(format!(
            "Expected exactly {UEFA_TEAM_COUNT} divisional teams, received {}",
            ids.len()
        ));
    }
    if match_count != UEFA_DIVISIONAL_MATCH_COUNT {
        return Err(format!(
            "Expected {UEFA_DIVISIONAL_MATCH_COUNT} divisional matches, received {match_count}"
        ));
    }
    Ok(())
}
