use football_championship_core::fifa as core;
use football_championship_core::fifa::types::*;

fn configuration() -> TournamentConfiguration {
    core::default_configuration(2026, "engine-test-seed")
}

#[test]
fn creates_a_mathematically_valid_211_team_tournament_shell() {
    let tournament = core::create_tournament(core::associations(), configuration()).unwrap();
    let validation = core::validate_tournament(&tournament);
    assert!(validation.errors.is_empty(), "{:?}", validation.errors);
    assert!(validation.valid);
    assert_eq!(validation.counts.associations, 211);
    assert_eq!(validation.counts.preliminary_entrants, 166);
    assert_eq!(validation.counts.direct_qualifiers, 45);
    assert_eq!(validation.counts.preliminary_matches, 83);
    assert_eq!(validation.counts.knockout_matches, 127);
    assert_eq!(validation.counts.total_matches, 210);
}

#[test]
fn allocates_preliminary_fixtures_regionally_with_worse_ranked_hosts() {
    let allocation =
        core::allocate_preliminary(core::associations(), "test-tournament", 2026).unwrap();
    assert_eq!(allocation.matches.len(), 83);
    assert_eq!(allocation.groups.len(), 7);
    for match_ in &allocation.matches {
        let home = core::associations()
            .iter()
            .find(|team| Some(&team.id) == match_.home_entry_id.as_ref())
            .expect("home association");
        let away = core::associations()
            .iter()
            .find(|team| Some(&team.id) == match_.away_entry_id.as_ref())
            .expect("away association");
        assert!(home.fifa_rank > away.fifa_rank);
    }
}

#[test]
fn uses_a_recursive_seeded_placement_that_separates_top_seeds() {
    let positions = core::seeded_positions(128).unwrap();
    assert_eq!(positions.len(), 128);
    let unique: std::collections::BTreeSet<_> = positions.iter().collect();
    assert_eq!(unique.len(), 128);
    assert_eq!(positions[0], 1);
    let index_of = |seed: usize| positions.iter().position(|p| *p == seed).unwrap();
    assert!(index_of(1) < 64);
    assert!(index_of(2) >= 64);
    assert!(index_of(3) >= 64);
    assert!(index_of(4) < 64);
    let quarter = |seed: usize| index_of(seed) / 32;
    let quarters: std::collections::BTreeSet<_> =
        [5usize, 6, 7, 8].iter().map(|s| quarter(*s)).collect();
    assert_eq!(quarters.len(), 4);
}

#[test]
fn produces_a_complete_valid_tournament_with_one_champion_and_210_eliminated() {
    let initial = core::create_tournament(core::associations(), configuration()).unwrap();
    let completed = core::simulate_whole_tournament(&initial, core::associations()).unwrap();
    let validation = core::validate_tournament(&completed);
    assert!(validation.errors.is_empty(), "{:?}", validation.errors);
    assert!(validation.valid);
    assert_eq!(completed.core.status, TournamentStatus::COMPLETED);
    assert_eq!(validation.counts.champion, 1);
    assert_eq!(validation.counts.eliminated, 210);
    assert!(
        completed
            .core
            .matches
            .values()
            .all(|match_| match_.status == MatchStatus::COMPLETED)
    );
}

#[test]
fn compresses_qualified_teams_into_ordered_main_bracket_seeds() {
    let tournament = core::create_tournament(core::associations(), configuration()).unwrap();
    let tournament =
        core::simulate_round(&tournament, core::associations(), Some(Round::PRELIMINARY)).unwrap();
    let mut qualified = tournament
        .core
        .entries
        .values()
        .filter(|entry| entry.main_bracket_seed.is_some())
        .collect::<Vec<_>>();
    assert_eq!(qualified.len(), 128);
    let mut seeds = qualified
        .iter()
        .map(|entry| entry.main_bracket_seed.unwrap())
        .collect::<Vec<_>>();
    seeds.sort_unstable();
    assert_eq!(seeds, (1..=128).collect::<Vec<_>>());
    qualified.sort_by_key(|entry| entry.main_bracket_seed.unwrap());
    for index in 1..qualified.len() {
        assert!(qualified[index].original_fifa_rank > qualified[index - 1].original_fifa_rank);
    }
}

#[test]
fn is_deterministic_for_the_same_random_seed() {
    let results = |seed: &str| {
        let tournament = core::create_tournament(
            core::associations(),
            core::default_configuration(2026, seed),
        )
        .unwrap();
        let tournament =
            core::simulate_whole_tournament(&tournament, core::associations()).unwrap();
        tournament
            .core
            .matches
            .values()
            .map(|match_| {
                (
                    match_.id.clone(),
                    match_.home_score,
                    match_.away_score,
                    match_.penalty_home_score,
                    match_.penalty_away_score,
                    match_.winner_entry_id.clone(),
                )
            })
            .collect::<Vec<_>>()
    };
    assert_eq!(results("engine-test-seed"), results("engine-test-seed"));
}

#[test]
fn restores_a_round_snapshot_when_resetting_that_round() {
    let tournament = core::create_tournament(core::associations(), configuration()).unwrap();
    let before = tournament.clone();
    let first_id = tournament.core.rounds[&Round::PRELIMINARY][0].clone();
    let tournament = core::simulate_match(&tournament, &first_id, core::associations()).unwrap();
    assert_eq!(
        tournament.core.matches[&first_id].status,
        MatchStatus::COMPLETED
    );
    let tournament = core::reset_round(&tournament, Round::PRELIMINARY).unwrap();
    assert_eq!(
        tournament.core.matches[&first_id].status,
        before.core.matches[&first_id].status
    );
    assert_eq!(tournament.core.entries, before.core.entries);
}

#[test]
fn can_decide_drawn_matches_by_penalties_and_records_shootout_statistics() {
    let strong = &core::associations()[0];
    let weak = &core::associations()[210];
    let settings = SimulationSettings {
        realism: Realism::BALANCED,
        upset_frequency: UpsetFrequency::HIGH,
        home_advantage: HomeAdvantage::OFF,
        team_form: false,
        extra_time: true,
        penalties: true,
    };
    let mut decided = false;
    for index in 0..100 {
        if decided {
            break;
        }
        let result = core::simulate_football_match(
            strong,
            weak,
            &settings,
            &format!("penalty-search-{index}"),
            true,
        );
        if result.decided_by == DecisionType::PENALTIES {
            decided = true;
            assert_ne!(result.penalty_home_score, result.penalty_away_score);
        }
    }
    assert!(decided);
}

#[test]
fn allows_realistic_lower_ranked_winners_instead_of_guaranteeing_favorites() {
    let favorite = &core::associations()[0];
    let outsider = &core::associations()[210];
    let settings = SimulationSettings {
        realism: Realism::BALANCED,
        upset_frequency: UpsetFrequency::HIGH,
        home_advantage: HomeAdvantage::STRONG,
        team_form: true,
        extra_time: true,
        penalties: true,
    };
    let mut upset = false;
    for index in 0..100 {
        if upset {
            break;
        }
        let result = core::simulate_football_match(
            favorite,
            outsider,
            &settings,
            &format!("upset-search-{index}"),
            false,
        );
        upset = result.winner_side == core::WinnerSide::AWAY;
    }
    assert!(upset);
}

#[test]
fn computes_tournament_statistics_and_upset_records() {
    let completed = core::create_tournament(core::associations(), configuration())
        .and_then(|tournament| core::simulate_whole_tournament(&tournament, core::associations()))
        .unwrap();
    let statistics = core::compute_statistics(&completed, core::associations());
    assert_eq!(statistics.completed_matches, 210);
    assert!(statistics.total_goals > 0);
    assert_eq!(statistics.home_wins + statistics.away_wins, 210);
    assert!(statistics.goals_by_entry.len() > 128);
    assert!(core::ROUND_SEQUENCE.contains(&completed.core.current_round));
}
