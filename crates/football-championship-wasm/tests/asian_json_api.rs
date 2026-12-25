use football_championship_wasm::asian_api::*;
use serde_json::Value;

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

#[test]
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

#[test]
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

#[test]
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

#[test]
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

#[test]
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

#[test]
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

#[test]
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

#[test]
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

#[test]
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

#[test]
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
