use football_championship_core as core;

fn fnv1a64(value: &str) -> u64 {
    value.bytes().fold(0xcbf2_9ce4_8422_2325u64, |hash, byte| {
        (hash ^ u64::from(byte)).wrapping_mul(0x0000_0100_0000_01b3)
    })
}

fn assert_close(actual: f64, expected: f64) {
    assert!(
        (actual - expected).abs() < 1e-15,
        "expected {expected}, received {actual}"
    );
}

#[test]
fn ranking_snapshot_contains_51_american_teams() {
    let teams = core::american_teams();
    assert_eq!(teams.len(), 51);
    assert_eq!(
        teams
            .iter()
            .filter(|team| team.confederation == core::Confederation::CONCACAF)
            .count(),
        41
    );
    assert_eq!(
        teams
            .iter()
            .filter(|team| team.confederation == core::Confederation::CONMEBOL)
            .count(),
        10
    );
    assert_eq!(
        teams
            .iter()
            .filter(|team| team.ranking_type == core::RankingType::ESTIMATED)
            .count(),
        6
    );
    assert_eq!(teams[0].id, "fifa-43922");
    assert_eq!(teams[0].name, "Argentina");
    assert_eq!(teams[50].id, "fifa-20002");
    assert_eq!(teams[50].name, "Anguilla");
}

#[test]
fn deterministic_prng_vectors_are_stable() {
    assert_eq!(core::hash_string(""), 2_166_136_261);
    assert_eq!(core::hash_string("american"), 3_499_186_239);
    assert_eq!(
        core::hash_string("football-championship-cup-2026:amcup-q-1"),
        1_883_547_680
    );
    assert_eq!(
        core::fifa::hash_string("american"),
        core::hash_string("american")
    );
    assert_eq!(
        core::europe::format::hash_string("american"),
        core::hash_string("american")
    );
    let mut rng = core::create_rng("football-championship-cup-2026:amcup-q-1");
    let expected = [
        0.496_916_797_710_582_6,
        0.168_869_648_594_409_23,
        0.494_789_404_096_081_85,
        0.514_912_344_515_323_6,
        0.162_474_583_601_579_07,
    ];
    for expected in expected {
        assert_close(rng.next_f64(), expected);
    }

    let mut pick_rng = core::create_rng("football-championship-cup-2026:amcup-q-1");
    assert_eq!(core::pick(&mut pick_rng, &["a", "b", "c"]), Some(&"b"));
    assert!(core::pick(&mut pick_rng, &[] as &[&str]).is_none());
}

#[test]
fn round_robin_league_is_deterministic_and_complete() {
    let league = core::create_league(&core::american_teams()[..13], "test-league", None);
    assert_eq!(league.rounds.len(), 13);
    assert_eq!(
        league
            .rounds
            .iter()
            .map(|round| round.matches.len())
            .sum::<usize>(),
        78
    );
    assert!(
        league
            .rounds
            .iter()
            .all(|round| round.bye_team_id.is_some())
    );

    let completed = core::simulate_whole_league(&league, core::DEFAULT_MATCH_VARIANCE).unwrap();
    let again = core::simulate_whole_league(&league, core::DEFAULT_MATCH_VARIANCE).unwrap();
    assert_eq!(completed, again);
    assert!(core::league_info(&completed).complete);
    assert_eq!(core::league_info(&completed).played_count, 78);
    assert!(
        core::league_standings(&completed)
            .iter()
            .all(|row| row.played == 12)
    );
    assert!(core::league_champion(&completed).is_some());

    let schedule_json = serde_json::to_value(core::round_robin_schedule(
        &core::american_teams()[..13]
            .iter()
            .map(|team| team.id.clone())
            .collect::<Vec<_>>(),
    ))
    .unwrap();
    assert!(schedule_json[0]["byeTeamId"].is_string());
    assert_eq!(schedule_json[0]["pairings"].as_array().unwrap().len(), 6);
}

#[test]
fn direct_match_score_serializes_as_plain_json() {
    let teams = core::american_teams();
    let first = teams.iter().find(|team| team.id == "fifa-43901").unwrap();
    let second = teams.iter().find(|team| team.id == "fifa-20002").unwrap();
    let score = core::simulate_match(
        first,
        second,
        "amcup-q-1",
        "football-championship-cup-2026",
        core::DEFAULT_MATCH_VARIANCE,
        true,
    );
    assert_eq!(score.first_goals, 2);
    assert_eq!(score.second_goals, 1);
    assert_eq!(score.winner_side, Some(core::WinnerSide::First));
    let json = serde_json::to_value(&score).unwrap();
    assert_eq!(json["firstGoals"], 2);
    assert_eq!(json["secondGoals"], 1);
    assert_eq!(json["expectedGoalsFirst"], 3.0 + 0.14);
    assert_eq!(json["expectedGoalsSecond"], 0.4);
    assert_eq!(json["winnerSide"], "FIRST");
    assert_eq!(json["decidedBy"], "REGULATION");
    assert!(json.get("extraTimeFirstGoals").is_none());
}

#[test]
fn american_cup_structure_and_whole_simulation_are_stable() {
    let cup = core::create_default_american_cup("football-championship-cup-2026").unwrap();
    assert_eq!(cup.teams.len(), 51);
    assert_eq!(cup.matches.len(), 50);
    assert_eq!(cup.rounds[&core::CupRound::Qualifying].len(), 19);
    assert_eq!(cup.rounds[&core::CupRound::RoundOf32].len(), 16);
    assert_eq!(cup.current_round, core::CupRound::Qualifying);
    assert_eq!(cup.status, core::TournamentStatus::Scheduled);

    let completed = core::simulate_whole_american_cup(&cup, core::DEFAULT_MATCH_VARIANCE).unwrap();
    assert_eq!(completed.status, core::TournamentStatus::Completed);
    assert_eq!(completed.champion_team_id.as_deref(), Some("fifa-43927"));
    assert!(
        completed
            .matches
            .iter()
            .all(|match_| match_.status == core::KnockoutStatus::Completed)
    );

    let first = &completed.matches[0];
    assert_eq!(first.id, "amcup-q-1");
    assert_eq!(first.first_score, Some(2));
    assert_eq!(first.second_score, Some(1));
    assert_eq!(first.expected_goals_first, Some(3.0 + 0.14));
    assert_eq!(first.expected_goals_second, Some(0.4));
    assert_eq!(first.decided_by, Some(core::DecisionType::Regulation));
    assert_eq!(first.winner_team_id.as_deref(), Some("fifa-43901"));

    let serialized = serde_json::to_string(&completed).unwrap();
    assert_eq!(serialized.len(), 33_246);
    assert_eq!(fnv1a64(&serialized), 17_453_844_377_775_195_300);
}

#[test]
fn four_division_league_structure_and_whole_simulation_are_stable() {
    let tournament =
        core::create_default_american_divisional_league("football-four-division-league-2026")
            .unwrap();
    assert_eq!(tournament.divisions.len(), 4);
    assert_eq!(
        tournament
            .divisions
            .iter()
            .map(|division| division.league.teams.len())
            .collect::<Vec<_>>(),
        vec![13, 13, 13, 12]
    );
    assert_eq!(tournament.matches.len(), 26);
    assert_eq!(tournament.status, core::TournamentStatus::Scheduled);
    assert!(
        tournament
            .divisions
            .iter()
            .flat_map(|division| &division.league.rounds)
            .flat_map(|round| &round.matches)
            .all(|match_| match_.first_goals.is_none())
    );

    let completed =
        core::simulate_whole_american_divisional_league(&tournament, core::DEFAULT_MATCH_VARIANCE)
            .unwrap();
    let info = core::divisional_league_info(&completed);
    assert_eq!(info.league_matches_played, 300);
    assert_eq!(info.knockout_matches_played, 26);
    assert_eq!(info.matches_played, 326);
    assert!(info.complete);
    assert_eq!(completed.champion_team_id.as_deref(), Some("fifa-43922"));
    assert_eq!(
        completed
            .matches
            .iter()
            .map(|match_| match_.match_number)
            .collect::<Vec<_>>(),
        (1..=26).collect::<Vec<_>>()
    );

    let movement = core::divisional_movement(&completed, core::DivisionId::A).unwrap();
    assert_eq!(movement.championship_auto_team_ids.len(), 2);
    assert_eq!(movement.playoff_team_ids.len(), 4);
    assert_eq!(movement.relegated_team_ids.len(), 3);
    assert_eq!(movement.relegation_playoff_team_ids.len(), 4);

    let serialized = serde_json::to_string(&completed).unwrap();
    assert_eq!(serialized.len(), 93_981);
    assert_eq!(fnv1a64(&serialized), 9_517_835_138_609_315_574);
}

#[test]
fn three_division_league_structure_and_whole_simulation_are_stable() {
    let tournament =
        core::create_default_american_three_division_league("football-three-division-league-2026")
            .unwrap();
    assert_eq!(tournament.divisions.len(), 3);
    assert_eq!(
        tournament
            .divisions
            .iter()
            .map(|division| division.league.teams.len())
            .collect::<Vec<_>>(),
        vec![16, 16, 19]
    );
    assert_eq!(tournament.matches.len(), 24);
    assert_eq!(tournament.status, core::TournamentStatus::Scheduled);

    let completed = core::simulate_whole_american_three_division_league(
        &tournament,
        core::DEFAULT_MATCH_VARIANCE,
    )
    .unwrap();
    let info = core::three_division_league_info(&completed);
    assert_eq!(info.league_matches_played, 411);
    assert_eq!(info.knockout_matches_played, 24);
    assert_eq!(info.matches_played, 435);
    assert!(info.complete);
    assert_eq!(completed.champion_team_id.as_deref(), Some("fifa-43922"));
    // This repeated number intentionally matches the historical behavior: the
    // three tail constructors are evaluated before the shared array push.
    assert_eq!(
        completed
            .matches
            .iter()
            .rev()
            .take(3)
            .map(|match_| match_.match_number)
            .collect::<Vec<_>>(),
        vec![22, 22, 22]
    );

    let movement = core::three_division_movement(&completed, core::DivisionId::A).unwrap();
    assert_eq!(movement.championship_playoff_team_ids.len(), 4);
    assert_eq!(movement.championship_team_ids.len(), 8);
    assert_eq!(movement.relegated_team_ids.len(), 3);
    assert_eq!(movement.relegation_playoff_team_ids.len(), 4);
    let movement_b = core::three_division_movement(&completed, core::DivisionId::B).unwrap();
    assert_eq!(movement_b.promoted_team_ids.len(), 3);
    assert_eq!(movement_b.playoff_team_ids.len(), 4);

    let serialized = serde_json::to_string(&completed).unwrap();
    assert_eq!(serialized.len(), 111_101);
    assert_eq!(fnv1a64(&serialized), 17_905_257_332_070_749_717);
}

#[test]
fn alternate_seeds_and_variance_remain_deterministic() {
    for (seed, cup_champion, four_champion, three_champion) in [
        ("alt-seed", "fifa-43926", "fifa-43924", "fifa-43922"),
        ("xyz", "fifa-43922", "fifa-43911", "fifa-43921"),
    ] {
        let cup = core::simulate_whole_american_cup(
            &core::create_default_american_cup(seed).unwrap(),
            0.2,
        )
        .unwrap();
        assert_eq!(cup.champion_team_id.as_deref(), Some(cup_champion));

        let four = core::simulate_whole_american_divisional_league(
            &core::create_default_american_divisional_league(seed).unwrap(),
            0.2,
        )
        .unwrap();
        assert_eq!(four.champion_team_id.as_deref(), Some(four_champion));

        let three = core::simulate_whole_american_three_division_league(
            &core::create_default_american_three_division_league(seed).unwrap(),
            0.2,
        )
        .unwrap();
        assert_eq!(three.champion_team_id.as_deref(), Some(three_champion));

        assert_eq!(
            cup,
            core::simulate_whole_american_cup(
                &core::create_default_american_cup(seed).unwrap(),
                0.2,
            )
            .unwrap()
        );
    }
}

#[test]
fn invalid_inputs_return_errors_instead_of_panicking() {
    assert!(core::create_american_cup("bad", &core::american_teams()[..50]).is_err());
    assert!(core::create_american_divisional_league("bad", &core::american_teams()[..50]).is_err());
    assert!(
        core::create_american_three_division_league("bad", &core::american_teams()[..50]).is_err()
    );

    let cup = core::create_default_american_cup("errors").unwrap();
    assert!(core::simulate_american_cup_match(&cup, "missing", 0.35).is_err());
    let four = core::create_default_american_divisional_league("errors").unwrap();
    assert!(core::simulate_divisional_knockout_match(&four, "missing", 0.35).is_err());
    let three = core::create_default_american_three_division_league("errors").unwrap();
    assert!(core::simulate_three_division_knockout_match(&three, "missing", 0.35).is_err());
    assert!(core::three_division_movement(&three, core::DivisionId::D).is_err());
}

fn test_team(id: &str, fifa_rank: f64, total_points: f64) -> core::AmericanTeam {
    core::AmericanTeam {
        id: id.to_string(),
        fifa_team_id: id.to_string(),
        name: id.to_uppercase(),
        country_code: id.to_uppercase(),
        confederation: core::Confederation::CONMEBOL,
        fifa_rank,
        previous_rank: fifa_rank,
        total_points,
        rated_matches: 10,
        flag_url: String::new(),
        ranking_type: core::RankingType::FIFA,
    }
}

fn test_teams() -> Vec<core::AmericanTeam> {
    vec![
        test_team("bra", 5.0, 1700.0),
        test_team("arg", 3.0, 1800.0),
        test_team("uru", 11.0, 1600.0),
        test_team("col", 13.0, 1550.0),
    ]
}

#[test]
fn labels_base36_and_rating_bounds_are_covered() {
    for (round, label) in [
        (core::CupRound::Qualifying, "Qualifying round"),
        (core::CupRound::RoundOf32, "Round of 32"),
        (core::CupRound::RoundOf16, "Round of 16"),
        (core::CupRound::QuarterFinals, "Quarter-finals"),
        (core::CupRound::SemiFinals, "Semi-finals"),
        (core::CupRound::Final, "Final"),
    ] {
        assert_eq!(core::american_cup_round_label(round), label);
    }
    for (stage, label) in [
        (
            core::LeagueKnockoutStage::PromotionPlayoff,
            "Promotion playoffs",
        ),
        (
            core::LeagueKnockoutStage::ChampionshipPlayoff,
            "Championship playoffs",
        ),
        (
            core::LeagueKnockoutStage::RelegationPlayoff,
            "Relegation playoffs",
        ),
        (core::LeagueKnockoutStage::QuarterFinals, "Quarter-finals"),
        (core::LeagueKnockoutStage::SemiFinals, "Semi-finals"),
        (core::LeagueKnockoutStage::Final, "Final"),
    ] {
        assert_eq!(core::league_knockout_stage_label(stage), label);
        assert_eq!(core::three_division_knockout_stage_label(stage), label);
    }

    assert_eq!(core::base36(0), "0");
    assert_eq!(core::base36(35), "z");
    assert_eq!(core::base36(36), "10");

    let low = core::ratings_for(&test_team("low", 300.0, -5_000.0));
    assert_eq!(low.overall, 52.0);
    let high = core::ratings_for(&test_team("high", -20.0, 20_000.0));
    assert_eq!(high.overall, 97.0);
    for ratings in [low, high] {
        assert!((48.0..=99.0).contains(&ratings.attack));
        assert!((48.0..=99.0).contains(&ratings.defense));
        assert!((48.0..=99.0).contains(&ratings.goalkeeper));
    }
}

#[test]
fn generic_league_stepwise_and_edge_paths() {
    let league = core::create_league(&test_teams(), "edge-league", Some("Edge League"));
    assert_eq!(league.name, "Edge League");
    assert!(core::simulate_league_match(&league, "missing", 0.2).is_err());
    assert!(core::simulate_league_round(&league, 99, 0.2).is_err());
    assert!(core::league_champion(&league).is_none());

    let first_match_id = league.rounds[0].matches[0].id.clone();
    let played = core::simulate_league_match(&league, &first_match_id, 0.2).unwrap();
    assert_ne!(played, league);
    let repeated = core::simulate_league_match(&played, &first_match_id, 0.2).unwrap();
    assert_eq!(repeated, played);

    let round_done = core::simulate_league_round(&league, 1, 0.2).unwrap();
    assert!(
        round_done.rounds[0]
            .matches
            .iter()
            .all(|match_| match_.first_goals.is_some())
    );
    assert_eq!(core::league_info(&round_done).played_count, 2);

    let mut corrupted = league.clone();
    corrupted.rounds[0].matches[0].first_team_id = "missing-team".to_string();
    assert!(core::simulate_league_match(&corrupted, &first_match_id, 0.2).is_err());

    let empty = core::create_league(&[], "empty", None);
    assert!(empty.rounds.is_empty());
    assert!(core::league_champion(&empty).is_none());

    let even_schedule = core::round_robin_schedule(&[
        "a".to_string(),
        "b".to_string(),
        "c".to_string(),
        "d".to_string(),
    ]);
    assert_eq!(even_schedule.len(), 3);
    assert!(
        even_schedule
            .iter()
            .all(|round| round.bye_team_id.is_none())
    );
    let odd_schedule =
        core::round_robin_schedule(&["a".to_string(), "b".to_string(), "c".to_string()]);
    let mut byes = odd_schedule
        .iter()
        .filter_map(|round| round.bye_team_id.clone())
        .collect::<Vec<_>>();
    byes.sort();
    assert_eq!(byes, vec!["a", "b", "c"]);
}

#[test]
fn zero_variance_and_decisive_match_branches_are_deterministic() {
    let teams = test_teams();
    let zero_a = core::simulate_match(&teams[0], &teams[1], "zero", "seed", 0.0, false);
    let zero_b = core::simulate_match(&teams[0], &teams[1], "zero", "seed", 0.0, false);
    assert_eq!(zero_a, zero_b);
    assert!(zero_a.winner_side.is_none());

    let penalties = core::simulate_match(&teams[0], &teams[1], "decisive-0", "s1", 0.35, true);
    if penalties.decided_by == core::DecisionType::Penalties {
        assert!(penalties.penalty_first_goals.is_some());
        assert_ne!(
            penalties.penalty_first_goals,
            penalties.penalty_second_goals
        );
    }
    let extra_time = core::simulate_match(&teams[0], &teams[1], "decisive-8", "s1", 0.35, true);
    if extra_time.decided_by == core::DecisionType::ExtraTime {
        assert!(extra_time.extra_time_first_goals.is_some());
        assert!(extra_time.penalty_first_goals.is_none());
    }
}

#[test]
fn cup_stepwise_info_and_noop_paths() {
    let cup = core::create_default_american_cup("cup-stepwise").unwrap();
    let initial = core::american_cup_info(&cup);
    assert_eq!(initial.matches_played, 0);
    assert_eq!(initial.goals, 0);
    assert_eq!(initial.average_goals, 0.0);
    assert!(!initial.complete);

    let r32_id = cup.rounds[&core::CupRound::RoundOf32][0].clone();
    let incomplete = core::simulate_american_cup_match(&cup, &r32_id, 0.2).unwrap();
    assert_eq!(incomplete, cup);

    let qualifying_id = cup.rounds[&core::CupRound::Qualifying][0].clone();
    let played = core::simulate_american_cup_match(&cup, &qualifying_id, 0.2).unwrap();
    assert_ne!(played, cup);
    let repeated = core::simulate_american_cup_match(&played, &qualifying_id, 0.2).unwrap();
    assert_eq!(repeated, played);

    let round_done =
        core::simulate_american_cup_round(&cup, core::CupRound::Qualifying, 0.2).unwrap();
    let info = core::american_cup_info(&round_done);
    assert_eq!(info.matches_played, 19);
    assert!(info.goals > 0);
    assert!(info.average_goals > 0.0);

    let mut corrupted = cup.clone();
    corrupted.matches[0].first_team_id = Some("missing-team".to_string());
    assert!(core::simulate_american_cup_match(&corrupted, &qualifying_id, 0.2).is_err());

    let direct = core::simulate_whole_default_american_cup("cup-default-wrapper").unwrap();
    assert!(direct.champion_team_id.is_some());
    let direct_info = core::american_cup_info(&direct);
    assert!(direct_info.complete);
    assert_eq!(direct_info.matches_played, 50);
}

#[test]
fn four_division_stepwise_noop_and_incomplete_paths() {
    let tournament = core::create_default_american_divisional_league("four-stepwise").unwrap();
    let first_match_id = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let played = core::simulate_divisional_league_match(
        &tournament,
        core::DivisionId::A,
        &first_match_id,
        0.2,
    )
    .unwrap();
    assert_ne!(played, tournament);
    let repeated =
        core::simulate_divisional_league_match(&played, core::DivisionId::A, &first_match_id, 0.2)
            .unwrap();
    assert_eq!(repeated, played);

    let round_done = core::simulate_divisional_league_round(&tournament, 1, 0.2).unwrap();
    assert!(round_done.divisions.iter().all(|division| {
        division.league.rounds[0]
            .matches
            .iter()
            .all(|match_| match_.first_goals.is_some())
    }));

    let mut missing_division = tournament.clone();
    missing_division
        .divisions
        .retain(|division| division.id != core::DivisionId::A);
    assert!(
        core::simulate_divisional_league_match(
            &missing_division,
            core::DivisionId::A,
            &first_match_id,
            0.2,
        )
        .is_err()
    );
    assert!(core::divisional_movement(&missing_division, core::DivisionId::A).is_err());

    let incomplete = core::simulate_divisional_knockout_match(&tournament, "a-cp-1", 0.2).unwrap();
    assert_eq!(incomplete, tournament);
    let initial_movement = core::divisional_movement(&tournament, core::DivisionId::B).unwrap();
    assert_eq!(initial_movement.relegated_team_ids.len(), 2);

    let league_done = core::simulate_whole_divisional_league(&tournament, 0.2).unwrap();
    let ready_id = league_done
        .matches
        .iter()
        .find(|match_| match_.first_team_id.is_some() && match_.second_team_id.is_some())
        .unwrap()
        .id
        .clone();
    let knockout_played =
        core::simulate_divisional_knockout_match(&league_done, &ready_id, 0.2).unwrap();
    assert_ne!(knockout_played, league_done);
    let knockout_repeated =
        core::simulate_divisional_knockout_match(&knockout_played, &ready_id, 0.2).unwrap();
    assert_eq!(knockout_repeated, knockout_played);

    let completed = core::simulate_entire_divisional_knockout(&knockout_played, 0.2).unwrap();
    assert!(completed.champion_team_id.is_some());
    let direct = core::simulate_whole_default_american_divisional_league("four-default").unwrap();
    assert!(direct.champion_team_id.is_some());
}

#[test]
fn three_division_stepwise_noop_and_incomplete_paths() {
    let tournament = core::create_default_american_three_division_league("three-stepwise").unwrap();
    let first_match_id = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let played = core::simulate_three_division_league_match(
        &tournament,
        core::DivisionId::A,
        &first_match_id,
        0.2,
    )
    .unwrap();
    assert_ne!(played, tournament);
    let repeated = core::simulate_three_division_league_match(
        &played,
        core::DivisionId::A,
        &first_match_id,
        0.2,
    )
    .unwrap();
    assert_eq!(repeated, played);

    let round_done = core::simulate_three_division_league_round(&tournament, 1, 0.2).unwrap();
    assert!(round_done.divisions.iter().all(|division| {
        division.league.rounds[0]
            .matches
            .iter()
            .all(|match_| match_.first_goals.is_some())
    }));

    let mut missing_division = tournament.clone();
    missing_division
        .divisions
        .retain(|division| division.id != core::DivisionId::A);
    assert!(
        core::simulate_three_division_league_match(
            &missing_division,
            core::DivisionId::A,
            &first_match_id,
            0.2,
        )
        .is_err()
    );
    assert!(core::three_division_movement(&missing_division, core::DivisionId::A).is_err());

    let incomplete =
        core::simulate_three_division_knockout_match(&tournament, "a-cp-1", 0.2).unwrap();
    assert_eq!(incomplete, tournament);
    let initial_movement = core::three_division_movement(&tournament, core::DivisionId::A).unwrap();
    assert_eq!(initial_movement.relegated_team_ids.len(), 2);
    assert_eq!(initial_movement.championship_team_ids.len(), 6);

    let league_done = core::simulate_whole_three_division_league(&tournament, 0.2).unwrap();
    let ready_id = league_done
        .matches
        .iter()
        .find(|match_| match_.first_team_id.is_some() && match_.second_team_id.is_some())
        .unwrap()
        .id
        .clone();
    let knockout_played =
        core::simulate_three_division_knockout_match(&league_done, &ready_id, 0.2).unwrap();
    assert_ne!(knockout_played, league_done);
    let knockout_repeated =
        core::simulate_three_division_knockout_match(&knockout_played, &ready_id, 0.2).unwrap();
    assert_eq!(knockout_repeated, knockout_played);

    let completed = core::simulate_entire_three_division_knockout(&knockout_played, 0.2).unwrap();
    assert!(completed.champion_team_id.is_some());
    let direct =
        core::simulate_whole_default_american_three_division_league("three-default").unwrap();
    assert!(direct.champion_team_id.is_some());
}
