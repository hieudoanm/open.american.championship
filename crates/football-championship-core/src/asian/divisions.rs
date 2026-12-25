use crate::asian::conferences::FOUR_CONFERENCES;
use crate::asian::data::{conference_teams, ranking_snapshot_date};
use crate::asian::league::{
    create_round_robin_league, league_info, league_standings, simulate_league_match,
    simulate_league_round, simulate_whole_league,
};
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, BracketSlot, ConferenceMatch, ConferenceStage, DivisionId, DivisionLeague,
    DivisionalConference, DivisionalTournament, LeagueQualifier, TournamentStatus, WinnerSide,
    WinnerTarget,
};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, anyhow, bail};
use serde_json::json;
use std::collections::{HashMap, HashSet};

const EAST_CODES: &[&str] = &[
    "CHN", "TPE", "PRK", "GUM", "HKG", "JPN", "KOR", "MAC", "MNG", "NMI", "AUS", "BRU", "CAM",
    "IDN", "LAO", "MAS", "MYA", "PHI", "SGP", "THA", "TLS", "VIE", "BAN", "BHU",
];
const WEST_CODES: &[&str] = &[
    "BHR", "IRQ", "JOR", "KUW", "LBN", "OMA", "PLE", "QAT", "KSA", "SYR", "UAE", "YEM", "AFG",
    "IRN", "KGZ", "TJK", "TKM", "UZB", "IND", "MDV", "NEP", "PAK", "SRI",
];

struct DivisionalConferenceDefinition {
    id: &'static str,
    label: &'static str,
    team_codes: &'static [&'static str],
}

const CONFERENCE_DEFINITIONS: &[DivisionalConferenceDefinition] = &[
    DivisionalConferenceDefinition {
        id: "east",
        label: "East",
        team_codes: EAST_CODES,
    },
    DivisionalConferenceDefinition {
        id: "west",
        label: "West",
        team_codes: WEST_CODES,
    },
];

const THREE_DIVISION_IDS: [DivisionId; 3] = [DivisionId::A, DivisionId::B, DivisionId::C];

pub fn divisional_stage_label(stage: ConferenceStage) -> &'static str {
    crate::asian::conferences::conference_stage_label(stage)
}

fn create_match(
    id: &str,
    stage: ConferenceStage,
    match_number: u32,
    label: &str,
    conference_id: Option<&str>,
    first_source: &str,
    second_source: &str,
) -> ConferenceMatch {
    ConferenceMatch {
        id: id.to_string(),
        conference_id: conference_id.map(str::to_string),
        stage,
        match_number,
        label: label.to_string(),
        status: crate::asian::types::CupMatchStatus::Scheduled,
        first_team_id: None,
        second_team_id: None,
        first_source: Some(first_source.to_string()),
        second_source: Some(second_source.to_string()),
        first_score: None,
        second_score: None,
        extra_time_first_score: None,
        extra_time_second_score: None,
        penalty_first_score: None,
        penalty_second_score: None,
        expected_goals_first: None,
        expected_goals_second: None,
        winner_team_id: None,
        decided_by: None,
        first_qualifier: None,
        second_qualifier: None,
        winner_target: None,
    }
}

fn division_knockout_matches(conference_id: &str) -> Vec<ConferenceMatch> {
    vec![
        create_match(
            &format!("ewd-{conference_id}-sf-1"),
            ConferenceStage::SemiFinals,
            1,
            "Semi-final 1",
            Some(conference_id),
            "A league #1",
            "A league #4",
        ),
        create_match(
            &format!("ewd-{conference_id}-sf-2"),
            ConferenceStage::SemiFinals,
            2,
            "Semi-final 2",
            Some(conference_id),
            "A league #2",
            "A league #3",
        ),
        create_match(
            &format!("ewd-{conference_id}-cf-1"),
            ConferenceStage::ConferenceFinal,
            1,
            "Conference final",
            Some(conference_id),
            "Winner semi-final 1",
            "Winner semi-final 2",
        ),
    ]
}

fn hardcoded_advancement(id: &str) -> Option<(&'static str, BracketSlot)> {
    Some(match id {
        "ewd-east-sf-1" => ("ewd-east-cf-1", BracketSlot::First),
        "ewd-east-sf-2" => ("ewd-east-cf-1", BracketSlot::Second),
        "ewd-west-sf-1" => ("ewd-west-cf-1", BracketSlot::First),
        "ewd-west-sf-2" => ("ewd-west-cf-1", BracketSlot::Second),
        "ewd-east-cf-1" => ("ewd-f-1", BracketSlot::First),
        "ewd-west-cf-1" => ("ewd-f-1", BracketSlot::Second),
        _ => return None,
    })
}

fn division_complete(
    tournament: &DivisionalTournament,
    conference_id: &str,
    division_id: DivisionId,
) -> bool {
    tournament
        .conferences
        .iter()
        .find(|conference| conference.id == conference_id)
        .and_then(|conference| {
            conference
                .divisions
                .iter()
                .find(|division| division.id == division_id)
        })
        .is_some_and(|division| {
            league_info(&division.league)["complete"]
                .as_bool()
                .unwrap_or(false)
        })
}

fn conference_complete(tournament: &DivisionalTournament, conference_id: &str) -> bool {
    THREE_DIVISION_IDS
        .iter()
        .all(|division_id| division_complete(tournament, conference_id, *division_id))
}

const STAGE_ORDER: [ConferenceStage; 7] = [
    ConferenceStage::Playoff,
    ConferenceStage::RoundOf16,
    ConferenceStage::QuarterFinals,
    ConferenceStage::SemiFinals,
    ConferenceStage::ConferenceFinal,
    ConferenceStage::ChampionshipSemiFinal,
    ConferenceStage::Final,
];

fn stage_rank(stage: ConferenceStage) -> usize {
    STAGE_ORDER
        .iter()
        .position(|entry| *entry == stage)
        .unwrap_or(usize::MAX)
}

/// Knockout stages actually present in a divisional tournament, in chronological order.
pub fn divisional_stage_sequence(tournament: &DivisionalTournament) -> Vec<ConferenceStage> {
    let mut stages: Vec<ConferenceStage> = Vec::new();
    for match_entry in &tournament.matches {
        if !stages.contains(&match_entry.stage) {
            stages.push(match_entry.stage);
        }
    }
    stages.sort_by_key(|stage| stage_rank(*stage));
    stages
}

fn qualifier(conference_id: &str, division_id: DivisionId, position: u32) -> LeagueQualifier {
    LeagueQualifier {
        conference_id: conference_id.to_string(),
        division_id,
        position,
    }
}

fn propagate_structured(tournament: &mut DivisionalTournament) {
    let conferences = tournament.conferences.clone();
    for match_entry in &mut tournament.matches {
        for (qualifier_ref, first_side) in [
            (match_entry.first_qualifier.clone(), true),
            (match_entry.second_qualifier.clone(), false),
        ] {
            let Some(reference) = qualifier_ref else {
                continue;
            };
            let slot_filled = if first_side {
                match_entry.first_team_id.is_some()
            } else {
                match_entry.second_team_id.is_some()
            };
            if slot_filled {
                continue;
            }
            let Some(conference) = conferences
                .iter()
                .find(|entry| entry.id == reference.conference_id)
            else {
                continue;
            };
            let Some(division) = conference
                .divisions
                .iter()
                .find(|entry| entry.id == reference.division_id)
            else {
                continue;
            };
            if !league_info(&division.league)["complete"]
                .as_bool()
                .unwrap_or(false)
            {
                continue;
            }
            let standings = league_standings(&division.league);
            let Some(row) = standings.get(reference.position as usize - 1) else {
                continue;
            };
            let team_id = row.team_id.clone();
            if first_side {
                match_entry.first_team_id = Some(team_id);
            } else {
                match_entry.second_team_id = Some(team_id);
            }
        }
    }

    let completed: Vec<(String, WinnerTarget)> = tournament
        .matches
        .iter()
        .filter(|match_entry| {
            match_entry.status == crate::asian::types::CupMatchStatus::Completed
                && match_entry.winner_team_id.is_some()
                && match_entry.winner_target.is_some()
        })
        .filter_map(|match_entry| {
            match_entry.winner_target.clone().map(|target| {
                (
                    match_entry.winner_team_id.clone().unwrap_or_default(),
                    target,
                )
            })
        })
        .collect();
    for (winner, target_ref) in completed {
        let Some(target) = tournament
            .matches
            .iter_mut()
            .find(|entry| entry.id == target_ref.match_id)
        else {
            continue;
        };
        match target_ref.slot {
            BracketSlot::First => {
                if target.first_team_id.is_none() {
                    target.first_team_id = Some(winner);
                }
            }
            BracketSlot::Second => {
                if target.second_team_id.is_none() {
                    target.second_team_id = Some(winner);
                }
            }
        }
    }
}

struct Ew2QfSeedSlot {
    match_id: &'static str,
    first: usize,
    second: usize,
    sf_id: &'static str,
    sf_slot: BracketSlot,
}

const EW2_QF_SEED_SLOTS: &[Ew2QfSeedSlot] = &[
    Ew2QfSeedSlot {
        match_id: "ew2-qf-1",
        first: 0,
        second: 7,
        sf_id: "ew2-sf-1",
        sf_slot: BracketSlot::First,
    },
    Ew2QfSeedSlot {
        match_id: "ew2-qf-2",
        first: 3,
        second: 4,
        sf_id: "ew2-sf-1",
        sf_slot: BracketSlot::Second,
    },
    Ew2QfSeedSlot {
        match_id: "ew2-qf-3",
        first: 2,
        second: 5,
        sf_id: "ew2-sf-2",
        sf_slot: BracketSlot::First,
    },
    Ew2QfSeedSlot {
        match_id: "ew2-qf-4",
        first: 1,
        second: 6,
        sf_id: "ew2-sf-2",
        sf_slot: BracketSlot::Second,
    },
];

/// Resolve the ew2 quarter-final seeds once all four cross-conference playoffs are complete.
fn seed_ew2_bracket(tournament: &mut DivisionalTournament) {
    if !tournament.id.starts_with("ew2-") {
        return;
    }
    let playoffs: Vec<ConferenceMatch> = tournament
        .matches
        .iter()
        .filter(|match_entry| match_entry.stage == ConferenceStage::Playoff)
        .cloned()
        .collect();
    if playoffs.len() != 4
        || !playoffs.iter().all(|match_entry| {
            match_entry.status == crate::asian::types::CupMatchStatus::Completed
                && match_entry.winner_team_id.is_some()
        })
    {
        return;
    }
    let rank_of = |team_id: &str| {
        tournament
            .teams
            .iter()
            .find(|team| team.id == team_id)
            .map(|team| team.fifa_rank)
            .unwrap_or(u32::MAX)
    };
    let elite_standings = |conference_id: &str| {
        tournament
            .conferences
            .iter()
            .find(|entry| entry.id == conference_id)
            .and_then(|conference| {
                conference
                    .divisions
                    .iter()
                    .find(|division| division.id == DivisionId::A)
            })
            .map(|division| league_standings(&division.league))
            .unwrap_or_default()
    };
    let east = elite_standings("east");
    let west = elite_standings("west");
    if east.len() < 2 || west.len() < 2 {
        return;
    }
    let east_first = rank_of(&east[0].team_id) < rank_of(&west[0].team_id);
    let mut seeds = if east_first {
        vec![
            east[0].team_id.clone(),
            west[0].team_id.clone(),
            east[1].team_id.clone(),
            west[1].team_id.clone(),
        ]
    } else {
        vec![
            west[0].team_id.clone(),
            east[0].team_id.clone(),
            west[1].team_id.clone(),
            east[1].team_id.clone(),
        ]
    };
    let mut playoff_winners: Vec<String> = playoffs
        .iter()
        .filter_map(|match_entry| match_entry.winner_team_id.clone())
        .collect();
    playoff_winners.sort_by_key(|team_id| rank_of(team_id));
    seeds.extend(playoff_winners);

    for slot in EW2_QF_SEED_SLOTS {
        let Some(match_entry) = tournament
            .matches
            .iter_mut()
            .find(|entry| entry.id == slot.match_id)
        else {
            continue;
        };
        if match_entry.first_team_id.is_none() {
            match_entry.first_team_id = seeds.get(slot.first).cloned();
        }
        if match_entry.second_team_id.is_none() {
            match_entry.second_team_id = seeds.get(slot.second).cloned();
        }
        match_entry.winner_target = Some(WinnerTarget {
            match_id: slot.sf_id.to_string(),
            slot: slot.sf_slot,
        });
    }
}

fn a_league_position(source: &str) -> Option<usize> {
    source
        .strip_prefix("A league #")
        .and_then(|suffix| suffix.parse::<usize>().ok())
}

fn propagate_divisional(mut tournament: DivisionalTournament) -> DivisionalTournament {
    propagate_structured(&mut tournament);
    seed_ew2_bracket(&mut tournament);

    for conference in tournament.conferences.clone() {
        if !conference_complete(&tournament, &conference.id) {
            continue;
        }
        let Some(division_a) = conference
            .divisions
            .iter()
            .find(|division| division.id == DivisionId::A)
        else {
            continue;
        };
        let standings = league_standings(&division_a.league);
        for match_entry in &mut tournament.matches {
            if match_entry.conference_id.as_deref() != Some(conference.id.as_str()) {
                continue;
            }
            if let Some(position) = match_entry
                .first_source
                .as_deref()
                .and_then(a_league_position)
                && match_entry.first_team_id.is_none()
            {
                match_entry.first_team_id =
                    standings.get(position - 1).map(|row| row.team_id.clone());
            }
            if let Some(position) = match_entry
                .second_source
                .as_deref()
                .and_then(a_league_position)
                && match_entry.second_team_id.is_none()
            {
                match_entry.second_team_id =
                    standings.get(position - 1).map(|row| row.team_id.clone());
            }
        }
    }

    let completed: Vec<(String, String)> = tournament
        .matches
        .iter()
        .filter(|match_entry| match_entry.status == crate::asian::types::CupMatchStatus::Completed)
        .filter_map(|match_entry| {
            match_entry
                .winner_team_id
                .clone()
                .map(|winner| (match_entry.id.clone(), winner))
        })
        .collect();
    for (match_id, winner) in completed {
        let Some((target_id, slot)) = hardcoded_advancement(&match_id) else {
            continue;
        };
        let Some(target) = tournament
            .matches
            .iter_mut()
            .find(|entry| entry.id == target_id)
        else {
            continue;
        };
        match slot {
            BracketSlot::First => {
                if target.first_team_id.is_none() {
                    target.first_team_id = Some(winner);
                }
            }
            BracketSlot::Second => {
                if target.second_team_id.is_none() {
                    target.second_team_id = Some(winner);
                }
            }
        }
    }

    tournament.champion_team_id = tournament
        .matches
        .iter()
        .find(|match_entry| match_entry.stage == ConferenceStage::Final)
        .and_then(|match_entry| match_entry.winner_team_id.clone());
    let any_league_played = tournament.conferences.iter().any(|conference| {
        conference.divisions.iter().any(|division| {
            division.league.rounds.iter().any(|round| {
                round
                    .matches
                    .iter()
                    .any(|match_entry| match_entry.first_goals.is_some())
            })
        })
    });
    let any_knockout_played = tournament
        .matches
        .iter()
        .any(|match_entry| match_entry.status == crate::asian::types::CupMatchStatus::Completed);
    tournament.status = if tournament.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if any_league_played || any_knockout_played {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    tournament
}

fn expect_conference_teams(teams: &[AseanTeam], expected: usize) -> Result<()> {
    if teams.len() != expected {
        bail!(
            "Expected {expected} conference teams, received {}",
            teams.len()
        );
    }
    Ok(())
}

fn teams_by_code(teams: &[AseanTeam]) -> HashMap<&str, &AseanTeam> {
    teams
        .iter()
        .map(|team| (team.country_code.as_str(), team))
        .collect()
}

fn lookup_conference_teams<'a>(
    teams_by_code: &HashMap<&'a str, &'a AseanTeam>,
    definition: &DivisionalConferenceDefinition,
    allocated: &mut HashSet<&'a str>,
) -> Result<Vec<AseanTeam>> {
    let mut output = Vec::new();
    for code in definition.team_codes {
        let Some(team) = teams_by_code.get(code).copied() else {
            bail!("Missing divisional team {code}");
        };
        if !allocated.insert(code) {
            bail!("Duplicate divisional allocation {code}");
        }
        output.push(team.clone());
    }
    output.sort_by_key(|team| team.fifa_rank);
    Ok(output)
}

fn ensure_full_allocation(allocated: usize, total: usize) -> Result<()> {
    if allocated != total {
        bail!("Divisional conference allocation does not cover all teams");
    }
    Ok(())
}

fn division_id_str(division_id: DivisionId) -> &'static str {
    match division_id {
        DivisionId::A => "A",
        DivisionId::B => "B",
        DivisionId::C => "C",
        DivisionId::D => "D",
    }
}

fn build_division_leagues_exact(
    seed: &str,
    name: &str,
    prefix: &str,
    conference_id: &str,
    conference_label: &str,
    teams: &[AseanTeam],
    splits: &[(DivisionId, String, usize)],
) -> Result<Vec<DivisionLeague>> {
    let mut offset = 0usize;
    let mut divisions = Vec::new();
    for (division_id, label, size) in splits {
        let end = (offset + size).min(teams.len());
        let division_teams = &teams[offset..end];
        offset += size;
        let division_key = division_id_str(*division_id);
        divisions.push(DivisionLeague {
            id: *division_id,
            label: label.clone(),
            league: create_round_robin_league(
                &format!("{seed}:{conference_id}:{division_key}"),
                division_teams,
                &format!("{name} — {conference_label} {label}"),
                &format!("{prefix}-{conference_id}-{division_key}-league"),
                &format!("{prefix}-{conference_id}-{division_key}"),
                None,
            )?,
        });
    }
    Ok(divisions)
}

/// Create the one-season divisional East/West championship with A/B/C divisions.
pub fn create_east_west_division_championship(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<DivisionalTournament> {
    let seed = seed.unwrap_or("football-afc-east-west-divisions-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    expect_conference_teams(teams, 47)?;
    let by_code = teams_by_code(teams);
    let mut allocated = HashSet::new();
    let name = "AFC East–West Divisional Championship";
    let mut conferences = Vec::new();
    for definition in CONFERENCE_DEFINITIONS {
        let conference_teams = lookup_conference_teams(&by_code, definition, &mut allocated)?;
        let divisions = THREE_DIVISION_IDS
            .iter()
            .enumerate()
            .map(|(division_index, division_id)| {
                let start = division_index * 8;
                let end = if division_index == 2 {
                    conference_teams.len()
                } else {
                    (division_index + 1) * 8
                };
                let division_teams = &conference_teams[start..end];
                let division_key = division_id_str(*division_id);
                Ok(DivisionLeague {
                    id: *division_id,
                    label: format!("Division {division_key}"),
                    league: create_round_robin_league(
                        &format!("{seed}:{}:{division_key}", definition.id),
                        division_teams,
                        &format!("{name} — {} Division {division_key}", definition.label),
                        &format!("ewd-{}-{division_key}-league", definition.id),
                        &format!("ewd-{}-{division_key}", definition.id),
                        None,
                    )?,
                })
            })
            .collect::<Result<Vec<_>>>()?;
        conferences.push(DivisionalConference {
            id: definition.id.to_string(),
            label: definition.label.to_string(),
            divisions,
        });
    }
    ensure_full_allocation(allocated.len(), teams.len())?;

    let mut matches = division_knockout_matches("east");
    matches.extend(division_knockout_matches("west"));
    matches.push(create_match(
        "ewd-f-1",
        ConferenceStage::Final,
        1,
        "Championship final",
        None,
        "East champion",
        "West champion",
    ));

    Ok(propagate_divisional(DivisionalTournament {
        format: "DIVISIONAL_CONFERENCE_TOURNAMENT".to_string(),
        id: format!("ewd-championship-{}", to_base36(hash_string(seed))),
        name: name.to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: {
            let mut sorted = teams.to_vec();
            sorted.sort_by_key(|team| team.fifa_rank);
            sorted
        },
        conferences,
        matches,
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

/// Four-division East/West championship.
pub fn create_east_west_four_division_championship(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<DivisionalTournament> {
    let seed = seed.unwrap_or("football-afc-east-west-four-divisions-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    expect_conference_teams(teams, 47)?;
    let by_code = teams_by_code(teams);
    let mut allocated = HashSet::new();
    let name = "AFC East–West Four-Division Championship";
    let mut conferences = Vec::new();
    for definition in CONFERENCE_DEFINITIONS {
        let conference_teams = lookup_conference_teams(&by_code, definition, &mut allocated)?;
        let quarter = conference_teams.len() / 4;
        let remainder = conference_teams.len() % 4;
        let ids = [DivisionId::A, DivisionId::B, DivisionId::C, DivisionId::D];
        let splits: Vec<(DivisionId, String, usize)> = ids
            .iter()
            .enumerate()
            .map(|(index, division_id)| {
                (
                    *division_id,
                    format!("Division {}", division_id_str(*division_id)),
                    quarter + usize::from(index < remainder),
                )
            })
            .collect();
        conferences.push(DivisionalConference {
            id: definition.id.to_string(),
            label: definition.label.to_string(),
            divisions: build_division_leagues_exact(
                seed,
                name,
                "ew4",
                definition.id,
                definition.label,
                &conference_teams,
                &splits,
            )?,
        });
    }
    ensure_full_allocation(allocated.len(), teams.len())?;

    let mut csf1 = create_match(
        "ew4-csf-1",
        ConferenceStage::ChampionshipSemiFinal,
        1,
        "Championship semi-final 1",
        None,
        "East Division A #1",
        "West Division A #2",
    );
    csf1.first_qualifier = Some(qualifier("east", DivisionId::A, 1));
    csf1.second_qualifier = Some(qualifier("west", DivisionId::A, 2));
    csf1.winner_target = Some(WinnerTarget {
        match_id: "ew4-f-1".to_string(),
        slot: BracketSlot::First,
    });
    let mut csf2 = create_match(
        "ew4-csf-2",
        ConferenceStage::ChampionshipSemiFinal,
        2,
        "Championship semi-final 2",
        None,
        "West Division A #1",
        "East Division A #2",
    );
    csf2.first_qualifier = Some(qualifier("west", DivisionId::A, 1));
    csf2.second_qualifier = Some(qualifier("east", DivisionId::A, 2));
    csf2.winner_target = Some(WinnerTarget {
        match_id: "ew4-f-1".to_string(),
        slot: BracketSlot::Second,
    });

    let mut sorted = teams.to_vec();
    sorted.sort_by_key(|team| team.fifa_rank);
    Ok(propagate_divisional(DivisionalTournament {
        format: "DIVISIONAL_CONFERENCE_TOURNAMENT".to_string(),
        id: format!("ew4-championship-{}", to_base36(hash_string(seed))),
        name: name.to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: sorted,
        conferences,
        matches: vec![
            csf1,
            csf2,
            create_match(
                "ew4-f-1",
                ConferenceStage::Final,
                1,
                "Championship final",
                None,
                "Winner championship semi-final 1",
                "Winner championship semi-final 2",
            ),
        ],
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

/// East–West two-division championship.
pub fn create_east_west_two_division_championship(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<DivisionalTournament> {
    let seed = seed.unwrap_or("football-afc-east-west-two-divisions-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    expect_conference_teams(teams, 47)?;
    let by_code = teams_by_code(teams);
    let mut allocated = HashSet::new();
    let name = "AFC East–West Two-Division Championship";
    let mut conferences = Vec::new();
    for definition in CONFERENCE_DEFINITIONS {
        let conference_teams = lookup_conference_teams(&by_code, definition, &mut allocated)?;
        let elite_size = conference_teams.len().div_ceil(2);
        let splits = vec![
            (DivisionId::A, "Elite".to_string(), elite_size),
            (
                DivisionId::B,
                "Challenger".to_string(),
                conference_teams.len() - elite_size,
            ),
        ];
        conferences.push(DivisionalConference {
            id: definition.id.to_string(),
            label: definition.label.to_string(),
            divisions: build_division_leagues_exact(
                seed,
                name,
                "ew2",
                definition.id,
                definition.label,
                &conference_teams,
                &splits,
            )?,
        });
    }
    ensure_full_allocation(allocated.len(), teams.len())?;

    let conference_label = |id: &str| if id == "east" { "East" } else { "West" };
    let source = |id: &str, position: u32| format!("{} Elite #{position}", conference_label(id));
    let playoff_pairs = [
        ("east", 3u32, "west", 6u32),
        ("east", 4, "west", 5),
        ("west", 3, "east", 6),
        ("west", 4, "east", 5),
    ];
    let mut knockout = Vec::new();
    for (index, (first_conf, first_pos, second_conf, second_pos)) in
        playoff_pairs.iter().enumerate()
    {
        let number = index as u32 + 1;
        let mut match_entry = create_match(
            &format!("ew2-p-{number}"),
            ConferenceStage::Playoff,
            number,
            &format!("Playoff {number}"),
            None,
            &source(first_conf, *first_pos),
            &source(second_conf, *second_pos),
        );
        match_entry.first_qualifier = Some(qualifier(first_conf, DivisionId::A, *first_pos));
        match_entry.second_qualifier = Some(qualifier(second_conf, DivisionId::A, *second_pos));
        knockout.push(match_entry);
    }

    for (index, slot) in EW2_QF_SEED_SLOTS.iter().enumerate() {
        let number = index as u32 + 1;
        knockout.push(create_match(
            slot.match_id,
            ConferenceStage::QuarterFinals,
            number,
            &format!("Quarter-final {number}"),
            None,
            &format!("Seed {}", slot.first + 1),
            &format!("Seed {}", slot.second + 1),
        ));
    }

    let mut sf1 = create_match(
        "ew2-sf-1",
        ConferenceStage::SemiFinals,
        1,
        "Semi-final 1",
        None,
        "Winner quarter-final 1",
        "Winner quarter-final 2",
    );
    sf1.winner_target = Some(WinnerTarget {
        match_id: "ew2-f-1".to_string(),
        slot: BracketSlot::First,
    });
    let mut sf2 = create_match(
        "ew2-sf-2",
        ConferenceStage::SemiFinals,
        2,
        "Semi-final 2",
        None,
        "Winner quarter-final 3",
        "Winner quarter-final 4",
    );
    sf2.winner_target = Some(WinnerTarget {
        match_id: "ew2-f-1".to_string(),
        slot: BracketSlot::Second,
    });
    knockout.push(sf1);
    knockout.push(sf2);
    knockout.push(create_match(
        "ew2-f-1",
        ConferenceStage::Final,
        1,
        "Championship final",
        None,
        "Winner semi-final 1",
        "Winner semi-final 2",
    ));

    let mut sorted = teams.to_vec();
    sorted.sort_by_key(|team| team.fifa_rank);
    Ok(propagate_divisional(DivisionalTournament {
        format: "DIVISIONAL_CONFERENCE_TOURNAMENT".to_string(),
        id: format!("ew2-championship-{}", to_base36(hash_string(seed))),
        name: name.to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: sorted,
        conferences,
        matches: knockout,
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

/// Four-conference two-division championship.
pub fn create_south_central_two_division_championship(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<DivisionalTournament> {
    let seed = seed.unwrap_or("football-afc-four-conferences-two-divisions-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    expect_conference_teams(teams, 47)?;
    let by_code = teams_by_code(teams);
    let mut allocated = HashSet::new();
    let name = "AFC Four-Conference Two-Division Championship";
    let mut conferences = Vec::new();
    for definition in FOUR_CONFERENCES {
        let mut conference_teams = Vec::new();
        for code in definition.team_codes {
            let Some(team) = by_code.get(code).copied() else {
                bail!("Missing divisional team {code}");
            };
            if !allocated.insert(code) {
                bail!("Duplicate divisional allocation {code}");
            }
            conference_teams.push(team.clone());
        }
        conference_teams.sort_by_key(|team| team.fifa_rank);
        let elite_size = conference_teams.len().div_ceil(2);
        let splits = vec![
            (DivisionId::A, "Elite".to_string(), elite_size),
            (
                DivisionId::B,
                "Challenger".to_string(),
                conference_teams.len() - elite_size,
            ),
        ];
        conferences.push(DivisionalConference {
            id: definition.id.to_string(),
            label: definition.label.to_string(),
            divisions: build_division_leagues_exact(
                seed,
                name,
                "sc2",
                definition.id,
                definition.label,
                &conference_teams,
                &splits,
            )?,
        });
    }
    ensure_full_allocation(allocated.len(), teams.len())?;

    let conference_name = |conference_id: &str| {
        FOUR_CONFERENCES
            .iter()
            .find(|conference| conference.id == conference_id)
            .map(|conference| conference.label.to_string())
            .unwrap_or_else(|| conference_id.to_string())
    };
    let quarter_final_specs = [
        ("east", "south", "sc2-qf-1", 1u32),
        ("south", "east", "sc2-qf-2", 2),
        ("west", "central", "sc2-qf-3", 3),
        ("central", "west", "sc2-qf-4", 4),
    ];
    let mut knockout = Vec::new();
    for (first_conference, second_conference, id, number) in quarter_final_specs {
        let mut match_entry = create_match(
            id,
            ConferenceStage::QuarterFinals,
            number,
            &format!("Quarter-final {number}"),
            None,
            &format!("{} Elite #1", conference_name(first_conference)),
            &format!("{} Elite #2", conference_name(second_conference)),
        );
        match_entry.first_qualifier = Some(qualifier(first_conference, DivisionId::A, 1));
        match_entry.second_qualifier = Some(qualifier(second_conference, DivisionId::A, 2));
        knockout.push(match_entry);
    }

    let mut sf1 = create_match(
        "sc2-sf-1",
        ConferenceStage::SemiFinals,
        1,
        "Semi-final 1",
        None,
        "Winner quarter-final 1",
        "Winner quarter-final 3",
    );
    sf1.winner_target = Some(WinnerTarget {
        match_id: "sc2-f-1".to_string(),
        slot: BracketSlot::First,
    });
    let mut sf2 = create_match(
        "sc2-sf-2",
        ConferenceStage::SemiFinals,
        2,
        "Semi-final 2",
        None,
        "Winner quarter-final 2",
        "Winner quarter-final 4",
    );
    sf2.winner_target = Some(WinnerTarget {
        match_id: "sc2-f-1".to_string(),
        slot: BracketSlot::Second,
    });
    knockout.push(sf1);
    knockout.push(sf2);
    knockout.push(create_match(
        "sc2-f-1",
        ConferenceStage::Final,
        1,
        "Championship final",
        None,
        "Winner semi-final 1",
        "Winner semi-final 2",
    ));

    for match_entry in &mut knockout {
        match_entry.winner_target = match match_entry.id.as_str() {
            "sc2-qf-1" => Some(WinnerTarget {
                match_id: "sc2-sf-1".to_string(),
                slot: BracketSlot::First,
            }),
            "sc2-qf-3" => Some(WinnerTarget {
                match_id: "sc2-sf-1".to_string(),
                slot: BracketSlot::Second,
            }),
            "sc2-qf-2" => Some(WinnerTarget {
                match_id: "sc2-sf-2".to_string(),
                slot: BracketSlot::First,
            }),
            "sc2-qf-4" => Some(WinnerTarget {
                match_id: "sc2-sf-2".to_string(),
                slot: BracketSlot::Second,
            }),
            _ => match_entry.winner_target.clone(),
        };
    }

    let mut sorted = teams.to_vec();
    sorted.sort_by_key(|team| team.fifa_rank);
    Ok(propagate_divisional(DivisionalTournament {
        format: "DIVISIONAL_CONFERENCE_TOURNAMENT".to_string(),
        id: format!("sc2-championship-{}", to_base36(hash_string(seed))),
        name: name.to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: sorted,
        conferences,
        matches: knockout,
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

pub fn simulate_divisional_league_match(
    tournament: DivisionalTournament,
    conference_id: &str,
    division_id: DivisionId,
    round_index: usize,
    match_index: usize,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    let Some(conference) = tournament
        .conferences
        .iter()
        .find(|entry| entry.id == conference_id)
    else {
        bail!("Unknown division {conference_id}/{division_id:?}");
    };
    let Some(division) = conference
        .divisions
        .iter()
        .find(|entry| entry.id == division_id)
    else {
        bail!("Unknown division {conference_id}/{division_id:?}");
    };
    let next_league =
        simulate_league_match(division.league.clone(), round_index, match_index, variance)?;
    let mut next = tournament;
    for conference in &mut next.conferences {
        if conference.id != conference_id {
            continue;
        }
        for division_entry in &mut conference.divisions {
            if division_entry.id == division_id {
                division_entry.league = next_league.clone();
            }
        }
    }
    Ok(propagate_divisional(next))
}

pub fn simulate_divisional_league_round(
    tournament: DivisionalTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    let mut next = tournament;
    for conference in &mut next.conferences {
        for division in &mut conference.divisions {
            if division.league.rounds.get(round_index).is_some() {
                division.league =
                    simulate_league_round(division.league.clone(), round_index, variance)?;
            }
        }
    }
    Ok(propagate_divisional(next))
}

pub fn simulate_whole_divisional_league(
    tournament: DivisionalTournament,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    let mut next = tournament;
    for conference in &mut next.conferences {
        for division in &mut conference.divisions {
            division.league = simulate_whole_league(division.league.clone(), variance)?;
        }
    }
    Ok(propagate_divisional(next))
}

pub fn simulate_divisional_match(
    tournament: DivisionalTournament,
    match_id: &str,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    let variance = variance.unwrap_or(DEFAULT_MATCH_VARIANCE);
    let Some(source) = tournament
        .matches
        .iter()
        .find(|match_entry| match_entry.id == match_id)
        .cloned()
    else {
        return Err(anyhow!("Unknown divisional match {match_id}"));
    };
    if source.status != crate::asian::types::CupMatchStatus::Scheduled
        || source.first_team_id.is_none()
        || source.second_team_id.is_none()
    {
        return Ok(tournament);
    }
    let first_id = source.first_team_id.clone().unwrap_or_default();
    let second_id = source.second_team_id.clone().unwrap_or_default();
    let first = tournament
        .teams
        .iter()
        .find(|team| team.id == first_id)
        .cloned()
        .ok_or_else(|| anyhow!("Divisional match references an unknown team"))?;
    let second = tournament
        .teams
        .iter()
        .find(|team| team.id == second_id)
        .cloned()
        .ok_or_else(|| anyhow!("Divisional match references an unknown team"))?;
    let score = simulate_match(
        &first,
        &second,
        &format!("{}:{}", tournament.seed, match_id),
        true,
        variance,
    );
    let mut next = tournament;
    let winner = if score.winner_side == Some(WinnerSide::First) {
        first_id
    } else {
        second_id
    };
    if let Some(match_entry) = next.matches.iter_mut().find(|entry| entry.id == match_id) {
        match_entry.status = crate::asian::types::CupMatchStatus::Completed;
        match_entry.first_score = Some(score.first_goals);
        match_entry.second_score = Some(score.second_goals);
        match_entry.extra_time_first_score = score.extra_time_first_goals;
        match_entry.extra_time_second_score = score.extra_time_second_goals;
        match_entry.penalty_first_score = score.penalty_first_goals;
        match_entry.penalty_second_score = score.penalty_second_goals;
        match_entry.expected_goals_first = Some(score.expected_goals_first);
        match_entry.expected_goals_second = Some(score.expected_goals_second);
        match_entry.decided_by = Some(score.decided_by);
        match_entry.winner_team_id = Some(winner);
    }
    Ok(propagate_divisional(next))
}

pub fn simulate_divisional_stage(
    tournament: DivisionalTournament,
    stage: ConferenceStage,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    let ids: Vec<String> = tournament
        .matches
        .iter()
        .filter(|entry| entry.stage == stage)
        .map(|entry| entry.id.clone())
        .collect();
    let mut next = tournament;
    for match_id in ids {
        next = simulate_divisional_match(next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_entire_divisional_knockout(
    tournament: DivisionalTournament,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    let mut next = tournament.clone();
    for stage in divisional_stage_sequence(&tournament) {
        next = simulate_divisional_stage(next, stage, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_divisional_championship(
    tournament: DivisionalTournament,
    variance: Option<f64>,
) -> Result<DivisionalTournament> {
    simulate_entire_divisional_knockout(
        simulate_whole_divisional_league(tournament, variance)?,
        variance,
    )
}

pub fn divisional_championship_info(tournament: &DivisionalTournament) -> serde_json::Value {
    let infos: Vec<serde_json::Value> = tournament
        .conferences
        .iter()
        .flat_map(|conference| {
            conference
                .divisions
                .iter()
                .map(|division| league_info(&division.league))
        })
        .collect();
    let rounds_total = infos
        .iter()
        .map(|info| info["roundsTotal"].as_u64().unwrap_or(0) as usize)
        .max()
        .unwrap_or(0);
    let mut current_round_index: Option<usize> = None;
    for round_index in 0..rounds_total {
        let incomplete = tournament.conferences.iter().any(|conference| {
            conference.divisions.iter().any(|division| {
                division
                    .league
                    .rounds
                    .get(round_index)
                    .is_some_and(|round| round.matches.iter().any(|m| m.first_goals.is_none()))
            })
        });
        if incomplete {
            current_round_index = Some(round_index);
            break;
        }
    }
    let league_complete = infos
        .iter()
        .all(|info| info["complete"].as_bool().unwrap_or(false));
    let stages = divisional_stage_sequence(tournament);
    let current_stage = stages.iter().copied().find(|stage| {
        tournament.matches.iter().any(|match_entry| {
            match_entry.stage == *stage
                && match_entry.status != crate::asian::types::CupMatchStatus::Completed
        })
    });
    json!({
        "leagueMatchesPlayed": infos.iter().map(|info| info["matchesPlayed"].as_u64().unwrap_or(0)).sum::<u64>(),
        "leagueMatchesTotal": infos.iter().map(|info| info["matchesTotal"].as_u64().unwrap_or(0)).sum::<u64>(),
        "knockoutMatchesPlayed": tournament.matches.iter().filter(|match_entry| match_entry.status == crate::asian::types::CupMatchStatus::Completed).count(),
        "knockoutMatchesTotal": tournament.matches.len(),
        "roundsTotal": rounds_total,
        "currentRoundIndex": current_round_index,
        "leagueComplete": league_complete,
        "currentStage": current_stage,
        "currentStageLabel": current_stage.map(divisional_stage_label).unwrap_or("Complete"),
        "complete": tournament.champion_team_id.is_some(),
        "championTeamId": tournament.champion_team_id,
    })
}
