//! FIFA Open World Cup bindings within the unified football championship WASM engine.
//!
//! Functions accept and return plain JavaScript objects with the same JSON
//! shape as the TypeScript engine.

use football_championship_core::fifa as core;
use serde::{Serialize, de::DeserializeOwned};
use wasm_bindgen::prelude::*;

fn to_js<T: Serialize + ?Sized>(value: &T) -> Result<JsValue, JsValue> {
    value
        .serialize(&serde_wasm_bindgen::Serializer::json_compatible())
        .map_err(|error| JsValue::from_str(&error.to_string()))
}

fn from_js<T: DeserializeOwned>(value: JsValue) -> Result<T, JsValue> {
    serde_wasm_bindgen::from_value(value).map_err(|error| JsValue::from_str(&error.to_string()))
}

fn engine_error<T>(result: Result<T, String>) -> Result<T, JsValue> {
    result.map_err(|error| JsValue::from_str(&error))
}

#[cfg(all(target_arch = "wasm32", wasm_bindgen_unstable_test_coverage))]
#[unsafe(no_mangle)]
pub extern "C" fn __football_championship_wasm_fifa_coverage_runtime() -> bool {
    minicov::coverage_enabled()
}

fn round_from_js(value: JsValue) -> Result<core::Round, JsValue> {
    from_js(value)
}

fn optional_round(value: JsValue) -> Result<Option<core::Round>, JsValue> {
    if value.is_undefined() || value.is_null() {
        Ok(None)
    } else {
        Ok(Some(round_from_js(value)?))
    }
}

fn optional_string(value: JsValue) -> Result<Option<String>, JsValue> {
    if value.is_undefined() || value.is_null() {
        Ok(None)
    } else {
        Ok(Some(from_js(value)?))
    }
}

#[wasm_bindgen(js_name = fifaWasmVersion)]
pub fn wasm_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[wasm_bindgen(js_name = fifaGetAssociations)]
pub fn get_associations() -> Result<JsValue, JsValue> {
    to_js(core::associations())
}

#[wasm_bindgen(js_name = fifaGetRankingSource)]
pub fn get_ranking_source() -> String {
    core::RANKING_SOURCE.to_string()
}

#[wasm_bindgen(js_name = fifaGetRankingSnapshotDate)]
pub fn get_ranking_snapshot_date() -> String {
    core::RANKING_SNAPSHOT_DATE.to_string()
}

#[wasm_bindgen(js_name = fifaGetConstants)]
pub fn get_constants() -> Result<JsValue, JsValue> {
    let rounds: Vec<core::Round> = core::ROUND_SEQUENCE.to_vec();
    let knockout: Vec<core::Round> = core::bracket::KNOCKOUT_ROUNDS.to_vec();
    to_js(&serde_json::json!({
        "roundSequence": rounds,
        "knockoutRounds": knockout,
        "roundLabels": {
            "PRELIMINARY": core::round_label(core::Round::PRELIMINARY),
            "ROUND_128": core::round_label(core::Round::ROUND_128),
            "ROUND_64": core::round_label(core::Round::ROUND_64),
            "ROUND_32": core::round_label(core::Round::ROUND_32),
            "ROUND_16": core::round_label(core::Round::ROUND_16),
            "QUARTER_FINALS": core::round_label(core::Round::QUARTER_FINALS),
            "SEMI_FINALS": core::round_label(core::Round::SEMI_FINALS),
            "FINAL": core::round_label(core::Round::FINAL),
        },
        "defaultSettings": core::default_settings(),
        "confederationOrder": core::CONFEDERATION_ORDER,
    }))
}

#[wasm_bindgen(js_name = fifaHashString)]
pub fn hash_string(value: &str) -> u32 {
    core::hash_string(value)
}

#[wasm_bindgen(js_name = fifaMatchId)]
pub fn match_id_js(
    tournament_id: &str,
    round: JsValue,
    match_number: u32,
) -> Result<String, JsValue> {
    Ok(core::match_id(
        tournament_id,
        round_from_js(round)?,
        match_number,
    ))
}

#[wasm_bindgen(js_name = fifaSeededPositions)]
pub fn seeded_positions(size: u32) -> Result<JsValue, JsValue> {
    engine_error(core::seeded_positions(size as usize)).and_then(|positions| to_js(&positions))
}

#[wasm_bindgen(js_name = fifaRatingsFor)]
pub fn ratings_for(association: JsValue) -> Result<JsValue, JsValue> {
    let association: core::Association = from_js(association)?;
    to_js(&core::ratings_for(&association))
}

#[wasm_bindgen(js_name = fifaAllocatePreliminary)]
pub fn allocate_preliminary(
    associations: JsValue,
    tournament_id: &str,
    competition_year: u32,
) -> Result<JsValue, JsValue> {
    let associations: Vec<core::Association> = from_js(associations)?;
    engine_error(core::allocate_preliminary(
        &associations,
        tournament_id,
        competition_year,
    ))
    .and_then(|allocation| to_js(&allocation))
}

#[wasm_bindgen(js_name = fifaDefaultConfiguration)]
pub fn default_configuration(
    competition_year: Option<u32>,
    random_seed: Option<String>,
) -> JsValue {
    to_js(&core::default_configuration(
        competition_year.unwrap_or(2026),
        random_seed.as_deref().unwrap_or("open-world-cup-2026"),
    ))
    .unwrap_or(JsValue::UNDEFINED)
}

#[wasm_bindgen(js_name = fifaCreateTournament)]
pub fn create_tournament(
    associations: JsValue,
    configuration: JsValue,
) -> Result<JsValue, JsValue> {
    let associations: Vec<core::Association> = from_js(associations)?;
    let configuration: core::TournamentConfiguration = from_js(configuration)?;
    engine_error(core::create_tournament(&associations, configuration))
        .and_then(|tournament| to_js(&tournament))
}

#[wasm_bindgen(js_name = fifaSimulateFootballMatch)]
pub fn simulate_football_match(
    home: JsValue,
    away: JsValue,
    settings: JsValue,
    seed: &str,
    neutral_venue: Option<bool>,
) -> Result<JsValue, JsValue> {
    let home: core::Association = from_js(home)?;
    let away: core::Association = from_js(away)?;
    let settings: core::SimulationSettings = from_js(settings)?;
    to_js(&core::simulate_football_match(
        &home,
        &away,
        &settings,
        seed,
        neutral_venue.unwrap_or(false),
    ))
}

#[wasm_bindgen(js_name = fifaSimulateMatch)]
pub fn simulate_match(
    tournament: JsValue,
    match_id: &str,
    associations: JsValue,
) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    engine_error(core::simulate_match(&tournament, match_id, &associations))
        .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaSimulateRound)]
pub fn simulate_round(
    tournament: JsValue,
    associations: JsValue,
    round: JsValue,
) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    let round = optional_round(round)?;
    engine_error(core::simulate_round(&tournament, &associations, round))
        .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaSimulateWholeTournament)]
pub fn simulate_whole_tournament(
    tournament: JsValue,
    associations: JsValue,
) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    engine_error(core::simulate_whole_tournament(&tournament, &associations))
        .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaSimulateTournamentInPlace)]
pub fn simulate_tournament_in_place(
    tournament: JsValue,
    associations: JsValue,
) -> Result<JsValue, JsValue> {
    let mut tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    engine_error(core::simulate_tournament_in_place(
        &mut tournament,
        &associations,
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = fifaResetRound)]
pub fn reset_round(tournament: JsValue, round: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let round = round_from_js(round)?;
    engine_error(core::reset_round(&tournament, round)).and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaResetTournament)]
pub fn reset_tournament(
    tournament: JsValue,
    associations: JsValue,
    random_seed: JsValue,
) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    let random_seed = optional_string(random_seed)?;
    engine_error(core::reset_tournament(
        &tournament,
        &associations,
        random_seed.as_deref(),
    ))
    .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaPostponeMatch)]
pub fn postpone_match(tournament: JsValue, match_id: &str) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    engine_error(core::postpone_match(&tournament, match_id)).and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaResumePostponedMatch)]
pub fn resume_postponed_match(tournament: JsValue, match_id: &str) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    engine_error(core::resume_postponed_match(&tournament, match_id))
        .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaValidateTournament)]
pub fn validate_tournament(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    to_js(&core::validate_tournament(&tournament))
}

#[wasm_bindgen(js_name = fifaComputeStatistics)]
pub fn compute_statistics(tournament: JsValue, associations: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    to_js(&core::compute_statistics(&tournament, &associations))
}

#[wasm_bindgen(js_name = fifaExportTournamentJson)]
pub fn export_tournament_json(tournament: JsValue) -> Result<String, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    Ok(core::export_tournament_json(&tournament))
}

#[wasm_bindgen(js_name = fifaExportMatchesCsv)]
pub fn export_matches_csv(tournament: JsValue, associations: JsValue) -> Result<String, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let associations: Vec<core::Association> = from_js(associations)?;
    Ok(core::export_matches_csv(&tournament, &associations))
}

#[wasm_bindgen(js_name = fifaLeafRangeFor)]
pub fn leaf_range_for(round: JsValue, match_number: u32) -> Result<JsValue, JsValue> {
    to_js(&core::leaf_range_for(round_from_js(round)?, match_number))
}

#[wasm_bindgen(js_name = fifaPositionedMatches)]
pub fn positioned_matches(tournament: JsValue, round: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    to_js(&core::positioned_matches(
        &tournament,
        round_from_js(round)?,
    ))
}

#[wasm_bindgen(js_name = fifaMatchesInWindow)]
pub fn matches_in_window(
    tournament: JsValue,
    round: JsValue,
    window: JsValue,
) -> Result<JsValue, JsValue> {
    let tournament: core::Tournament = from_js(tournament)?;
    let window: core::LeafRange = from_js(window)?;
    to_js(&core::matches_in_window(
        &tournament,
        round_from_js(round)?,
        window,
    ))
}

#[wasm_bindgen(js_name = fifaQuarterRange)]
pub fn quarter_range(quarter: JsValue) -> Result<JsValue, JsValue> {
    let value: serde_json::Value = from_js(quarter)?;
    let quarter = core::Quarter::parse(&value);
    match quarter {
        Some(quarter) => to_js(&core::quarter_range(quarter)),
        None => Err(JsValue::from_str("Unknown quarter")),
    }
}

#[wasm_bindgen(js_name = fifaSeedToLeafIndex)]
pub fn seed_to_leaf_index() -> Result<JsValue, JsValue> {
    // JS Maps cannot cross the boundary; return [seed, leafIndex] pairs.
    let pairs: Vec<[u32; 2]> = core::seed_to_leaf_index()
        .into_iter()
        .map(|(seed, leaf)| [seed, leaf])
        .collect();
    to_js(&pairs)
}

#[wasm_bindgen(js_name = fifaNextMatchIdFor)]
pub fn next_match_id_for(tournament_id: &str, match_: JsValue) -> Result<JsValue, JsValue> {
    let match_: core::Match = from_js(match_)?;
    match core::next_match_id_for(tournament_id, &match_) {
        Some(id) => Ok(JsValue::from_str(&id)),
        None => Ok(JsValue::UNDEFINED),
    }
}

// ---- divisional league pyramid -------------------------------------------------

#[wasm_bindgen(js_name = fifaCreateDivisionalLeague)]
pub fn create_divisional_league(associations: JsValue, seed: &str) -> Result<JsValue, JsValue> {
    let associations: Vec<core::Association> = from_js(associations)?;
    engine_error(core::create_divisional_league(&associations, seed))
        .and_then(|tournament| to_js(&tournament))
}

#[wasm_bindgen(js_name = fifaDivisionalLeagueInfo)]
pub fn divisional_league_info(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    to_js(&core::divisional_league_info(&tournament))
}

#[wasm_bindgen(js_name = fifaDivisionalLeagueConstants)]
pub fn divisional_league_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "divisionCount": core::DIVISION_COUNT,
        "standardDivisionSize": core::STANDARD_DIVISION_SIZE,
        "promotionCount": core::PROMOTION_COUNT,
        "relegationCount": core::RELEGATION_COUNT,
        "initialDivisionSizes": core::INITIAL_DIVISION_SIZES,
        "firstSeasonMatchCount": core::DIVISIONAL_MATCH_COUNT,
        "defaultVariance": core::DEFAULT_LEAGUE_VARIANCE,
    }))
}

#[wasm_bindgen(js_name = fifaLeagueInfo)]
pub fn league_info_js(league: JsValue) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    to_js(&core::league_info(&league))
}

#[wasm_bindgen(js_name = fifaLeagueStandings)]
pub fn league_standings_js(league: JsValue) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    to_js(&core::league_standings(&league))
}

#[wasm_bindgen(js_name = fifaSimulateDivisionalMatch)]
pub fn simulate_divisional_match(
    tournament: JsValue,
    division_id: u8,
    match_id: &str,
    variance: f64,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::simulate_divisional_match(
        &tournament,
        division_id,
        match_id,
        variance,
    ))
    .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaSimulateDivisionalRound)]
pub fn simulate_divisional_round(
    tournament: JsValue,
    division_id: u8,
    round_number: u32,
    variance: f64,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::simulate_divisional_round(
        &tournament,
        division_id,
        round_number,
        variance,
    ))
    .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaSimulateWholeDivision)]
pub fn simulate_whole_division(
    tournament: JsValue,
    division_id: u8,
    variance: f64,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::simulate_whole_division(
        &tournament,
        division_id,
        variance,
    ))
    .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaSimulateWholeDivisionalLeague)]
pub fn simulate_whole_divisional_league(
    tournament: JsValue,
    variance: f64,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::simulate_whole_divisional_league(
        &tournament,
        variance,
    ))
    .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaDivisionMovement)]
pub fn division_movement(tournament: JsValue, division_id: u8) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::division_movement(&tournament, division_id))
        .and_then(|movement| to_js(&movement))
}

#[wasm_bindgen(js_name = fifaDivisionalMovement)]
pub fn divisional_movement(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::divisional_movement(&tournament)).and_then(|movement| to_js(&movement))
}

#[wasm_bindgen(js_name = fifaAdvanceDivisionalSeason)]
pub fn advance_divisional_season(
    tournament: JsValue,
    random_seed: JsValue,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    let random_seed = optional_string(random_seed)?;
    engine_error(core::advance_divisional_season(
        &tournament,
        random_seed.as_deref(),
    ))
    .and_then(|result| to_js(&result))
}

#[wasm_bindgen(js_name = fifaValidateDivisionalLeague)]
pub fn validate_divisional_league(tournament: JsValue) -> Result<bool, JsValue> {
    let tournament: core::DivisionalLeagueTournament = from_js(tournament)?;
    engine_error(core::validate_divisional_league(&tournament))?;
    Ok(true)
}
