use football_championship_core::fifa as core;

fn create() -> core::DivisionalLeagueTournament {
    core::create_divisional_league(core::associations(), "division-test-seed").unwrap()
}

#[test]
fn creates_eleven_seeded_divisions_with_the_requested_first_season_sizes() {
    let tournament = create();
    core::validate_divisional_league(&tournament).unwrap();
    assert_eq!(tournament.divisions.len(), 11);
    assert_eq!(
        tournament
            .divisions
            .iter()
            .map(|division| division.league.teams.len())
            .collect::<Vec<_>>(),
        vec![20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 11]
    );
    assert_eq!(tournament.divisions[0].league.teams[0].fifa_rank, 1.0);
    assert_eq!(tournament.divisions[0].league.rounds.len(), 38);
    assert_eq!(tournament.divisions[10].league.rounds.len(), 22);
    let info = core::divisional_league_info(&tournament);
    assert_eq!(info.match_count, core::DIVISIONAL_MATCH_COUNT);
    assert_eq!(info.played_count, 0);
    assert!(!info.complete);
    let movement = core::divisional_movement(&tournament).unwrap();
    assert!(movement.iter().all(|item| item.champion_team_id.is_none()));
    assert!(
        movement
            .iter()
            .all(|item| item.promoted_team_ids.is_empty() && item.relegated_team_ids.is_empty())
    );
}

#[test]
fn circle_method_double_round_robin_gives_every_team_each_opponent_twice() {
    let ids = (1..=11).map(|id| id.to_string()).collect::<Vec<_>>();
    let rounds = core::round_robin_schedule(&ids);
    assert_eq!(rounds.len(), 22);
    let mut pairing_counts = std::collections::BTreeMap::new();
    for (first, second) in rounds.iter().flat_map(|round| round.pairings.iter()) {
        let mut pair = [first.clone(), second.clone()];
        pair.sort();
        *pairing_counts.entry(pair).or_insert(0usize) += 1;
    }
    assert_eq!(pairing_counts.len(), 55);
    assert!(pairing_counts.values().all(|count| *count == 2));
    for round_index in 0..11 {
        let first_half = &rounds[round_index];
        let second_half = &rounds[round_index + 11];
        assert_eq!(first_half.bye_team_id, second_half.bye_team_id);
        assert!(first_half.pairings.iter().all(|(first, second)| {
            second_half
                .pairings
                .contains(&(second.clone(), first.clone()))
        }));
    }
    assert!(rounds.iter().all(|round| round.bye_team_id.is_some()));
}

#[test]
fn simulates_draw_capable_league_matches_deterministically() {
    let tournament = create();
    let division = &tournament.divisions[0];
    let match_id = &division.league.rounds[0].matches[0].id;
    let once = core::simulate_divisional_match(&tournament, 1, match_id, 0.35).unwrap();
    let twice = core::simulate_divisional_match(&tournament, 1, match_id, 0.35).unwrap();
    assert_eq!(once, twice);
    let played = &once.divisions[0].league.rounds[0].matches[0];
    assert!(played.first_goals.is_some());
    assert!(played.expected_goals_first.is_some());
    let unchanged = core::simulate_divisional_match(&once, 1, match_id, 0.35).unwrap();
    assert_eq!(unchanged, once);
}

#[test]
fn standings_score_wins_draws_and_losses_correctly() {
    let tournament = create();
    let division_id = 11;
    let round = tournament.divisions[10].league.rounds[0].number;
    let played = core::simulate_divisional_round(&tournament, division_id, round, 0.35).unwrap();
    let rows = core::league_standings(&played.divisions[10].league);
    assert_eq!(rows.len(), 11);
    assert_eq!(rows.iter().map(|row| row.played).sum::<u32>(), 10);
    assert!(rows.iter().map(|row| row.points).sum::<u32>() >= 10);
    assert!(rows.windows(2).all(|pair| {
        pair[0].points > pair[1].points
            || (pair[0].points == pair[1].points
                && pair[0].goal_difference >= pair[1].goal_difference)
    }));
}

#[test]
fn completes_the_season_and_reports_exact_promotion_and_relegation_zones() {
    let tournament = create();
    let completed = core::simulate_whole_divisional_league(&tournament, 0.35).unwrap();
    let info = core::divisional_league_info(&completed);
    assert!(info.complete);
    assert_eq!(info.played_count, core::DIVISIONAL_MATCH_COUNT);
    assert!(info.champion_team_id.is_some());

    let movement = core::divisional_movement(&completed).unwrap();
    assert_eq!(movement.len(), 11);
    assert_eq!(movement[0].promoted_team_ids.len(), 0);
    assert_eq!(movement[0].relegated_team_ids.len(), 3);
    for division_movement in movement.iter().take(10).skip(1) {
        assert_eq!(division_movement.promoted_team_ids.len(), 3);
        assert_eq!(division_movement.relegated_team_ids.len(), 3);
    }
    assert_eq!(movement[10].promoted_team_ids.len(), 3);
    assert_eq!(movement[10].relegated_team_ids.len(), 0);
}

#[test]
fn advances_a_completed_season_through_direct_three_up_three_down_movement() {
    let completed = core::simulate_whole_divisional_league(&create(), 0.35).unwrap();
    let before = core::divisional_movement(&completed).unwrap();
    let next = core::advance_divisional_season(&completed, Some("division-second-season")).unwrap();
    core::validate_divisional_league(&next).unwrap();
    assert_eq!(next.season, 2);
    assert_eq!(next.seed, "division-second-season");
    assert_eq!(
        next.divisions
            .iter()
            .map(|division| division.league.teams.len())
            .collect::<Vec<_>>(),
        vec![20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 11]
    );
    for division_index in 1..11usize {
        let promoted = &before[division_index].promoted_team_ids;
        let upper_team_ids = next.divisions[division_index - 1]
            .league
            .teams
            .iter()
            .map(|team| team.id.as_str())
            .collect::<std::collections::BTreeSet<_>>();
        assert!(
            promoted
                .iter()
                .all(|team_id| upper_team_ids.contains(team_id.as_str()))
        );
    }
    for division_index in 0..10usize {
        let relegated = &before[division_index].relegated_team_ids;
        let lower_team_ids = next.divisions[division_index + 1]
            .league
            .teams
            .iter()
            .map(|team| team.id.as_str())
            .collect::<std::collections::BTreeSet<_>>();
        assert!(
            relegated
                .iter()
                .all(|team_id| lower_team_ids.contains(team_id.as_str()))
        );
    }
}

#[test]
fn refuses_to_advance_an_incomplete_season() {
    let tournament = create();
    let error = core::advance_divisional_season(&tournament, None).unwrap_err();
    assert!(error.contains("before every division is complete"));
}
