use football_championship_core::fifa as core;
use serde_json::{Value, json};
use std::env;
use std::fs;

fn main() {
    let seed = env::args()
        .nth(1)
        .unwrap_or_else(|| "parity-seed".to_string());
    let out_path = env::args()
        .nth(2)
        .unwrap_or_else(|| "/tmp/fifa-parity/rust.json".to_string());
    let associations = core::associations();
    let mut out = serde_json::Map::new();
    let config = core::default_configuration(2026, &seed);
    out.insert(
        "configuration".into(),
        serde_json::to_value(&config).unwrap(),
    );
    let tournament = core::create_tournament(associations, config.clone()).unwrap();
    out.insert(
        "tournament".into(),
        serde_json::to_value(&tournament).unwrap(),
    );
    out.insert(
        "validation".into(),
        serde_json::to_value(core::validate_tournament(&tournament)).unwrap(),
    );
    out.insert(
        "seeded128".into(),
        serde_json::to_value(core::seeded_positions(128).unwrap()).unwrap(),
    );
    out.insert(
        "alloc".into(),
        serde_json::to_value(
            core::allocate_preliminary(associations, "owc-test-abc", 2026).unwrap(),
        )
        .unwrap(),
    );
    let first_id = tournament.core.rounds[&core::Round::PRELIMINARY][0].clone();
    let after_one = core::simulate_match(&tournament, &first_id, associations).unwrap();
    out.insert("afterOne".into(), serde_json::to_value(&after_one).unwrap());
    let round1 =
        core::simulate_round(&tournament, associations, Some(core::Round::PRELIMINARY)).unwrap();
    out.insert("round1".into(), serde_json::to_value(&round1).unwrap());
    let mut full = tournament.clone();
    core::simulate_tournament_in_place(&mut full, associations).unwrap();
    out.insert("full".into(), serde_json::to_value(&full).unwrap());
    out.insert(
        "fullStats".into(),
        serde_json::to_value(core::compute_statistics(&full, associations)).unwrap(),
    );
    out.insert(
        "fullJson".into(),
        json!(core::export_tournament_json(&full)),
    );
    out.insert(
        "fullCsv".into(),
        json!(core::export_matches_csv(&full, associations)),
    );
    let part =
        core::simulate_round(&tournament, associations, Some(core::Round::PRELIMINARY)).unwrap();
    out.insert(
        "partStats".into(),
        serde_json::to_value(core::compute_statistics(&part, associations)).unwrap(),
    );
    out.insert(
        "reset".into(),
        serde_json::to_value(core::reset_round(&part, core::Round::PRELIMINARY).unwrap()).unwrap(),
    );
    let ko_id = part.core.rounds[&core::Round::ROUND_128][0].clone();
    let postponed = core::postpone_match(&part, &ko_id).unwrap();
    out.insert(
        "postponed".into(),
        serde_json::to_value(&postponed).unwrap(),
    );
    let resumed = core::resume_postponed_match(&postponed, &ko_id).unwrap();
    out.insert("resumed".into(), serde_json::to_value(&resumed).unwrap());
    out.insert(
        "resetT".into(),
        serde_json::to_value(
            core::reset_tournament(&part, associations, Some("other-seed")).unwrap(),
        )
        .unwrap(),
    );
    let es = part.core.matches.get(&first_id).unwrap().clone();
    let home = associations
        .iter()
        .find(|a| Some(&a.id) == es.home_entry_id.as_ref())
        .unwrap();
    let away = associations
        .iter()
        .find(|a| Some(&a.id) == es.away_entry_id.as_ref())
        .unwrap();
    let result = core::simulate_football_match(
        home,
        away,
        &config.settings,
        &format!("{}:{}", config.random_seed, first_id),
        es.neutral_venue,
    );
    out.insert("football".into(), serde_json::to_value(&result).unwrap());
    out.insert(
        "ratings".into(),
        serde_json::to_value(core::ratings_for(&associations[0])).unwrap(),
    );
    out.insert(
        "matchId".into(),
        json!(core::match_id(
            &tournament.core.id,
            core::Round::ROUND_128,
            1
        )),
    );
    fs::write(
        &out_path,
        serde_json::to_string(&Value::Object(out)).unwrap(),
    )
    .unwrap();
    println!("done {}", out_path);
}
