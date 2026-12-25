use football_championship_core::asian::confcup;
use football_championship_core::asian::conferences;
use football_championship_core::asian::cup;
use football_championship_core::asian::data;
use football_championship_core::asian::divisions;
use football_championship_core::asian::eastasia;
use football_championship_core::asian::league;
use football_championship_core::asian::leaguephase;
use football_championship_core::asian::matchsim;
use football_championship_core::asian::top8;
use football_championship_core::asian::types::{
    CupMatchStatus, CupRound, DivisionalTournament, EastAsiaCupRound, LeagueTournament,
    TournamentStatus,
};
use std::collections::{HashMap, HashSet};

fn league_match_count(league: &LeagueTournament) -> usize {
    league.rounds.iter().map(|round| round.matches.len()).sum()
}

fn json<T: serde::Serialize>(value: &T) -> serde_json::Value {
    serde_json::to_value(value).expect("state must serialize")
}

fn divisional_league_totals(tournament: &DivisionalTournament) -> (usize, usize) {
    let mut teams = 0;
    let mut matches = 0;
    for conference in &tournament.conferences {
        for division in &conference.divisions {
            teams += division.league.teams.len();
            matches += league_match_count(&division.league);
        }
    }
    (teams, matches)
}

#[test]
fn embedded_rankings_have_expected_sizes_and_order() {
    assert_eq!(data::asean_teams().len(), data::ASEAN_TEAM_COUNT);
    assert_eq!(data::asian_teams().len(), data::ASIAN_TEAM_COUNT);
    assert_eq!(data::east_asia_teams().len(), data::EAST_ASIA_TEAM_COUNT);
    assert_eq!(data::conference_teams().len(), data::CONFERENCE_TEAM_COUNT);

    for teams in [
        data::asean_teams(),
        data::asian_teams(),
        data::east_asia_teams(),
        data::conference_teams(),
    ] {
        assert!(
            teams
                .windows(2)
                .all(|pair| pair[0].fifa_rank < pair[1].fifa_rank)
        );
    }
    assert_eq!(data::ranking_snapshot_date(), "2026-11-18");
    assert!(data::ranking_source().contains("rankingScheduleId=FRS_Male_Football_20261118"));

    let teams = data::asean_teams();
    assert!(matchsim::ratings_for(&teams[0]).overall > matchsim::ratings_for(&teams[10]).overall);
}

#[test]
fn asean_league_round_robin_is_complete_and_deterministic() {
    let state = league::create_league(Some("test-league"), None).unwrap();
    assert_eq!(state.rounds.len(), league::ASEAN_LEAGUE_ROUNDS);
    assert_eq!(league_match_count(&state), league::ASEAN_LEAGUE_MATCHES);

    let mut byes = HashSet::new();
    let mut pairings = HashSet::new();
    let mut appearances = HashMap::<String, usize>::new();
    for round in &state.rounds {
        let bye = round.bye_team_id.as_ref().expect("odd league has a bye");
        assert!(byes.insert(bye.clone()));
        let mut round_teams = HashSet::new();
        for fixture in &round.matches {
            let mut pair = [
                fixture.first_team_id.as_str(),
                fixture.second_team_id.as_str(),
            ];
            pair.sort_unstable();
            assert!(pairings.insert(pair.join(":")));
            assert!(round_teams.insert(fixture.first_team_id.as_str()));
            assert!(round_teams.insert(fixture.second_team_id.as_str()));
            *appearances
                .entry(fixture.first_team_id.clone())
                .or_default() += 1;
            *appearances
                .entry(fixture.second_team_id.clone())
                .or_default() += 1;
        }
        assert_eq!(round_teams.len(), 10);
        assert!(!round_teams.contains(bye.as_str()));
    }
    assert_eq!(byes.len(), data::ASEAN_TEAM_COUNT);
    assert_eq!(pairings.len(), league::ASEAN_LEAGUE_MATCHES);
    assert!(appearances.values().all(|count| *count == 10));

    let first = league::simulate_whole_league(
        league::create_league(Some("repeatable"), None).unwrap(),
        None,
    )
    .unwrap();
    let second = league::simulate_whole_league(
        league::create_league(Some("repeatable"), None).unwrap(),
        None,
    )
    .unwrap();
    assert_eq!(json(&first), json(&second));
    assert!(
        first
            .rounds
            .iter()
            .flat_map(|round| round.matches.iter())
            .all(|m| m.first_goals.is_some())
    );

    let table = league::league_standings(&first);
    assert_eq!(table.len(), 11);
    assert!(table.iter().all(|row| row.played == 10));
    assert_eq!(
        table.iter().map(|row| row.played as usize).sum::<usize>(),
        110
    );
    assert_eq!(league::league_info(&first)["complete"], true);
}

#[test]
fn round_robin_schedule_supports_even_and_odd_sizes() {
    let even = league::round_robin_schedule(6).unwrap();
    assert_eq!(even.len(), 5);
    assert!(
        even.iter()
            .all(|round| round.matches.len() == 3 && round.bye.is_none())
    );

    let odd = league::round_robin_schedule(5).unwrap();
    assert_eq!(odd.len(), 5);
    assert!(
        odd.iter()
            .all(|round| round.matches.len() == 2 && round.bye.is_some())
    );
    assert_eq!(
        odd.iter()
            .filter_map(|round| round.bye)
            .collect::<HashSet<_>>()
            .len(),
        5
    );
    assert!(league::round_robin_schedule(1).is_err());
}

#[test]
fn tiered_league_splits_and_completes_both_tiers() {
    let state = league::create_tiered_league(Some("tiered"), None).unwrap();
    assert_eq!(state.tier1.teams.len(), 6);
    assert_eq!(state.tier2.teams.len(), 5);
    assert_eq!(league_match_count(&state.tier1), 30);
    assert_eq!(league_match_count(&state.tier2), 20);

    for tier in [&state.tier1, &state.tier2] {
        let mut pair_counts = HashMap::<String, usize>::new();
        for fixture in tier.rounds.iter().flat_map(|round| round.matches.iter()) {
            let mut pair = [
                fixture.first_team_id.as_str(),
                fixture.second_team_id.as_str(),
            ];
            pair.sort_unstable();
            *pair_counts.entry(pair.join(":")).or_default() += 1;
        }
        assert!(pair_counts.values().all(|count| *count == 2));
    }

    let complete = league::simulate_whole_tiered_league(state, None).unwrap();
    assert_eq!(league::tiered_league_info(&complete)["matchesPlayed"], 50);
    assert_eq!(league::tiered_league_info(&complete)["complete"], true);
}

#[test]
fn single_and_double_cups_complete_deterministically() {
    let single = cup::create_cup(Some("single"), None).unwrap();
    assert_eq!(single.matches.len(), 10);
    assert_eq!(single.rounds[&CupRound::Preliminary].len(), 3);
    assert_eq!(single.rounds[&CupRound::QuarterFinals].len(), 4);

    let first =
        cup::simulate_whole_cup(cup::create_cup(Some("repeatable-cup"), None).unwrap(), None)
            .unwrap();
    let second =
        cup::simulate_whole_cup(cup::create_cup(Some("repeatable-cup"), None).unwrap(), None)
            .unwrap();
    assert_eq!(json(&first), json(&second));
    assert_eq!(first.status, TournamentStatus::Completed);
    assert!(first.champion_team_id.is_some());
    assert!(
        first
            .matches
            .values()
            .all(|m| m.status == CupMatchStatus::Completed)
    );

    let double_shell = cup::create_double_elimination_cup(Some("double"), None).unwrap();
    assert_eq!(double_shell.matches.len(), 18);
    assert_eq!(double_shell.rounds[&CupRound::LosersRound1].len(), 2);
    let double = cup::simulate_whole_cup(double_shell, None).unwrap();
    assert_eq!(double.status, TournamentStatus::Completed);
    assert!(double.champion_team_id.is_some());
    assert!(
        double
            .matches
            .values()
            .all(|m| m.status != CupMatchStatus::Scheduled)
    );
}

#[test]
fn league_phase_groups_are_internal_and_knockout_is_single_legged() {
    let state = leaguephase::create_league_phase_cup(Some("league-phase"), None).unwrap();
    assert_eq!(state.teams.len(), leaguephase::LEAGUE_PHASE_TEAMS);
    assert_eq!(state.league.rounds.len(), 5);
    assert_eq!(league_match_count(&state.league), 30);
    assert_eq!(state.ties.len(), 5);
    assert!(state.ties.iter().all(|tie| tie.legs.len() == 1));

    let position: HashMap<_, _> = state
        .teams
        .iter()
        .enumerate()
        .map(|(index, team)| (team.id.as_str(), index))
        .collect();
    for fixture in state
        .league
        .rounds
        .iter()
        .flat_map(|round| round.matches.iter())
    {
        assert_eq!(
            position[fixture.first_team_id.as_str()] % 2,
            position[fixture.second_team_id.as_str()] % 2,
            "league-phase fixtures must stay inside odd/even fixture groups"
        );
    }

    let league_done = leaguephase::simulate_whole_league_phase(state, None).unwrap();
    let complete = leaguephase::simulate_entire_league_phase_knockout(league_done, None).unwrap();
    assert!(complete.champion_team_id.is_some());
    assert!(complete.ties.iter().all(|tie| tie.winner_team_id.is_some()));
    assert_eq!(
        leaguephase::league_phase_cup_info(&complete)["complete"],
        true
    );
}

#[test]
fn top_eight_playoff_feeds_final_round_robin() {
    let state = top8::create_top_eight(Some("top-eight"), None).unwrap();
    assert_eq!(state.auto_qualified.len(), top8::TOP_EIGHT_AUTO);
    assert_eq!(state.playoff.teams.len(), 4);
    assert!(state.final_.is_none());
    let early = top8::simulate_top_eight_final_round(state.clone(), 0, None).unwrap();
    assert!(early.final_.is_none());
    assert_eq!(json(&early), json(&state));

    let complete = top8::simulate_entire_top_eight(
        top8::create_top_eight(Some("top-eight"), None).unwrap(),
        None,
    )
    .unwrap();
    let final_league = complete
        .final_
        .as_ref()
        .expect("completed playoff creates final");
    assert_eq!(final_league.teams.len(), top8::TOP_EIGHT_TOTAL);
    assert_eq!(league_match_count(final_league), 28);
    assert!(complete.champion_team_id.is_some());
    assert_eq!(top8::top_eight_info(&complete)["complete"], true);
}

#[test]
fn east_asia_formats_have_expected_shape_and_complete() {
    let league_state = eastasia::create_east_asia_league(Some("ea-league"), None).unwrap();
    assert_eq!(league_state.teams.len(), 20);
    assert_eq!(league_match_count(&league_state), 190);

    let tiered = eastasia::create_east_asia_tiered_league(Some("ea-tier"), None).unwrap();
    assert_eq!(tiered.tier1.teams.len(), 10);
    assert_eq!(tiered.tier2.teams.len(), 10);

    let cup_state = eastasia::create_east_asia_cup(Some("ea-cup"), None).unwrap();
    assert_eq!(cup_state.matches.len(), 19);
    assert_eq!(cup_state.rounds[&EastAsiaCupRound::Qualifying].len(), 4);
    assert_eq!(cup_state.rounds[&EastAsiaCupRound::RoundOf16].len(), 8);

    let first = eastasia::simulate_whole_east_asia_cup(
        eastasia::create_east_asia_cup(Some("repeatable-ea"), None).unwrap(),
        None,
    )
    .unwrap();
    let second = eastasia::simulate_whole_east_asia_cup(
        eastasia::create_east_asia_cup(Some("repeatable-ea"), None).unwrap(),
        None,
    )
    .unwrap();
    assert_eq!(json(&first), json(&second));
    assert_eq!(first.status, TournamentStatus::Completed);
    assert!(first.champion_team_id.is_some());
}

#[test]
fn conference_championships_have_expected_league_sizes_and_complete() {
    let east_west =
        conferences::create_east_west_conference_championship(Some("ew"), None).unwrap();
    assert_eq!(east_west.conferences.len(), 2);
    assert_eq!(east_west.conferences[0].league.teams.len(), 23);
    assert_eq!(east_west.conferences[1].league.teams.len(), 24);
    assert_eq!(east_west.matches.len(), 39);
    assert_eq!(
        east_west
            .conferences
            .iter()
            .map(|entry| league_match_count(&entry.league))
            .sum::<usize>(),
        529
    );
    let east_west_complete =
        conferences::simulate_whole_conference_championship(east_west, None).unwrap();
    assert_eq!(east_west_complete.status, TournamentStatus::Completed);
    assert!(east_west_complete.champion_team_id.is_some());
    assert!(
        east_west_complete
            .matches
            .iter()
            .all(|m| m.status == CupMatchStatus::Completed)
    );

    let four = conferences::create_four_conference_championship(Some("four"), None).unwrap();
    assert_eq!(four.conferences.len(), 4);
    assert_eq!(four.conferences[0].league.teams.len(), 11);
    assert!(
        four.conferences
            .iter()
            .skip(1)
            .all(|entry| entry.league.teams.len() == 12)
    );
    assert_eq!(four.matches.len(), 39);
    let four_complete = conferences::simulate_whole_conference_championship(four, None).unwrap();
    assert_eq!(four_complete.status, TournamentStatus::Completed);
    assert!(four_complete.champion_team_id.is_some());
}

#[test]
fn divisional_variants_have_expected_shapes_and_complete() {
    let ewd = divisions::create_east_west_division_championship(Some("ewd"), None).unwrap();
    assert_eq!(divisional_league_totals(&ewd), (47, 161));
    assert_eq!(ewd.matches.len(), 7);

    let ew4 = divisions::create_east_west_four_division_championship(Some("ew4"), None).unwrap();
    assert_eq!(divisional_league_totals(&ew4), (47, 115));
    assert_eq!(ew4.matches.len(), 3);

    let ew2 = divisions::create_east_west_two_division_championship(Some("ew2"), None).unwrap();
    assert_eq!(divisional_league_totals(&ew2), (47, 253));
    assert_eq!(ew2.matches.len(), 11);

    let sc2 = divisions::create_south_central_two_division_championship(Some("sc2"), None).unwrap();
    assert_eq!(divisional_league_totals(&sc2), (47, 115));
    assert_eq!(sc2.matches.len(), 7);

    for state in [ewd, ew4, ew2, sc2] {
        let knockout_total = state.matches.len();
        let complete = divisions::simulate_whole_divisional_championship(state, None).unwrap();
        assert_eq!(complete.status, TournamentStatus::Completed);
        assert!(complete.champion_team_id.is_some());
        assert_eq!(
            complete
                .matches
                .iter()
                .filter(|m| m.status == CupMatchStatus::Completed)
                .count(),
            knockout_total
        );
    }
}

#[test]
fn four_conference_cup_shape_propagates_and_completes() {
    let state = confcup::create_four_conference_cup(Some("conference-cup"), None).unwrap();
    assert_eq!(state.matches.len(), 46);
    assert_eq!(
        state.rounds[&confcup::conference_cup_round_sequence()[0]].len(),
        15
    );
    assert_eq!(
        state.rounds[&football_championship_core::asian::types::ConferenceCupRound::RoundOf32]
            .len(),
        16
    );

    let first = confcup::simulate_whole_conference_cup(
        confcup::create_four_conference_cup(Some("repeatable-confcup"), None).unwrap(),
        None,
    )
    .unwrap();
    let second = confcup::simulate_whole_conference_cup(
        confcup::create_four_conference_cup(Some("repeatable-confcup"), None).unwrap(),
        None,
    )
    .unwrap();
    assert_eq!(json(&first), json(&second));
    assert_eq!(first.status, TournamentStatus::Completed);
    assert!(first.champion_team_id.is_some());
    assert!(
        first
            .matches
            .iter()
            .all(|m| m.status == CupMatchStatus::Completed)
    );
}
