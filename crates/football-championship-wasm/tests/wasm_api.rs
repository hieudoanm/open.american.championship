#![cfg(target_arch = "wasm32")]

use football_championship_core as core;
use football_championship_wasm as wasm;
use football_championship_wasm::asian_api::*;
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
fn african_cup_exports_cover_creation_simulation_info_and_errors() {
    let teams: Vec<core::AmericanTeam> = from_js(wasm::get_african_teams().unwrap());
    assert_eq!(teams.len(), 54);
    assert_eq!(wasm::get_african_team_count(), 54);
    let constants = json(wasm::get_african_cup_constants().unwrap());
    assert_eq!(constants["teamCount"], 54);
    assert_eq!(constants["qualifyingMatches"], 22);
    assert_eq!(constants["totalMatches"], 53);
    assert_eq!(constants["roundLabels"]["FINAL"], "Final");

    let created = wasm::create_african_cup(None).unwrap();
    let cup: core::CupTournament = from_js(created.clone());
    assert_eq!(cup.matches.len(), 53);
    assert_eq!(cup.rounds[&core::CupRound::Qualifying].len(), 22);
    assert!(wasm::simulate_african_cup_match(created.clone(), "missing", None).is_err());
    assert!(wasm::simulate_african_cup_round(created.clone(), "BAD_ROUND", None).is_err());

    let qualifying_id = cup.rounds[&core::CupRound::Qualifying][0].clone();
    let after_match = wasm::simulate_african_cup_match(created, &qualifying_id, Some(0.2)).unwrap();
    let after_round =
        wasm::simulate_african_cup_round(after_match, "QUALIFYING", Some(0.2)).unwrap();
    let round_state: core::CupTournament = from_js(after_round.clone());
    assert_eq!(
        round_state
            .matches
            .iter()
            .filter(|m| m.status == core::KnockoutStatus::Completed)
            .count(),
        22
    );

    let complete = wasm::simulate_whole_african_cup(after_round, Some(0.2)).unwrap();
    let complete_state: core::CupTournament = from_js(complete.clone());
    assert!(complete_state.champion_team_id.is_some());
    let info = json(wasm::african_cup_info(complete).unwrap());
    assert_eq!(info["matchesPlayed"], 53);
    assert_eq!(info["complete"], true);

    let direct = wasm::simulate_whole_african_cup_from_seed(Some("wasm-caf-cup".into())).unwrap();
    let direct_state: core::CupTournament = from_js(direct);
    assert!(direct_state.champion_team_id.is_some());
}

#[wasm_bindgen_test]
fn african_division_exports_cover_simulation_movement_advance_and_errors() {
    let constants = json(wasm::get_african_division_constants().unwrap());
    assert_eq!(constants["divisionCount"], 3);
    assert_eq!(constants["divisionSize"], 18);
    assert_eq!(constants["divisionRounds"], 34);
    assert_eq!(constants["totalMatchCount"], 918);

    let created = wasm::create_african_divisional_league(None).unwrap();
    let tournament: core::african::AfricanDivisionalTournament = from_js(created.clone());
    assert_eq!(tournament.divisions.len(), 3);
    assert!(wasm::advance_african_divisional_season(created.clone(), None).is_err());
    assert!(
        wasm::simulate_african_divisional_match(created.clone(), "A", "missing", None).is_err()
    );
    assert!(wasm::simulate_african_divisional_match(created.clone(), "D", "r1-m1", None).is_err());
    assert!(wasm::african_division_movement(created.clone(), "D").is_err());

    let first_match = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let after_match =
        wasm::simulate_african_divisional_match(created, "A", &first_match, Some(0.2)).unwrap();
    let after_round =
        wasm::simulate_african_divisional_round(after_match, "A", 1, Some(0.2)).unwrap();
    let division_done = wasm::simulate_whole_african_division(after_round, "A", Some(0.2)).unwrap();
    let division_info = json(wasm::african_divisional_league_info(division_done.clone()).unwrap());
    assert_eq!(division_info["completedDivisions"], 1);

    let complete =
        wasm::simulate_whole_african_divisional_league(division_done, Some(0.2)).unwrap();
    let complete_state: core::african::AfricanDivisionalTournament = from_js(complete.clone());
    assert!(complete_state.champion_team_id.is_some());
    let info = json(wasm::african_divisional_league_info(complete.clone()).unwrap());
    assert_eq!(info["playedCount"], 918);
    assert_eq!(info["complete"], true);

    let movement = json(wasm::african_division_movement(complete.clone(), "B").unwrap());
    assert_eq!(movement["promotedTeamIds"].as_array().unwrap().len(), 3);
    assert_eq!(movement["relegatedTeamIds"].as_array().unwrap().len(), 3);
    let all_movement = json(wasm::african_divisional_movement(complete.clone()).unwrap());
    assert_eq!(all_movement.as_array().unwrap().len(), 3);

    let next = wasm::advance_african_divisional_season(complete, None).unwrap();
    let next_state: core::african::AfricanDivisionalTournament = from_js(next);
    assert_eq!(next_state.season, 2);
    assert_eq!(next_state.status, core::TournamentStatus::Scheduled);

    let direct =
        wasm::simulate_whole_african_divisional_league_from_seed(Some("wasm-caf-league".into()))
            .unwrap();
    let direct_state: core::african::AfricanDivisionalTournament = from_js(direct);
    assert!(direct_state.champion_team_id.is_some());
}

#[wasm_bindgen_test]
fn uefa_cup_exports_cover_creation_simulation_info_and_errors() {
    let teams: Vec<core::AmericanTeam> = from_js(wasm::get_uefa_teams().unwrap());
    assert_eq!(teams.len(), 55);
    assert_eq!(wasm::get_uefa_team_count(), 55);
    let constants = json(wasm::get_uefa_cup_constants().unwrap());
    assert_eq!(constants["teamCount"], 55);
    assert_eq!(constants["qualifyingMatches"], 23);
    assert_eq!(constants["totalMatches"], 54);
    assert_eq!(constants["roundLabels"]["FINAL"], "Final");

    let created = wasm::create_uefa_cup(None).unwrap();
    let cup: core::CupTournament = from_js(created.clone());
    assert_eq!(cup.matches.len(), 54);
    assert_eq!(cup.rounds[&core::CupRound::Qualifying].len(), 23);
    assert!(wasm::simulate_uefa_cup_match(created.clone(), "missing", None).is_err());
    assert!(wasm::simulate_uefa_cup_round(created.clone(), "BAD_ROUND", None).is_err());

    let qualifying_id = cup.rounds[&core::CupRound::Qualifying][0].clone();
    let after_match = wasm::simulate_uefa_cup_match(created, &qualifying_id, Some(0.2)).unwrap();
    let after_round = wasm::simulate_uefa_cup_round(after_match, "QUALIFYING", Some(0.2)).unwrap();
    let round_state: core::CupTournament = from_js(after_round.clone());
    assert_eq!(
        round_state
            .matches
            .iter()
            .filter(|m| m.status == core::KnockoutStatus::Completed)
            .count(),
        23
    );

    let complete = wasm::simulate_whole_uefa_cup(after_round, Some(0.2)).unwrap();
    let complete_state: core::CupTournament = from_js(complete.clone());
    assert!(complete_state.champion_team_id.is_some());
    let info = json(wasm::uefa_cup_info(complete).unwrap());
    assert_eq!(info["matchesPlayed"], 54);
    assert_eq!(info["complete"], true);

    let direct = wasm::simulate_whole_uefa_cup_from_seed(Some("wasm-uefa-cup".into())).unwrap();
    let direct_state: core::CupTournament = from_js(direct);
    assert!(direct_state.champion_team_id.is_some());
}

#[wasm_bindgen_test]
fn uefa_division_exports_cover_simulation_movement_advance_and_errors() {
    let constants = json(wasm::get_uefa_division_constants().unwrap());
    assert_eq!(constants["divisionCount"], 3);
    assert_eq!(constants["divisionSizes"].as_array().unwrap().len(), 3);
    assert_eq!(constants["divisionSizes"][0], 20);
    assert_eq!(constants["divisionSizes"][2], 15);
    assert_eq!(constants["divisionRounds"][0], 38);
    assert_eq!(constants["divisionRounds"][2], 30);
    assert_eq!(constants["totalMatchCount"], 970);

    let created = wasm::create_uefa_divisional_league(None).unwrap();
    let tournament: core::uefa::UefaDivisionalTournament = from_js(created.clone());
    assert_eq!(tournament.divisions.len(), 3);
    assert!(wasm::advance_uefa_divisional_season(created.clone(), None).is_err());
    assert!(wasm::simulate_uefa_divisional_match(created.clone(), "A", "missing", None).is_err());
    assert!(wasm::simulate_uefa_divisional_match(created.clone(), "D", "r1-m1", None).is_err());
    assert!(wasm::uefa_division_movement(created.clone(), "D").is_err());

    let first_match = tournament.divisions[0].league.rounds[0].matches[0]
        .id
        .clone();
    let after_match =
        wasm::simulate_uefa_divisional_match(created, "A", &first_match, Some(0.2)).unwrap();
    let after_round = wasm::simulate_uefa_divisional_round(after_match, "A", 1, Some(0.2)).unwrap();
    let division_done = wasm::simulate_whole_uefa_division(after_round, "A", Some(0.2)).unwrap();
    let division_info = json(wasm::uefa_divisional_league_info(division_done.clone()).unwrap());
    assert_eq!(division_info["completedDivisions"], 1);

    let complete = wasm::simulate_whole_uefa_divisional_league(division_done, Some(0.2)).unwrap();
    let complete_state: core::uefa::UefaDivisionalTournament = from_js(complete.clone());
    assert!(complete_state.champion_team_id.is_some());
    let info = json(wasm::uefa_divisional_league_info(complete.clone()).unwrap());
    assert_eq!(info["playedCount"], 970);
    assert_eq!(info["complete"], true);

    let movement = json(wasm::uefa_division_movement(complete.clone(), "B").unwrap());
    assert_eq!(movement["promotedTeamIds"].as_array().unwrap().len(), 3);
    assert_eq!(movement["relegatedTeamIds"].as_array().unwrap().len(), 3);
    let all_movement = json(wasm::uefa_divisional_movement(complete.clone()).unwrap());
    assert_eq!(all_movement.as_array().unwrap().len(), 3);

    let next = wasm::advance_uefa_divisional_season(complete, None).unwrap();
    let next_state: core::uefa::UefaDivisionalTournament = from_js(next);
    assert_eq!(next_state.season, 2);
    assert_eq!(next_state.status, core::TournamentStatus::Scheduled);

    let direct =
        wasm::simulate_whole_uefa_divisional_league_from_seed(Some("wasm-uefa-league".into()))
            .unwrap();
    let direct_state: core::uefa::UefaDivisionalTournament = from_js(direct);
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

// Asian JSON API coverage mirrors the native integration suite so the
// wasm-bindgen coverage gate exercises the unified engine exports.

fn ok(result: Result<String, wasm_bindgen::JsValue>) -> String {
    result.unwrap_or_else(|_| panic!("wasm JSON API call failed"))
}

fn value(state: &str) -> Value {
    serde_json::from_str(state).expect("API must return valid JSON")
}

fn first_match_id(state: &str) -> String {
    value(state)["matches"]
        .as_array()
        .and_then(|matches| matches.first())
        .and_then(|entry| entry["id"].as_str())
        .unwrap_or_default()
        .to_string()
}

fn first_object_match_id(state: &str) -> String {
    value(state)["matches"]
        .as_object()
        .and_then(|matches| {
            matches
                .values()
                .find(|entry| entry["firstTeamId"].is_string() && entry["secondTeamId"].is_string())
        })
        .and_then(|entry| entry["id"].as_str())
        .unwrap_or_default()
        .to_string()
}

#[wasm_bindgen_test]
fn ranking_and_rating_exports_return_json() {
    let metadata = value(&ranking_metadata_json());
    assert_eq!(metadata["aseanTeamCount"], 11);
    assert_eq!(metadata["conferenceTeamCount"], 47);

    assert_eq!(value(&asean_teams_json()).as_array().unwrap().len(), 11);
    assert_eq!(value(&asian_teams_json()).as_array().unwrap().len(), 46);
    assert_eq!(value(&east_asia_teams_json()).as_array().unwrap().len(), 20);
    assert_eq!(
        value(&conference_teams_json()).as_array().unwrap().len(),
        47
    );

    let teams = asean_teams_json();
    let parsed = value(&teams);
    let first_team = serde_json::to_string(&parsed[0]).unwrap();
    let ratings = value(&ok(ratings_for_json(&first_team)));
    assert!(ratings["overall"].as_f64().unwrap() > 0.0);

    let second_team = serde_json::to_string(&parsed[1]).unwrap();
    let expected = expected_goals_json(&first_team, &second_team)
        .unwrap_or_else(|_| panic!("expected-goals call failed"));
    assert!(expected > 0.0);
}

#[wasm_bindgen_test]
fn league_exports_cover_creation_simulation_and_info() {
    let league = ok(new_league("wasm-league", ""));
    assert_eq!(value(&league)["teams"].as_array().unwrap().len(), 11);

    let one_match = ok(simulate_league_match_json(&league, 0, 0, 0.35));
    assert!(value(&one_match)["rounds"][0]["matches"][0]["firstGoals"].is_number());
    let one_round = ok(simulate_league_round_json(&league, 0, 0.35));
    assert!(
        value(&one_round)["rounds"][0]["matches"]
            .as_array()
            .unwrap()
            .iter()
            .all(|m| m["firstGoals"].is_number())
    );
    let complete = ok(simulate_whole_league_json(&league, 0.35));
    let info = value(&ok(league_info_json(&complete)));
    assert_eq!(info["matchesTotal"], 55);
    assert_eq!(
        value(&ok(league_standings_json(&complete)))
            .as_array()
            .unwrap()
            .len(),
        11
    );
    assert!(
        value(&ok(league_info_json(&complete)))["complete"]
            .as_bool()
            .unwrap()
    );

    let tiered = ok(new_tiered_league("wasm-tiered", ""));
    assert_eq!(
        value(&tiered)["tier1"]["teams"].as_array().unwrap().len(),
        6
    );
    let tier_round = ok(simulate_tiered_league_round_json(&tiered, 0, 0.35));
    assert!(value(&tier_round)["tier1"]["rounds"][0]["matches"][0]["firstGoals"].is_number());
    let tier_complete = ok(simulate_whole_tiered_league_json(&tiered, 0.35));
    let tier_info = value(&ok(tiered_league_info_json(&tier_complete)));
    assert_eq!(tier_info["matchesPlayed"], 50);
    assert!(tier_info["complete"].as_bool().unwrap());
}

#[wasm_bindgen_test]
fn asean_creation_exports_accept_custom_team_json() {
    let teams = asean_teams_json();
    for state in [
        new_league("custom-league", &teams),
        new_tiered_league("custom-tiered", &teams),
        new_cup("custom-cup", &teams),
        new_double_elimination_cup("custom-double", &teams),
    ] {
        let state = ok(state);
        assert!(value(&state)["teams"].as_array().unwrap().len() >= 11);
    }
}

#[wasm_bindgen_test]
fn cup_exports_cover_single_and_double_elimination() {
    for state in [
        ok(new_cup("wasm-cup", "")),
        ok(new_double_elimination_cup("wasm-double", "")),
    ] {
        let sequence = value(&ok(cup_round_sequence_json(&state)));
        assert!(sequence.as_array().unwrap().len() >= 4);
        let first_id = first_object_match_id(&state);
        assert!(!first_id.is_empty());
        let first_match = value(&state)["matches"][&first_id].clone();
        assert!(cup_match_ready_json(&serde_json::to_string(&first_match).unwrap()).unwrap());
        let one_match = ok(simulate_cup_match_json(&state, &first_id, 0.35));
        assert!(value(&one_match)["matches"][&first_id]["firstScore"].is_number());
        let one_round = ok(simulate_cup_round_json(&state, "PRELIMINARY", 0.35));
        assert_ne!(one_round, state);
        let complete = ok(simulate_whole_cup_json(&state, 0.35));
        let info = value(&ok(cup_info_json(&complete)));
        assert!(info["complete"].as_bool().unwrap());
        assert!(info["championTeamId"].is_string());
    }
}

#[wasm_bindgen_test]
fn league_phase_and_top_eight_exports_cover_all_mutators() {
    let phase = ok(new_league_phase_cup("wasm-phase", ""));
    let teams_json = serde_json::to_string(&value(&phase)["teams"]).unwrap();
    let groups = value(&ok(league_phase_groups_json(&teams_json)));
    assert_eq!(groups.as_array().unwrap().len(), 2);

    let one_match = ok(simulate_league_phase_match_json(&phase, 0, 0, 0.35));
    assert!(value(&one_match)["league"]["rounds"][0]["matches"][0]["firstGoals"].is_number());
    let one_round = ok(simulate_league_phase_round_json(&phase, 0, 0.35));
    assert!(
        value(&one_round)["league"]["rounds"][0]["matches"]
            .as_array()
            .unwrap()
            .iter()
            .all(|m| m["firstGoals"].is_number())
    );
    let league_done = ok(simulate_whole_league_phase_json(&phase, 0.35));
    let ties = value(&league_done)["ties"].as_array().unwrap().clone();
    let tie_index = ties
        .iter()
        .position(|tie| {
            tie["legs"][0]["firstTeamId"].is_string() && tie["legs"][0]["secondTeamId"].is_string()
        })
        .expect("completed league phase should populate a playoff tie");
    let tie_id = ties[tie_index]["id"].as_str().unwrap().to_string();
    let one_leg = ok(simulate_league_phase_leg_json(
        &league_done,
        &tie_id,
        0,
        0.35,
    ));
    assert!(value(&one_leg)["ties"][tie_index]["legs"][0]["firstGoals"].is_number());
    let one_tie = ok(simulate_league_phase_tie_json(&league_done, &tie_id, 0.35));
    assert!(value(&one_tie)["ties"][tie_index]["winnerTeamId"].is_string());
    let phase_complete = ok(simulate_entire_league_phase_knockout_json(
        &league_done,
        0.35,
    ));
    assert!(
        value(&ok(league_phase_cup_info_json(&phase_complete)))["complete"]
            .as_bool()
            .unwrap()
    );

    let top = ok(new_top_eight("wasm-top8", ""));
    let playoff_match = ok(simulate_top_eight_match_json(&top, 0, 0, 0.35));
    assert!(value(&playoff_match)["playoff"]["rounds"][0]["matches"][0]["firstGoals"].is_number());
    let playoff_round = ok(simulate_top_eight_round_json(&top, 0, 0.35));
    assert!(
        value(&playoff_round)["playoff"]["rounds"][0]["matches"]
            .as_array()
            .unwrap()
            .iter()
            .all(|m| m["firstGoals"].is_number())
    );
    let playoff_done = ok(simulate_whole_top_eight_json(&top, 0.35));
    assert!(value(&playoff_done)["final"].is_object());
    let final_match = ok(simulate_top_eight_final_match_json(
        &playoff_done,
        0,
        0,
        0.35,
    ));
    assert!(value(&final_match)["final"]["rounds"][0]["matches"][0]["firstGoals"].is_number());
    let final_round = ok(simulate_top_eight_final_round_json(&playoff_done, 0, 0.35));
    assert!(
        value(&final_round)["final"]["rounds"][0]["matches"]
            .as_array()
            .unwrap()
            .iter()
            .all(|m| m["firstGoals"].is_number())
    );
    let final_done = ok(simulate_whole_top_eight_final_json(&playoff_done, 0.35));
    assert!(value(&final_done)["championTeamId"].is_string());
    let entire = ok(simulate_entire_top_eight_json(&top, 0.35));
    assert!(
        value(&ok(top_eight_info_json(&entire)))["complete"]
            .as_bool()
            .unwrap()
    );
}

#[wasm_bindgen_test]
fn east_asia_and_conference_cup_exports_cover_all_mutators() {
    let ea_league = ok(new_east_asia_league("wasm-ea-league", ""));
    assert_eq!(value(&ea_league)["teams"].as_array().unwrap().len(), 20);
    let ea_tier = ok(new_east_asia_tiered_league("wasm-ea-tier", ""));
    assert_eq!(
        value(&ea_tier)["tier1"]["teams"].as_array().unwrap().len(),
        10
    );

    let cup = ok(new_east_asia_cup("wasm-ea-cup", ""));
    let cup_id = first_match_id(&cup);
    assert!(!cup_id.is_empty());
    let one_match = ok(simulate_east_asia_cup_match_json(&cup, &cup_id, 0.35));
    assert!(
        value(&one_match)["matches"]
            .as_array()
            .unwrap()
            .iter()
            .any(|m| m["id"] == cup_id && m["firstScore"].is_number())
    );
    let one_round = ok(simulate_east_asia_cup_round_json(&cup, "QUALIFYING", 0.35));
    assert_ne!(one_round, cup);
    let cup_complete = ok(simulate_whole_east_asia_cup_json(&cup, 0.35));
    assert!(
        value(&ok(east_asia_cup_info_json(&cup_complete)))["complete"]
            .as_bool()
            .unwrap()
    );

    let conf_cup = ok(new_four_conference_cup("wasm-conf-cup", ""));
    let conf_id = first_match_id(&conf_cup);
    assert!(!conf_id.is_empty());
    let one_match = ok(simulate_conference_cup_match_json(
        &conf_cup, &conf_id, 0.35,
    ));
    assert!(
        value(&one_match)["matches"]
            .as_array()
            .unwrap()
            .iter()
            .any(|m| m["id"] == conf_id && m["firstScore"].is_number())
    );
    let one_round = ok(simulate_conference_cup_round_json(
        &conf_cup,
        "QUALIFYING",
        0.35,
    ));
    assert_ne!(one_round, conf_cup);
    let conf_complete = ok(simulate_whole_conference_cup_json(&conf_cup, 0.35));
    assert!(
        value(&ok(conference_cup_info_json(&conf_complete)))["complete"]
            .as_bool()
            .unwrap()
    );
}

#[wasm_bindgen_test]
fn conference_exports_cover_league_and_knockout_mutators() {
    for state in [
        ok(new_east_west_conference_championship("wasm-ew", "")),
        ok(new_four_conference_championship("wasm-four", "")),
    ] {
        let parsed = value(&state);
        let conference_id = parsed["conferences"][0]["id"].as_str().unwrap().to_string();
        let one_match = ok(simulate_conference_league_match_json(
            &state,
            &conference_id,
            0,
            0,
            0.35,
        ));
        assert!(
            value(&one_match)["conferences"][0]["league"]["rounds"][0]["matches"][0]["firstGoals"]
                .is_number()
        );
        let one_round = ok(simulate_conference_league_round_json(&state, 0, 0.35));
        assert_ne!(one_round, state);
        let league_done = ok(simulate_whole_conference_league_json(&state, 0.35));
        let first_knockout = value(&league_done)["matches"]
            .as_array()
            .unwrap()
            .iter()
            .find(|m| m["firstTeamId"].is_string() && m["secondTeamId"].is_string())
            .and_then(|m| m["id"].as_str())
            .unwrap()
            .to_string();
        let one_knockout = ok(simulate_conference_match_json(
            &league_done,
            &first_knockout,
            0.35,
        ));
        assert!(
            value(&one_knockout)["matches"]
                .as_array()
                .unwrap()
                .iter()
                .any(|m| m["id"] == first_knockout && m["firstScore"].is_number())
        );
        let stage = value(&league_done)["matches"][0]["stage"]
            .as_str()
            .unwrap()
            .to_string();
        let one_stage = ok(simulate_conference_stage_json(&league_done, &stage, 0.35));
        assert_ne!(one_stage, league_done);
        let knockout_done = ok(simulate_entire_conference_knockout_json(&league_done, 0.35));
        assert!(value(&knockout_done)["championTeamId"].is_string());
        let whole = ok(simulate_whole_conference_championship_json(&state, 0.35));
        assert!(
            value(&ok(conference_championship_info_json(&whole)))["complete"]
                .as_bool()
                .unwrap()
        );
    }
}

#[wasm_bindgen_test]
fn divisional_exports_cover_every_variant_and_mutator() {
    for kind in ["ewd", "ew4", "ew2", "sc2"] {
        let state = ok(new_divisional_championship(kind, "wasm-divisional", ""));
        let parsed = value(&state);
        assert!(parsed["conferences"].as_array().unwrap().len() >= 2);
        assert!(
            value(&ok(divisional_stage_sequence_json(&state)))
                .as_array()
                .unwrap()
                .len()
                >= 2
        );

        let conference_id = parsed["conferences"][0]["id"].as_str().unwrap().to_string();
        let division_id = parsed["conferences"][0]["divisions"][0]["id"]
            .as_str()
            .unwrap()
            .to_string();
        let one_match = ok(simulate_divisional_league_match_json(
            &state,
            &conference_id,
            &division_id,
            0,
            0,
            0.35,
        ));
        assert!(
            value(&one_match)["conferences"][0]["divisions"][0]["league"]["rounds"][0]["matches"]
                [0]["firstGoals"]
                .is_number()
        );
        let one_round = ok(simulate_divisional_league_round_json(&state, 0, 0.35));
        assert_ne!(one_round, state);
        let league_done = ok(simulate_whole_divisional_league_json(&state, 0.35));
        let first_knockout = value(&league_done)["matches"]
            .as_array()
            .unwrap()
            .iter()
            .find(|m| m["firstTeamId"].is_string() && m["secondTeamId"].is_string())
            .and_then(|m| m["id"].as_str())
            .unwrap()
            .to_string();
        let one_knockout = ok(simulate_divisional_match_json(
            &league_done,
            &first_knockout,
            0.35,
        ));
        assert!(
            value(&one_knockout)["matches"]
                .as_array()
                .unwrap()
                .iter()
                .any(|m| m["id"] == first_knockout && m["firstScore"].is_number())
        );
        let stage = value(&league_done)["matches"][0]["stage"]
            .as_str()
            .unwrap()
            .to_string();
        let one_stage = ok(simulate_divisional_stage_json(&league_done, &stage, 0.35));
        assert_ne!(one_stage, league_done);
        let knockout_done = ok(simulate_entire_divisional_knockout_json(&league_done, 0.35));
        assert!(value(&knockout_done)["championTeamId"].is_string());
        let whole = ok(simulate_whole_divisional_championship_json(&state, 0.35));
        assert!(
            value(&ok(divisional_championship_info_json(&whole)))["complete"]
                .as_bool()
                .unwrap()
        );
    }
}

#[wasm_bindgen_test]
fn invalid_json_inputs_return_errors() {
    assert!(ratings_for_json("not json").is_err());
    assert!(expected_goals_json("not json", "not json").is_err());

    for result in [
        new_league("bad-custom-teams", "not json"),
        new_tiered_league("bad-custom-teams", "not json"),
        new_cup("bad-custom-teams", "not json"),
        new_double_elimination_cup("bad-custom-teams", "not json"),
        new_league_phase_cup("bad-custom-teams", "not json"),
        new_top_eight("bad-custom-teams", "not json"),
        new_east_asia_league("bad-custom-teams", "not json"),
        new_east_asia_tiered_league("bad-custom-teams", "not json"),
        new_east_asia_cup("bad-custom-teams", "not json"),
        new_four_conference_cup("bad-custom-teams", "not json"),
        new_east_west_conference_championship("bad-custom-teams", "not json"),
        new_four_conference_championship("bad-custom-teams", "not json"),
        new_divisional_championship("ewd", "bad-custom-teams", "not json"),
    ] {
        assert!(result.is_err());
    }
    assert!(new_divisional_championship("unknown", "seed", "").is_err());

    assert!(simulate_league_match_json("not json", 0, 0, 0.35).is_err());
    assert!(simulate_league_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_league_json("not json", 0.35).is_err());
    assert!(league_standings_json("not json").is_err());
    assert!(league_info_json("not json").is_err());
    assert!(simulate_tiered_league_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_tiered_league_json("not json", 0.35).is_err());
    assert!(tiered_league_info_json("not json").is_err());

    assert!(cup_round_sequence_json("not json").is_err());
    assert!(cup_match_ready_json("not json").is_err());
    assert!(simulate_cup_match_json("not json", "match", 0.35).is_err());
    assert!(simulate_cup_round_json("not json", "PRELIMINARY", 0.35).is_err());
    assert!(simulate_whole_cup_json("not json", 0.35).is_err());
    assert!(cup_info_json("not json").is_err());

    assert!(league_phase_groups_json("not json").is_err());
    assert!(simulate_league_phase_match_json("not json", 0, 0, 0.35).is_err());
    assert!(simulate_league_phase_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_league_phase_json("not json", 0.35).is_err());
    assert!(simulate_league_phase_leg_json("not json", "tie", 0, 0.35).is_err());
    assert!(simulate_league_phase_tie_json("not json", "tie", 0.35).is_err());
    assert!(simulate_entire_league_phase_knockout_json("not json", 0.35).is_err());
    assert!(league_phase_cup_info_json("not json").is_err());

    assert!(simulate_top_eight_match_json("not json", 0, 0, 0.35).is_err());
    assert!(simulate_top_eight_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_top_eight_json("not json", 0.35).is_err());
    assert!(simulate_top_eight_final_match_json("not json", 0, 0, 0.35).is_err());
    assert!(simulate_top_eight_final_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_top_eight_final_json("not json", 0.35).is_err());
    assert!(simulate_entire_top_eight_json("not json", 0.35).is_err());
    assert!(top_eight_info_json("not json").is_err());

    assert!(simulate_east_asia_cup_match_json("not json", "match", 0.35).is_err());
    assert!(simulate_east_asia_cup_round_json("not json", "QUALIFYING", 0.35).is_err());
    assert!(simulate_whole_east_asia_cup_json("not json", 0.35).is_err());
    assert!(east_asia_cup_info_json("not json").is_err());

    assert!(simulate_conference_cup_match_json("not json", "match", 0.35).is_err());
    assert!(simulate_conference_cup_round_json("not json", "QUALIFYING", 0.35).is_err());
    assert!(simulate_whole_conference_cup_json("not json", 0.35).is_err());
    assert!(conference_cup_info_json("not json").is_err());

    assert!(simulate_conference_league_match_json("not json", "EAST", 0, 0, 0.35).is_err());
    assert!(simulate_conference_league_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_conference_league_json("not json", 0.35).is_err());
    assert!(simulate_conference_match_json("not json", "match", 0.35).is_err());
    assert!(simulate_conference_stage_json("not json", "PLAYOFF", 0.35).is_err());
    assert!(simulate_entire_conference_knockout_json("not json", 0.35).is_err());
    assert!(simulate_whole_conference_championship_json("not json", 0.35).is_err());
    assert!(conference_championship_info_json("not json").is_err());

    assert!(divisional_stage_sequence_json("not json").is_err());
    assert!(simulate_divisional_league_match_json("not json", "EAST", "A", 0, 0, 0.35).is_err());
    assert!(simulate_divisional_league_round_json("not json", 0, 0.35).is_err());
    assert!(simulate_whole_divisional_league_json("not json", 0.35).is_err());
    assert!(simulate_divisional_match_json("not json", "match", 0.35).is_err());
    assert!(simulate_divisional_stage_json("not json", "PLAYOFF", 0.35).is_err());
    assert!(simulate_entire_divisional_knockout_json("not json", 0.35).is_err());
    assert!(simulate_whole_divisional_championship_json("not json", 0.35).is_err());
    assert!(divisional_championship_info_json("not json").is_err());
}

#[wasm_bindgen_test]
fn invalid_enum_inputs_return_errors() {
    let cup_state = ok(new_cup("invalid-enum-cup", ""));
    assert!(simulate_cup_round_json(&cup_state, "NOT_A_ROUND", 0.35).is_err());

    let east_asia_state = ok(new_east_asia_cup("invalid-enum-east-asia", ""));
    assert!(simulate_east_asia_cup_round_json(&east_asia_state, "NOT_A_ROUND", 0.35).is_err());

    let conference_cup_state = ok(new_four_conference_cup("invalid-enum-conference-cup", ""));
    assert!(
        simulate_conference_cup_round_json(&conference_cup_state, "NOT_A_ROUND", 0.35).is_err()
    );

    let conference_state = ok(new_east_west_conference_championship(
        "invalid-enum-conference",
        "",
    ));
    assert!(simulate_conference_stage_json(&conference_state, "NOT_A_STAGE", 0.35).is_err());

    let divisional_state = ok(new_divisional_championship(
        "ewd",
        "invalid-enum-divisional",
        "",
    ));
    assert!(
        simulate_divisional_league_match_json(
            &divisional_state,
            "EAST",
            "NOT_A_DIVISION",
            0,
            0,
            0.35,
        )
        .is_err()
    );
    assert!(simulate_divisional_stage_json(&divisional_state, "NOT_A_STAGE", 0.35).is_err());
}

#[wasm_bindgen_test]
fn oceania_cup_exports_cover_creation_simulation_info_and_errors() {
    let teams: Vec<core::AmericanTeam> = from_js(wasm::get_oceania_teams().unwrap());
    assert_eq!(teams.len(), 13);
    assert_eq!(teams[11].name, "Tuvalu");
    assert_eq!(teams[11].ranking_type, core::RankingType::ESTIMATED);
    assert_eq!(teams[12].name, "Kiribati");
    assert_eq!(wasm::get_oceania_team_count(), 13);
    let constants = json(wasm::get_oceania_cup_constants().unwrap());
    assert_eq!(constants["teamCount"], 13);
    assert_eq!(constants["autoSeeds"], 3);
    assert_eq!(constants["qualifyingMatches"], 5);
    assert_eq!(constants["totalMatches"], 12);
    assert_eq!(constants["roundLabels"]["FINAL"], "Final");

    let created = wasm::create_oceania_cup(None).unwrap();
    let cup: core::CupTournament = from_js(created.clone());
    assert_eq!(cup.matches.len(), 12);
    assert_eq!(cup.rounds[&core::CupRound::Qualifying].len(), 5);
    assert_eq!(cup.rounds[&core::CupRound::QuarterFinals].len(), 4);
    assert!(wasm::simulate_oceania_cup_match(created.clone(), "missing", None).is_err());
    assert!(wasm::simulate_oceania_cup_round(created.clone(), "BAD_ROUND", None).is_err());

    let qualifying_id = cup.rounds[&core::CupRound::Qualifying][0].clone();
    let after_match = wasm::simulate_oceania_cup_match(created, &qualifying_id, Some(0.2)).unwrap();
    let after_round =
        wasm::simulate_oceania_cup_round(after_match, "QUALIFYING", Some(0.2)).unwrap();
    let round_state: core::CupTournament = from_js(after_round.clone());
    assert_eq!(
        round_state
            .matches
            .iter()
            .filter(|m| m.status == core::KnockoutStatus::Completed)
            .count(),
        5
    );

    let complete = wasm::simulate_whole_oceania_cup(after_round, Some(0.2)).unwrap();
    let complete_state: core::CupTournament = from_js(complete.clone());
    assert!(complete_state.champion_team_id.is_some());
    let info = json(wasm::oceania_cup_info(complete).unwrap());
    assert_eq!(info["matchesPlayed"], 12);
    assert_eq!(info["complete"], true);

    let direct = wasm::simulate_whole_oceania_cup_from_seed(Some("wasm-ofc-cup".into())).unwrap();
    let direct_state: core::CupTournament = from_js(direct);
    assert!(direct_state.champion_team_id.is_some());
}

#[wasm_bindgen_test]
fn oceania_league_exports_cover_creation_simulation_info_standings_and_errors() {
    let constants = json(wasm::get_oceania_league_constants().unwrap());
    assert_eq!(constants["teamCount"], 13);
    assert_eq!(constants["roundCount"], 13);
    assert_eq!(constants["matchCount"], 78);

    let created = wasm::create_oceania_league(None).unwrap();
    let league: core::LeagueTournament = from_js(created.clone());
    assert_eq!(league.format, core::CompetitionFormat::OceaniaLeague);
    assert_eq!(league.teams.len(), 13);
    assert_eq!(league.rounds.len(), 13);
    assert!(wasm::simulate_oceania_league_match(created.clone(), "missing", None).is_err());
    assert!(wasm::simulate_oceania_league_round(created.clone(), 99, None).is_err());

    let first_match = league.rounds[0].matches[0].id.clone();
    let after_match =
        wasm::simulate_oceania_league_match(created, &first_match, Some(0.2)).unwrap();
    let after_round = wasm::simulate_oceania_league_round(after_match, 1, Some(0.2)).unwrap();
    let round_state: core::LeagueTournament = from_js(after_round.clone());
    assert!(
        round_state.rounds[0]
            .matches
            .iter()
            .all(|match_| match_.first_goals.is_some())
    );

    let complete = wasm::simulate_whole_oceania_league(after_round, Some(0.2)).unwrap();
    let info = json(wasm::oceania_league_info(complete.clone()).unwrap());
    assert_eq!(info["playedCount"], 78);
    assert_eq!(info["complete"], true);
    let standings = json(wasm::oceania_league_standings(complete).unwrap());
    assert_eq!(standings.as_array().unwrap().len(), 13);
    assert_eq!(standings[0]["teamId"], info["championTeamId"]);

    let direct =
        wasm::simulate_whole_oceania_league_from_seed(Some("wasm-ofc-league".into())).unwrap();
    let direct_state: core::LeagueTournament = from_js(direct);
    assert_eq!(direct_state.rounds.len(), 13);
}
