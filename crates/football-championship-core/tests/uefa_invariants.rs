use football_championship_core::types::{CompetitionFormat, Confederation, TournamentStatus};
use football_championship_core::uefa;
use std::collections::{BTreeMap, BTreeSet};

#[test]
fn uefa_snapshot_contains_55_officially_ranked_teams_in_rank_order() {
    let teams = uefa::uefa_teams();
    assert_eq!(teams.len(), uefa::UEFA_TEAM_COUNT);
    assert_eq!(teams.len(), 55);
    assert!(
        teams
            .iter()
            .all(|team| team.confederation == Confederation::UEFA)
    );
    assert!(
        teams
            .windows(2)
            .all(|pair| pair[0].fifa_rank < pair[1].fifa_rank)
    );
    assert_eq!(teams[0].name, "Spain");
    assert_eq!(teams[0].fifa_rank, 1.0);
    assert_eq!(teams[54].name, "San Marino");
    let ids = teams
        .iter()
        .map(|team| team.id.as_str())
        .collect::<BTreeSet<_>>();
    assert_eq!(ids.len(), 55);
}

#[test]
fn uefa_cup_has_23_qualifiers_feeding_a_seeded_round_of_32() {
    let cup = uefa::create_default_uefa_cup("uefa-cup-structure").unwrap();
    let teams = uefa::uefa_teams();
    assert_eq!(cup.format, CompetitionFormat::UefaCup);
    assert_eq!(cup.teams.len(), 55);
    assert_eq!(cup.matches.len(), uefa::UEFA_CUP_TOTAL_MATCHES);
    assert_eq!(cup.matches.len(), 54);
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::Qualifying].len(),
        23
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::RoundOf32].len(),
        16
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::RoundOf16].len(),
        8
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::QuarterFinals].len(),
        4
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::SemiFinals].len(),
        2
    );
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::Final].len(),
        1
    );

    let first_qualifier = cup
        .matches
        .iter()
        .find(|match_| match_.id == "uefacup-q-1")
        .unwrap();
    assert_eq!(
        first_qualifier.first_team_id.as_deref(),
        Some(teams[9].id.as_str())
    );
    assert_eq!(
        first_qualifier.second_team_id.as_deref(),
        Some(teams[54].id.as_str())
    );
    let last_qualifier = cup
        .matches
        .iter()
        .find(|match_| match_.id == "uefacup-q-23")
        .unwrap();
    assert_eq!(
        last_qualifier.first_team_id.as_deref(),
        Some(teams[31].id.as_str())
    );
    assert_eq!(
        last_qualifier.second_team_id.as_deref(),
        Some(teams[32].id.as_str())
    );

    let r32_prefilled = cup
        .matches
        .iter()
        .filter(|match_| match_.round == football_championship_core::CupRound::RoundOf32)
        .map(|match_| {
            usize::from(match_.first_team_id.is_some())
                + usize::from(match_.second_team_id.is_some())
        })
        .sum::<usize>();
    assert_eq!(r32_prefilled, uefa::UEFA_CUP_AUTO_SEEDS);
}

#[test]
fn uefa_cup_completes_deterministically_with_one_champion() {
    let seed = "uefa-cup-deterministic";
    let cup = uefa::create_default_uefa_cup(seed).unwrap();
    let completed = uefa::simulate_whole_uefa_cup(&cup, 0.35).unwrap();
    let replay = uefa::simulate_whole_uefa_cup(&cup, 0.35).unwrap();
    assert_eq!(completed, replay);
    assert_eq!(completed.status, TournamentStatus::Completed);
    assert!(completed.champion_team_id.is_some());
    assert!(
        completed
            .matches
            .iter()
            .all(|match_| match_.winner_team_id.is_some())
    );
    let info = uefa::uefa_cup_info(&completed);
    assert!(info.complete);
    assert_eq!(info.matches_played, 54);
    assert_eq!(info.matches_total, 54);
    assert!(
        completed
            .champion_team_id
            .is_some_and(|champion| { completed.teams.iter().any(|team| team.id == champion) })
    );
}

#[test]
fn uefa_divisions_are_three_double_round_robin_leagues_of_20_20_15() {
    let tournament =
        uefa::create_default_uefa_divisional_league("uefa-divisions-structure").unwrap();
    uefa::validate_uefa_divisional_league(&tournament).unwrap();
    assert_eq!(
        tournament.format,
        CompetitionFormat::UefaThreeDivisionLeague
    );
    assert_eq!(tournament.season, 1);
    assert_eq!(tournament.teams.len(), 55);
    assert_eq!(tournament.divisions.len(), 3);

    let teams = uefa::uefa_teams();
    for (division_index, division) in tournament.divisions.iter().enumerate() {
        let expected_size = uefa::UEFA_DIVISION_SIZES[division_index];
        assert_eq!(division.league.teams.len(), expected_size);
        assert_eq!(
            division.league.rounds.len(),
            uefa::UEFA_DIVISION_ROUNDS[division_index]
        );
        assert_eq!(
            division
                .league
                .rounds
                .iter()
                .map(|round| round.matches.len())
                .sum::<usize>(),
            uefa::UEFA_DIVISION_MATCH_COUNTS[division_index]
        );
        if expected_size % 2 == 0 {
            assert!(
                division
                    .league
                    .rounds
                    .iter()
                    .all(|round| round.bye_team_id.is_none())
            );
        } else {
            assert!(
                division
                    .league
                    .rounds
                    .iter()
                    .all(|round| round.bye_team_id.is_some())
            );
        }
        let expected_start = uefa::UEFA_DIVISION_SIZES[..division_index]
            .iter()
            .sum::<usize>();
        let expected_first = &teams[expected_start];
        assert_eq!(division.league.teams[0].id, expected_first.id);

        let mut pair_counts = BTreeMap::new();
        let mut oriented_counts = BTreeMap::new();
        for round in &division.league.rounds {
            let mut seen = BTreeSet::new();
            for match_ in &round.matches {
                assert!(seen.insert(match_.first_team_id.as_str()));
                assert!(seen.insert(match_.second_team_id.as_str()));
                let unordered = if match_.first_team_id < match_.second_team_id {
                    (
                        match_.first_team_id.as_str(),
                        match_.second_team_id.as_str(),
                    )
                } else {
                    (
                        match_.second_team_id.as_str(),
                        match_.first_team_id.as_str(),
                    )
                };
                *pair_counts.entry(unordered).or_insert(0usize) += 1;
                *oriented_counts
                    .entry((
                        match_.first_team_id.as_str(),
                        match_.second_team_id.as_str(),
                    ))
                    .or_insert(0usize) += 1;
            }
            assert_eq!(
                seen.len(),
                expected_size - usize::from(expected_size % 2 == 1)
            );
        }
        assert_eq!(pair_counts.len(), expected_size * (expected_size - 1) / 2);
        assert!(pair_counts.values().all(|count| *count == 2));
        assert!(oriented_counts.values().all(|count| *count == 1));
    }

    let info = uefa::uefa_divisional_league_info(&tournament);
    assert_eq!(info.match_count, 970);
    assert_eq!(info.played_count, 0);
    assert!(!info.complete);
}

#[test]
fn uefa_divisions_complete_and_apply_direct_three_up_three_down_movement() {
    let tournament =
        uefa::create_default_uefa_divisional_league("uefa-divisions-movement").unwrap();
    assert!(uefa::advance_uefa_divisional_season(&tournament, None).is_err());

    let completed = uefa::simulate_whole_uefa_divisional_league(&tournament, 0.35).unwrap();
    let replay = uefa::simulate_whole_uefa_divisional_league(&tournament, 0.35).unwrap();
    assert_eq!(completed, replay);
    assert_eq!(completed.status, TournamentStatus::Completed);
    assert!(completed.champion_team_id.is_some());
    let info = uefa::uefa_divisional_league_info(&completed);
    assert!(info.complete);
    assert_eq!(info.played_count, 970);
    assert_eq!(info.completed_divisions, 3);

    let movement_a =
        uefa::uefa_division_movement(&completed, football_championship_core::DivisionId::A)
            .unwrap();
    let movement_b =
        uefa::uefa_division_movement(&completed, football_championship_core::DivisionId::B)
            .unwrap();
    let movement_c =
        uefa::uefa_division_movement(&completed, football_championship_core::DivisionId::C)
            .unwrap();
    assert!(movement_a.promoted_team_ids.is_empty());
    assert_eq!(movement_a.relegated_team_ids.len(), 3);
    assert_eq!(movement_b.promoted_team_ids.len(), 3);
    assert_eq!(movement_b.relegated_team_ids.len(), 3);
    assert_eq!(movement_c.promoted_team_ids.len(), 3);
    assert!(movement_c.relegated_team_ids.is_empty());

    let season_two = uefa::advance_uefa_divisional_season(&completed, None).unwrap();
    uefa::validate_uefa_divisional_league(&season_two).unwrap();
    assert_eq!(season_two.season, 2);
    assert_eq!(season_two.status, TournamentStatus::Scheduled);
    let division_members = |index: usize| {
        season_two.divisions[index]
            .league
            .teams
            .iter()
            .map(|team| team.id.as_str())
            .collect::<BTreeSet<_>>()
    };
    let division_a = division_members(0);
    let division_b = division_members(1);
    let division_c = division_members(2);
    assert!(
        movement_b
            .promoted_team_ids
            .iter()
            .all(|id| division_a.contains(id.as_str()))
    );
    assert!(
        movement_a
            .relegated_team_ids
            .iter()
            .all(|id| division_b.contains(id.as_str()))
    );
    assert!(
        movement_c
            .promoted_team_ids
            .iter()
            .all(|id| division_b.contains(id.as_str()))
    );
    assert!(
        movement_b
            .relegated_team_ids
            .iter()
            .all(|id| division_c.contains(id.as_str()))
    );
}

#[test]
fn uefa_formats_validate_team_counts_and_unknown_entities() {
    assert!(uefa::create_uefa_cup("bad", &uefa::uefa_teams()[..54]).is_err());
    assert!(uefa::create_uefa_divisional_league("bad", &uefa::uefa_teams()[..54]).is_err());

    let cup = uefa::create_default_uefa_cup("errors").unwrap();
    assert!(uefa::simulate_uefa_cup_match(&cup, "missing", 0.35).is_err());

    let divisions = uefa::create_default_uefa_divisional_league("errors").unwrap();
    assert!(
        uefa::simulate_uefa_divisional_match(
            &divisions,
            football_championship_core::DivisionId::D,
            "missing",
            0.35,
        )
        .is_err()
    );
    assert!(
        uefa::simulate_uefa_divisional_match(
            &divisions,
            football_championship_core::DivisionId::A,
            "missing",
            0.35,
        )
        .is_err()
    );
}
