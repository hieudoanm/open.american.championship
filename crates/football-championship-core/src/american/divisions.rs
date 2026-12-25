use crate::american::league::{
    create_league, league_info, league_standings, simulate_league_match, simulate_league_round,
    simulate_whole_league,
};
use crate::american::rankings::{AMERICAN_TEAM_COUNT, RANKING_SNAPSHOT_DATE, american_teams};
use crate::match_engine::{DEFAULT_MATCH_VARIANCE, WinnerSide, simulate_match};
use crate::random::{base36, hash_string};
use crate::types::{
    AmericanTeam, CompetitionFormat, DivisionId, DivisionLeague, DivisionPositionQualifier,
    DivisionalTournament, KnockoutStatus, LeagueKnockoutMatch, LeagueKnockoutStage, MatchTarget,
    TargetSlot, TournamentStatus,
};
use serde::Serialize;

pub const DIVISION_IDS: [DivisionId; 4] =
    [DivisionId::A, DivisionId::B, DivisionId::C, DivisionId::D];
pub const DIVISION_SIZES: [usize; 4] = [13, 13, 13, 12];
pub const AMERICAN_LEAGUE_MATCH_COUNT: usize = 300;
pub const AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT: usize = 26;

pub fn league_knockout_stage_label(stage: LeagueKnockoutStage) -> &'static str {
    match stage {
        LeagueKnockoutStage::PromotionPlayoff => "Promotion playoffs",
        LeagueKnockoutStage::ChampionshipPlayoff => "Championship playoffs",
        LeagueKnockoutStage::RelegationPlayoff => "Relegation playoffs",
        LeagueKnockoutStage::QuarterFinals => "Quarter-finals",
        LeagueKnockoutStage::SemiFinals => "Semi-finals",
        LeagueKnockoutStage::Final => "Final",
    }
}

fn ordered(teams: &[AmericanTeam]) -> Vec<AmericanTeam> {
    let mut teams = teams.to_vec();
    teams.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    teams
}

fn division_label(id: DivisionId) -> String {
    format!("Division {}", id.as_str())
}

fn division_size(id: DivisionId) -> usize {
    DIVISION_SIZES[DIVISION_IDS
        .iter()
        .position(|entry| *entry == id)
        .unwrap_or(0)]
}

fn qualifier(division_id: DivisionId, position: u32) -> DivisionPositionQualifier {
    DivisionPositionQualifier {
        division_id,
        position,
    }
}

fn create_match(
    id: impl Into<String>,
    stage: LeagueKnockoutStage,
    match_number: u32,
    label: impl Into<String>,
) -> LeagueKnockoutMatch {
    LeagueKnockoutMatch::new(id, stage, match_number, label)
}

fn winner_target(match_id: impl Into<String>, slot: TargetSlot) -> MatchTarget {
    MatchTarget {
        match_id: match_id.into(),
        slot,
    }
}

fn set_qualifier(
    match_: &mut LeagueKnockoutMatch,
    first: bool,
    division_id: DivisionId,
    position: u32,
) {
    let source = format!("{} #{}", division_label(division_id), position);
    if first {
        match_.first_qualifier = Some(qualifier(division_id, position));
        match_.first_source = Some(source);
    } else {
        match_.second_qualifier = Some(qualifier(division_id, position));
        match_.second_source = Some(source);
    }
}

fn relegation_pairings(division_size: usize) -> [(u32, u32); 2] {
    let size = division_size as u32;
    [(size - 5, size - 2), (size - 4, size - 3)]
}

fn build_knockout_matches() -> Vec<LeagueKnockoutMatch> {
    let mut matches = Vec::new();

    for division_id in [DivisionId::B, DivisionId::C, DivisionId::D] {
        let label = division_label(division_id);
        let playoff_pairings = [
            (1u32, 3u32, 6u32, TargetSlot::First),
            (2, 4, 5, TargetSlot::Second),
        ];
        for (match_number, first_position, second_position, slot) in playoff_pairings {
            let mut match_ = create_match(
                format!("{}-po-{}", division_id.lower(), match_number),
                LeagueKnockoutStage::PromotionPlayoff,
                matches.len() as u32 + 1,
                format!("{label} playoff {match_number}"),
            );
            match_.division_id = Some(division_id);
            set_qualifier(&mut match_, true, division_id, first_position);
            set_qualifier(&mut match_, false, division_id, second_position);
            match_.winner_target =
                Some(winner_target(format!("{}-po-3", division_id.lower()), slot));
            matches.push(match_);
        }
        let mut final_ = create_match(
            format!("{}-po-3", division_id.lower()),
            LeagueKnockoutStage::PromotionPlayoff,
            matches.len() as u32 + 1,
            format!("{label} promotion final"),
        );
        final_.division_id = Some(division_id);
        final_.first_source = Some(format!("Winner {label} playoff 1"));
        final_.second_source = Some(format!("Winner {label} playoff 2"));
        matches.push(final_);
    }

    for division_id in DIVISION_IDS {
        let label = division_label(division_id);
        for (index, (first_position, second_position)) in
            relegation_pairings(division_size(division_id))
                .into_iter()
                .enumerate()
        {
            let mut match_ = create_match(
                format!("{}-rp-{}", division_id.lower(), index + 1),
                LeagueKnockoutStage::RelegationPlayoff,
                matches.len() as u32 + 1,
                format!("{label} relegation playoff {}", index + 1),
            );
            match_.division_id = Some(division_id);
            set_qualifier(&mut match_, true, division_id, first_position);
            set_qualifier(&mut match_, false, division_id, second_position);
            match_.loser_target = Some(winner_target(
                format!("{}-rp-3", division_id.lower()),
                if index == 0 {
                    TargetSlot::First
                } else {
                    TargetSlot::Second
                },
            ));
            matches.push(match_);
        }
        let mut final_ = create_match(
            format!("{}-rp-3", division_id.lower()),
            LeagueKnockoutStage::RelegationPlayoff,
            matches.len() as u32 + 1,
            format!("{label} relegation final"),
        );
        final_.division_id = Some(division_id);
        final_.first_source = Some(format!("Loser {label} relegation playoff 1"));
        final_.second_source = Some(format!("Loser {label} relegation playoff 2"));
        matches.push(final_);
    }

    let mut cp1 = create_match(
        "a-cp-1",
        LeagueKnockoutStage::ChampionshipPlayoff,
        matches.len() as u32 + 1,
        "A playoff 1",
    );
    cp1.division_id = Some(DivisionId::A);
    set_qualifier(&mut cp1, true, DivisionId::A, 3);
    set_qualifier(&mut cp1, false, DivisionId::A, 6);
    cp1.winner_target = Some(winner_target("a-sf-2", TargetSlot::Second));
    matches.push(cp1);

    let mut cp2 = create_match(
        "a-cp-2",
        LeagueKnockoutStage::ChampionshipPlayoff,
        matches.len() as u32 + 1,
        "A playoff 2",
    );
    cp2.division_id = Some(DivisionId::A);
    set_qualifier(&mut cp2, true, DivisionId::A, 4);
    set_qualifier(&mut cp2, false, DivisionId::A, 5);
    cp2.winner_target = Some(winner_target("a-sf-1", TargetSlot::Second));
    matches.push(cp2);

    let mut sf1 = create_match(
        "a-sf-1",
        LeagueKnockoutStage::SemiFinals,
        matches.len() as u32 + 1,
        "Semi-final 1",
    );
    sf1.division_id = Some(DivisionId::A);
    set_qualifier(&mut sf1, true, DivisionId::A, 1);
    sf1.second_source = Some("Winner A playoff 2".to_string());
    sf1.winner_target = Some(winner_target("a-f-1", TargetSlot::First));
    matches.push(sf1);

    let mut sf2 = create_match(
        "a-sf-2",
        LeagueKnockoutStage::SemiFinals,
        matches.len() as u32 + 1,
        "Semi-final 2",
    );
    sf2.division_id = Some(DivisionId::A);
    set_qualifier(&mut sf2, true, DivisionId::A, 2);
    sf2.second_source = Some("Winner A playoff 1".to_string());
    sf2.winner_target = Some(winner_target("a-f-1", TargetSlot::Second));
    matches.push(sf2);

    let mut final_ = create_match(
        "a-f-1",
        LeagueKnockoutStage::Final,
        matches.len() as u32 + 1,
        "Final",
    );
    final_.division_id = Some(DivisionId::A);
    final_.first_source = Some("Winner semi-final 1".to_string());
    final_.second_source = Some("Winner semi-final 2".to_string());
    matches.push(final_);

    matches
}

fn league_complete(division: &DivisionLeague) -> bool {
    league_info(&division.league).complete
}

fn loser_of(match_: &LeagueKnockoutMatch) -> Option<String> {
    if match_.status != KnockoutStatus::Completed {
        return None;
    }
    let winner = match_.winner_team_id.as_ref()?;
    if Some(winner) == match_.first_team_id.as_ref() {
        match_.second_team_id.clone()
    } else {
        match_.first_team_id.clone()
    }
}

fn apply_match_target(matches: &mut [LeagueKnockoutMatch], target: &MatchTarget, team_id: String) {
    if let Some(target_match) = matches
        .iter_mut()
        .find(|match_| match_.id == target.match_id)
    {
        match target.slot {
            TargetSlot::First => {
                target_match.first_team_id.get_or_insert(team_id);
            }
            TargetSlot::Second => {
                target_match.second_team_id.get_or_insert(team_id);
            }
        }
    }
}

fn propagate_divisional(mut tournament: DivisionalTournament) -> DivisionalTournament {
    // Resolve division-position qualifiers once their divisional league is complete.
    let qualifier_assignments = tournament
        .matches
        .iter()
        .enumerate()
        .flat_map(|(index, match_)| {
            [
                (true, match_.first_qualifier, match_.first_team_id.is_none()),
                (
                    false,
                    match_.second_qualifier,
                    match_.second_team_id.is_none(),
                ),
            ]
            .into_iter()
            .filter_map(move |(first, qualifier, empty)| {
                if empty {
                    qualifier.map(|qualifier| (index, first, qualifier))
                } else {
                    None
                }
            })
        })
        .filter_map(|(index, first, qualifier)| {
            tournament
                .divisions
                .iter()
                .find(|division| division.id == qualifier.division_id)
                .filter(|division| league_complete(division))
                .and_then(|division| {
                    league_standings(&division.league)
                        .get(qualifier.position as usize - 1)
                        .map(|row| (index, first, row.team_id.clone()))
                })
        })
        .collect::<Vec<_>>();
    for (index, first, team_id) in qualifier_assignments {
        let match_ = &mut tournament.matches[index];
        if first {
            match_.first_team_id = Some(team_id);
        } else {
            match_.second_team_id = Some(team_id);
        }
    }

    // Advance explicit winner/loser targets, without overwriting an existing slot.
    let completed = tournament.matches.clone();
    for source in completed
        .iter()
        .filter(|match_| match_.status == KnockoutStatus::Completed)
    {
        if let (Some(target), Some(team_id)) =
            (source.winner_target.clone(), source.winner_team_id.clone())
        {
            apply_match_target(&mut tournament.matches, &target, team_id);
        }
        if let (Some(target), Some(team_id)) = (source.loser_target.clone(), loser_of(source)) {
            apply_match_target(&mut tournament.matches, &target, team_id);
        }
    }

    tournament.champion_team_id = tournament
        .matches
        .iter()
        .find(|match_| match_.id == "a-f-1")
        .and_then(|match_| match_.winner_team_id.clone());
    let league_started = tournament.divisions.iter().any(|division| {
        division.league.rounds.iter().any(|round| {
            round
                .matches
                .iter()
                .any(|match_| match_.first_goals.is_some())
        })
    });
    tournament.status = if tournament.champion_team_id.is_some() {
        TournamentStatus::Completed
    } else if league_started
        || tournament
            .matches
            .iter()
            .any(|match_| match_.status == KnockoutStatus::Completed)
    {
        TournamentStatus::InProgress
    } else {
        TournamentStatus::Scheduled
    };
    tournament
}

pub fn create_american_divisional_league(
    seed: &str,
    teams: &[AmericanTeam],
) -> Result<DivisionalTournament, String> {
    if teams.len() != AMERICAN_TEAM_COUNT {
        return Err(format!(
            "Expected {AMERICAN_TEAM_COUNT} American teams, received {}",
            teams.len()
        ));
    }
    let list = ordered(teams);
    let mut divisions = Vec::new();
    let mut cursor = 0usize;
    for division_id in DIVISION_IDS {
        let size = division_size(division_id);
        let division_teams = &list[cursor..cursor + size];
        cursor += size;
        divisions.push(DivisionLeague {
            id: division_id,
            label: division_label(division_id),
            league: create_league(
                division_teams,
                &format!("{seed}:division-{}", division_id.lower()),
                Some(&format!(
                    "Football Championship League — {}",
                    division_label(division_id)
                )),
            ),
        });
    }

    Ok(propagate_divisional(DivisionalTournament {
        format: CompetitionFormat::FourDivisionLeague,
        id: format!(
            "football-four-division-league-{}",
            base36(hash_string(seed))
        ),
        name: "Football Championship League — Four Divisions".to_string(),
        seed: seed.to_string(),
        ranking_snapshot_date: RANKING_SNAPSHOT_DATE.to_string(),
        teams: list,
        divisions,
        matches: build_knockout_matches(),
        status: TournamentStatus::Scheduled,
        champion_team_id: None,
    }))
}

pub fn create_default_american_divisional_league(
    seed: &str,
) -> Result<DivisionalTournament, String> {
    create_american_divisional_league(seed, american_teams())
}

pub fn simulate_divisional_league_match(
    tournament: &DivisionalTournament,
    division_id: DivisionId,
    match_id: &str,
    variance: f64,
) -> Result<DivisionalTournament, String> {
    let Some(index) = tournament
        .divisions
        .iter()
        .position(|division| division.id == division_id)
    else {
        return Err(format!("Unknown division {}", division_id.as_str()));
    };
    let next_league =
        simulate_league_match(&tournament.divisions[index].league, match_id, variance)?;
    if next_league == tournament.divisions[index].league {
        return Ok(tournament.clone());
    }
    let mut next = tournament.clone();
    next.divisions[index].league = next_league;
    Ok(propagate_divisional(next))
}

pub fn simulate_divisional_league_round(
    tournament: &DivisionalTournament,
    round_number: u32,
    variance: f64,
) -> Result<DivisionalTournament, String> {
    let mut next = tournament.clone();
    for division in next.divisions.iter_mut() {
        if division
            .league
            .rounds
            .iter()
            .any(|round| round.number == round_number)
        {
            division.league = simulate_league_round(&division.league, round_number, variance)?;
        }
    }
    Ok(propagate_divisional(next))
}

pub fn simulate_whole_divisional_league(
    tournament: &DivisionalTournament,
    variance: f64,
) -> Result<DivisionalTournament, String> {
    let mut next = tournament.clone();
    for division in next.divisions.iter_mut() {
        division.league = simulate_whole_league(&division.league, variance)?;
    }
    Ok(propagate_divisional(next))
}

pub fn simulate_divisional_knockout_match(
    tournament: &DivisionalTournament,
    match_id: &str,
    variance: f64,
) -> Result<DivisionalTournament, String> {
    let Some(source) = tournament
        .matches
        .iter()
        .find(|match_| match_.id == match_id)
        .cloned()
    else {
        return Err(format!("Unknown knockout match {match_id}"));
    };
    if source.status != KnockoutStatus::Scheduled {
        return Ok(tournament.clone());
    }
    let (Some(first_team_id), Some(second_team_id)) =
        (source.first_team_id.clone(), source.second_team_id.clone())
    else {
        return Ok(tournament.clone());
    };
    let first = tournament
        .teams
        .iter()
        .find(|team| team.id == first_team_id)
        .ok_or_else(|| "Knockout match references an unknown team".to_string())?;
    let second = tournament
        .teams
        .iter()
        .find(|team| team.id == second_team_id)
        .ok_or_else(|| "Knockout match references an unknown team".to_string())?;
    let score = simulate_match(first, second, match_id, &tournament.seed, variance, true);
    let mut next = tournament.clone();
    let Some(match_) = next.matches.iter_mut().find(|entry| entry.id == match_id) else {
        return Ok(tournament.clone());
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
        None => unreachable!("decisive knockout matches always have a winner"),
    });
    Ok(propagate_divisional(next))
}

pub fn simulate_entire_divisional_knockout(
    tournament: &DivisionalTournament,
    variance: f64,
) -> Result<DivisionalTournament, String> {
    let mut next = tournament.clone();
    for _ in 0..32 {
        let Some(ready) = next
            .matches
            .iter()
            .find(|match_| {
                match_.status == KnockoutStatus::Scheduled
                    && match_.first_team_id.is_some()
                    && match_.second_team_id.is_some()
            })
            .map(|match_| match_.id.clone())
        else {
            break;
        };
        next = simulate_divisional_knockout_match(&next, &ready, variance)?;
    }
    Ok(next)
}

pub fn simulate_whole_american_divisional_league(
    tournament: &DivisionalTournament,
    variance: f64,
) -> Result<DivisionalTournament, String> {
    simulate_entire_divisional_knockout(
        &simulate_whole_divisional_league(tournament, variance)?,
        variance,
    )
}

pub fn simulate_whole_default_american_divisional_league(
    seed: &str,
) -> Result<DivisionalTournament, String> {
    simulate_whole_american_divisional_league(
        &create_default_american_divisional_league(seed)?,
        DEFAULT_MATCH_VARIANCE,
    )
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalLeagueInfo {
    pub league_matches_played: usize,
    pub league_matches_total: usize,
    pub knockout_matches_played: usize,
    pub knockout_matches_total: usize,
    pub matches_played: usize,
    pub matches_total: usize,
    pub league_complete: bool,
    pub complete: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub champion_team_id: Option<String>,
}

pub fn divisional_league_info(tournament: &DivisionalTournament) -> DivisionalLeagueInfo {
    let league_played = tournament
        .divisions
        .iter()
        .map(|division| league_info(&division.league).played_count)
        .sum();
    let league_total = tournament
        .divisions
        .iter()
        .map(|division| league_info(&division.league).match_count)
        .sum();
    let knockout_played = tournament
        .matches
        .iter()
        .filter(|match_| match_.status == KnockoutStatus::Completed)
        .count();
    let knockout_total = tournament.matches.len();
    DivisionalLeagueInfo {
        league_matches_played: league_played,
        league_matches_total: league_total,
        knockout_matches_played: knockout_played,
        knockout_matches_total: knockout_total,
        matches_played: league_played + knockout_played,
        matches_total: league_total + knockout_total,
        league_complete: league_played == league_total,
        complete: tournament.status == TournamentStatus::Completed,
        champion_team_id: tournament.champion_team_id.clone(),
    }
}

#[derive(Clone, Debug, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DivisionalMovement {
    pub automatic_promotion_team_ids: Vec<String>,
    pub playoff_team_ids: Vec<String>,
    pub relegated_team_ids: Vec<String>,
    pub relegation_playoff_team_ids: Vec<String>,
    pub championship_auto_team_ids: Vec<String>,
}

pub fn divisional_movement(
    tournament: &DivisionalTournament,
    division_id: DivisionId,
) -> Result<DivisionalMovement, String> {
    let Some(division) = tournament
        .divisions
        .iter()
        .find(|division| division.id == division_id)
    else {
        return Err(format!("Unknown division {}", division_id.as_str()));
    };
    let rows = league_standings(&division.league);
    let ids_at = |start: usize, end: usize| -> Vec<String> {
        rows.get(start.saturating_sub(1)..end.min(rows.len()))
            .unwrap_or(&[])
            .iter()
            .map(|row| row.team_id.clone())
            .collect()
    };
    let relegation_final = tournament
        .matches
        .iter()
        .find(|match_| match_.id == format!("{}-rp-3", division_id.lower()));
    let relegation_final_loser = relegation_final.and_then(loser_of);
    let mut relegated = ids_at(rows.len().saturating_sub(1), rows.len());
    if let Some(team_id) = relegation_final_loser {
        relegated.push(team_id);
    }
    Ok(DivisionalMovement {
        automatic_promotion_team_ids: if division_id == DivisionId::A {
            Vec::new()
        } else {
            ids_at(1, 2)
        },
        playoff_team_ids: ids_at(3, 6),
        relegated_team_ids: relegated,
        relegation_playoff_team_ids: ids_at(
            rows.len().saturating_sub(5),
            rows.len().saturating_sub(2),
        ),
        championship_auto_team_ids: if division_id == DivisionId::A {
            ids_at(1, 2)
        } else {
            Vec::new()
        },
    })
}
