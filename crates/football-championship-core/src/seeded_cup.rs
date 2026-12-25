use crate::match_engine::{WinnerSide, simulate_match};
use crate::random::{base36, hash_string};
use crate::types::{
    AmericanTeam, CompetitionFormat, CupMatch, CupRound, CupTournament, KnockoutStatus,
    TournamentStatus,
};
use serde::Serialize;
use std::collections::BTreeMap;

pub const SEEDED_CUP_ROUND_SEQUENCE: [CupRound; 6] = [
    CupRound::Qualifying,
    CupRound::RoundOf32,
    CupRound::RoundOf16,
    CupRound::QuarterFinals,
    CupRound::SemiFinals,
    CupRound::Final,
];

pub fn seeded_cup_round_label(round: CupRound) -> &'static str {
    match round {
        CupRound::Qualifying => "Qualifying round",
        CupRound::RoundOf32 => "Round of 32",
        CupRound::RoundOf16 => "Round of 16",
        CupRound::QuarterFinals => "Quarter-finals",
        CupRound::SemiFinals => "Semi-finals",
        CupRound::Final => "Final",
    }
}

#[derive(Clone, Copy)]
pub(crate) struct SeededCupFormat {
    pub team_count: usize,
    pub auto_seeds: usize,
    pub qualifying_matches: usize,
    pub prefix: &'static str,
}

impl SeededCupFormat {
    fn validate(self) -> Result<(), String> {
        if self.auto_seeds + self.qualifying_matches != 32 {
            return Err(format!(
                "Seeded cup format must produce exactly 32 round-of-32 teams, received {}",
                self.auto_seeds + self.qualifying_matches
            ));
        }
        if self.team_count != self.auto_seeds + self.qualifying_matches * 2 {
            return Err(format!(
                "Seeded cup team count {} does not match {} auto seeds plus {} qualifying teams",
                self.team_count,
                self.auto_seeds,
                self.qualifying_matches * 2
            ));
        }
        Ok(())
    }

    fn qualifying_winner_seed(self, match_number: u32) -> usize {
        self.auto_seeds + match_number as usize
    }

    fn final_match_id(self) -> String {
        format!("{}-f-1", self.prefix)
    }
}

pub(crate) struct SeededCupConfig {
    pub cup_format: SeededCupFormat,
    pub competition_format: CompetitionFormat,
    pub tournament_name: &'static str,
    pub ranking_snapshot_date: &'static str,
    pub team_description: &'static str,
}

const R32_SEED_ORDER: [usize; 32] = [
    1, 32, 16, 17, 8, 25, 9, 24, 4, 29, 13, 20, 5, 28, 12, 21, 3, 30, 14, 19, 7, 26, 10, 23, 6, 27,
    11, 22, 2, 31, 15, 18,
];

fn ordered(teams: &[AmericanTeam]) -> Vec<AmericanTeam> {
    let mut teams = teams.to_vec();
    teams.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    teams
}

fn empty_rounds() -> BTreeMap<CupRound, Vec<String>> {
    SEEDED_CUP_ROUND_SEQUENCE
        .into_iter()
        .map(|round| (round, Vec::new()))
        .collect()
}

fn r32_slot_for_seed(seed: usize) -> Result<(usize, TargetSlot), String> {
    let Some(position) = R32_SEED_ORDER.iter().position(|entry| *entry == seed) else {
        return Err(format!("Seed {seed} is not in the round of 32"));
    };
    Ok((
        position / 2 + 1,
        if position % 2 == 0 {
            TargetSlot::First
        } else {
            TargetSlot::Second
        },
    ))
}

#[derive(Clone, Copy)]
enum TargetSlot {
    First,
    Second,
}

struct Advancement {
    target: String,
    slot: TargetSlot,
}

fn prefix_for_round(round: CupRound, format: SeededCupFormat) -> String {
    let suffix = match round {
        CupRound::RoundOf32 => "r32",
        CupRound::RoundOf16 => "r16",
        CupRound::QuarterFinals => "qf",
        CupRound::SemiFinals => "sf",
        CupRound::Final => "f",
        CupRound::Qualifying => "q",
    };
    format!("{}-{suffix}", format.prefix)
}

fn advancement_for(match_: &CupMatch, format: SeededCupFormat) -> Option<Advancement> {
    let index = SEEDED_CUP_ROUND_SEQUENCE
        .iter()
        .position(|round| *round == match_.round)?;
    let next_round = SEEDED_CUP_ROUND_SEQUENCE.get(index + 1).copied();
    if next_round.is_none() || match_.round == CupRound::Final {
        return None;
    }
    if match_.round == CupRound::Qualifying {
        let (match_number, slot) =
            r32_slot_for_seed(format.qualifying_winner_seed(match_.match_number)).ok()?;
        return Some(Advancement {
            target: format!(
                "{}-{}",
                prefix_for_round(CupRound::RoundOf32, format),
                match_number
            ),
            slot,
        });
    }
    let next_round = next_round?;
    let target_number = match_.match_number.div_ceil(2);
    Some(Advancement {
        target: format!("{}-{target_number}", prefix_for_round(next_round, format)),
        slot: if match_.match_number % 2 == 1 {
            TargetSlot::First
        } else {
            TargetSlot::Second
        },
    })
}

fn assign_slot(cup: &mut CupTournament, advancement: Option<Advancement>, team_id: Option<&str>) {
    let (Some(advancement), Some(team_id)) = (advancement, team_id) else {
        return;
    };
    let Some(target) = cup
        .matches
        .iter_mut()
        .find(|match_| match_.id == advancement.target)
    else {
        return;
    };
    match advancement.slot {
        TargetSlot::First => target.first_team_id = Some(team_id.to_string()),
        TargetSlot::Second => target.second_team_id = Some(team_id.to_string()),
    }
}

fn propagate_cup(mut cup: CupTournament, format: SeededCupFormat) -> CupTournament {
    let completed = cup
        .matches
        .iter()
        .filter(|match_| match_.status == KnockoutStatus::Completed)
        .filter_map(|match_| {
            match_
                .winner_team_id
                .clone()
                .map(|winner| (match_.clone(), winner))
        })
        .collect::<Vec<_>>();
    for (match_, winner) in completed {
        assign_slot(&mut cup, advancement_for(&match_, format), Some(&winner));
    }
    let final_match_id = format.final_match_id();
    cup.champion_team_id = cup
        .matches
        .iter()
        .find(|match_| match_.id == final_match_id)
        .and_then(|match_| match_.winner_team_id.clone());
    cup.current_round = SEEDED_CUP_ROUND_SEQUENCE
        .iter()
        .copied()
        .find(|round| {
            cup.rounds.get(round).is_some_and(|ids| {
                ids.iter().any(|id| {
                    cup.matches
                        .iter()
                        .find(|match_| match_.id == *id)
                        .is_none_or(|match_| match_.status != KnockoutStatus::Completed)
                })
            })
        })
        .unwrap_or(CupRound::Final);
    cup.status = if cup.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if cup
        .matches
        .iter()
        .any(|match_| match_.status == KnockoutStatus::Completed)
    {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    cup
}

pub(crate) fn create_seeded_cup(
    seed: &str,
    teams: &[AmericanTeam],
    config: &SeededCupConfig,
) -> Result<CupTournament, String> {
    let format = config.cup_format;
    format.validate()?;
    if teams.len() != format.team_count {
        return Err(format!(
            "Expected {} {}, received {}",
            format.team_count,
            config.team_description,
            teams.len()
        ));
    }
    let list = ordered(teams);
    let mut matches = Vec::new();
    let mut rounds = empty_rounds();
    let mut add = |match_: CupMatch| {
        rounds
            .get_mut(&match_.round)
            .expect("all cup rounds are initialized")
            .push(match_.id.clone());
        matches.push(match_);
    };

    for k in 1..=format.qualifying_matches {
        let first_index = format.auto_seeds + k - 1;
        let second_index = format.team_count - k;
        let mut match_ = CupMatch::new(
            format!("{}-q-{k}", format.prefix),
            CupRound::Qualifying,
            k as u32,
            format!("{} {k}", seeded_cup_round_label(CupRound::Qualifying)),
        );
        match_.first_team_id = Some(list[first_index].id.clone());
        match_.second_team_id = Some(list[second_index].id.clone());
        match_.first_source = Some(format!("Seed {}", first_index + 1));
        match_.second_source = Some(format!("Seed {}", second_index + 1));
        add(match_);
    }

    for index in 0..16usize {
        let first_seed = R32_SEED_ORDER[index * 2];
        let second_seed = R32_SEED_ORDER[index * 2 + 1];
        let first_is_qualifier = first_seed > format.auto_seeds;
        let second_is_qualifier = second_seed > format.auto_seeds;
        let mut match_ = CupMatch::new(
            format!("{}-r32-{}", format.prefix, index + 1),
            CupRound::RoundOf32,
            index as u32 + 1,
            format!(
                "{} {}",
                seeded_cup_round_label(CupRound::RoundOf32),
                index + 1
            ),
        );
        if !first_is_qualifier {
            match_.first_team_id = Some(list[first_seed - 1].id.clone());
        }
        if !second_is_qualifier {
            match_.second_team_id = Some(list[second_seed - 1].id.clone());
        }
        match_.first_source = Some(if first_is_qualifier {
            format!("Winner qualifying {}", first_seed - format.auto_seeds)
        } else {
            format!("Seed {first_seed}")
        });
        match_.second_source = Some(if second_is_qualifier {
            format!("Winner qualifying {}", second_seed - format.auto_seeds)
        } else {
            format!("Seed {second_seed}")
        });
        add(match_);
    }

    let stage_specs = [
        (CupRound::RoundOf16, "r16", 8usize, CupRound::RoundOf32),
        (CupRound::QuarterFinals, "qf", 4, CupRound::RoundOf16),
        (CupRound::SemiFinals, "sf", 2, CupRound::QuarterFinals),
    ];
    for (round, suffix, count, feeder_round) in stage_specs {
        for index in 0..count {
            let feeder_label = seeded_cup_round_label(feeder_round).to_lowercase();
            let mut match_ = CupMatch::new(
                format!("{}-{suffix}-{}", format.prefix, index + 1),
                round,
                index as u32 + 1,
                format!("{} {}", seeded_cup_round_label(round), index + 1),
            );
            match_.first_source = Some(format!("Winner {} {}", feeder_label, index * 2 + 1));
            match_.second_source = Some(format!("Winner {} {}", feeder_label, index * 2 + 2));
            add(match_);
        }
    }

    let mut final_match = CupMatch::new(
        format.final_match_id(),
        CupRound::Final,
        1,
        seeded_cup_round_label(CupRound::Final),
    );
    final_match.first_source = Some("Winner semi-final 1".to_string());
    final_match.second_source = Some("Winner semi-final 2".to_string());
    add(final_match);

    Ok(propagate_cup(
        CupTournament {
            format: config.competition_format.clone(),
            id: format!("football-cup-{}", base36(hash_string(seed))),
            name: config.tournament_name.to_string(),
            seed: seed.to_string(),
            ranking_snapshot_date: config.ranking_snapshot_date.to_string(),
            teams: list,
            matches,
            rounds,
            status: TournamentStatus::Scheduled,
            current_round: CupRound::Qualifying,
            champion_team_id: None,
        },
        format,
    ))
}

pub(crate) fn simulate_seeded_cup_match(
    cup: &CupTournament,
    match_id: &str,
    variance: f64,
    format: SeededCupFormat,
) -> Result<CupTournament, String> {
    let Some(source) = cup
        .matches
        .iter()
        .find(|match_| match_.id == match_id)
        .cloned()
    else {
        return Err(format!("Unknown cup match {match_id}"));
    };
    if source.status != KnockoutStatus::Scheduled {
        return Ok(cup.clone());
    }
    let (Some(first_team_id), Some(second_team_id)) =
        (source.first_team_id.clone(), source.second_team_id.clone())
    else {
        return Ok(cup.clone());
    };
    let first = cup
        .teams
        .iter()
        .find(|team| team.id == first_team_id)
        .ok_or_else(|| "Cup match references an unknown team".to_string())?;
    let second = cup
        .teams
        .iter()
        .find(|team| team.id == second_team_id)
        .ok_or_else(|| "Cup match references an unknown team".to_string())?;
    let score = simulate_match(first, second, match_id, &cup.seed, variance, true);
    let mut next = cup.clone();
    let Some(match_) = next.matches.iter_mut().find(|entry| entry.id == match_id) else {
        return Ok(cup.clone());
    };
    match_.status = KnockoutStatus::Completed;
    match_.first_score = Some(score.first_goals);
    match_.second_score = Some(score.second_goals);
    match_.extra_time_first_score = score.extra_time_first_goals;
    match_.extra_time_second_score = score.extra_time_second_goals;
    match_.penalty_first_score = score.penalty_first_goals;
    match_.penalty_second_score = score.penalty_second_goals;
    match_.expected_goals_first = Some(score.expected_goals_first);
    match_.expected_goals_second = Some(score.expected_goals_second);
    match_.decided_by = Some(score.decided_by);
    match_.winner_team_id = Some(match score.winner_side {
        Some(WinnerSide::First) => first_team_id,
        Some(WinnerSide::Second) => second_team_id,
        None => unreachable!("decisive cup matches always have a winner"),
    });
    Ok(propagate_cup(next, format))
}

pub(crate) fn simulate_seeded_cup_round(
    cup: &CupTournament,
    round: CupRound,
    variance: f64,
    format: SeededCupFormat,
) -> Result<CupTournament, String> {
    let mut next = cup.clone();
    let ids = cup.rounds.get(&round).cloned().unwrap_or_default();
    for match_id in ids {
        next = simulate_seeded_cup_match(&next, &match_id, variance, format)?;
    }
    Ok(next)
}

pub(crate) fn simulate_whole_seeded_cup(
    cup: &CupTournament,
    variance: f64,
    format: SeededCupFormat,
) -> Result<CupTournament, String> {
    let mut next = cup.clone();
    for round in SEEDED_CUP_ROUND_SEQUENCE {
        next = simulate_seeded_cup_round(&next, round, variance, format)?;
    }
    Ok(next)
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeededCupInfo {
    pub matches_played: usize,
    pub matches_total: usize,
    pub current_round: CupRound,
    pub current_round_label: &'static str,
    pub complete: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
    pub goals: u32,
    pub average_goals: f64,
}

pub(crate) fn seeded_cup_info(cup: &CupTournament) -> SeededCupInfo {
    let completed = cup
        .matches
        .iter()
        .filter(|match_| match_.status == KnockoutStatus::Completed)
        .count();
    let goals = cup
        .matches
        .iter()
        .map(|match_| match_.first_score.unwrap_or(0) + match_.second_score.unwrap_or(0))
        .sum::<u32>();
    SeededCupInfo {
        matches_played: completed,
        matches_total: cup.matches.len(),
        current_round: cup.current_round,
        current_round_label: seeded_cup_round_label(cup.current_round),
        complete: cup.status == TournamentStatus::Completed,
        champion_team_id: cup.champion_team_id.clone(),
        goals,
        average_goals: if completed > 0 {
            goals as f64 / completed as f64
        } else {
            0.0
        },
    }
}
