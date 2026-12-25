#![cfg(target_arch = "wasm32")]

use football_championship_core::fifa as core;
use football_championship_wasm::fifa_api as wasm;
use serde::{Serialize, de::DeserializeOwned};
use serde_json::Value;
use wasm_bindgen::JsValue;
use wasm_bindgen_test::wasm_bindgen_test;

fn to_js<T: Serialize + ?Sized>(value: &T) -> JsValue {
    value
        .serialize(&serde_wasm_bindgen::Serializer::json_compatible())
        .unwrap()
}

fn from_js<T: DeserializeOwned>(value: JsValue) -> T {
    serde_wasm_bindgen::from_value(value).unwrap()
}

fn json(value: JsValue) -> Value {
    from_js(value)
}

fn associations_js() -> JsValue {
    to_js(core::associations())
}

fn tournament_js(seed: &str) -> JsValue {
    wasm::create_tournament(
        associations_js(),
        to_js(&core::default_configuration(2026, seed)),
    )
    .unwrap()
}

#[wasm_bindgen_test]
fn fifa_metadata_constants_and_primitive_exports_match_core() {
    assert_eq!(wasm::wasm_version(), env!("CARGO_PKG_VERSION"));
    assert_eq!(wasm::get_ranking_source(), core::RANKING_SOURCE);
    assert_eq!(
        wasm::get_ranking_snapshot_date(),
        core::RANKING_SNAPSHOT_DATE
    );
    assert_eq!(wasm::hash_string("abc"), core::hash_string("abc"));

    let associations: Vec<core::Association> = from_js(wasm::get_associations().unwrap());
    assert_eq!(associations.len(), 211);
    assert_eq!(associations[0].name, "Spain");

    let constants = json(wasm::get_constants().unwrap());
    assert_eq!(constants["roundSequence"].as_array().unwrap().len(), 8);
    assert_eq!(constants["knockoutRounds"].as_array().unwrap().len(), 7);
    assert_eq!(constants["roundLabels"]["FINAL"], "Final");
    assert_eq!(constants["confederationOrder"].as_array().unwrap().len(), 6);

    let match_id = wasm::match_id_js("tournament", to_js(&core::Round::ROUND_64), 3).unwrap();
    assert_eq!(match_id, "tournament-ROUND_64-003");
    assert!(wasm::match_id_js("tournament", JsValue::from_str("BAD"), 3).is_err());

    let positions: Vec<u32> = from_js(wasm::seeded_positions(4).unwrap());
    assert_eq!(positions, vec![1, 4, 2, 3]);
    assert!(wasm::seeded_positions(3).is_err());

    let ratings = json(wasm::ratings_for(to_js(&associations[0])).unwrap());
    assert!(ratings["overall"].as_f64().unwrap() > 0.0);

    let configuration = json(wasm::default_configuration(
        Some(2026),
        Some("fifa-test".into()),
    ));
    assert_eq!(configuration["competitionYear"], 2026);
    assert_eq!(configuration["randomSeed"], "fifa-test");
    let default_configuration = json(wasm::default_configuration(None, None));
    assert_eq!(default_configuration["randomSeed"], "open-world-cup-2026");

    let allocation =
        json(wasm::allocate_preliminary(associations_js(), "alloc-test", 2026).unwrap());
    assert_eq!(allocation["matches"].as_array().unwrap().len(), 83);
    assert_eq!(allocation["groups"].as_array().unwrap().len(), 7);
}

#[wasm_bindgen_test]
fn fifa_tournament_exports_cover_lifecycle_statistics_and_exports() {
    let created = tournament_js("wasm-fifa-tournament");
    let tournament: core::Tournament = from_js(created.clone());
    assert_eq!(tournament.core.matches.len(), 210);

    let validation = json(wasm::validate_tournament(created.clone()).unwrap());
    assert_eq!(validation["valid"], true);
    assert_eq!(validation["counts"]["totalMatches"], 210);

    let first = to_js(&core::associations()[0]);
    let second = to_js(&core::associations()[1]);
    let settings = to_js(&core::default_settings());
    let direct_a = wasm::simulate_football_match(
        first.clone(),
        second.clone(),
        settings.clone(),
        "direct-seed",
        Some(true),
    )
    .unwrap();
    let direct_b =
        wasm::simulate_football_match(first, second, settings, "direct-seed", Some(true)).unwrap();
    assert_eq!(json(direct_a), json(direct_b));

    let preliminary_id = tournament.core.rounds[&core::Round::PRELIMINARY][0].clone();
    let after_match =
        wasm::simulate_match(created.clone(), &preliminary_id, associations_js()).unwrap();
    let after_match_state: core::Tournament = from_js(after_match.clone());
    assert_eq!(
        after_match_state.core.matches[&preliminary_id].status,
        core::MatchStatus::COMPLETED
    );

    let postponed_id = tournament.core.rounds[&core::Round::PRELIMINARY][1].clone();
    let postponed = wasm::postpone_match(after_match.clone(), &postponed_id).unwrap();
    let postponed_state: core::Tournament = from_js(postponed.clone());
    assert_eq!(
        postponed_state.core.matches[&postponed_id].status,
        core::MatchStatus::POSTPONED
    );
    let resumed = wasm::resume_postponed_match(postponed, &postponed_id).unwrap();
    let resumed_state: core::Tournament = from_js(resumed);
    assert_eq!(
        resumed_state.core.matches[&postponed_id].status,
        core::MatchStatus::SCHEDULED
    );

    let after_round = wasm::simulate_round(
        created.clone(),
        associations_js(),
        to_js(&core::Round::PRELIMINARY),
    )
    .unwrap();
    let after_round_state: core::Tournament = from_js(after_round.clone());
    assert!(
        after_round_state.core.rounds[&core::Round::PRELIMINARY]
            .iter()
            .all(|id| after_round_state.core.matches[id].status == core::MatchStatus::COMPLETED)
    );

    let reset_round =
        wasm::reset_round(after_round.clone(), to_js(&core::Round::PRELIMINARY)).unwrap();
    let reset_round_state: core::Tournament = from_js(reset_round.clone());
    assert!(
        reset_round_state.core.rounds[&core::Round::PRELIMINARY]
            .iter()
            .all(|id| reset_round_state.core.matches[id].status == core::MatchStatus::SCHEDULED)
    );

    let reset_tournament = wasm::reset_tournament(
        after_round.clone(),
        associations_js(),
        to_js(&"another-seed"),
    )
    .unwrap();
    let reset_tournament_state: core::Tournament = from_js(reset_tournament);
    assert_eq!(reset_tournament_state.core.random_seed, "another-seed");

    let statistics =
        json(wasm::compute_statistics(after_round.clone(), associations_js()).unwrap());
    assert_eq!(statistics["completedMatches"], 83);
    let exported_json = wasm::export_tournament_json(after_round.clone()).unwrap();
    assert!(exported_json.contains("PRELIMINARY"));
    let exported_csv = wasm::export_matches_csv(after_round.clone(), associations_js()).unwrap();
    assert!(exported_csv.lines().count() > 83);

    let whole = wasm::simulate_whole_tournament(created.clone(), associations_js()).unwrap();
    let whole_state: core::Tournament = from_js(whole);
    assert!(whole_state.core.champion_entry_id.is_some());

    let in_place = wasm::simulate_tournament_in_place(created, associations_js()).unwrap();
    let in_place_state: core::Tournament = from_js(in_place);
    assert!(in_place_state.core.champion_entry_id.is_some());
}

#[wasm_bindgen_test]
fn fifa_bracket_geometry_exports_cover_windows_and_advancement() {
    let created = tournament_js("wasm-fifa-geometry");
    let tournament: core::Tournament = from_js(created.clone());

    let range = json(wasm::leaf_range_for(to_js(&core::Round::ROUND_128), 1).unwrap());
    assert_eq!(range["start"], 0);
    assert_eq!(range["end"], 1);

    let positioned =
        json(wasm::positioned_matches(created.clone(), to_js(&core::Round::PRELIMINARY)).unwrap());
    assert_eq!(positioned.as_array().unwrap().len(), 83);

    let quarter = json(wasm::quarter_range(to_js(&1u8)).unwrap());
    assert!(quarter["start"].as_u64().unwrap() <= quarter["end"].as_u64().unwrap());
    let full = json(wasm::quarter_range(to_js(&"FULL")).unwrap());
    assert_eq!(full["end"], 127);
    assert!(wasm::quarter_range(to_js(&"BAD")).is_err());

    let windowed = json(
        wasm::matches_in_window(
            created.clone(),
            to_js(&core::Round::PRELIMINARY),
            wasm::quarter_range(to_js(&1u8)).unwrap(),
        )
        .unwrap(),
    );
    assert!(windowed.as_array().unwrap().len() <= 83);

    let seed_map = json(wasm::seed_to_leaf_index().unwrap());
    assert_eq!(seed_map.as_array().unwrap().len(), 128);

    let knockout_id = tournament.core.rounds[&core::Round::ROUND_128][0].clone();
    let knockout_match = &tournament.core.matches[&knockout_id];
    let next = wasm::next_match_id_for(&tournament.core.id, to_js(knockout_match)).unwrap();
    assert!(next.is_string() || next.is_undefined());
}

#[wasm_bindgen_test]
fn fifa_divisional_exports_cover_season_simulation_and_movement() {
    let created = wasm::create_divisional_league(associations_js(), "wasm-fifa-divisions").unwrap();
    let tournament: core::DivisionalLeagueTournament = from_js(created.clone());
    assert_eq!(tournament.divisions.len(), 11);

    let constants = json(wasm::divisional_league_constants().unwrap());
    assert_eq!(constants["divisionCount"], 11);
    assert_eq!(constants["promotionCount"], 3);
    assert_eq!(constants["relegationCount"], 3);

    let initial_info = json(wasm::divisional_league_info(created.clone()).unwrap());
    assert_eq!(initial_info["playedCount"], 0);
    assert!(wasm::validate_divisional_league(created.clone()).unwrap());
    assert!(wasm::advance_divisional_season(created.clone(), JsValue::UNDEFINED).is_err());

    let first_match_id = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let after_match =
        wasm::simulate_divisional_match(created.clone(), 1, &first_match_id, 0.35).unwrap();
    let after_match_state: core::DivisionalLeagueTournament = from_js(after_match.clone());
    assert!(
        after_match_state.divisions[0].league.rounds[0].matches[0]
            .first_goals
            .is_some()
    );

    let after_round = wasm::simulate_divisional_round(after_match, 1, 1, 0.35).unwrap();
    let one_division = wasm::simulate_whole_division(after_round, 1, 0.35).unwrap();
    let division_state: core::DivisionalLeagueTournament = from_js(one_division.clone());
    assert!(core::league_info(&division_state.divisions[0].league).complete);

    let league_info =
        json(wasm::league_info_js(to_js(&division_state.divisions[0].league)).unwrap());
    assert_eq!(league_info["complete"], true);
    let standings =
        json(wasm::league_standings_js(to_js(&division_state.divisions[0].league)).unwrap());
    assert_eq!(standings.as_array().unwrap().len(), 20);

    let complete = wasm::simulate_whole_divisional_league(one_division, 0.35).unwrap();
    let complete_info = json(wasm::divisional_league_info(complete.clone()).unwrap());
    assert_eq!(complete_info["playedCount"], core::DIVISIONAL_MATCH_COUNT);
    assert_eq!(complete_info["complete"], true);

    let movement = json(wasm::division_movement(complete.clone(), 2).unwrap());
    assert_eq!(movement["promotedTeamIds"].as_array().unwrap().len(), 3);
    assert_eq!(movement["relegatedTeamIds"].as_array().unwrap().len(), 3);
    let all_movement = json(wasm::divisional_movement(complete.clone()).unwrap());
    assert_eq!(all_movement.as_array().unwrap().len(), 11);

    let next_season =
        wasm::advance_divisional_season(complete, to_js(&"wasm-fifa-second-season")).unwrap();
    let next_state: core::DivisionalLeagueTournament = from_js(next_season.clone());
    assert_eq!(next_state.season, 2);
    assert!(wasm::validate_divisional_league(next_season).unwrap());
}

#[wasm_bindgen_test]
fn fifa_invalid_inputs_return_errors() {
    assert!(wasm::ratings_for(JsValue::from_str("not-an-association")).is_err());
    assert!(wasm::create_tournament(JsValue::from_str("bad"), JsValue::NULL).is_err());
    assert!(wasm::simulate_match(JsValue::NULL, "missing", associations_js()).is_err());
    assert!(wasm::reset_round(tournament_js("errors"), JsValue::from_str("BAD")).is_err());
    assert!(wasm::create_divisional_league(JsValue::NULL, "bad").is_err());
    let divisions = wasm::create_divisional_league(associations_js(), "errors").unwrap();
    assert!(wasm::simulate_divisional_match(divisions.clone(), 99, "missing", 0.2).is_err());
    assert!(wasm::division_movement(divisions, 99).is_err());
}
