#![cfg(target_arch = "wasm32")]

use american_champion_core as core;
use american_champion_wasm as wasm;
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

#[wasm_bindgen_test]
fn primitive_and_metadata_exports_match_core() {
    assert_eq!(wasm::hash_string("abc"), core::hash_string("abc"));
    assert_eq!(wasm::wasm_version(), env!("CARGO_PKG_VERSION"));
    assert_eq!(wasm::get_ranking_source(), core::RANKING_SOURCE);
    assert_eq!(
        wasm::get_ranking_snapshot_date(),
        core::RANKING_SNAPSHOT_DATE
    );
    assert_eq!(wasm::get_american_team_count(), core::AMERICAN_TEAM_COUNT);
    assert_eq!(
        wasm::get_default_match_variance(),
        core::DEFAULT_MATCH_VARIANCE
    );

    let mut wasm_rng = wasm::create_rng("seed");
    let mut core_rng = core::create_rng("seed");
    assert_eq!(wasm_rng.next_f64(), core_rng.next_f64());

    let items = js_sys::Array::new();
    items.push(&JsValue::from_str("first"));
    items.push(&JsValue::from_str("second"));
    let picked = wasm::pick(&mut wasm_rng, items.into());
    assert!(picked.as_string().is_some());

    let teams: Vec<core::AmericanTeam> = from_js(wasm::get_american_teams().unwrap());
    assert_eq!(teams.len(), core::AMERICAN_TEAM_COUNT);
    assert_eq!(teams[0].name, "Argentina");
}

#[wasm_bindgen_test]
fn constants_and_match_helpers_are_plain_objects() {
    let cup_constants = json(wasm::get_american_cup_constants().unwrap());
    assert_eq!(cup_constants["teamCount"], 51);
    assert_eq!(cup_constants["totalMatches"], 50);
    assert_eq!(cup_constants["roundLabels"]["FINAL"], "Final");

    let four_constants = json(wasm::get_four_division_constants().unwrap());
    assert_eq!(four_constants["divisionIds"].as_array().unwrap().len(), 4);
    assert_eq!(four_constants["leagueMatchCount"], 300);
    assert_eq!(four_constants["knockoutMatchCount"], 26);

    let three_constants = json(wasm::get_three_division_constants().unwrap());
    assert_eq!(three_constants["divisionIds"].as_array().unwrap().len(), 3);
    assert_eq!(three_constants["leagueMatchCount"], 411);
    assert_eq!(three_constants["knockoutMatchCount"], 24);

    let teams = core::american_teams();
    let ratings = json(wasm::ratings_for(to_js(&teams[0])).unwrap());
    assert!(ratings["overall"].as_f64().unwrap() >= 52.0);
    assert!(ratings["attack"].as_f64().unwrap() <= 99.0);

    let schedule: Vec<core::RoundRobinRound> =
        from_js(wasm::round_robin_schedule(to_js(&["a", "b", "c", "d"])).unwrap());
    assert_eq!(schedule.len(), 3);
    assert!(schedule.iter().all(|round| round.pairings.len() == 2));

    let score = json(
        wasm::simulate_match(
            to_js(&teams[0]),
            to_js(&teams[1]),
            "match-1",
            "seed",
            Some(0.2),
            Some(true),
        )
        .unwrap(),
    );
    assert!(score["winnerSide"].is_string());
    assert!(score["expectedGoalsFirst"].is_number());
}

#[wasm_bindgen_test]
fn generic_league_exports_support_stepwise_and_whole_simulation() {
    let teams = core::american_teams()[..4].to_vec();
    let league = wasm::create_league(to_js(&teams), "wasm-league", None).unwrap();
    let initial: core::LeagueTournament = from_js(league.clone());
    assert_eq!(initial.rounds.len(), 3);

    let first_match_id = initial.rounds[0].matches[0].id.clone();
    let after_match =
        wasm::simulate_league_match(league.clone(), &first_match_id, Some(0.2)).unwrap();
    let after_match_state: core::LeagueTournament = from_js(after_match.clone());
    assert!(after_match_state.rounds[0].matches[0].first_goals.is_some());

    let after_round = wasm::simulate_league_round(after_match, 1, Some(0.2)).unwrap();
    let after_round_state: core::LeagueTournament = from_js(after_round.clone());
    assert!(
        after_round_state.rounds[0]
            .matches
            .iter()
            .all(|match_| match_.first_goals.is_some())
    );

    let complete = wasm::simulate_whole_league(after_round, Some(0.2)).unwrap();
    let complete_state: core::LeagueTournament = from_js(complete.clone());
    assert!(core::league_info(&complete_state).complete);

    let standings: Vec<core::LeagueStandingRow> =
        from_js(wasm::league_standings(complete.clone()).unwrap());
    assert_eq!(standings.len(), 4);
    let info = json(wasm::league_info(complete.clone()).unwrap());
    assert_eq!(info["playedCount"], 6);
    assert_eq!(info["complete"], true);
    let champion: Option<core::AmericanTeam> = from_js(wasm::league_champion(complete).unwrap());
    assert_eq!(
        champion.map(|team| team.id),
        Some(standings[0].team_id.clone())
    );
}

#[wasm_bindgen_test]
fn cup_exports_support_creation_simulation_info_and_errors() {
    let created = wasm::create_american_cup(None).unwrap();
    let cup: core::CupTournament = from_js(created.clone());
    assert_eq!(cup.matches.len(), 50);
    assert!(wasm::simulate_american_cup_match(created.clone(), "missing", None).is_err());

    let qualifying_id = cup.rounds[&core::CupRound::Qualifying][0].clone();
    let after_match =
        wasm::simulate_american_cup_match(created, &qualifying_id, Some(0.2)).unwrap();
    let after_match_state: core::CupTournament = from_js(after_match.clone());
    assert_eq!(
        after_match_state
            .matches
            .iter()
            .filter(|m| m.status == core::KnockoutStatus::Completed)
            .count(),
        1
    );

    let after_round =
        wasm::simulate_american_cup_round(after_match, "QUALIFYING", Some(0.2)).unwrap();
    let round_state: core::CupTournament = from_js(after_round.clone());
    assert_eq!(
        round_state
            .matches
            .iter()
            .filter(|m| m.status == core::KnockoutStatus::Completed)
            .count(),
        19
    );

    let info = json(wasm::american_cup_info(after_round).unwrap());
    assert_eq!(info["matchesPlayed"], 19);
    assert_eq!(info["complete"], false);

    assert!(
        wasm::simulate_american_cup_round(
            wasm::create_american_cup(None).unwrap(),
            "BAD_ROUND",
            None,
        )
        .is_err()
    );

    let complete = wasm::simulate_whole_american_cup_from_seed(Some("wasm-cup".into())).unwrap();
    let complete_state: core::CupTournament = from_js(complete.clone());
    assert!(complete_state.champion_team_id.is_some());
    let complete_info = json(wasm::american_cup_info(complete).unwrap());
    assert_eq!(complete_info["matchesPlayed"], 50);
    assert_eq!(complete_info["complete"], true);
}

#[wasm_bindgen_test]
fn four_division_exports_cover_league_knockout_movement_and_errors() {
    let created = wasm::create_american_divisional_league(None).unwrap();
    let tournament: core::DivisionalTournament = from_js(created.clone());
    assert_eq!(tournament.matches.len(), 26);
    assert!(
        wasm::simulate_divisional_league_match(created.clone(), "A", "missing", None,).is_err()
    );
    assert!(wasm::simulate_divisional_league_match(created.clone(), "X", "r1-m1", None,).is_err());
    assert!(wasm::divisional_movement(created.clone(), "X").is_err());

    let first_match = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let after_match =
        wasm::simulate_divisional_league_match(created.clone(), "A", &first_match, Some(0.2))
            .unwrap();
    let after_round = wasm::simulate_divisional_league_round(after_match, 1, Some(0.2)).unwrap();
    let league_done = wasm::simulate_whole_divisional_league(after_round, Some(0.2)).unwrap();
    let league_state: core::DivisionalTournament = from_js(league_done.clone());
    assert_eq!(
        core::divisional_league_info(&league_state).league_matches_played,
        300
    );

    let knockout_id = league_state
        .matches
        .iter()
        .find(|match_| match_.first_team_id.is_some() && match_.second_team_id.is_some())
        .unwrap()
        .id
        .clone();
    let after_knockout =
        wasm::simulate_divisional_knockout_match(league_done.clone(), &knockout_id, Some(0.2))
            .unwrap();
    let knockout_done =
        wasm::simulate_entire_divisional_knockout(after_knockout, Some(0.2)).unwrap();
    let complete_state: core::DivisionalTournament = from_js(knockout_done.clone());
    assert!(complete_state.champion_team_id.is_some());

    let info = json(wasm::divisional_league_info(knockout_done.clone()).unwrap());
    assert_eq!(info["knockoutMatchesPlayed"], 26);
    assert_eq!(info["complete"], true);
    let movement = json(wasm::divisional_movement(knockout_done, "B").unwrap());
    assert_eq!(
        movement["automaticPromotionTeamIds"]
            .as_array()
            .unwrap()
            .len(),
        2
    );
    assert_eq!(movement["playoffTeamIds"].as_array().unwrap().len(), 4);
    assert_eq!(movement["relegatedTeamIds"].as_array().unwrap().len(), 3);

    let direct =
        wasm::simulate_whole_american_divisional_league_from_seed(Some("wasm-four".into()))
            .unwrap();
    let direct_state: core::DivisionalTournament = from_js(direct);
    assert!(direct_state.champion_team_id.is_some());
}

#[wasm_bindgen_test]
fn three_division_exports_cover_league_knockout_movement_and_errors() {
    let created = wasm::create_american_three_division_league(None).unwrap();
    let tournament: core::ThreeDivisionalTournament = from_js(created.clone());
    assert_eq!(tournament.matches.len(), 24);
    assert!(
        wasm::simulate_three_division_league_match(created.clone(), "A", "missing", None,).is_err()
    );
    assert!(
        wasm::simulate_three_division_league_match(created.clone(), "D", "r1-m1", None,).is_err()
    );
    assert!(wasm::three_division_movement(created.clone(), "D").is_err());

    let first_match = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let after_match =
        wasm::simulate_three_division_league_match(created.clone(), "A", &first_match, Some(0.2))
            .unwrap();
    let after_round =
        wasm::simulate_three_division_league_round(after_match, 1, Some(0.2)).unwrap();
    let league_done = wasm::simulate_whole_three_division_league(after_round, Some(0.2)).unwrap();
    let league_state: core::ThreeDivisionalTournament = from_js(league_done.clone());
    assert_eq!(
        core::three_division_league_info(&league_state).league_matches_played,
        411
    );

    let knockout_id = league_state
        .matches
        .iter()
        .find(|match_| match_.first_team_id.is_some() && match_.second_team_id.is_some())
        .unwrap()
        .id
        .clone();
    let after_knockout =
        wasm::simulate_three_division_knockout_match(league_done.clone(), &knockout_id, Some(0.2))
            .unwrap();
    let knockout_done =
        wasm::simulate_entire_three_division_knockout(after_knockout, Some(0.2)).unwrap();
    let complete_state: core::ThreeDivisionalTournament = from_js(knockout_done.clone());
    assert!(complete_state.champion_team_id.is_some());

    let info = json(wasm::three_division_league_info(knockout_done.clone()).unwrap());
    assert_eq!(info["knockoutMatchesPlayed"], 24);
    assert_eq!(info["complete"], true);
    let movement = json(wasm::three_division_movement(knockout_done, "A").unwrap());
    assert_eq!(movement["championshipTeamIds"].as_array().unwrap().len(), 8);
    assert_eq!(movement["relegatedTeamIds"].as_array().unwrap().len(), 3);

    let direct =
        wasm::simulate_whole_american_three_division_league_from_seed(Some("wasm-three".into()))
            .unwrap();
    let direct_state: core::ThreeDivisionalTournament = from_js(direct);
    assert!(direct_state.champion_team_id.is_some());
}

#[wasm_bindgen_test]
fn remaining_wrapper_paths_and_error_branches_are_covered() {
    assert!(wasm::ratings_for(JsValue::from_str("not-a-team")).is_err());
    assert!(wasm::round_robin_schedule(JsValue::from_str("not-a-list")).is_err());
    assert!(wasm::create_league(JsValue::from_str("not-teams"), "seed", None).is_err());

    let mut rng = wasm::create_rng("empty-pick");
    assert!(wasm::pick(&mut rng, js_sys::Array::new().into()).is_undefined());

    let cup = wasm::create_american_cup(None).unwrap();
    for round in [
        "QUALIFYING",
        "ROUND_OF_32",
        "ROUND_OF_16",
        "QUARTER_FINALS",
        "SEMI_FINALS",
        "FINAL",
    ] {
        let _ = wasm::simulate_american_cup_round(cup.clone(), round, None);
    }
    let complete_cup = wasm::simulate_whole_american_cup(cup, None).unwrap();
    let complete_cup_state: core::CupTournament = from_js(complete_cup);
    assert_eq!(
        core::american_cup_info(&complete_cup_state).matches_played,
        50
    );

    let four = wasm::create_american_divisional_league(None).unwrap();
    for division in ["A", "B", "C", "D"] {
        let _ = wasm::divisional_movement(four.clone(), division);
    }
    let complete_four = wasm::simulate_whole_american_divisional_league(four, None).unwrap();
    let complete_four_state: core::DivisionalTournament = from_js(complete_four);
    assert!(complete_four_state.champion_team_id.is_some());

    let three = wasm::create_american_three_division_league(None).unwrap();
    for division in ["A", "B", "C"] {
        let _ = wasm::three_division_movement(three.clone(), division);
    }
    let complete_three = wasm::simulate_whole_american_three_division_league(three, None).unwrap();
    let complete_three_state: core::ThreeDivisionalTournament = from_js(complete_three);
    assert!(complete_three_state.champion_team_id.is_some());
}
