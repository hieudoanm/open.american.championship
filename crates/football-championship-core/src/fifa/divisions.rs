use crate::fifa::engine::RANKING_SNAPSHOT_DATE;
use crate::fifa::league::{
    create_round_robin_league, league_info, league_standings, simulate_league_match,
    simulate_league_round, simulate_whole_league,
};
use crate::fifa::random::hash_string;
use crate::fifa::types::{
    Association, DivisionLeague, DivisionMovement, DivisionalLeagueInfo, DivisionalLeagueTournament,
};
use std::collections::BTreeSet;

pub const DIVISION_COUNT: u8 = 11;
pub const STANDARD_DIVISION_SIZE: usize = 20;
pub const PROMOTION_COUNT: usize = 3;
pub const RELEGATION_COUNT: usize = 3;
pub const INITIAL_DIVISION_SIZES: [usize; 11] = [20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 11];
pub const DIVISIONAL_MATCH_COUNT: usize = 3910;

fn to_base36(value: u32) -> String {
    const DIGITS: &[u8; 36] = b"0123456789abcdefghijklmnopqrstuvwxyz";
    if value == 0 {
        return "0".to_string();
    }
    let mut value = value;
    let mut out = Vec::new();
    while value > 0 {
        out.push(DIGITS[(value % 36) as usize]);
        value /= 36;
    }
    out.iter().rev().map(|byte| *byte as char).collect()
}

fn ordered(associations: &[Association]) -> Vec<Association> {
    let mut ordered = associations.to_vec();
    ordered.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    ordered
}

fn division_label(division_id: u8) -> String {
    format!("Division {division_id}")
}

fn validate_associations(associations: &[Association]) -> Result<(), String> {
    if associations.len() != 211 {
        return Err(format!(
            "Expected exactly 211 associations, received {}",
            associations.len()
        ));
    }
    let ids = associations
        .iter()
        .map(|association| association.id.as_str())
        .collect::<BTreeSet<_>>();
    if ids.len() != associations.len() {
        return Err("Duplicate association identifiers".to_string());
    }
    let ranks = associations
        .iter()
        .map(|association| association.fifa_rank.to_bits())
        .collect::<BTreeSet<_>>();
    if ranks.len() != associations.len() {
        return Err("Duplicate FIFA rankings".to_string());
    }
    Ok(())
}

fn create_divisions(
    memberships: Vec<Vec<Association>>,
    tournament_id: &str,
    seed: &str,
    season: u32,
) -> Result<Vec<DivisionLeague>, String> {
    if memberships.len() != DIVISION_COUNT as usize {
        return Err(format!(
            "Expected {DIVISION_COUNT} division memberships, received {}",
            memberships.len()
        ));
    }
    memberships
        .into_iter()
        .enumerate()
        .map(|(index, teams)| {
            if teams.len() < PROMOTION_COUNT + RELEGATION_COUNT {
                return Err(format!(
                    "Division {} has {} teams; promotion and relegation zones would overlap",
                    index + 1,
                    teams.len()
                ));
            }
            let division_id = index as u8 + 1;
            let label = division_label(division_id);
            let league_id = format!("{tournament_id}-d{division_id}");
            Ok(DivisionLeague {
                id: division_id,
                label: label.clone(),
                league: create_round_robin_league(
                    &teams,
                    &league_id,
                    &format!("{label} season {season}"),
                    seed,
                ),
            })
        })
        .collect()
}

fn create_from_memberships(
    associations: &[Association],
    memberships: Vec<Vec<Association>>,
    seed: &str,
    season: u32,
) -> Result<DivisionalLeagueTournament, String> {
    validate_associations(associations)?;
    let tournament_id = format!(
        "fifa-divisions-s{}-{}",
        season,
        to_base36(hash_string(seed))
    );
    let divisions = create_divisions(memberships, &tournament_id, seed, season)?;
    Ok(DivisionalLeagueTournament {
        id: tournament_id,
        name: "FIFA Open World Divisions".to_string(),
        season,
        seed: seed.to_string(),
        ranking_snapshot_date: RANKING_SNAPSHOT_DATE.to_string(),
        teams: ordered(associations),
        divisions,
    })
}

/// Create the first season: ranks 1–200 split into ten divisions of twenty,
/// while ranks 201–211 form Division 11.
pub fn create_divisional_league(
    associations: &[Association],
    seed: &str,
) -> Result<DivisionalLeagueTournament, String> {
    let ordered = ordered(associations);
    validate_associations(&ordered)?;
    let mut memberships = Vec::new();
    let mut cursor = 0usize;
    for size in INITIAL_DIVISION_SIZES {
        memberships.push(ordered[cursor..cursor + size].to_vec());
        cursor += size;
    }
    create_from_memberships(&ordered, memberships, seed, 1)
}

pub fn divisional_league_info(tournament: &DivisionalLeagueTournament) -> DivisionalLeagueInfo {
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
    let champion_team_id = if complete {
        tournament
            .divisions
            .first()
            .and_then(|division| league_info(&division.league).champion_team_id)
    } else {
        None
    };
    DivisionalLeagueInfo {
        season: tournament.season,
        team_count: tournament.teams.len(),
        division_count: tournament.divisions.len(),
        match_count,
        played_count,
        complete,
        completed_divisions,
        champion_team_id,
    }
}

fn find_division_mut(
    tournament: &mut DivisionalLeagueTournament,
    division_id: u8,
) -> Result<&mut DivisionLeague, String> {
    tournament
        .divisions
        .iter_mut()
        .find(|division| division.id == division_id)
        .ok_or_else(|| format!("Unknown division: {division_id}"))
}

fn find_division(
    tournament: &DivisionalLeagueTournament,
    division_id: u8,
) -> Result<&DivisionLeague, String> {
    tournament
        .divisions
        .iter()
        .find(|division| division.id == division_id)
        .ok_or_else(|| format!("Unknown division: {division_id}"))
}

pub fn simulate_divisional_match(
    tournament: &DivisionalLeagueTournament,
    division_id: u8,
    match_id: &str,
    variance: f64,
) -> Result<DivisionalLeagueTournament, String> {
    let mut next = tournament.clone();
    let division = find_division_mut(&mut next, division_id)?;
    division.league = simulate_league_match(&division.league, match_id, variance)?;
    Ok(next)
}

pub fn simulate_divisional_round(
    tournament: &DivisionalLeagueTournament,
    division_id: u8,
    round_number: u32,
    variance: f64,
) -> Result<DivisionalLeagueTournament, String> {
    let mut next = tournament.clone();
    let division = find_division_mut(&mut next, division_id)?;
    division.league = simulate_league_round(&division.league, round_number, variance)?;
    Ok(next)
}

pub fn simulate_whole_division(
    tournament: &DivisionalLeagueTournament,
    division_id: u8,
    variance: f64,
) -> Result<DivisionalLeagueTournament, String> {
    let mut next = tournament.clone();
    let division = find_division_mut(&mut next, division_id)?;
    division.league = simulate_whole_league(&division.league, variance)?;
    Ok(next)
}

pub fn simulate_whole_divisional_league(
    tournament: &DivisionalLeagueTournament,
    variance: f64,
) -> Result<DivisionalLeagueTournament, String> {
    let mut next = tournament.clone();
    let ids = next
        .divisions
        .iter()
        .map(|division| division.id)
        .collect::<Vec<_>>();
    for division_id in ids {
        next = simulate_whole_division(&next, division_id, variance)?;
    }
    Ok(next)
}

/// Movement is deliberately literal: positions 1–3 are promoted where a
/// higher division exists, and the bottom three are relegated where a lower
/// division exists. Division 1 cannot promote upward and Division 11 cannot
/// relegate downward.
pub fn division_movement(
    tournament: &DivisionalLeagueTournament,
    division_id: u8,
) -> Result<DivisionMovement, String> {
    let division = find_division(tournament, division_id)?;
    let rows = league_standings(&division.league);
    let complete = league_info(&division.league).complete;
    if !complete {
        return Ok(DivisionMovement {
            division_id,
            champion_team_id: None,
            promoted_team_ids: Vec::new(),
            relegated_team_ids: Vec::new(),
        });
    }
    let champion_team_id = rows.first().map(|row| row.team_id.clone());
    if rows.len() < PROMOTION_COUNT + RELEGATION_COUNT {
        return Err(format!(
            "Division {division_id} is too small for non-overlapping movement zones"
        ));
    }
    let promoted_team_ids = if division_id > 1 {
        rows.iter()
            .take(PROMOTION_COUNT)
            .map(|row| row.team_id.clone())
            .collect()
    } else {
        Vec::new()
    };
    let relegated_team_ids = if division_id < DIVISION_COUNT {
        rows.iter()
            .skip(rows.len() - RELEGATION_COUNT)
            .map(|row| row.team_id.clone())
            .collect()
    } else {
        Vec::new()
    };
    Ok(DivisionMovement {
        division_id,
        champion_team_id,
        promoted_team_ids,
        relegated_team_ids,
    })
}

pub fn divisional_movement(
    tournament: &DivisionalLeagueTournament,
) -> Result<Vec<DivisionMovement>, String> {
    tournament
        .divisions
        .iter()
        .map(|division| division_movement(tournament, division.id))
        .collect()
}

fn team_by_id(
    tournament: &DivisionalLeagueTournament,
    team_id: &str,
) -> Result<Association, String> {
    tournament
        .teams
        .iter()
        .find(|team| team.id == team_id)
        .cloned()
        .ok_or_else(|| format!("Unknown team id: {team_id}"))
}

/// Build the next season by applying direct movement. Because three teams go
/// up and three go down, every boundary exchanges the same number of teams and
/// division sizes remain stable.
pub fn advance_divisional_season(
    tournament: &DivisionalLeagueTournament,
    random_seed: Option<&str>,
) -> Result<DivisionalLeagueTournament, String> {
    if !divisional_league_info(tournament).complete {
        return Err("Cannot start the next season before every division is complete".to_string());
    }
    let standings = tournament
        .divisions
        .iter()
        .map(|division| league_standings(&division.league))
        .collect::<Vec<_>>();
    let mut memberships = vec![Vec::<Association>::new(); tournament.divisions.len()];

    for (index, rows) in standings.iter().enumerate() {
        if rows.len() < PROMOTION_COUNT + RELEGATION_COUNT {
            return Err(format!(
                "Division {} is too small for non-overlapping movement zones",
                index + 1
            ));
        }
        let promotion_start = if index == 0 { 0 } else { PROMOTION_COUNT };
        let relegation_end = if index + 1 == standings.len() {
            rows.len()
        } else {
            rows.len() - RELEGATION_COUNT
        };
        for row in &rows[promotion_start..relegation_end] {
            memberships[index].push(team_by_id(tournament, &row.team_id)?);
        }
        if index > 0 {
            for row in rows.iter().take(PROMOTION_COUNT) {
                memberships[index - 1].push(team_by_id(tournament, &row.team_id)?);
            }
        }
        if index + 1 < standings.len() {
            for row in rows.iter().skip(rows.len() - RELEGATION_COUNT) {
                memberships[index + 1].push(team_by_id(tournament, &row.team_id)?);
            }
        }
    }

    for membership in &mut memberships {
        membership.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    }
    let next_season = tournament.season + 1;
    let seed = random_seed
        .map(str::to_string)
        .unwrap_or_else(|| format!("{}-season-{}", tournament.seed, next_season));
    create_from_memberships(&tournament.teams, memberships, &seed, next_season)
}

pub fn validate_divisional_league(tournament: &DivisionalLeagueTournament) -> Result<(), String> {
    if tournament.divisions.len() != DIVISION_COUNT as usize {
        return Err(format!(
            "Expected {DIVISION_COUNT} divisions, received {}",
            tournament.divisions.len()
        ));
    }
    let mut ids = BTreeSet::new();
    let mut match_count = 0usize;
    for division in &tournament.divisions {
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
    if ids.len() != 211 {
        return Err(format!(
            "Expected exactly 211 divisional teams, received {}",
            ids.len()
        ));
    }
    if tournament.season == 1 && match_count != DIVISIONAL_MATCH_COUNT {
        return Err(format!(
            "Expected {DIVISIONAL_MATCH_COUNT} first-season matches, received {match_count}"
        ));
    }
    Ok(())
}
