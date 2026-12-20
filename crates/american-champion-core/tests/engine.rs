use american_champion_core as core;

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
fn deterministic_prng_matches_typescript_engine() {
    assert_eq!(core::hash_string(""), 2_166_136_261);
    assert_eq!(core::hash_string("american"), 3_499_186_239);
    assert_eq!(
        core::hash_string("american-championship-cup-2026:amcup-q-1"),
        1_581_145_291
    );
    let mut rng = core::create_rng("american-championship-cup-2026:amcup-q-1");
    let expected = [
        0.407_815_124_606_713_65,
        0.926_732_716_616_243_1,
        0.136_108_582_839_369_77,
        0.077_700_710_855_424_4,
        0.060_985_038_988_292_22,
    ];
    for expected in expected {
        assert_close(rng.next_f64(), expected);
    }

    let mut pick_rng = core::create_rng("american-championship-cup-2026:amcup-q-1");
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
fn direct_match_score_serializes_like_typescript() {
    let teams = core::american_teams();
    let first = teams.iter().find(|team| team.id == "fifa-43901").unwrap();
    let second = teams.iter().find(|team| team.id == "fifa-20002").unwrap();
    let score = core::simulate_match(
        first,
        second,
        "amcup-q-1",
        "american-championship-cup-2026",
        core::DEFAULT_MATCH_VARIANCE,
        true,
    );
    assert_eq!(score.first_goals, 1);
    assert_eq!(score.second_goals, 0);
    assert_eq!(score.winner_side, Some(core::WinnerSide::First));
    let json = serde_json::to_value(&score).unwrap();
    assert_eq!(json["firstGoals"], 1);
    assert_eq!(json["secondGoals"], 0);
    assert_eq!(json["expectedGoalsFirst"], 2.96);
    assert_eq!(json["expectedGoalsSecond"], 0.65);
    assert_eq!(json["winnerSide"], "FIRST");
    assert_eq!(json["decidedBy"], "REGULATION");
    assert!(json.get("extraTimeFirstGoals").is_none());
}

#[test]
fn american_cup_structure_and_whole_simulation_are_stable() {
    let cup = core::create_default_american_cup("american-championship-cup-2026").unwrap();
    assert_eq!(cup.teams.len(), 51);
    assert_eq!(cup.matches.len(), 50);
    assert_eq!(cup.rounds[&core::CupRound::Qualifying].len(), 19);
    assert_eq!(cup.rounds[&core::CupRound::RoundOf32].len(), 16);
    assert_eq!(cup.current_round, core::CupRound::Qualifying);
    assert_eq!(cup.status, core::TournamentStatus::Scheduled);

    let completed = core::simulate_whole_american_cup(&cup, core::DEFAULT_MATCH_VARIANCE).unwrap();
    assert_eq!(completed.status, core::TournamentStatus::Completed);
    assert_eq!(completed.champion_team_id.as_deref(), Some("fifa-43899"));
    assert!(
        completed
            .matches
            .iter()
            .all(|match_| match_.status == core::KnockoutStatus::Completed)
    );

    let first = &completed.matches[0];
    assert_eq!(first.id, "amcup-q-1");
    assert_eq!(first.first_score, Some(1));
    assert_eq!(first.second_score, Some(0));
    assert_eq!(first.expected_goals_first, Some(2.96));
    assert_eq!(first.expected_goals_second, Some(0.65));
    assert_eq!(first.decided_by, Some(core::DecisionType::Regulation));
    assert_eq!(first.winner_team_id.as_deref(), Some("fifa-43901"));

    let serialized = serde_json::to_string(&completed).unwrap();
    assert_eq!(serialized.len(), 33_620);
    assert_eq!(fnv1a64(&serialized), 5_875_577_946_454_880_303);
}

#[test]
fn four_division_league_structure_and_whole_simulation_are_stable() {
    let tournament =
        core::create_default_american_divisional_league("american-four-division-league-2026")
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
    assert_eq!(completed.champion_team_id.as_deref(), Some("fifa-43924"));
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
    assert_eq!(serialized.len(), 94_192);
    assert_eq!(fnv1a64(&serialized), 1_509_620_676_689_411_284);
}

#[test]
fn three_division_league_structure_and_whole_simulation_are_stable() {
    let tournament =
        core::create_default_american_three_division_league("american-three-division-league-2026")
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
    assert_eq!(completed.champion_team_id.as_deref(), Some("fifa-43911"));
    // This repeated number intentionally matches the TypeScript engine: its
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
    assert_eq!(serialized.len(), 110_753);
    assert_eq!(fnv1a64(&serialized), 10_994_120_599_725_434_553);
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
