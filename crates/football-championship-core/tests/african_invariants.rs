use football_championship_core::african;
use football_championship_core::types::{CompetitionFormat, Confederation, TournamentStatus};
use std::collections::{BTreeMap, BTreeSet};

#[test]
fn caf_snapshot_contains_54_officially_ranked_teams_in_rank_order() {
    let teams = african::african_teams();
    assert_eq!(teams.len(), african::AFRICAN_TEAM_COUNT);
    assert_eq!(teams.len(), 54);
    assert!(
        teams
            .iter()
            .all(|team| team.confederation == Confederation::CAF)
    );
    assert!(
        teams
            .windows(2)
            .all(|pair| pair[0].fifa_rank < pair[1].fifa_rank)
    );
    assert_eq!(teams[0].name, "Morocco");
    assert_eq!(teams[0].fifa_rank, 7.0);
    assert_eq!(teams[53].name, "Seychelles");
    let ids = teams
        .iter()
        .map(|team| team.id.as_str())
        .collect::<BTreeSet<_>>();
    assert_eq!(ids.len(), 54);
}

#[test]
fn african_cup_has_22_qualifiers_feeding_a_seeded_round_of_32() {
    let cup = african::create_default_african_cup("caf-cup-structure").unwrap();
    let teams = african::african_teams();
    assert_eq!(cup.format, CompetitionFormat::AfricanCup);
    assert_eq!(cup.teams.len(), 54);
    assert_eq!(cup.matches.len(), african::AFRICAN_CUP_TOTAL_MATCHES);
    assert_eq!(cup.matches.len(), 53);
    assert_eq!(
        cup.rounds[&football_championship_core::CupRound::Qualifying].len(),
        22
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
        .find(|match_| match_.id == "cafcup-q-1")
        .unwrap();
    assert_eq!(
        first_qualifier.first_team_id.as_deref(),
        Some(teams[10].id.as_str())
    );
    assert_eq!(
        first_qualifier.second_team_id.as_deref(),
        Some(teams[53].id.as_str())
    );
    let last_qualifier = cup
        .matches
        .iter()
        .find(|match_| match_.id == "cafcup-q-22")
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
    assert_eq!(r32_prefilled, african::AFRICAN_CUP_AUTO_SEEDS);
}

#[test]
fn african_cup_completes_deterministically_with_one_champion() {
    let seed = "caf-cup-deterministic";
    let cup = african::create_default_african_cup(seed).unwrap();
    let completed = african::simulate_whole_african_cup(&cup, 0.35).unwrap();
    let replay = african::simulate_whole_african_cup(&cup, 0.35).unwrap();
    assert_eq!(completed, replay);
    assert_eq!(completed.status, TournamentStatus::Completed);
    assert!(completed.champion_team_id.is_some());
    assert!(
        completed
            .matches
            .iter()
            .all(|match_| match_.winner_team_id.is_some())
    );
    let info = african::african_cup_info(&completed);
    assert!(info.complete);
    assert_eq!(info.matches_played, 53);
    assert_eq!(info.matches_total, 53);
    assert!(
        completed
            .champion_team_id
            .is_some_and(|champion| { completed.teams.iter().any(|team| team.id == champion) })
    );
}

#[test]
fn african_divisions_are_three_double_round_robin_leagues_of_18() {
    let tournament =
        african::create_default_african_divisional_league("caf-divisions-structure").unwrap();
    african::validate_african_divisional_league(&tournament).unwrap();
    assert_eq!(
        tournament.format,
        CompetitionFormat::AfricanThreeDivisionLeague
    );
    assert_eq!(tournament.season, 1);
    assert_eq!(tournament.teams.len(), 54);
    assert_eq!(tournament.divisions.len(), 3);

    let teams = african::african_teams();
    for (division_index, division) in tournament.divisions.iter().enumerate() {
        assert_eq!(division.league.teams.len(), 18);
        assert_eq!(division.league.rounds.len(), 34);
        assert_eq!(
            division
                .league
                .rounds
                .iter()
                .map(|round| round.matches.len())
                .sum::<usize>(),
            306
        );
        assert!(
            division
                .league
                .rounds
                .iter()
                .all(|round| round.bye_team_id.is_none())
        );
        let expected_first = &teams[division_index * 18];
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
            assert_eq!(seen.len(), 18);
        }
        assert_eq!(pair_counts.len(), 18 * 17 / 2);
        assert!(pair_counts.values().all(|count| *count == 2));
        assert!(oriented_counts.values().all(|count| *count == 1));
    }

    let info = african::african_divisional_league_info(&tournament);
    assert_eq!(info.match_count, 918);
    assert_eq!(info.played_count, 0);
    assert!(!info.complete);
}

#[test]
fn african_divisions_complete_and_apply_direct_three_up_three_down_movement() {
    let tournament =
        african::create_default_african_divisional_league("caf-divisions-movement").unwrap();
    assert!(african::advance_african_divisional_season(&tournament, None).is_err());

    let completed = african::simulate_whole_african_divisional_league(&tournament, 0.35).unwrap();
    let replay = african::simulate_whole_african_divisional_league(&tournament, 0.35).unwrap();
    assert_eq!(completed, replay);
    assert_eq!(completed.status, TournamentStatus::Completed);
    assert!(completed.champion_team_id.is_some());
    let info = african::african_divisional_league_info(&completed);
    assert!(info.complete);
    assert_eq!(info.played_count, 918);
    assert_eq!(info.completed_divisions, 3);

    let movement_a =
        african::african_division_movement(&completed, football_championship_core::DivisionId::A)
            .unwrap();
    let movement_b =
        african::african_division_movement(&completed, football_championship_core::DivisionId::B)
            .unwrap();
    let movement_c =
        african::african_division_movement(&completed, football_championship_core::DivisionId::C)
            .unwrap();
    assert!(movement_a.promoted_team_ids.is_empty());
    assert_eq!(movement_a.relegated_team_ids.len(), 3);
    assert_eq!(movement_b.promoted_team_ids.len(), 3);
    assert_eq!(movement_b.relegated_team_ids.len(), 3);
    assert_eq!(movement_c.promoted_team_ids.len(), 3);
    assert!(movement_c.relegated_team_ids.is_empty());

    let season_two = african::advance_african_divisional_season(&completed, None).unwrap();
    african::validate_african_divisional_league(&season_two).unwrap();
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
fn african_formats_validate_team_counts_and_unknown_entities() {
    assert!(african::create_african_cup("bad", &african::african_teams()[..53]).is_err());
    assert!(
        african::create_african_divisional_league("bad", &african::african_teams()[..53]).is_err()
    );

    let cup = african::create_default_african_cup("errors").unwrap();
    assert!(african::simulate_african_cup_match(&cup, "missing", 0.35).is_err());

    let divisions = african::create_default_african_divisional_league("errors").unwrap();
    assert!(
        african::simulate_african_divisional_match(
            &divisions,
            football_championship_core::DivisionId::D,
            "missing",
            0.35,
        )
        .is_err()
    );
    assert!(
        african::simulate_african_divisional_match(
            &divisions,
            football_championship_core::DivisionId::A,
            "missing",
            0.35,
        )
        .is_err()
    );
}
