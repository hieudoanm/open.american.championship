use football_championship_wasm::europe_api::*;
use serde_json::{Value, json};

fn ok(result: Result<String, wasm_bindgen::JsValue>) -> String {
    result.unwrap_or_else(|_| panic!("Europe WASM JSON API call failed"))
}

fn value(state: &str) -> Value {
    serde_json::from_str(state).expect("API must return valid JSON")
}

fn rated_clubs(count: usize) -> Value {
    Value::Array(
        (0..count)
            .map(|index| {
                json!({
                    "id": format!("club-{index}"),
                    "name": format!("Club {index}"),
                    "country": "Testland",
                    "rating": 98.0 - index as f64 * 0.2,
                })
            })
            .collect(),
    )
}

fn core_clubs(count: usize) -> Value {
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
}

#[test]
fn swiss_exports_cover_lifecycle_and_reports() {
    assert!(value(&default_clubs_json()).as_array().unwrap().len() >= 32);
    let created = ok(new_default_tournament(42, false));
    assert_eq!(value(&created)["clubs"].as_array().unwrap().len(), 32);
    let generated = ok(generate_round(&created));
    assert_eq!(
        value(&generated)["rounds"][0]["matches"]
            .as_array()
            .unwrap()
            .len(),
        16
    );
    let one_match = ok(simulate_match(&generated, 0, 0));
    assert!(value(&one_match)["rounds"][0]["matches"][0]["home_goals"].is_number());
    let manual = ok(record_result(&generated, 0, 0, 2, 1));
    assert_eq!(value(&manual)["rounds"][0]["matches"][0]["home_goals"], 2);
    let round = ok(simulate_round(&generated));
    assert_eq!(value(&ok(standings(&round))).as_array().unwrap().len(), 32);
    assert_eq!(value(&ok(stats(&round)))["matches_played"], 16);
    assert_eq!(value(&ok(info(&round)))["rounds_played"], 1);
    assert!(ok(export_state(&round)).contains("rounds_total"));
}

#[test]
fn custom_club_csv_and_tournament_exports_work() {
    let csv = "id,name,country,coefficient,attack,defence\na,A,X,90,90,90\n";
    let clubs = ok(parse_clubs_csv_json(csv));
    assert_eq!(value(&clubs).as_array().unwrap().len(), 1);
    let pool = core_clubs(32).to_string();
    let tournament = ok(new_tournament(&pool, 7, false, 10));
    assert_eq!(value(&tournament)["rounds_total"], 10);
}

#[test]
fn cup_exports_cover_mutators_and_info() {
    let cup = ok(new_cup(&core_clubs(128).to_string(), 42));
    assert_eq!(value(&cup)["rounds"].as_array().unwrap().len(), 7);
    let one = ok(cup_simulate_match(&cup, 0, 0));
    assert!(value(&one)["rounds"][0]["matches"][0]["home_goals"].is_number());
    let manual = ok(cup_record_result(&cup, 0, 0, 1, 0));
    assert_eq!(value(&manual)["rounds"][0]["matches"][0]["home_goals"], 1);
    let round = ok(cup_simulate_round(&cup, 0));
    assert_eq!(value(&ok(cup_info(&round)))["matches_played"], 128);
}

#[test]
fn league_exports_cover_creation_simulation_manual_results_and_info() {
    let league = ok(new_league(&rated_clubs(16).to_string(), 42, false));
    assert_eq!(value(&league)["rounds"].as_array().unwrap().len(), 15);
    let one = ok(simulate_league_match_json(&league, 0, 0));
    assert!(value(&one)["rounds"][0]["matches"][0]["homeGoals"].is_number());
    let manual = ok(record_league_result_json(&league, 0, 0, 3, 1));
    assert_eq!(value(&manual)["rounds"][0]["matches"][0]["homeGoals"], 3);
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

#[test]
fn knockout_exports_cover_build_simulation_manual_results_and_info() {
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
    assert_eq!(value(&knockout)["ties"].as_array().unwrap().len(), 7);
    let one = ok(simulate_ko_leg_json(&knockout, "qf0", 0));
    assert!(value(&one)["ties"][0]["legs"][0]["homeGoals"].is_number());
    let manual = ok(record_ko_leg_json(&knockout, "qf0", 0, 1, 0));
    assert_eq!(value(&manual)["ties"][0]["legs"][0]["homeGoals"], 1);
    let round = ok(simulate_ko_round_json(&knockout, "QF"));
    assert!(
        value(&ok(knockout_info_json(&round)))["legsPlayed"]
            .as_u64()
            .unwrap()
            >= 8
    );
}

#[test]
fn double_elimination_exports_cover_creation_simulation_and_status() {
    let clubs = Value::Array(
        (0..128)
            .map(|index| {
                json!({
                    "id": format!("club-{index}"),
                    "name": format!("Club {index}"),
                    "country": "Testland",
                    "rating": 98.0 - index as f64 * 0.1,
                    "seed": index + 1,
                })
            })
            .collect(),
    )
    .to_string();
    let de = ok(create_double_elim_json(42, &clubs));
    assert_eq!(value(&de)["winners"].as_array().unwrap().len(), 7);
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
