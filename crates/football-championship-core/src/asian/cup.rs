use crate::asian::data::{asean_teams, ranking_snapshot_date};
use crate::asian::matchsim::{DEFAULT_MATCH_VARIANCE, simulate_match};
use crate::asian::types::{
    AseanTeam, CupMatch, CupMatchStatus, CupRound, CupTournament, DecisionType, TournamentStatus,
    WinnerSide,
};
use crate::random::{hash_string, to_base36};
use anyhow::{Result, anyhow, bail};
use serde_json::json;
use std::collections::BTreeMap;

pub fn single_cup_round_sequence() -> [CupRound; 4] {
    [
        CupRound::Preliminary,
        CupRound::QuarterFinals,
        CupRound::SemiFinals,
        CupRound::Final,
    ]
}

/// Topological ordering for double elimination: every round appears after the
/// rounds whose winners or losers it needs.
pub fn double_cup_round_sequence() -> [CupRound; 10] {
    [
        CupRound::Preliminary,
        CupRound::QuarterFinals,
        CupRound::LosersRound1,
        CupRound::SemiFinals,
        CupRound::LosersRound2,
        CupRound::LosersRound3,
        CupRound::WinnersFinal,
        CupRound::LosersFinal,
        CupRound::GrandFinal,
        CupRound::BracketReset,
    ]
}

pub fn cup_round_label(round: CupRound) -> &'static str {
    match round {
        CupRound::Preliminary => "Preliminary round",
        CupRound::QuarterFinals => "Quarter-finals",
        CupRound::SemiFinals => "Semi-finals",
        CupRound::Final => "Final",
        CupRound::WinnersFinal => "Winners final",
        CupRound::LosersRound1 => "Losers round 1",
        CupRound::LosersRound2 => "Losers round 2",
        CupRound::LosersRound3 => "Losers round 3",
        CupRound::LosersFinal => "Losers final",
        CupRound::GrandFinal => "Grand final",
        CupRound::BracketReset => "Bracket reset",
    }
}

pub fn cup_round_sequence(cup: &CupTournament) -> Vec<CupRound> {
    if cup.format == "DOUBLE_ELIMINATION_CUP" {
        double_cup_round_sequence().to_vec()
    } else {
        single_cup_round_sequence().to_vec()
    }
}

#[allow(clippy::too_many_arguments)]
fn create_match(
    id: &str,
    round: CupRound,
    match_number: u32,
    label: Option<String>,
    status: CupMatchStatus,
    first_team_id: Option<String>,
    second_team_id: Option<String>,
    first_source: Option<String>,
    second_source: Option<String>,
) -> CupMatch {
    CupMatch {
        id: id.to_string(),
        round,
        match_number,
        label: label.unwrap_or_else(|| format!("{} {}", cup_round_label(round), match_number)),
        status,
        first_team_id,
        second_team_id,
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
    }
}

fn empty_cup_rounds() -> BTreeMap<CupRound, Vec<String>> {
    [
        CupRound::Preliminary,
        CupRound::QuarterFinals,
        CupRound::SemiFinals,
        CupRound::Final,
        CupRound::WinnersFinal,
        CupRound::LosersRound1,
        CupRound::LosersRound2,
        CupRound::LosersRound3,
        CupRound::LosersFinal,
        CupRound::GrandFinal,
        CupRound::BracketReset,
    ]
    .into_iter()
    .map(|round| (round, Vec::new()))
    .collect()
}

fn ordered(teams: &[AseanTeam]) -> Vec<AseanTeam> {
    let mut teams = teams.to_vec();
    teams.sort_by_key(|team| team.fifa_rank);
    teams
}

fn add_preliminaries(matches: &mut BTreeMap<String, CupMatch>, list: &[AseanTeam]) {
    for (number, first_index, second_index) in [(1, 5, 10), (2, 6, 9), (3, 7, 8)] {
        let id = format!("cup-p-{number}");
        matches.insert(
            id.clone(),
            create_match(
                &id,
                CupRound::Preliminary,
                number,
                None,
                CupMatchStatus::Scheduled,
                Some(list[first_index].id.clone()),
                Some(list[second_index].id.clone()),
                Some(format!("ASEAN seed {}", first_index + 1)),
                Some(format!("ASEAN seed {}", second_index + 1)),
            ),
        );
    }
}

fn add_winners_quarter_finals(matches: &mut BTreeMap<String, CupMatch>, list: &[AseanTeam]) {
    let specs = [
        (1, Some(0), None, "ASEAN seed 1", "Winner preliminary 3"),
        (2, Some(3), Some(4), "ASEAN seed 4", "ASEAN seed 5"),
        (3, Some(1), None, "ASEAN seed 2", "Winner preliminary 2"),
        (4, Some(2), None, "ASEAN seed 3", "Winner preliminary 1"),
    ];
    for (number, first_index, second_index, first_source, second_source) in specs {
        let id = format!("cup-qf-{number}");
        matches.insert(
            id.clone(),
            create_match(
                &id,
                CupRound::QuarterFinals,
                number,
                None,
                CupMatchStatus::Scheduled,
                first_index.map(|index| list[index].id.clone()),
                second_index.map(|index| list[index].id.clone()),
                Some(first_source.to_string()),
                Some(second_source.to_string()),
            ),
        );
    }
}

fn insert_simple(
    matches: &mut BTreeMap<String, CupMatch>,
    id: &str,
    round: CupRound,
    number: u32,
    first_source: &str,
    second_source: &str,
) {
    matches.insert(
        id.to_string(),
        create_match(
            id,
            round,
            number,
            None,
            CupMatchStatus::Scheduled,
            None,
            None,
            Some(first_source.to_string()),
            Some(second_source.to_string()),
        ),
    );
}

/// Create the original single-elimination ASEAN cup shell.
pub fn create_cup(seed: Option<&str>, teams: Option<&[AseanTeam]>) -> Result<CupTournament> {
    let seed = seed.unwrap_or("football-asean-cup-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = asean_teams();
            &default_teams
        }
    };
    if teams.len() != 11 {
        bail!("Expected 11 ASEAN teams, received {}", teams.len());
    }
    let list = ordered(teams);
    let mut matches = BTreeMap::new();
    add_preliminaries(&mut matches, &list);
    add_winners_quarter_finals(&mut matches, &list);
    insert_simple(
        &mut matches,
        "cup-sf-1",
        CupRound::SemiFinals,
        1,
        "Winner quarter-final 1",
        "Winner quarter-final 2",
    );
    insert_simple(
        &mut matches,
        "cup-sf-2",
        CupRound::SemiFinals,
        2,
        "Winner quarter-final 3",
        "Winner quarter-final 4",
    );
    insert_simple(
        &mut matches,
        "cup-f-1",
        CupRound::Final,
        1,
        "Winner semi-final 1",
        "Winner semi-final 2",
    );

    let mut rounds = empty_cup_rounds();
    rounds.insert(
        CupRound::Preliminary,
        vec!["cup-p-1".into(), "cup-p-2".into(), "cup-p-3".into()],
    );
    rounds.insert(
        CupRound::QuarterFinals,
        vec![
            "cup-qf-1".into(),
            "cup-qf-2".into(),
            "cup-qf-3".into(),
            "cup-qf-4".into(),
        ],
    );
    rounds.insert(
        CupRound::SemiFinals,
        vec!["cup-sf-1".into(), "cup-sf-2".into()],
    );
    rounds.insert(CupRound::Final, vec!["cup-f-1".into()]);

    Ok(propagate_cup(CupTournament {
        format: "CUP".to_string(),
        id: format!("football-asean-cup-{}", to_base36(hash_string(seed))),
        name: "ASEAN Championship Cup — Single Elimination".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: list,
        matches,
        rounds,
        status: TournamentStatus::Scheduled,
        current_round: CupRound::Preliminary,
        champion_team_id: None,
    }))
}

/// Create the true eleven-team double-elimination cup.
pub fn create_double_elimination_cup(
    seed: Option<&str>,
    teams: Option<&[AseanTeam]>,
) -> Result<CupTournament> {
    let seed = seed.unwrap_or("football-asean-double-cup-2026");
    let default_teams;
    let teams = match teams {
        Some(teams) => teams,
        None => {
            default_teams = asean_teams();
            &default_teams
        }
    };
    if teams.len() != 11 {
        bail!("Expected 11 ASEAN teams, received {}", teams.len());
    }
    let list = ordered(teams);
    let mut matches = BTreeMap::new();
    add_preliminaries(&mut matches, &list);
    add_winners_quarter_finals(&mut matches, &list);
    insert_simple(
        &mut matches,
        "cup-sf-1",
        CupRound::SemiFinals,
        1,
        "Winner quarter-final 1",
        "Winner quarter-final 2",
    );
    insert_simple(
        &mut matches,
        "cup-sf-2",
        CupRound::SemiFinals,
        2,
        "Winner quarter-final 3",
        "Winner quarter-final 4",
    );
    insert_simple(
        &mut matches,
        "cup-wf-1",
        CupRound::WinnersFinal,
        1,
        "Winner semi-final 1",
        "Winner semi-final 2",
    );
    insert_simple(
        &mut matches,
        "cup-lr1-1",
        CupRound::LosersRound1,
        1,
        "Loser quarter-final 1",
        "Loser quarter-final 2",
    );
    insert_simple(
        &mut matches,
        "cup-lr1-2",
        CupRound::LosersRound1,
        2,
        "Loser quarter-final 3",
        "Loser quarter-final 4",
    );
    insert_simple(
        &mut matches,
        "cup-lr2-1",
        CupRound::LosersRound2,
        1,
        "Winner losers round 1 match 1",
        "Loser semi-final 1",
    );
    insert_simple(
        &mut matches,
        "cup-lr2-2",
        CupRound::LosersRound2,
        2,
        "Winner losers round 1 match 2",
        "Loser semi-final 2",
    );
    insert_simple(
        &mut matches,
        "cup-lr3-1",
        CupRound::LosersRound3,
        1,
        "Winner losers round 2 match 1",
        "Winner losers round 2 match 2",
    );
    insert_simple(
        &mut matches,
        "cup-lf-1",
        CupRound::LosersFinal,
        1,
        "Winner losers round 3",
        "Loser winners final",
    );
    insert_simple(
        &mut matches,
        "cup-gf-1",
        CupRound::GrandFinal,
        1,
        "Winner winners final",
        "Winner losers final",
    );
    matches.insert(
        "cup-reset-1".to_string(),
        create_match(
            "cup-reset-1",
            CupRound::BracketReset,
            1,
            Some("Bracket reset 1".to_string()),
            CupMatchStatus::NotRequired,
            None,
            None,
            Some("Winners bracket champion".to_string()),
            Some("Grand-final winner".to_string()),
        ),
    );

    let mut rounds = empty_cup_rounds();
    rounds.insert(
        CupRound::Preliminary,
        vec!["cup-p-1".into(), "cup-p-2".into(), "cup-p-3".into()],
    );
    rounds.insert(
        CupRound::QuarterFinals,
        vec![
            "cup-qf-1".into(),
            "cup-qf-2".into(),
            "cup-qf-3".into(),
            "cup-qf-4".into(),
        ],
    );
    rounds.insert(
        CupRound::SemiFinals,
        vec!["cup-sf-1".into(), "cup-sf-2".into()],
    );
    rounds.insert(CupRound::WinnersFinal, vec!["cup-wf-1".into()]);
    rounds.insert(
        CupRound::LosersRound1,
        vec!["cup-lr1-1".into(), "cup-lr1-2".into()],
    );
    rounds.insert(
        CupRound::LosersRound2,
        vec!["cup-lr2-1".into(), "cup-lr2-2".into()],
    );
    rounds.insert(CupRound::LosersRound3, vec!["cup-lr3-1".into()]);
    rounds.insert(CupRound::LosersFinal, vec!["cup-lf-1".into()]);
    rounds.insert(CupRound::GrandFinal, vec!["cup-gf-1".into()]);
    rounds.insert(CupRound::BracketReset, vec!["cup-reset-1".into()]);

    Ok(propagate_cup(CupTournament {
        format: "DOUBLE_ELIMINATION_CUP".to_string(),
        id: format!("football-asean-double-cup-{}", to_base36(hash_string(seed))),
        name: "ASEAN Championship Cup — Double Elimination".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: ranking_snapshot_date().to_string(),
        teams: list,
        matches,
        rounds,
        status: TournamentStatus::Scheduled,
        current_round: CupRound::Preliminary,
        champion_team_id: None,
    }))
}

#[derive(Clone, Copy)]
enum Slot {
    First,
    Second,
}

#[derive(Clone, Copy)]
struct Advancement {
    target: &'static str,
    slot: Slot,
}

fn single_advancement(source_id: &str) -> Option<Advancement> {
    Some(match source_id {
        "cup-p-1" => Advancement {
            target: "cup-qf-4",
            slot: Slot::Second,
        },
        "cup-p-2" => Advancement {
            target: "cup-qf-3",
            slot: Slot::Second,
        },
        "cup-p-3" => Advancement {
            target: "cup-qf-1",
            slot: Slot::Second,
        },
        "cup-qf-1" => Advancement {
            target: "cup-sf-1",
            slot: Slot::First,
        },
        "cup-qf-2" => Advancement {
            target: "cup-sf-1",
            slot: Slot::Second,
        },
        "cup-qf-3" => Advancement {
            target: "cup-sf-2",
            slot: Slot::First,
        },
        "cup-qf-4" => Advancement {
            target: "cup-sf-2",
            slot: Slot::Second,
        },
        "cup-sf-1" => Advancement {
            target: "cup-f-1",
            slot: Slot::First,
        },
        "cup-sf-2" => Advancement {
            target: "cup-f-1",
            slot: Slot::Second,
        },
        _ => return None,
    })
}

fn double_advancement(source_id: &str) -> (Option<Advancement>, Option<Advancement>) {
    match source_id {
        "cup-p-1" => (
            Some(Advancement {
                target: "cup-qf-4",
                slot: Slot::Second,
            }),
            None,
        ),
        "cup-p-2" => (
            Some(Advancement {
                target: "cup-qf-3",
                slot: Slot::Second,
            }),
            None,
        ),
        "cup-p-3" => (
            Some(Advancement {
                target: "cup-qf-1",
                slot: Slot::Second,
            }),
            None,
        ),
        "cup-qf-1" => (
            Some(Advancement {
                target: "cup-sf-1",
                slot: Slot::First,
            }),
            Some(Advancement {
                target: "cup-lr1-1",
                slot: Slot::First,
            }),
        ),
        "cup-qf-2" => (
            Some(Advancement {
                target: "cup-sf-1",
                slot: Slot::Second,
            }),
            Some(Advancement {
                target: "cup-lr1-1",
                slot: Slot::Second,
            }),
        ),
        "cup-qf-3" => (
            Some(Advancement {
                target: "cup-sf-2",
                slot: Slot::First,
            }),
            Some(Advancement {
                target: "cup-lr1-2",
                slot: Slot::First,
            }),
        ),
        "cup-qf-4" => (
            Some(Advancement {
                target: "cup-sf-2",
                slot: Slot::Second,
            }),
            Some(Advancement {
                target: "cup-lr1-2",
                slot: Slot::Second,
            }),
        ),
        "cup-sf-1" => (
            Some(Advancement {
                target: "cup-wf-1",
                slot: Slot::First,
            }),
            Some(Advancement {
                target: "cup-lr2-1",
                slot: Slot::Second,
            }),
        ),
        "cup-sf-2" => (
            Some(Advancement {
                target: "cup-wf-1",
                slot: Slot::Second,
            }),
            Some(Advancement {
                target: "cup-lr2-2",
                slot: Slot::Second,
            }),
        ),
        "cup-wf-1" => (
            Some(Advancement {
                target: "cup-gf-1",
                slot: Slot::First,
            }),
            Some(Advancement {
                target: "cup-lf-1",
                slot: Slot::Second,
            }),
        ),
        "cup-lr1-1" => (
            Some(Advancement {
                target: "cup-lr2-1",
                slot: Slot::First,
            }),
            None,
        ),
        "cup-lr1-2" => (
            Some(Advancement {
                target: "cup-lr2-2",
                slot: Slot::First,
            }),
            None,
        ),
        "cup-lr2-1" => (
            Some(Advancement {
                target: "cup-lr3-1",
                slot: Slot::First,
            }),
            None,
        ),
        "cup-lr2-2" => (
            Some(Advancement {
                target: "cup-lr3-1",
                slot: Slot::Second,
            }),
            None,
        ),
        "cup-lr3-1" => (
            Some(Advancement {
                target: "cup-lf-1",
                slot: Slot::First,
            }),
            None,
        ),
        "cup-lf-1" => (
            Some(Advancement {
                target: "cup-gf-1",
                slot: Slot::Second,
            }),
            None,
        ),
        _ => (None, None),
    }
}

fn assign_slot(cup: &mut CupTournament, advancement: Option<Advancement>, team_id: Option<String>) {
    let (Some(advancement), Some(team_id)) = (advancement, team_id) else {
        return;
    };
    let Some(target) = cup.matches.get_mut(advancement.target) else {
        return;
    };
    match advancement.slot {
        Slot::First => target.first_team_id = Some(team_id),
        Slot::Second => target.second_team_id = Some(team_id),
    }
}

/// Propagate every completed winner and loser through the fixed bracket and
/// refresh current round, status and champion.
fn propagate_cup(mut cup: CupTournament) -> CupTournament {
    if cup.format == "DOUBLE_ELIMINATION_CUP" {
        let source_ids = [
            "cup-p-1",
            "cup-p-2",
            "cup-p-3",
            "cup-qf-1",
            "cup-qf-2",
            "cup-qf-3",
            "cup-qf-4",
            "cup-sf-1",
            "cup-sf-2",
            "cup-wf-1",
            "cup-lr1-1",
            "cup-lr1-2",
            "cup-lr2-1",
            "cup-lr2-2",
            "cup-lr3-1",
            "cup-lf-1",
        ];
        for source_id in source_ids {
            let Some(source) = cup.matches.get(source_id).cloned() else {
                continue;
            };
            let loser_team_id = match (
                source.winner_team_id.clone(),
                source.first_team_id.clone(),
                source.second_team_id.clone(),
            ) {
                (Some(winner), Some(first), Some(second)) => {
                    Some(if winner == first { second } else { first })
                }
                _ => None,
            };
            let (winner_adv, loser_adv) = double_advancement(source_id);
            assign_slot(&mut cup, winner_adv, source.winner_team_id);
            assign_slot(&mut cup, loser_adv, loser_team_id);
        }

        let winners_final = cup.matches.get("cup-wf-1").cloned();
        let grand_final = cup.matches.get("cup-gf-1").cloned();
        if let (Some(winners_final), Some(grand_final)) = (winners_final, grand_final)
            && winners_final.winner_team_id.is_some()
            && grand_final.status == CupMatchStatus::Completed
            && grand_final.winner_team_id.is_some()
        {
            if grand_final.winner_team_id == winners_final.winner_team_id {
                if let Some(reset) = cup.matches.get_mut("cup-reset-1")
                    && reset.status != CupMatchStatus::Completed
                {
                    reset.status = CupMatchStatus::NotRequired;
                }
            } else if let Some(reset) = cup.matches.get_mut("cup-reset-1")
                && reset.status != CupMatchStatus::Completed
            {
                reset.status = CupMatchStatus::Scheduled;
                reset.first_team_id = winners_final.winner_team_id.clone();
                reset.second_team_id = grand_final.winner_team_id.clone();
            }
        }

        let reset = cup.matches.get("cup-reset-1");
        let grand_final = cup.matches.get("cup-gf-1");
        let winners_final = cup.matches.get("cup-wf-1");
        cup.champion_team_id = if reset.is_some_and(|m| m.status == CupMatchStatus::Completed) {
            reset.and_then(|m| m.winner_team_id.clone())
        } else if grand_final.is_some_and(|m| {
            m.status == CupMatchStatus::Completed
                && m.winner_team_id.is_some()
                && m.winner_team_id == winners_final.and_then(|wf| wf.winner_team_id.clone())
        }) {
            grand_final.and_then(|m| m.winner_team_id.clone())
        } else {
            None
        };
    } else {
        let ids = [
            "cup-p-1", "cup-p-2", "cup-p-3", "cup-qf-1", "cup-qf-2", "cup-qf-3", "cup-qf-4",
            "cup-sf-1", "cup-sf-2",
        ];
        for source_id in ids {
            let winner = cup
                .matches
                .get(source_id)
                .and_then(|m| m.winner_team_id.clone());
            assign_slot(&mut cup, single_advancement(source_id), winner);
        }
        cup.champion_team_id = cup
            .matches
            .get("cup-f-1")
            .and_then(|m| m.winner_team_id.clone());
    }

    let any_completed = cup
        .matches
        .values()
        .any(|match_entry| match_entry.status == CupMatchStatus::Completed);
    let sequence = cup_round_sequence(&cup);
    cup.current_round = sequence
        .iter()
        .copied()
        .find(|round| {
            cup.rounds.get(round).is_some_and(|ids| {
                ids.iter().any(|id| {
                    cup.matches.get(id).is_some_and(|match_entry| {
                        match_entry.status != CupMatchStatus::Completed
                            && match_entry.status != CupMatchStatus::NotRequired
                    })
                })
            })
        })
        .unwrap_or_else(|| *sequence.last().unwrap_or(&CupRound::Final));
    cup.status = if cup.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if any_completed {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    cup
}

pub fn cup_match_ready(match_entry: &CupMatch) -> bool {
    match_entry.status == CupMatchStatus::Scheduled
        && match_entry.first_team_id.is_some()
        && match_entry.second_team_id.is_some()
}

pub fn simulate_cup_match(
    cup: CupTournament,
    match_id: &str,
    variance: Option<f64>,
) -> Result<CupTournament> {
    let variance = variance.unwrap_or(DEFAULT_MATCH_VARIANCE);
    let Some(source) = cup.matches.get(match_id).cloned() else {
        return Err(anyhow!("Unknown cup match {match_id}"));
    };
    if source.status != CupMatchStatus::Scheduled
        || source.first_team_id.is_none()
        || source.second_team_id.is_none()
    {
        return Ok(cup);
    }
    let first_id = source.first_team_id.clone().unwrap_or_default();
    let second_id = source.second_team_id.clone().unwrap_or_default();
    let first = cup
        .teams
        .iter()
        .find(|team| team.id == first_id)
        .cloned()
        .ok_or_else(|| anyhow!("Cup match references an unknown team"))?;
    let second = cup
        .teams
        .iter()
        .find(|team| team.id == second_id)
        .cloned()
        .ok_or_else(|| anyhow!("Cup match references an unknown team"))?;
    let score = simulate_match(
        &first,
        &second,
        &format!("{}:{}", cup.seed, match_id),
        true,
        variance,
    );
    let mut next = cup;
    let winner = if score.winner_side == Some(WinnerSide::First) {
        first_id
    } else {
        second_id
    };
    if let Some(match_entry) = next.matches.get_mut(match_id) {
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
    Ok(propagate_cup(next))
}

pub fn simulate_cup_round(
    cup: CupTournament,
    round: CupRound,
    variance: Option<f64>,
) -> Result<CupTournament> {
    let ids = cup.rounds.get(&round).cloned().unwrap_or_default();
    let mut next = cup;
    for match_id in ids {
        next = simulate_cup_match(next, &match_id, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_cup(cup: CupTournament, variance: Option<f64>) -> Result<CupTournament> {
    let mut next = cup.clone();
    for round in cup_round_sequence(&cup) {
        next = simulate_cup_round(next, round, variance)?;
    }
    Ok(next)
}

pub fn cup_info(cup: &CupTournament) -> serde_json::Value {
    let matches: Vec<&CupMatch> = cup
        .matches
        .values()
        .filter(|match_entry| match_entry.status != CupMatchStatus::NotRequired)
        .collect();
    let completed = matches
        .iter()
        .filter(|match_entry| match_entry.status == CupMatchStatus::Completed)
        .count();
    let goals: u32 = matches
        .iter()
        .map(|match_entry| {
            u32::from(match_entry.first_score.unwrap_or(0))
                + u32::from(match_entry.second_score.unwrap_or(0))
        })
        .sum();
    json!({
        "matchesPlayed": completed,
        "matchesTotal": matches.len(),
        "currentRound": cup.current_round,
        "currentRoundLabel": cup_round_label(cup.current_round),
        "complete": cup.status == TournamentStatus::Completed,
        "championTeamId": cup.champion_team_id,
        "goals": goals,
        "averageGoals": if completed == 0 { 0.0 } else { goals as f64 / completed as f64 },
    })
}

pub fn cup_round_labels() -> serde_json::Value {
    let labels = [
        CupRound::Preliminary,
        CupRound::QuarterFinals,
        CupRound::SemiFinals,
        CupRound::Final,
        CupRound::WinnersFinal,
        CupRound::LosersRound1,
        CupRound::LosersRound2,
        CupRound::LosersRound3,
        CupRound::LosersFinal,
        CupRound::GrandFinal,
        CupRound::BracketReset,
    ]
    .into_iter()
    .map(|round| (round, cup_round_label(round)))
    .collect::<BTreeMap<_, _>>();
    serde_json::to_value(labels).unwrap_or_else(|_| json!({}))
}

#[allow(dead_code)]
fn _keep_decision_type(_: DecisionType) {}
