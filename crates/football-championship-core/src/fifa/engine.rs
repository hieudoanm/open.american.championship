use crate::fifa::random::{Rng, clamp, create_rng, hash_string, poisson};
use crate::fifa::types::*;
use indexmap::IndexMap;
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
use std::sync::OnceLock;

pub const ROUND_SEQUENCE: [Round; 8] = [
    Round::PRELIMINARY,
    Round::ROUND_128,
    Round::ROUND_64,
    Round::ROUND_32,
    Round::ROUND_16,
    Round::QUARTER_FINALS,
    Round::SEMI_FINALS,
    Round::FINAL,
];

pub fn round_label(round: Round) -> &'static str {
    match round {
        Round::PRELIMINARY => "Preliminary round",
        Round::ROUND_128 => "Round of 128",
        Round::ROUND_64 => "Round of 64",
        Round::ROUND_32 => "Round of 32",
        Round::ROUND_16 => "Round of 16",
        Round::QUARTER_FINALS => "Quarter-finals",
        Round::SEMI_FINALS => "Semi-finals",
        Round::FINAL => "Final",
    }
}

#[derive(Clone, Copy, Debug)]
pub struct RoundCalendar {
    pub month: u32,
    pub year_offset: u32,
    pub teams: u32,
    pub fixtures: u32,
}

pub fn round_calendar(round: Round) -> RoundCalendar {
    match round {
        Round::PRELIMINARY => RoundCalendar {
            month: 9,
            year_offset: 0,
            teams: 166,
            fixtures: 83,
        },
        Round::ROUND_128 => RoundCalendar {
            month: 10,
            year_offset: 0,
            teams: 128,
            fixtures: 64,
        },
        Round::ROUND_64 => RoundCalendar {
            month: 11,
            year_offset: 0,
            teams: 64,
            fixtures: 32,
        },
        Round::ROUND_32 => RoundCalendar {
            month: 12,
            year_offset: 0,
            teams: 32,
            fixtures: 16,
        },
        Round::ROUND_16 => RoundCalendar {
            month: 2,
            year_offset: 1,
            teams: 16,
            fixtures: 8,
        },
        Round::QUARTER_FINALS => RoundCalendar {
            month: 3,
            year_offset: 1,
            teams: 8,
            fixtures: 4,
        },
        Round::SEMI_FINALS => RoundCalendar {
            month: 4,
            year_offset: 1,
            teams: 4,
            fixtures: 2,
        },
        Round::FINAL => RoundCalendar {
            month: 5,
            year_offset: 1,
            teams: 2,
            fixtures: 1,
        },
    }
}

pub const CONFEDERATION_ORDER: [Confederation; 6] = [
    Confederation::UEFA,
    Confederation::CAF,
    Confederation::AFC,
    Confederation::CONCACAF,
    Confederation::CONMEBOL,
    Confederation::OFC,
];

pub fn default_settings() -> SimulationSettings {
    SimulationSettings {
        realism: Realism::BALANCED,
        upset_frequency: UpsetFrequency::NORMAL,
        home_advantage: HomeAdvantage::NORMAL,
        team_form: true,
        extra_time: true,
        penalties: true,
    }
}

pub fn default_configuration(competition_year: u32, random_seed: &str) -> TournamentConfiguration {
    TournamentConfiguration {
        edition: format!("{}/{}", competition_year, competition_year + 1),
        competition_year,
        random_seed: random_seed.to_string(),
        settings: default_settings(),
    }
}

pub fn match_id(tournament_id: &str, round: Round, match_number: u32) -> String {
    format!(
        "{}-{}-{:03}",
        tournament_id,
        round_name(round),
        match_number
    )
}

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
    out.iter().rev().map(|b| *b as char).collect()
}

fn round_name(round: Round) -> &'static str {
    match round {
        Round::PRELIMINARY => "PRELIMINARY",
        Round::ROUND_128 => "ROUND_128",
        Round::ROUND_64 => "ROUND_64",
        Round::ROUND_32 => "ROUND_32",
        Round::ROUND_16 => "ROUND_16",
        Round::QUARTER_FINALS => "QUARTER_FINALS",
        Round::SEMI_FINALS => "SEMI_FINALS",
        Round::FINAL => "FINAL",
    }
}

fn scheduled_date(competition_year: u32, round: Round, match_number: u32) -> (String, u32, u32) {
    let calendar = round_calendar(round);
    let year = competition_year + calendar.year_offset;
    let denom = calendar.fixtures.saturating_sub(1).max(1);
    let day = 1 + ((match_number - 1) * 26) / denom;
    (
        format!("{:04}-{:02}-{:02}T15:00:00.000Z", year, calendar.month, day),
        calendar.month,
        year,
    )
}

fn create_match(
    tournament_id: &str,
    competition_year: u32,
    round: Round,
    match_number: u32,
) -> Match {
    let (iso, month, year) = scheduled_date(competition_year, round, match_number);
    Match {
        id: match_id(tournament_id, round, match_number),
        tournament_id: tournament_id.to_string(),
        round,
        match_number,
        label: format!("{} {}", round_label(round), match_number),
        region: None,
        scheduled_date: iso,
        scheduled_month: month,
        scheduled_year: year,
        status: MatchStatus::SCHEDULED,
        first_entry_id: None,
        second_entry_id: None,
        home_entry_id: None,
        away_entry_id: None,
        neutral_venue: round == Round::FINAL,
        stadium: if round == Round::FINAL {
            "FIFA Open World Cup Neutral Final Stadium".to_string()
        } else {
            "Host association stadium".to_string()
        },
        home_score: None,
        away_score: None,
        extra_time_home_score: None,
        extra_time_away_score: None,
        penalty_home_score: None,
        penalty_away_score: None,
        winner_entry_id: None,
        decided_by: None,
        statistics: None,
        simulation: None,
    }
}

fn sort_by_rank(associations: &[Association]) -> Vec<Association> {
    let mut sorted = associations.to_vec();
    sorted.sort_by(|a, b| a.fifa_rank.total_cmp(&b.fifa_rank));
    sorted
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PreliminaryAllocation {
    pub matches: Vec<Match>,
    pub groups: Vec<PreliminaryGroup>,
}

fn preliminary_pair(
    tournament_id: &str,
    competition_year: u32,
    match_number: u32,
    higher: &Association,
    lower: &Association,
    region: &str,
) -> Match {
    let mut match_ = create_match(
        tournament_id,
        competition_year,
        Round::PRELIMINARY,
        match_number,
    );
    match_.first_entry_id = Some(higher.id.clone());
    match_.second_entry_id = Some(lower.id.clone());
    match_.home_entry_id = Some(lower.id.clone());
    match_.away_entry_id = Some(higher.id.clone());
    match_.region = Some(region.to_string());
    match_
}

fn preliminary_confederation(confederation: Confederation) -> PreliminaryConfederation {
    match confederation {
        Confederation::UEFA => PreliminaryConfederation::UEFA,
        Confederation::CAF => PreliminaryConfederation::CAF,
        Confederation::AFC => PreliminaryConfederation::AFC,
        Confederation::CONCACAF => PreliminaryConfederation::CONCACAF,
        Confederation::CONMEBOL => PreliminaryConfederation::CONMEBOL,
        Confederation::OFC => PreliminaryConfederation::OFC,
    }
}

pub fn allocate_preliminary(
    associations: &[Association],
    tournament_id: &str,
    competition_year: u32,
) -> Result<PreliminaryAllocation, String> {
    let entrants = sort_by_rank(associations)
        .into_iter()
        .filter(|association| association.fifa_rank >= 46.0)
        .collect::<Vec<_>>();
    if entrants.len() != 166 {
        return Err(format!(
            "Expected 166 preliminary entrants, received {}",
            entrants.len()
        ));
    }

    let mut matches = Vec::new();
    let mut groups = Vec::new();
    let mut leftovers: Vec<Association> = Vec::new();
    let mut match_number = 1u32;

    for confederation in CONFEDERATION_ORDER {
        let regional = entrants
            .iter()
            .filter(|association| association.confederation == confederation)
            .cloned()
            .collect::<Vec<_>>();
        let mut queue: std::collections::VecDeque<Association> = regional.into_iter().collect();
        let mut match_ids = Vec::new();
        while queue.len() >= 2 {
            let higher = queue.pop_front().unwrap();
            let lower = queue.pop_back().unwrap();
            let match_ = preliminary_pair(
                tournament_id,
                competition_year,
                match_number,
                &higher,
                &lower,
                confederation_name(confederation),
            );
            match_ids.push(match_.id.clone());
            matches.push(match_);
            match_number += 1;
        }
        if let Some(rest) = queue.pop_front() {
            leftovers.push(rest);
        }
        // entrantIds preserves the regional (rank-sorted) order.
        let entrant_ids = sort_by_rank(
            &entrants
                .iter()
                .filter(|association| association.confederation == confederation)
                .cloned()
                .collect::<Vec<_>>(),
        )
        .into_iter()
        .map(|association| association.id)
        .collect();
        groups.push(PreliminaryGroup {
            confederation: preliminary_confederation(confederation),
            entrant_ids,
            match_ids,
        });
    }

    let cross = sort_by_rank(&leftovers);
    let cross_entrants: Vec<String> = cross
        .iter()
        .map(|association| association.id.clone())
        .collect();
    let mut cross_queue: std::collections::VecDeque<Association> = cross.into_iter().collect();
    let mut cross_ids = Vec::new();
    while cross_queue.len() >= 2 {
        let higher = cross_queue.pop_front().unwrap();
        let lower = cross_queue.pop_back().unwrap();
        let match_ = preliminary_pair(
            tournament_id,
            competition_year,
            match_number,
            &higher,
            &lower,
            "Cross-confederation",
        );
        cross_ids.push(match_.id.clone());
        matches.push(match_);
        match_number += 1;
    }
    groups.push(PreliminaryGroup {
        confederation: PreliminaryConfederation::CROSS_CONFEDERATION,
        entrant_ids: cross_entrants,
        match_ids: cross_ids,
    });

    if matches.len() != 83 {
        return Err(format!(
            "Expected 83 preliminary matches, allocated {}",
            matches.len()
        ));
    }
    Ok(PreliminaryAllocation { matches, groups })
}

fn confederation_name(confederation: Confederation) -> &'static str {
    match confederation {
        Confederation::UEFA => "UEFA",
        Confederation::CAF => "CAF",
        Confederation::AFC => "AFC",
        Confederation::CONCACAF => "CONCACAF",
        Confederation::CONMEBOL => "CONMEBOL",
        Confederation::OFC => "OFC",
    }
}

pub fn seeded_positions(size: usize) -> Result<Vec<usize>, String> {
    if size < 2 || (size & (size - 1)) != 0 {
        return Err("Seeded bracket size must be a power of two".to_string());
    }
    let mut positions = vec![1usize, 2];
    while positions.len() < size {
        let complement = positions.len() * 2 + 1;
        let mut next = Vec::with_capacity(positions.len() * 2);
        for seed in &positions {
            next.push(*seed);
            next.push(complement - seed);
        }
        positions = next;
    }
    Ok(positions)
}

fn create_entries(
    associations: &[Association],
    tournament_id: &str,
) -> IndexMap<String, TournamentEntry> {
    associations
        .iter()
        .map(|association| {
            (
                association.id.clone(),
                TournamentEntry {
                    id: association.id.clone(),
                    tournament_id: tournament_id.to_string(),
                    association_id: association.id.clone(),
                    original_fifa_rank: association.fifa_rank,
                    main_bracket_seed: None,
                    entry_type: if association.fifa_rank <= 45.0 {
                        EntryType::DIRECT
                    } else {
                        EntryType::PRELIMINARY
                    },
                    status: EntryStatus::ACTIVE,
                    eliminated_in_round: None,
                },
            )
        })
        .collect()
}

fn empty_rounds() -> BTreeMap<Round, Vec<String>> {
    ROUND_SEQUENCE
        .iter()
        .map(|round| (*round, Vec::new()))
        .collect()
}

fn validate_associations(associations: &[Association]) -> Result<(), String> {
    if associations.len() != 211 {
        return Err(format!(
            "Expected exactly 211 associations, received {}",
            associations.len()
        ));
    }
    let ids: BTreeSet<&str> = associations.iter().map(|a| a.id.as_str()).collect();
    if ids.len() != associations.len() {
        return Err("Duplicate association identifiers".to_string());
    }
    let ranks: BTreeSet<u64> = associations.iter().map(|a| a.fifa_rank.to_bits()).collect();
    if ranks.len() != associations.len() {
        return Err("Duplicate FIFA rankings".to_string());
    }
    Ok(())
}

pub fn create_tournament(
    associations: &[Association],
    configuration: TournamentConfiguration,
) -> Result<Tournament, String> {
    validate_associations(associations)?;
    let tournament_id = format!(
        "owc-{}-{}",
        configuration.competition_year,
        to_base36(hash_string(&configuration.random_seed))
    );
    let entries = create_entries(associations, &tournament_id);
    let allocation =
        allocate_preliminary(associations, &tournament_id, configuration.competition_year)?;
    let mut rounds = empty_rounds();
    let mut matches = IndexMap::new();

    for match_ in allocation.matches {
        rounds
            .get_mut(&Round::PRELIMINARY)
            .unwrap()
            .push(match_.id.clone());
        matches.insert(match_.id.clone(), match_);
    }

    for round in ROUND_SEQUENCE.iter().skip(1) {
        let calendar = round_calendar(*round);
        for number in 1..=calendar.fixtures {
            let match_ = create_match(
                &tournament_id,
                configuration.competition_year,
                *round,
                number,
            );
            rounds.get_mut(round).unwrap().push(match_.id.clone());
            matches.insert(match_.id.clone(), match_);
        }
    }

    let core = TournamentCore {
        id: tournament_id,
        name: "FIFA Open World Cup Simulator".to_string(),
        edition: configuration.edition.clone(),
        competition_year: configuration.competition_year,
        ranking_snapshot_date: RANKING_SNAPSHOT_DATE.to_string(),
        random_seed: configuration.random_seed.clone(),
        configuration,
        status: TournamentStatus::SCHEDULED,
        current_round: Round::PRELIMINARY,
        entries,
        matches,
        rounds,
        preliminary_groups: allocation.groups,
        champion_entry_id: None,
    };
    Ok(Tournament {
        core,
        round_snapshots: BTreeMap::new(),
    })
}

pub const RANKING_SNAPSHOT_DATE: &str = "2026-11-18";
pub const RANKING_SOURCE: &str = "https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule?rankingScheduleId=FRS_Male_Football_20261118&language=en";

static ASSOCIATIONS: OnceLock<Vec<Association>> = OnceLock::new();

pub fn associations() -> &'static [Association] {
    ASSOCIATIONS.get_or_init(|| {
        serde_json::from_str(include_str!("../../data/fifa_teams.json"))
            .expect("embedded fifa_teams.json must be valid")
    })
}

pub fn ratings_for(association: &Association) -> TeamRatings {
    let rank_strength = 96.0 - ((association.fifa_rank - 1.0) / 210.0) * 38.0;
    let points_strength = 58.0 + ((association.total_points - 700.0) / 1320.0) * 38.0;
    let overall = clamp(rank_strength * 0.45 + points_strength * 0.55, 52.0, 97.0);
    let variance = (hash_string(&association.id) % 9) as f64 - 4.0;
    TeamRatings {
        overall,
        attack: clamp(overall + variance * 0.7, 48.0, 99.0),
        defense: clamp(overall - variance * 0.45, 48.0, 99.0),
        goalkeeper: clamp(
            overall + ((hash_string(&format!("{}-gk", association.id)) % 7) as f64 - 3.0),
            48.0,
            99.0,
        ),
    }
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MatchResult {
    pub home_score: u32,
    pub away_score: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_home_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub extra_time_away_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_home_score: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub penalty_away_score: Option<u32>,
    pub winner_side: WinnerSide,
    pub decided_by: DecisionType,
    pub statistics: MatchStatistics,
    pub simulation: SimulationDetails,
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
pub enum WinnerSide {
    HOME,
    AWAY,
}

fn simulate_penalties(home_goalkeeper: f64, away_goalkeeper: f64, rng: &mut Rng) -> (u32, u32) {
    let home_chance = clamp(
        0.73 + (away_goalkeeper - home_goalkeeper) / 400.0,
        0.66,
        0.8,
    );
    let away_chance = clamp(
        0.73 + (home_goalkeeper - away_goalkeeper) / 400.0,
        0.66,
        0.8,
    );
    let mut home = 0u32;
    let mut away = 0u32;
    for kick in 0..5 {
        if rng.next_f64() < home_chance {
            home += 1;
        }
        if rng.next_f64() < away_chance {
            away += 1;
        }
        let remaining = 4 - kick;
        if home > away + remaining + 1 || away > home + remaining + 1 {
            break;
        }
    }
    while home == away {
        if rng.next_f64() < home_chance {
            home += 1;
        }
        if rng.next_f64() < away_chance {
            away += 1;
        }
    }
    (home, away)
}

pub fn simulate_football_match(
    home: &Association,
    away: &Association,
    settings: &SimulationSettings,
    seed: &str,
    neutral_venue: bool,
) -> MatchResult {
    let mut rng = create_rng(seed);
    let home_ratings = ratings_for(home);
    let away_ratings = ratings_for(away);
    let upset_divisor = match settings.upset_frequency {
        UpsetFrequency::HIGH => 38.0,
        UpsetFrequency::LOW => 17.0,
        UpsetFrequency::NORMAL => 25.0,
    };
    let base_goals = match settings.realism {
        Realism::SIMPLE => 1.42,
        Realism::ADVANCED => 1.27,
        Realism::BALANCED => 1.34,
    };
    let home_boost = if neutral_venue {
        0.0
    } else {
        match settings.home_advantage {
            HomeAdvantage::STRONG => 0.42,
            HomeAdvantage::NORMAL => 0.27,
            HomeAdvantage::OFF => 0.0,
        }
    };
    let home_form = if settings.team_form {
        (rng.next_f64() - 0.5) * 0.18
    } else {
        0.0
    };
    let away_form = if settings.team_form {
        (rng.next_f64() - 0.5) * 0.18
    } else {
        0.0
    };
    let home_expected = clamp(
        base_goals
            * (((home_ratings.attack - away_ratings.defense) / upset_divisor)
                + home_boost
                + home_form)
                .exp(),
        0.12,
        5.2,
    );
    let away_expected = clamp(
        base_goals
            * (((away_ratings.attack - home_ratings.defense) / upset_divisor) + away_form).exp(),
        0.1,
        5.0,
    );
    let mut home_score = poisson(home_expected, &mut rng);
    let mut away_score = poisson(away_expected, &mut rng);
    let mut extra_time_home_score = None;
    let mut extra_time_away_score = None;
    let mut penalty_home_score = None;
    let mut penalty_away_score = None;
    let mut decided_by = DecisionType::REGULATION;

    if home_score == away_score && settings.extra_time {
        let et_home = poisson(home_expected * 0.34, &mut rng);
        let et_away = poisson(away_expected * 0.34, &mut rng);
        extra_time_home_score = Some(et_home);
        extra_time_away_score = Some(et_away);
        home_score += et_home;
        away_score += et_away;
        if home_score != away_score {
            decided_by = DecisionType::EXTRA_TIME;
        }
    }

    if home_score == away_score && settings.penalties {
        let (ph, pa) =
            simulate_penalties(home_ratings.goalkeeper, away_ratings.goalkeeper, &mut rng);
        penalty_home_score = Some(ph);
        penalty_away_score = Some(pa);
        decided_by = DecisionType::PENALTIES;
    }

    if home_score == away_score
        && (penalty_home_score.is_none()
            || penalty_away_score.is_none()
            || penalty_home_score == penalty_away_score)
    {
        if rng.next_f64() < 0.5 {
            home_score += 1;
        } else {
            away_score += 1;
        }
        decided_by = DecisionType::EXTRA_TIME;
    }

    let winner_side = if let (Some(ph), Some(pa)) = (penalty_home_score, penalty_away_score) {
        if ph > pa {
            WinnerSide::HOME
        } else {
            WinnerSide::AWAY
        }
    } else if home_score > away_score {
        WinnerSide::HOME
    } else {
        WinnerSide::AWAY
    };
    let (winner, loser) = if winner_side == WinnerSide::HOME {
        (home, away)
    } else {
        (away, home)
    };
    let possession_home = clamp(
        (50.0
            + (home_ratings.overall - away_ratings.overall) * 0.35
            + (rng.next_f64() - 0.5) * 12.0)
            .round(),
        28.0,
        72.0,
    ) as u32;
    let shots_home =
        (home_score * 2 + (home_expected * 3.0 + rng.next_f64() * 5.0).round() as u32).max(1);
    let shots_away =
        (away_score * 2 + (away_expected * 3.0 + rng.next_f64() * 5.0).round() as u32).max(1);

    MatchResult {
        home_score,
        away_score,
        extra_time_home_score,
        extra_time_away_score,
        penalty_home_score,
        penalty_away_score,
        winner_side,
        decided_by,
        statistics: MatchStatistics {
            possession_home,
            possession_away: 100 - possession_home,
            shots_home,
            shots_away,
            shots_on_target_home: home_score
                .max((shots_home as f64 * (0.3 + rng.next_f64() * 0.2)).round() as u32),
            shots_on_target_away: away_score
                .max((shots_away as f64 * (0.3 + rng.next_f64() * 0.2)).round() as u32),
            expected_goals_home: (home_expected * 100.0).round() / 100.0,
            expected_goals_away: (away_expected * 100.0).round() / 100.0,
        },
        simulation: SimulationDetails {
            seed: seed.to_string(),
            upset: winner.fifa_rank > loser.fifa_rank,
            ranking_gap: (winner.fifa_rank - loser.fifa_rank).abs(),
            home_expected_goals: (home_expected * 1000.0).round() / 1000.0,
            away_expected_goals: (away_expected * 1000.0).round() / 1000.0,
        },
    }
}

fn snapshot_core(state: &Tournament) -> TournamentCore {
    state.core.clone()
}

fn is_round_complete(state: &Tournament, round: Round) -> bool {
    state
        .core
        .rounds
        .get(&round)
        .map(|ids| {
            ids.iter().all(|id| {
                state.core.matches.get(id).map(|m| m.status) == Some(MatchStatus::COMPLETED)
            })
        })
        .unwrap_or(false)
}

fn round_has_participants(state: &Tournament, round: Round) -> bool {
    state
        .core
        .rounds
        .get(&round)
        .map(|ids| {
            ids.iter().any(|id| {
                state
                    .core
                    .matches
                    .get(id)
                    .map(|m| m.home_entry_id.is_some() && m.away_entry_id.is_some())
                    .unwrap_or(false)
            })
        })
        .unwrap_or(false)
}

fn refresh_tournament_status(state: &mut Tournament) {
    let active_round = ROUND_SEQUENCE
        .iter()
        .copied()
        .find(|round| round_has_participants(state, *round) && !is_round_complete(state, *round));
    if let Some(round) = active_round {
        state.core.current_round = round;
        state.core.status = TournamentStatus::IN_PROGRESS;
        return;
    }
    state.core.current_round = Round::FINAL;
    state.core.status = if state.core.champion_entry_id.is_some() {
        TournamentStatus::COMPLETED
    } else {
        TournamentStatus::IN_PROGRESS
    };
}

fn assign_home_away(match_: &mut Match, entries: &IndexMap<String, TournamentEntry>) {
    let (Some(first_id), Some(second_id)) = (&match_.first_entry_id, &match_.second_entry_id)
    else {
        return;
    };
    let (Some(first), Some(second)) = (entries.get(first_id), entries.get(second_id)) else {
        return;
    };
    if match_.neutral_venue {
        match_.home_entry_id = Some(first.id.clone());
        match_.away_entry_id = Some(second.id.clone());
        return;
    }
    let first_is_worse = first.original_fifa_rank > second.original_fifa_rank;
    match_.home_entry_id = Some(if first_is_worse {
        first.id.clone()
    } else {
        second.id.clone()
    });
    match_.away_entry_id = Some(if first_is_worse {
        second.id.clone()
    } else {
        first.id.clone()
    });
}

fn populate_main_bracket(state: &mut Tournament) -> Result<(), String> {
    let mut preliminary_winners = Vec::new();
    for id in state
        .core
        .rounds
        .get(&Round::PRELIMINARY)
        .cloned()
        .unwrap_or_default()
    {
        let winner_id = state
            .core
            .matches
            .get(&id)
            .and_then(|m| m.winner_entry_id.clone())
            .ok_or_else(|| {
                "Cannot seed bracket before all preliminary matches finish".to_string()
            })?;
        preliminary_winners.push(state.core.entries.get(&winner_id).cloned().ok_or_else(|| {
            "Cannot seed bracket before all preliminary matches finish".to_string()
        })?);
    }
    let mut direct = state
        .core
        .entries
        .values()
        .filter(|entry| entry.entry_type == EntryType::DIRECT)
        .cloned()
        .collect::<Vec<_>>();
    direct.append(&mut preliminary_winners);
    direct.sort_by(|a, b| a.original_fifa_rank.total_cmp(&b.original_fifa_rank));
    if direct.len() != 128 {
        return Err(format!(
            "Expected 128 qualified teams, received {}",
            direct.len()
        ));
    }
    let mut by_seed: BTreeMap<u32, String> = BTreeMap::new();
    for (index, entry) in direct.iter().enumerate() {
        let seed = index as u32 + 1;
        if let Some(stored) = state.core.entries.get_mut(&entry.id) {
            stored.main_bracket_seed = Some(seed);
        }
        by_seed.insert(seed, entry.id.clone());
    }
    let placement = seeded_positions(128)?;
    for number in 1..=64u32 {
        let id = match_id(&state.core.id, Round::ROUND_128, number);
        let first_seed = placement[((number - 1) * 2) as usize];
        let second_seed = placement[((number - 1) * 2 + 1) as usize];
        let match_ = state
            .core
            .matches
            .get_mut(&id)
            .ok_or_else(|| format!("Missing match {id}"))?;
        match_.first_entry_id = by_seed.get(&(first_seed as u32)).cloned();
        match_.second_entry_id = by_seed.get(&(second_seed as u32)).cloned();
        assign_home_away(match_, &state.core.entries);
    }
    Ok(())
}

fn next_round(round: Round) -> Option<Round> {
    let index = ROUND_SEQUENCE.iter().position(|r| *r == round)?;
    ROUND_SEQUENCE.get(index + 1).copied()
}

fn advance_winner(
    state: &mut Tournament,
    round: Round,
    match_number: u32,
    winner_entry_id: &str,
) -> Result<(), String> {
    if round == Round::PRELIMINARY {
        return Ok(());
    }
    if round == Round::FINAL {
        state.core.champion_entry_id = Some(winner_entry_id.to_string());
        if let Some(entry) = state.core.entries.get_mut(winner_entry_id) {
            entry.status = EntryStatus::CHAMPION;
        }
        return Ok(());
    }
    let Some(target_round) = next_round(round) else {
        return Ok(());
    };
    let target_number = match_number.div_ceil(2);
    let target_id = match_id(&state.core.id, target_round, target_number);
    if match_number % 2 == 1 {
        state
            .core
            .matches
            .get_mut(&target_id)
            .ok_or_else(|| {
                format!(
                    "Missing target match {}/{}",
                    round_name(target_round),
                    target_number
                )
            })?
            .first_entry_id = Some(winner_entry_id.to_string());
    } else {
        state
            .core
            .matches
            .get_mut(&target_id)
            .ok_or_else(|| {
                format!(
                    "Missing target match {}/{}",
                    round_name(target_round),
                    target_number
                )
            })?
            .second_entry_id = Some(winner_entry_id.to_string());
    }
    let target = state.core.matches.get_mut(&target_id).ok_or_else(|| {
        format!(
            "Missing target match {}/{}",
            round_name(target_round),
            target_number
        )
    })?;
    assign_home_away(target, &state.core.entries);
    Ok(())
}

fn ensure_round_snapshot(input: &Tournament, state: &mut Tournament, round: Round) {
    state
        .round_snapshots
        .entry(round)
        .or_insert_with(|| snapshot_core(input));
}

fn association_index(associations: &[Association]) -> IndexMap<String, Association> {
    associations
        .iter()
        .map(|association| (association.id.clone(), association.clone()))
        .collect()
}

fn simulate_match_in_place(
    state: &mut Tournament,
    match_id_to_simulate: &str,
    associations_by_id: &IndexMap<String, Association>,
) -> Result<(), String> {
    let match_ = state
        .core
        .matches
        .get(match_id_to_simulate)
        .cloned()
        .ok_or_else(|| format!("Unknown match {match_id_to_simulate}"))?;
    if match_.status == MatchStatus::COMPLETED {
        return Ok(());
    }
    if match_.home_entry_id.is_none() || match_.away_entry_id.is_none() {
        return Err(format!(
            "{} does not have both participants yet",
            match_.label
        ));
    }
    let home_entry = state
        .core
        .entries
        .get(match_.home_entry_id.as_ref().unwrap())
        .cloned()
        .ok_or_else(|| "Match participant is missing".to_string())?;
    let away_entry = state
        .core
        .entries
        .get(match_.away_entry_id.as_ref().unwrap())
        .cloned()
        .ok_or_else(|| "Match participant is missing".to_string())?;
    let home_association = associations_by_id
        .get(&home_entry.association_id)
        .ok_or_else(|| "Match participant is absent from the association dataset".to_string())?;
    let away_association = associations_by_id
        .get(&away_entry.association_id)
        .ok_or_else(|| "Match participant is absent from the association dataset".to_string())?;
    let result = simulate_football_match(
        home_association,
        away_association,
        &state.core.configuration.settings,
        &format!("{}:{}", state.core.random_seed, match_.id),
        match_.neutral_venue,
    );

    let match_mut = state
        .core
        .matches
        .get_mut(match_id_to_simulate)
        .ok_or_else(|| format!("Unknown match {match_id_to_simulate}"))?;
    match_mut.status = MatchStatus::COMPLETED;
    match_mut.home_score = Some(result.home_score);
    match_mut.away_score = Some(result.away_score);
    match_mut.extra_time_home_score = result.extra_time_home_score;
    match_mut.extra_time_away_score = result.extra_time_away_score;
    match_mut.penalty_home_score = result.penalty_home_score;
    match_mut.penalty_away_score = result.penalty_away_score;
    match_mut.decided_by = Some(result.decided_by);
    match_mut.statistics = Some(result.statistics);
    match_mut.simulation = Some(result.simulation);
    let winner_entry_id = match_mut
        .home_entry_id
        .clone()
        .filter(|_| result.winner_side == WinnerSide::HOME)
        .or_else(|| match_mut.away_entry_id.clone())
        .unwrap();
    let loser_entry_id = if winner_entry_id == match_mut.home_entry_id.clone().unwrap_or_default() {
        match_mut.away_entry_id.clone().unwrap()
    } else {
        match_mut.home_entry_id.clone().unwrap()
    };
    match_mut.winner_entry_id = Some(winner_entry_id.clone());
    let simulated_round = match_mut.round;
    let simulated_number = match_mut.match_number;
    if let Some(entry) = state.core.entries.get_mut(&winner_entry_id) {
        entry.status = if simulated_round == Round::FINAL {
            EntryStatus::CHAMPION
        } else {
            EntryStatus::ACTIVE
        };
    }
    if let Some(entry) = state.core.entries.get_mut(&loser_entry_id) {
        entry.status = EntryStatus::ELIMINATED;
        entry.eliminated_in_round = Some(simulated_round);
    }
    advance_winner(state, simulated_round, simulated_number, &winner_entry_id)?;
    if simulated_round == Round::PRELIMINARY && is_round_complete(state, Round::PRELIMINARY) {
        populate_main_bracket(state)?;
    }
    refresh_tournament_status(state);
    Ok(())
}

pub fn simulate_match(
    input: &Tournament,
    match_id_to_simulate: &str,
    associations: &[Association],
) -> Result<Tournament, String> {
    let mut state = input.clone();
    let snapshot_round = state
        .core
        .matches
        .get(match_id_to_simulate)
        .filter(|match_| match_.status != MatchStatus::COMPLETED)
        .map(|match_| match_.round);
    if let Some(round) = snapshot_round {
        ensure_round_snapshot(input, &mut state, round);
    }
    simulate_match_in_place(
        &mut state,
        match_id_to_simulate,
        &association_index(associations),
    )?;
    Ok(state)
}

pub fn simulate_round(
    input: &Tournament,
    associations: &[Association],
    round: Option<Round>,
) -> Result<Tournament, String> {
    let round = round.unwrap_or(input.core.current_round);
    let mut state = input.clone();
    let ids = input.core.rounds.get(&round).cloned().unwrap_or_default();
    for id in ids {
        let completed = state
            .core
            .matches
            .get(&id)
            .map(|m| m.status == MatchStatus::COMPLETED)
            .unwrap_or(false);
        if !completed {
            state = simulate_match(&state, &id, associations)?;
        }
    }
    Ok(state)
}

pub fn simulate_whole_tournament(
    input: &Tournament,
    associations: &[Association],
) -> Result<Tournament, String> {
    let mut state = input.clone();
    for round in ROUND_SEQUENCE {
        state = simulate_round(&state, associations, Some(round))?;
    }
    Ok(state)
}

pub fn simulate_tournament_in_place(
    state: &mut Tournament,
    associations: &[Association],
) -> Result<(), String> {
    let associations_by_id = association_index(associations);
    for round in ROUND_SEQUENCE {
        let ids = state.core.rounds.get(&round).cloned().unwrap_or_default();
        for id in ids {
            simulate_match_in_place(state, &id, &associations_by_id)?;
        }
    }
    Ok(())
}

pub fn reset_round(input: &Tournament, round: Round) -> Result<Tournament, String> {
    let snapshot = input
        .round_snapshots
        .get(&round)
        .ok_or_else(|| format!("No simulation snapshot exists for {}", round_label(round)))?;
    let round_index = ROUND_SEQUENCE.iter().position(|r| *r == round).unwrap_or(0);
    let snapshots = input
        .round_snapshots
        .iter()
        .filter(|(key, _)| {
            ROUND_SEQUENCE
                .iter()
                .position(|r| *r == **key)
                .map(|index| index < round_index)
                .unwrap_or(false)
        })
        .map(|(key, value)| (*key, value.clone()))
        .collect();
    Ok(Tournament {
        core: snapshot.clone(),
        round_snapshots: snapshots,
    })
}

pub fn reset_tournament(
    input: &Tournament,
    associations: &[Association],
    random_seed: Option<&str>,
) -> Result<Tournament, String> {
    let mut configuration = input.core.configuration.clone();
    configuration.random_seed = random_seed
        .map(|seed| seed.to_string())
        .unwrap_or_else(|| input.core.random_seed.clone());
    create_tournament(associations, configuration)
}

fn days_in_month(year: u32, month: u32) -> u32 {
    match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 => {
            if (year.is_multiple_of(4) && !year.is_multiple_of(100)) || year.is_multiple_of(400) {
                29
            } else {
                28
            }
        }
        _ => 30,
    }
}

fn add_days_iso(iso: &str, days: u32) -> Result<String, String> {
    // scheduledDate is always `YYYY-MM-DDTHH:MM:SS.sssZ`.
    let date_part = iso.get(..10).ok_or_else(|| format!("Invalid date {iso}"))?;
    let mut parts = date_part.split('-');
    let mut year: u32 = parts
        .next()
        .and_then(|p| p.parse().ok())
        .ok_or_else(|| format!("Invalid date {iso}"))?;
    let mut month: u32 = parts
        .next()
        .and_then(|p| p.parse().ok())
        .ok_or_else(|| format!("Invalid date {iso}"))?;
    let mut day: u32 = parts
        .next()
        .and_then(|p| p.parse().ok())
        .ok_or_else(|| format!("Invalid date {iso}"))?;
    let mut remaining = days;
    while remaining > 0 {
        let dim = days_in_month(year, month);
        if day + remaining <= dim {
            day += remaining;
            remaining = 0;
        } else {
            remaining -= dim - day + 1;
            day = 1;
            month += 1;
            if month > 12 {
                month = 1;
                year += 1;
            }
        }
    }
    Ok(format!("{:04}-{:02}-{:02}T15:00:00.000Z", year, month, day))
}

pub fn postpone_match(
    input: &Tournament,
    match_id_to_postpone: &str,
) -> Result<Tournament, String> {
    let mut state = input.clone();
    let match_ = state
        .core
        .matches
        .get_mut(match_id_to_postpone)
        .ok_or_else(|| format!("Unknown match {match_id_to_postpone}"))?;
    if match_.status == MatchStatus::COMPLETED {
        return Err("Cannot postpone a completed match".to_string());
    }
    match_.status = MatchStatus::POSTPONED;
    match_.scheduled_date = add_days_iso(&match_.scheduled_date, 7)?;
    Ok(state)
}

pub fn resume_postponed_match(
    input: &Tournament,
    match_id_to_resume: &str,
) -> Result<Tournament, String> {
    let mut state = input.clone();
    let match_ = state
        .core
        .matches
        .get_mut(match_id_to_resume)
        .ok_or_else(|| format!("Unknown match {match_id_to_resume}"))?;
    if match_.status == MatchStatus::POSTPONED {
        match_.status = MatchStatus::SCHEDULED;
    }
    Ok(state)
}

pub fn validate_tournament(state: &Tournament) -> ValidationResult {
    let mut errors = Vec::new();
    let entries = state.core.entries.values().collect::<Vec<_>>();
    let matches = state.core.matches.values().collect::<Vec<_>>();
    let preliminary_entrants = entries
        .iter()
        .filter(|entry| entry.entry_type == EntryType::PRELIMINARY)
        .count() as u32;
    let direct_qualifiers = entries
        .iter()
        .filter(|entry| entry.entry_type == EntryType::DIRECT)
        .count() as u32;
    let preliminary_matches = state
        .core
        .rounds
        .get(&Round::PRELIMINARY)
        .map(|v| v.len())
        .unwrap_or(0) as u32;
    let knockout_matches = ROUND_SEQUENCE
        .iter()
        .skip(1)
        .map(|round| state.core.rounds.get(round).map(|v| v.len()).unwrap_or(0) as u32)
        .sum::<u32>();
    let champion = entries
        .iter()
        .filter(|entry| entry.status == EntryStatus::CHAMPION)
        .count() as u32;
    let eliminated = entries
        .iter()
        .filter(|entry| entry.status == EntryStatus::ELIMINATED)
        .count() as u32;
    if entries.len() != 211 {
        errors.push("Tournament must contain exactly 211 entries".to_string());
    }
    if preliminary_entrants != 166 {
        errors.push("Tournament must contain exactly 166 preliminary entrants".to_string());
    }
    if direct_qualifiers != 45 {
        errors.push("Tournament must contain exactly 45 direct qualifiers".to_string());
    }
    if preliminary_matches != 83 {
        errors.push("Preliminary round must contain exactly 83 matches".to_string());
    }
    let expected_fixtures: [(Round, u32); 7] = [
        (Round::ROUND_128, 64),
        (Round::ROUND_64, 32),
        (Round::ROUND_32, 16),
        (Round::ROUND_16, 8),
        (Round::QUARTER_FINALS, 4),
        (Round::SEMI_FINALS, 2),
        (Round::FINAL, 1),
    ];
    for (round, count) in expected_fixtures {
        let actual = state.core.rounds.get(&round).map(|v| v.len()).unwrap_or(0) as u32;
        if actual != count {
            errors.push(format!(
                "{} must contain exactly {} matches",
                round_label(round),
                count
            ));
        }
    }
    if matches.len() != 210 {
        errors.push("Tournament must contain exactly 210 matches".to_string());
    }
    let first_round_entries = state
        .core
        .rounds
        .get(&Round::ROUND_128)
        .map(|ids| {
            ids.iter()
                .filter_map(|id| state.core.matches.get(id))
                .flat_map(|match_| {
                    [
                        match_.first_entry_id.clone(),
                        match_.second_entry_id.clone(),
                    ]
                })
                .flatten()
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    if first_round_entries.len() == 128 {
        let unique: BTreeSet<&String> = first_round_entries.iter().collect();
        if unique.len() != 128 {
            errors.push("Duplicate team in Round of 128 bracket".to_string());
        }
    }
    if state.core.status == TournamentStatus::COMPLETED {
        if champion != 1 {
            errors.push("Completed tournament must have exactly one champion".to_string());
        }
        if eliminated != 210 {
            errors.push("Completed tournament must eliminate exactly 210 teams".to_string());
        }
        if matches
            .iter()
            .any(|match_| match_.status != MatchStatus::COMPLETED)
        {
            errors.push("Completed tournament contains an incomplete match".to_string());
        }
    }
    ValidationResult {
        valid: errors.is_empty(),
        errors,
        counts: ValidationCounts {
            associations: entries.len() as u32,
            preliminary_entrants,
            direct_qualifiers,
            preliminary_matches,
            knockout_matches,
            total_matches: matches.len() as u32,
            champion,
            eliminated,
        },
    }
}
