#![cfg(target_arch = "wasm32")]

use football_championship_wasm::europe_api::*;
use serde_json::{Value, json};
use wasm_bindgen_test::wasm_bindgen_test;

fn ok(result: Result<String, wasm_bindgen::JsValue>) -> String {
    result.unwrap()
}

fn value(state: &str) -> Value {
    serde_json::from_str(state).unwrap()
}

fn rated_clubs(count: usize, seeded: bool) -> String {
    Value::Array(
        (0..count)
            .map(|index| {
                let mut club = json!({
                    "id": format!("club-{index}"),
                    "name": format!("Club {index}"),
                    "country": "Testland",
                    "rating": 98.0 - index as f64 * 0.2,
                });
                if seeded {
                    club["seed"] = json!(index + 1);
                }
                club
            })
            .collect(),
    )
    .to_string()
}

fn core_clubs(count: usize) -> String {
    Value::Array(
        (0..count)
            .map(|index| {
                json!({
                    "id": format!("club-{index}"),
                    "name": format!("Club {index}"),
                    "country": "Testland",
                    "coefficient": 98.0 - index as f64 * 0.2,
                    "attack": 98.0 - index as f64 * 0.2,
                    "defence": 98.0 - index as f64 * 0.2,
                })
            })
            .collect(),
    )
    .to_string()
}

#[wasm_bindgen_test]
fn europe_swiss_api_roundtrip() {
    assert!(value(&default_clubs_json()).as_array().unwrap().len() >= 32);
    let tournament = ok(new_default_tournament(42, false));
    let generated = ok(generate_round(&tournament));
    let simulated = ok(simulate_match(&generated, 0, 0));
    assert!(value(&simulated)["rounds"][0]["matches"][0]["home_goals"].is_number());
    let manual = ok(record_result(&generated, 0, 0, 2, 0));
    assert_eq!(value(&manual)["rounds"][0]["matches"][0]["home_goals"], 2);
    let round = ok(simulate_round(&generated));
    assert_eq!(value(&ok(standings(&round))).as_array().unwrap().len(), 32);
    assert_eq!(value(&ok(stats(&round)))["matches_played"], 16);
    assert_eq!(value(&ok(info(&round)))["rounds_played"], 1);
    assert!(ok(export_state(&round)).contains("clubs"));

    let csv = "id,name,country,coefficient,attack,defence\na,A,X,90,90,90\n";
    assert_eq!(
        value(&ok(parse_clubs_csv_json(csv)))
            .as_array()
            .unwrap()
            .len(),
        1
    );
    let custom = ok(new_tournament(&core_clubs(32), 9, false, 10));
    assert_eq!(value(&custom)["rounds_total"], 10);
}

#[wasm_bindgen_test]
fn europe_cup_and_league_api_roundtrip() {
    let cup = ok(new_cup(&core_clubs(128), 42));
    let cup_match = ok(cup_simulate_match(&cup, 0, 0));
    assert!(value(&cup_match)["rounds"][0]["matches"][0]["home_goals"].is_number());
    let cup_manual = ok(cup_record_result(&cup, 0, 0, 1, 0));
    assert_eq!(
        value(&cup_manual)["rounds"][0]["matches"][0]["home_goals"],
        1
    );
    let cup_round = ok(cup_simulate_round(&cup, 0));
    assert_eq!(value(&ok(cup_info(&cup_round)))["matches_played"], 128);

    let league = ok(new_league(&rated_clubs(16, false), 42, true));
    assert_eq!(value(&league)["rounds"].as_array().unwrap().len(), 30);
    let one = ok(simulate_league_match_json(&league, 0, 0));
    assert!(value(&one)["rounds"][0]["matches"][0]["homeGoals"].is_number());
    let manual = ok(record_league_result_json(&league, 0, 0, 2, 2));
    assert_eq!(value(&manual)["rounds"][0]["matches"][0]["homeGoals"], 2);
    let round = ok(simulate_league_round_json(&league, 0));
    assert_eq!(
        value(&ok(league_standings_json(&round)))
            .as_array()
            .unwrap()
            .len(),
        16
    );
    assert_eq!(value(&ok(league_info_json(&round)))["matchesPlayed"], 8);
}

#[wasm_bindgen_test]
fn europe_knockout_and_double_elim_api_roundtrip() {
    let qualifiers = Value::Array(
        (0..8)
            .map(|index| {
                json!({
                    "id": format!("club-{index}"),
                    "name": format!("Club {index}"),
                    "country": "Testland",
                    "rating": 98.0 - index as f64,
                    "rank": index + 1,
                })
            })
            .collect(),
    )
    .to_string();
    let knockout = ok(build_knockout_json(42, &qualifiers));
    let leg = ok(simulate_ko_leg_json(&knockout, "qf0", 0));
    assert!(value(&leg)["ties"][0]["legs"][0]["homeGoals"].is_number());
    let manual = ok(record_ko_leg_json(&knockout, "qf0", 0, 1, 1));
    assert_eq!(value(&manual)["ties"][0]["legs"][0]["homeGoals"], 1);
    let round = ok(simulate_ko_round_json(&knockout, "QF"));
    assert!(
        value(&ok(knockout_info_json(&round)))["legsPlayed"]
            .as_u64()
            .unwrap()
            >= 8
    );

    let de = ok(create_double_elim_json(42, &rated_clubs(128, true)));
    let next = ok(simulate_double_elim_next_round_json(&de));
    assert_eq!(
        value(&ok(double_elim_info_json(&next)))["matchesPlayed"],
        64
    );
    assert_eq!(
        value(&ok(double_elim_team_status_json(&next)))
            .as_array()
            .unwrap()
            .len(),
        128
    );
    let complete = ok(simulate_double_elim_all_json(&de));
    assert!(
        value(&ok(double_elim_info_json(&complete)))["complete"]
            .as_bool()
            .unwrap()
    );
}
