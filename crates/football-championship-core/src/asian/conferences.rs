use crate::asian::data::{conference_teams, ranking_snapshot_date};
use crate::asian::league::{
    create_round_robin_league, league_info, league_standings, ordered_teams, simulate_league_match,
    simulate_league_round, simulate_whole_league,
};
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, ConferenceLayout, ConferenceLeague, ConferenceMatch, ConferenceStage,
    ConferenceTournament, CupMatchStatus, TournamentStatus, WinnerSide,
};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, anyhow, bail};
use serde_json::json;
use std::collections::{HashMap, HashSet};

pub const CONFERENCE_CHAMPIONSHIP_TEAM_COUNT: usize = 47;

#[derive(Debug, Clone)]
pub struct ConferenceDefinition {
    pub id: &'static str,
    pub label: &'static str,
    pub team_codes: &'static [&'static str],
}

const WAFF: &[&str] = &[
    "BHR", "IRQ", "JOR", "KUW", "LBN", "OMA", "PLE", "QAT", "KSA", "SYR", "UAE", "YEM",
];

const EAST_WEST_EAST_CODES: &[&str] = &[
    "CHN", "TPE", "PRK", "GUM", "HKG", "JPN", "KOR", "MAC", "MNG", "NMI", "AUS", "BRU", "CAM",
    "IDN", "LAO", "MAS", "MYA", "PHI", "SGP", "THA", "TLS", "VIE", "BAN",
];
const EAST_WEST_WEST_CODES: &[&str] = &[
    "BHR", "IRQ", "JOR", "KUW", "LBN", "OMA", "PLE", "QAT", "KSA", "SYR", "UAE", "YEM", "AFG",
    "IRN", "KGZ", "TJK", "TKM", "UZB", "BHU", "IND", "MDV", "NEP", "PAK", "SRI",
];
const FOUR_EAST_CODES: &[&str] = &[
    "CHN", "TPE", "PRK", "GUM", "HKG", "JPN", "KOR", "MAC", "MNG", "NMI", "BAN",
];
const FOUR_SOUTH_CODES: &[&str] = &[
    "AUS", "BRU", "CAM", "IDN", "LAO", "MAS", "MYA", "PHI", "SGP", "THA", "TLS", "VIE",
];
const FOUR_CENTRAL_CODES: &[&str] = &[
    "AFG", "IRN", "KGZ", "TJK", "TKM", "UZB", "BHU", "IND", "MDV", "NEP", "PAK", "SRI",
];

pub const EAST_WEST_CONFERENCES: &[ConferenceDefinition] = &[
    ConferenceDefinition {
        id: "east",
        label: "East",
        team_codes: EAST_WEST_EAST_CODES,
    },
    ConferenceDefinition {
        id: "west",
        label: "West",
        team_codes: EAST_WEST_WEST_CODES,
    },
];

pub const FOUR_CONFERENCES: &[ConferenceDefinition] = &[
    ConferenceDefinition {
        id: "east",
        label: "East",
        team_codes: FOUR_EAST_CODES,
    },
    ConferenceDefinition {
        id: "west",
        label: "West",
        team_codes: WAFF,
    },
    ConferenceDefinition {
        id: "south",
        label: "Southeast",
        team_codes: FOUR_SOUTH_CODES,
    },
    ConferenceDefinition {
        id: "central",
        label: "Central South",
        team_codes: FOUR_CENTRAL_CODES,
    },
];

pub fn conference_stage_label(stage: ConferenceStage) -> &'static str {
    match stage {
        ConferenceStage::Playoff => "Playoffs",
        ConferenceStage::RoundOf16 => "Round of 16",
        ConferenceStage::QuarterFinals => "Quarter-finals",
        ConferenceStage::SemiFinals => "Semi-finals",
        ConferenceStage::ConferenceFinal => "Conference final",
        ConferenceStage::ChampionshipSemiFinal => "Championship semi-finals",
        ConferenceStage::Final => "Final",
    }
}

pub fn conference_stage_sequence(layout: ConferenceLayout) -> Vec<ConferenceStage> {
    match layout {
        ConferenceLayout::EastWest => vec![
            ConferenceStage::Playoff,
            ConferenceStage::RoundOf16,
            ConferenceStage::QuarterFinals,
            ConferenceStage::SemiFinals,
            ConferenceStage::ConferenceFinal,
            ConferenceStage::Final,
        ],
        ConferenceLayout::EastWestSouthCentral => vec![
            ConferenceStage::Playoff,
            ConferenceStage::QuarterFinals,
            ConferenceStage::SemiFinals,
            ConferenceStage::ConferenceFinal,
            ConferenceStage::ChampionshipSemiFinal,
            ConferenceStage::Final,
        ],
    }
}

fn definitions_for(layout: ConferenceLayout) -> &'static [ConferenceDefinition] {
    match layout {
        ConferenceLayout::EastWest => EAST_WEST_CONFERENCES,
        ConferenceLayout::EastWestSouthCentral => FOUR_CONFERENCES,
    }
}

fn layout_prefix(layout: ConferenceLayout) -> &'static str {
    match layout {
        ConferenceLayout::EastWest => "ew",
        ConferenceLayout::EastWestSouthCentral => "ewsc",
    }
}

fn expect_teams(teams: &[AseanTeam]) -> Result<()> {
    if teams.len() != CONFERENCE_CHAMPIONSHIP_TEAM_COUNT {
        bail!(
            "Expected {} conference teams, received {}",
            CONFERENCE_CHAMPIONSHIP_TEAM_COUNT,
            teams.len()
        );
    }
    let unique: HashSet<&str> = teams
        .iter()
        .map(|team| team.country_code.as_str())
        .collect();
    if unique.len() != teams.len() {
        bail!("Conference teams contain duplicate country codes");
    }
    Ok(())
}

#[allow(clippy::too_many_arguments)]
fn create_match(
    id: &str,
    stage: ConferenceStage,
    match_number: u32,
    label: &str,
    conference_id: Option<String>,
    first_source: Option<String>,
    second_source: Option<String>,
) -> ConferenceMatch {
    ConferenceMatch {
        id: id.to_string(),
        conference_id,
        stage,
        match_number,
        label: label.to_string(),
        status: CupMatchStatus::Scheduled,
        first_team_id: None,
        second_team_id: None,
        first_source,
        second_source,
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

enum PositionRef {
    League(u32),
    Playoff(u32),
}

fn positional_source(value: &PositionRef) -> String {
    match value {
        PositionRef::League(position) => format!("League #{position}"),
        PositionRef::Playoff(number) => format!("Winner playoff {number}"),
    }
}

fn create_conference_bracket(
    prefix: &str,
    conference_id: &str,
    bracket_size: usize,
) -> Vec<ConferenceMatch> {
    let base = format!("{prefix}-{conference_id}");
    let mut matches = Vec::new();
    let mut add = |id: String,
                   stage: ConferenceStage,
                   number: u32,
                   label: String,
                   first_source: String,
                   second_source: String| {
        matches.push(create_match(
            &id,
            stage,
            number,
            &label,
            Some(conference_id.to_string()),
            Some(first_source),
            Some(second_source),
        ));
    };

    if bracket_size == 16 {
        for (index, (first, second)) in [(13u32, 20u32), (14, 19), (15, 18), (16, 17)]
            .into_iter()
            .enumerate()
        {
            let number = index as u32 + 1;
            add(
                format!("{base}-p-{number}"),
                ConferenceStage::Playoff,
                number,
                format!("Playoff {number}"),
                format!("League #{first}"),
                format!("League #{second}"),
            );
        }
        let r16_pairs: [(PositionRef, PositionRef); 8] = [
            (PositionRef::League(1), PositionRef::Playoff(4)),
            (PositionRef::League(8), PositionRef::League(9)),
            (PositionRef::League(5), PositionRef::League(12)),
            (PositionRef::League(4), PositionRef::Playoff(1)),
            (PositionRef::League(3), PositionRef::Playoff(2)),
            (PositionRef::League(6), PositionRef::League(11)),
            (PositionRef::League(7), PositionRef::League(10)),
            (PositionRef::League(2), PositionRef::Playoff(3)),
        ];
        for (index, (first, second)) in r16_pairs.iter().enumerate() {
            let number = index as u32 + 1;
            add(
                format!("{base}-r16-{number}"),
                ConferenceStage::RoundOf16,
                number,
                format!("Round of 16 · {number}"),
                positional_source(first),
                positional_source(second),
            );
        }
        for index in 0..4usize {
            let number = index as u32 + 1;
            add(
                format!("{base}-qf-{number}"),
                ConferenceStage::QuarterFinals,
                number,
                format!("Quarter-final {number}"),
                format!("Winner round of 16 {}", index * 2 + 1),
                format!("Winner round of 16 {}", index * 2 + 2),
            );
        }
    } else {
        for (index, (first, second)) in [(7u32, 10u32), (8, 9)].into_iter().enumerate() {
            let number = index as u32 + 1;
            add(
                format!("{base}-p-{number}"),
                ConferenceStage::Playoff,
                number,
                format!("Playoff {number}"),
                format!("League #{first}"),
                format!("League #{second}"),
            );
        }
        let quarter_final_pairs: [(PositionRef, PositionRef); 4] = [
            (PositionRef::League(1), PositionRef::Playoff(2)),
            (PositionRef::League(4), PositionRef::League(5)),
            (PositionRef::League(3), PositionRef::League(6)),
            (PositionRef::League(2), PositionRef::Playoff(1)),
        ];
        for (index, (first, second)) in quarter_final_pairs.iter().enumerate() {
            let number = index as u32 + 1;
            add(
                format!("{base}-qf-{number}"),
                ConferenceStage::QuarterFinals,
                number,
                format!("Quarter-final {number}"),
                positional_source(first),
                positional_source(second),
            );
        }
    }

    for index in 0..2usize {
        let number = index as u32 + 1;
        add(
            format!("{base}-sf-{number}"),
            ConferenceStage::SemiFinals,
            number,
            format!("Semi-final {number}"),
            format!("Winner quarter-final {}", index * 2 + 1),
            format!("Winner quarter-final {}", index * 2 + 2),
        );
    }
    add(
        format!("{base}-cf-1"),
        ConferenceStage::ConferenceFinal,
        1,
        "Conference final".to_string(),
        "Winner semi-final 1".to_string(),
        "Winner semi-final 2".to_string(),
    );
    matches
}

fn create_overall_matches(layout: ConferenceLayout, prefix: &str) -> Vec<ConferenceMatch> {
    if layout == ConferenceLayout::EastWest {
        return vec![create_match(
            &format!("{prefix}-f-1"),
            ConferenceStage::Final,
            1,
            "Championship final",
            None,
            Some("East champion".to_string()),
            Some("West champion".to_string()),
        )];
    }
    vec![
        create_match(
            &format!("{prefix}-csf-1"),
            ConferenceStage::ChampionshipSemiFinal,
            1,
            "Championship semi-final 1",
            None,
            Some("East champion".to_string()),
            Some("South champion".to_string()),
        ),
        create_match(
            &format!("{prefix}-csf-2"),
            ConferenceStage::ChampionshipSemiFinal,
            2,
            "Championship semi-final 2",
            None,
            Some("West champion".to_string()),
            Some("Central champion".to_string()),
        ),
        create_match(
            &format!("{prefix}-f-1"),
            ConferenceStage::Final,
            1,
            "Championship final",
            None,
            Some("Winner championship semi-final 1".to_string()),
            Some("Winner championship semi-final 2".to_string()),
        ),
    ]
}

#[derive(Clone)]
struct Advancement {
    target: String,
    slot: &'static str,
}

fn advancement_map(layout: ConferenceLayout, prefix: &str) -> HashMap<String, Advancement> {
    let mut advancement = HashMap::new();
    let bracket_size = if layout == ConferenceLayout::EastWest {
        16
    } else {
        8
    };
    for conference in definitions_for(layout) {
        let base = format!("{}-{}", prefix, conference.id);
        if bracket_size == 16 {
            advancement.insert(
                format!("{base}-p-1"),
                Advancement {
                    target: format!("{base}-r16-4"),
                    slot: "second",
                },
            );
            advancement.insert(
                format!("{base}-p-2"),
                Advancement {
                    target: format!("{base}-r16-5"),
                    slot: "second",
                },
            );
            advancement.insert(
                format!("{base}-p-3"),
                Advancement {
                    target: format!("{base}-r16-8"),
                    slot: "second",
                },
            );
            advancement.insert(
                format!("{base}-p-4"),
                Advancement {
                    target: format!("{base}-r16-1"),
                    slot: "second",
                },
            );
            for index in 1..=8usize {
                advancement.insert(
                    format!("{base}-r16-{index}"),
                    Advancement {
                        target: format!("{base}-qf-{}", index.div_ceil(2)),
                        slot: if index % 2 == 1 { "first" } else { "second" },
                    },
                );
            }
        } else {
            advancement.insert(
                format!("{base}-p-1"),
                Advancement {
                    target: format!("{base}-qf-4"),
                    slot: "second",
                },
            );
            advancement.insert(
                format!("{base}-p-2"),
                Advancement {
                    target: format!("{base}-qf-1"),
                    slot: "second",
                },
            );
        }
        for index in 1..=4usize {
            advancement.insert(
                format!("{base}-qf-{index}"),
                Advancement {
                    target: format!("{base}-sf-{}", index.div_ceil(2)),
                    slot: if index % 2 == 1 { "first" } else { "second" },
                },
            );
        }
        for index in 1..=2usize {
            advancement.insert(
                format!("{base}-sf-{index}"),
                Advancement {
                    target: format!("{base}-cf-1"),
                    slot: if index == 1 { "first" } else { "second" },
                },
            );
        }
        if layout == ConferenceLayout::EastWest {
            advancement.insert(
                format!("{base}-cf-1"),
                Advancement {
                    target: format!("{prefix}-f-1"),
                    slot: if conference.id == "east" {
                        "first"
                    } else {
                        "second"
                    },
                },
            );
        } else {
            let target = if conference.id == "east" || conference.id == "south" {
                format!("{prefix}-csf-1")
            } else {
                format!("{prefix}-csf-2")
            };
            advancement.insert(
                format!("{base}-cf-1"),
                Advancement {
                    target,
                    slot: if conference.id == "east" || conference.id == "west" {
                        "first"
                    } else {
                        "second"
                    },
                },
            );
        }
    }
    if layout == ConferenceLayout::EastWestSouthCentral {
        advancement.insert(
            format!("{prefix}-csf-1"),
            Advancement {
                target: format!("{prefix}-f-1"),
                slot: "first",
            },
        );
        advancement.insert(
            format!("{prefix}-csf-2"),
            Advancement {
                target: format!("{prefix}-f-1"),
                slot: "second",
            },
        );
    }
    advancement
}

fn assign_slot(
    tournament: &mut ConferenceTournament,
    advancement: Option<&Advancement>,
    team_id: Option<String>,
) {
    let (Some(advancement), Some(team_id)) = (advancement, team_id) else {
        return;
    };
    let Some(target) = tournament
        .matches
        .iter_mut()
        .find(|match_entry| match_entry.id == advancement.target)
    else {
        return;
    };
    if advancement.slot == "first" {
        if target.first_team_id.is_none() {
            target.first_team_id = Some(team_id);
        }
    } else if target.second_team_id.is_none() {
        target.second_team_id = Some(team_id);
    }
}

fn league_position(source: &str) -> Option<usize> {
    source
        .strip_prefix("League #")
        .and_then(|suffix| suffix.parse::<usize>().ok())
}

fn propagate_conference(mut tournament: ConferenceTournament) -> ConferenceTournament {
    let conference_ids: HashSet<String> = tournament
        .conferences
        .iter()
        .map(|conference| conference.id.clone())
        .collect();
    for conference in tournament.conferences.clone() {
        if !league_info(&conference.league)["complete"]
            .as_bool()
            .unwrap_or(false)
        {
            continue;
        }
        let standings = league_standings(&conference.league);
        for match_entry in &mut tournament.matches {
            if match_entry.conference_id.as_deref() != Some(conference.id.as_str()) {
                continue;
            }
            if let Some(position) = match_entry
                .first_source
                .as_deref()
                .and_then(league_position)
                && match_entry.first_team_id.is_none()
            {
                match_entry.first_team_id =
                    standings.get(position - 1).map(|row| row.team_id.clone());
            }
            if let Some(position) = match_entry
                .second_source
                .as_deref()
                .and_then(league_position)
                && match_entry.second_team_id.is_none()
            {
                match_entry.second_team_id =
                    standings.get(position - 1).map(|row| row.team_id.clone());
            }
        }
    }

    let advancement = advancement_map(tournament.layout, layout_prefix(tournament.layout));
    let completed: Vec<(String, String)> = tournament
        .matches
        .iter()
        .filter(|match_entry| match_entry.status == CupMatchStatus::Completed)
        .filter_map(|match_entry| {
            match_entry
                .winner_team_id
                .clone()
                .map(|winner| (match_entry.id.clone(), winner))
        })
        .collect();
    for (match_id, winner) in completed {
        assign_slot(&mut tournament, advancement.get(&match_id), Some(winner));
    }

    for match_entry in &mut tournament.matches {
        if let Some(conference_id) = &match_entry.conference_id
            && !conference_ids.contains(conference_id)
        {
            match_entry.status = CupMatchStatus::Scheduled;
        }
    }

    tournament.champion_team_id = tournament
        .matches
        .iter()
        .find(|match_entry| match_entry.stage == ConferenceStage::Final)
        .and_then(|match_entry| match_entry.winner_team_id.clone());
    let any_league_played = tournament.conferences.iter().any(|conference| {
        conference.league.rounds.iter().any(|round| {
            round
                .matches
                .iter()
                .any(|match_entry| match_entry.first_goals.is_some())
        })
    });
    let any_knockout_played = tournament
        .matches
        .iter()
        .any(|match_entry| match_entry.status == CupMatchStatus::Completed);
    tournament.status = if tournament.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if any_league_played || any_knockout_played {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    tournament
}

fn create_conference_tournament(
    layout: ConferenceLayout,
    seed: &str,
    teams: &[AseanTeam],
) -> Result<ConferenceTournament> {
    expect_teams(teams)?;
    let ordered = ordered_teams(teams);
    let teams_by_code: HashMap<&str, &AseanTeam> = ordered
        .iter()
        .map(|team| (team.country_code.as_str(), team))
        .collect();
    let definitions = definitions_for(layout);
    let mut allocated = HashSet::new();
    let prefix = layout_prefix(layout);
    let name = if layout == ConferenceLayout::EastWest {
        "AFC East–West Conference Championship"
    } else {
        "AFC East · West · South · Central Championship"
    };

    let mut conferences = Vec::new();
    for definition in definitions {
        let mut conference_teams = Vec::new();
        for code in definition.team_codes {
            let Some(team) = teams_by_code.get(code).copied() else {
                bail!("Missing conference team {code}");
            };
            if !allocated.insert(*code) {
                bail!("Duplicate conference allocation {code}");
            }
            conference_teams.push(team.clone());
        }
        conferences.push(ConferenceLeague {
            id: definition.id.to_string(),
            label: definition.label.to_string(),
            league: create_round_robin_league(
                &format!("{}:{}", seed, definition.id),
                &conference_teams,
                &format!("{name} — {}", definition.label),
                &format!("{}-{}-league", prefix, definition.id),
                &format!("{}-{}", prefix, definition.id),
                None,
            )?,
        });
    }
    if allocated.len() != teams.len() {
        let missing: Vec<&str> = ordered
            .iter()
            .map(|team| team.country_code.as_str())
            .filter(|code| !allocated.contains(code))
            .collect();
        bail!("Unallocated conference teams: {}", missing.join(", "));
    }

    let bracket_size = if layout == ConferenceLayout::EastWest {
        16
    } else {
        8
    };
    let mut matches: Vec<ConferenceMatch> = definitions
        .iter()
        .flat_map(|definition| create_conference_bracket(prefix, definition.id, bracket_size))
        .collect();
    matches.extend(create_overall_matches(layout, prefix));

    Ok(propagate_conference(ConferenceTournament {
        format: "CONFERENCE_TOURNAMENT".to_string(),
        layout,
        id: format!("{}-championship-{}", prefix, to_base36(hash_string(seed))),
        name: name.to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: ordered,
        conferences,
        matches,
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

pub fn create_east_west_conference_championship(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<ConferenceTournament> {
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    create_conference_tournament(
        ConferenceLayout::EastWest,
        seed.unwrap_or("football-afc-east-west-conferences-2026"),
        teams,
    )
}

pub fn create_four_conference_championship(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<ConferenceTournament> {
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = conference_teams();
            &default_teams
        }
    };
    create_conference_tournament(
        ConferenceLayout::EastWestSouthCentral,
        seed.unwrap_or("football-afc-four-conferences-2026"),
        teams,
    )
}

pub fn simulate_conference_league_match(
    tournament: ConferenceTournament,
    conference_id: &str,
    round_index: usize,
    match_index: usize,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    let Some(conference) = tournament
        .conferences
        .iter()
        .find(|entry| entry.id == conference_id)
    else {
        bail!("Unknown conference {conference_id}");
    };
    let next_league = simulate_league_match(
        conference.league.clone(),
        round_index,
        match_index,
        variance,
    )?;
    let mut next = tournament;
    for entry in &mut next.conferences {
        if entry.id == conference_id {
            entry.league = next_league.clone();
        }
    }
    Ok(propagate_conference(next))
}

pub fn simulate_conference_league_round(
    tournament: ConferenceTournament,
    round_index: usize,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    let mut next = tournament;
    for conference in &mut next.conferences {
        if conference.league.rounds.get(round_index).is_some() {
            conference.league =
                simulate_league_round(conference.league.clone(), round_index, variance)?;
        }
    }
    Ok(propagate_conference(next))
}

pub fn simulate_whole_conference_league(
    tournament: ConferenceTournament,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    let mut next = tournament;
    for conference in &mut next.conferences {
        conference.league = simulate_whole_league(conference.league.clone(), variance)?;
    }
    Ok(propagate_conference(next))
}

pub fn simulate_conference_match(
    tournament: ConferenceTournament,
    match_id: &str,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    let variance = variance.unwrap_or(DEFAULT_MATCH_VARIANCE);
    let Some(source) = tournament
        .matches
        .iter()
        .find(|match_entry| match_entry.id == match_id)
        .cloned()
    else {
        return Err(anyhow!("Unknown conference match {match_id}"));
    };
    if source.status != CupMatchStatus::Scheduled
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
        .ok_or_else(|| anyhow!("Conference match references an unknown team"))?;
    let second = tournament
        .teams
        .iter()
        .find(|team| team.id == second_id)
        .cloned()
        .ok_or_else(|| anyhow!("Conference match references an unknown team"))?;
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
        match_entry.status = CupMatchStatus::Completed;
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
    Ok(propagate_conference(next))
}

pub fn simulate_conference_stage(
    tournament: ConferenceTournament,
    stage: ConferenceStage,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    let ids: Vec<String> = tournament
        .matches
        .iter()
        .filter(|entry| entry.stage == stage)
        .map(|entry| entry.id.clone())
        .collect();
    let mut next = tournament;
    for match_id in ids {
        next = simulate_conference_match(next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_entire_conference_knockout(
    tournament: ConferenceTournament,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    let mut next = tournament.clone();
    for stage in conference_stage_sequence(tournament.layout) {
        next = simulate_conference_stage(next, stage, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_conference_championship(
    tournament: ConferenceTournament,
    variance: Option<f64>,
) -> Result<ConferenceTournament> {
    simulate_entire_conference_knockout(
        simulate_whole_conference_league(tournament, variance)?,
        variance,
    )
}

pub fn conference_championship_info(tournament: &ConferenceTournament) -> serde_json::Value {
    let league_infos: Vec<serde_json::Value> = tournament
        .conferences
        .iter()
        .map(|conference| league_info(&conference.league))
        .collect();
    let rounds_total = league_infos
        .iter()
        .map(|info| info["roundsTotal"].as_u64().unwrap_or(0) as usize)
        .max()
        .unwrap_or(0);
    let mut current_round_index: Option<usize> = None;
    for round_index in 0..rounds_total {
        let incomplete = tournament.conferences.iter().any(|conference| {
            conference
                .league
                .rounds
                .get(round_index)
                .is_some_and(|round| round.matches.iter().any(|m| m.first_goals.is_none()))
        });
        if incomplete {
            current_round_index = Some(round_index);
            break;
        }
    }
    let knockout_played = tournament
        .matches
        .iter()
        .filter(|match_entry| match_entry.status == CupMatchStatus::Completed)
        .count();
    let league_complete = league_infos
        .iter()
        .all(|info| info["complete"].as_bool().unwrap_or(false));
    let current_stage = conference_stage_sequence(tournament.layout)
        .into_iter()
        .find(|stage| {
            tournament.matches.iter().any(|match_entry| {
                match_entry.stage == *stage && match_entry.status != CupMatchStatus::Completed
            })
        });
    json!({
        "leagueMatchesPlayed": league_infos.iter().map(|info| info["matchesPlayed"].as_u64().unwrap_or(0)).sum::<u64>(),
        "leagueMatchesTotal": league_infos.iter().map(|info| info["matchesTotal"].as_u64().unwrap_or(0)).sum::<u64>(),
        "knockoutMatchesPlayed": knockout_played,
        "knockoutMatchesTotal": tournament.matches.len(),
        "roundsTotal": rounds_total,
        "currentRoundIndex": current_round_index,
        "leagueComplete": league_complete,
        "currentStage": current_stage,
        "currentStageLabel": current_stage.map(conference_stage_label).unwrap_or("Complete"),
        "complete": tournament.champion_team_id.is_some(),
        "championTeamId": tournament.champion_team_id,
    })
}

pub fn conference_stage_labels() -> serde_json::Value {
    let labels = [
        ConferenceStage::Playoff,
        ConferenceStage::RoundOf16,
        ConferenceStage::QuarterFinals,
        ConferenceStage::SemiFinals,
        ConferenceStage::ConferenceFinal,
        ConferenceStage::ChampionshipSemiFinal,
        ConferenceStage::Final,
    ]
    .into_iter()
    .map(|stage| (stage, conference_stage_label(stage)))
    .collect::<std::collections::BTreeMap<_, _>>();
    serde_json::to_value(labels).unwrap_or_else(|_| json!({}))
}
