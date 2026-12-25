//! WebAssembly bindings for `football-championship-core`.
//!
//! American functions accept and return plain JavaScript objects with the same
//! JSON shape exposed by the typed TypeScript adapter. Asian functions live in
//! `asian_api` and use JSON strings. `Option` fields use the same
//! absent-or-null conventions as the serialized data model.

use football_championship_core as core;
use serde::{Serialize, de::DeserializeOwned};
use wasm_bindgen::prelude::*;

pub mod asian_api;
pub mod europe_api;
pub mod fifa_api;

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
pub extern "C" fn __football_championship_wasm_coverage_runtime() -> bool {
    minicov::coverage_enabled()
}

fn variance_or_default(variance: Option<f64>) -> f64 {
    variance.unwrap_or(core::DEFAULT_MATCH_VARIANCE)
}

fn division_id(value: &str) -> Result<core::DivisionId, JsValue> {
    match value {
        "A" => Ok(core::DivisionId::A),
        "B" => Ok(core::DivisionId::B),
        "C" => Ok(core::DivisionId::C),
        "D" => Ok(core::DivisionId::D),
        _ => Err(JsValue::from_str(&format!("Unknown division {value}"))),
    }
}

fn cup_round(value: &str) -> Result<core::CupRound, JsValue> {
    match value {
        "QUALIFYING" => Ok(core::CupRound::Qualifying),
        "ROUND_OF_32" => Ok(core::CupRound::RoundOf32),
        "ROUND_OF_16" => Ok(core::CupRound::RoundOf16),
        "QUARTER_FINALS" => Ok(core::CupRound::QuarterFinals),
        "SEMI_FINALS" => Ok(core::CupRound::SemiFinals),
        "FINAL" => Ok(core::CupRound::Final),
        _ => Err(JsValue::from_str(&format!("Unknown cup round {value}"))),
    }
}

#[wasm_bindgen(js_name = hashString)]
pub fn hash_string(value: &str) -> u32 {
    core::hash_string(value)
}

#[wasm_bindgen(js_name = Rng)]
pub struct WasmRng {
    inner: core::Rng,
}

#[wasm_bindgen(js_class = Rng)]
impl WasmRng {
    #[wasm_bindgen(constructor)]
    pub fn new(seed: &str) -> Self {
        Self {
            inner: core::create_rng(seed),
        }
    }

    #[wasm_bindgen(js_name = next)]
    pub fn next_f64(&mut self) -> f64 {
        self.inner.next_f64()
    }
}

#[wasm_bindgen(js_name = createRng)]
pub fn create_rng(seed: &str) -> WasmRng {
    WasmRng::new(seed)
}

#[wasm_bindgen(js_name = pick)]
pub fn pick(rng: &mut WasmRng, items: JsValue) -> JsValue {
    let array = js_sys::Array::from(&items);
    let length = array.length();
    if length == 0 {
        return JsValue::UNDEFINED;
    }
    let index = (rng.next_f64() * f64::from(length)) as u32;
    array.get(index.min(length - 1))
}

#[wasm_bindgen(js_name = ratingsFor)]
pub fn ratings_for(team: JsValue) -> Result<JsValue, JsValue> {
    let team: core::AmericanTeam = from_js(team)?;
    to_js(&core::ratings_for(&team))
}

#[wasm_bindgen(js_name = roundRobinSchedule)]
pub fn round_robin_schedule(team_ids: JsValue) -> Result<JsValue, JsValue> {
    let team_ids: Vec<String> = from_js(team_ids)?;
    to_js(&core::round_robin_schedule(&team_ids))
}

#[wasm_bindgen(js_name = simulateMatch)]
pub fn simulate_match(
    first: JsValue,
    second: JsValue,
    match_id: &str,
    tournament_seed: &str,
    variance: Option<f64>,
    decisive: Option<bool>,
) -> Result<JsValue, JsValue> {
    let first: core::AmericanTeam = from_js(first)?;
    let second: core::AmericanTeam = from_js(second)?;
    to_js(&core::simulate_match(
        &first,
        &second,
        match_id,
        tournament_seed,
        variance_or_default(variance),
        decisive.unwrap_or(false),
    ))
}

#[wasm_bindgen(js_name = leagueChampion)]
pub fn league_champion(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::LeagueTournament = from_js(tournament)?;
    to_js(&core::league_champion(&tournament))
}

#[wasm_bindgen(js_name = getRankingSource)]
pub fn get_ranking_source() -> String {
    core::RANKING_SOURCE.to_string()
}

#[wasm_bindgen(js_name = getDefaultMatchVariance)]
pub fn get_default_match_variance() -> f64 {
    core::DEFAULT_MATCH_VARIANCE
}

#[wasm_bindgen(js_name = getAmericanCupConstants)]
pub fn get_american_cup_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::AMERICAN_CUP_TEAM_COUNT,
        "autoSeeds": core::AMERICAN_CUP_AUTO_SEEDS,
        "qualifyingTeams": core::AMERICAN_CUP_QUALIFYING_TEAMS,
        "qualifyingMatches": core::AMERICAN_CUP_QUALIFYING_MATCHES,
        "totalMatches": core::AMERICAN_CUP_TOTAL_MATCHES,
        "roundSequence": core::AMERICAN_CUP_ROUND_SEQUENCE,
        "roundLabels": {
            "QUALIFYING": core::american_cup_round_label(core::CupRound::Qualifying),
            "ROUND_OF_32": core::american_cup_round_label(core::CupRound::RoundOf32),
            "ROUND_OF_16": core::american_cup_round_label(core::CupRound::RoundOf16),
            "QUARTER_FINALS": core::american_cup_round_label(core::CupRound::QuarterFinals),
            "SEMI_FINALS": core::american_cup_round_label(core::CupRound::SemiFinals),
            "FINAL": core::american_cup_round_label(core::CupRound::Final),
        }
    }))
}

#[wasm_bindgen(js_name = getFourDivisionConstants)]
pub fn get_four_division_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "divisionIds": core::DIVISION_IDS,
        "divisionSizes": {
            "A": core::DIVISION_SIZES[0],
            "B": core::DIVISION_SIZES[1],
            "C": core::DIVISION_SIZES[2],
            "D": core::DIVISION_SIZES[3],
        },
        "leagueMatchCount": core::AMERICAN_LEAGUE_MATCH_COUNT,
        "knockoutMatchCount": core::AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT,
        "stageLabels": {
            "PROMOTION_PLAYOFF": core::league_knockout_stage_label(core::LeagueKnockoutStage::PromotionPlayoff),
            "CHAMPIONSHIP_PLAYOFF": core::league_knockout_stage_label(core::LeagueKnockoutStage::ChampionshipPlayoff),
            "RELEGATION_PLAYOFF": core::league_knockout_stage_label(core::LeagueKnockoutStage::RelegationPlayoff),
            "QUARTER_FINALS": core::league_knockout_stage_label(core::LeagueKnockoutStage::QuarterFinals),
            "SEMI_FINALS": core::league_knockout_stage_label(core::LeagueKnockoutStage::SemiFinals),
            "FINAL": core::league_knockout_stage_label(core::LeagueKnockoutStage::Final),
        }
    }))
}

#[wasm_bindgen(js_name = getThreeDivisionConstants)]
pub fn get_three_division_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "divisionIds": core::THREE_DIVISION_IDS,
        "divisionSizes": {
            "A": core::THREE_DIVISION_SIZES[0],
            "B": core::THREE_DIVISION_SIZES[1],
            "C": core::THREE_DIVISION_SIZES[2],
        },
        "leagueMatchCount": core::AMERICAN_THREE_DIVISION_LEAGUE_MATCH_COUNT,
        "knockoutMatchCount": core::AMERICAN_THREE_DIVISION_KNOCKOUT_MATCH_COUNT,
        "stageLabels": {
            "PROMOTION_PLAYOFF": core::three_division_knockout_stage_label(core::LeagueKnockoutStage::PromotionPlayoff),
            "CHAMPIONSHIP_PLAYOFF": core::three_division_knockout_stage_label(core::LeagueKnockoutStage::ChampionshipPlayoff),
            "RELEGATION_PLAYOFF": core::three_division_knockout_stage_label(core::LeagueKnockoutStage::RelegationPlayoff),
            "QUARTER_FINALS": core::three_division_knockout_stage_label(core::LeagueKnockoutStage::QuarterFinals),
            "SEMI_FINALS": core::three_division_knockout_stage_label(core::LeagueKnockoutStage::SemiFinals),
            "FINAL": core::three_division_knockout_stage_label(core::LeagueKnockoutStage::Final),
        }
    }))
}

#[wasm_bindgen(js_name = wasmVersion)]
pub fn wasm_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

#[wasm_bindgen(js_name = getAmericanTeams)]
pub fn get_american_teams() -> Result<JsValue, JsValue> {
    to_js(core::american_teams())
}

#[wasm_bindgen(js_name = getAmericanTeamCount)]
pub fn get_american_team_count() -> usize {
    core::AMERICAN_TEAM_COUNT
}

#[wasm_bindgen(js_name = getRankingSnapshotDate)]
pub fn get_ranking_snapshot_date() -> String {
    core::RANKING_SNAPSHOT_DATE.to_string()
}

#[wasm_bindgen(js_name = createLeague)]
pub fn create_league(teams: JsValue, seed: &str, name: Option<String>) -> Result<JsValue, JsValue> {
    let teams: Vec<core::AmericanTeam> = from_js(teams)?;
    to_js(&core::create_league(&teams, seed, name.as_deref()))
}

#[wasm_bindgen(js_name = simulateLeagueMatch)]
pub fn simulate_league_match(
    tournament: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::LeagueTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_league_match(
        &tournament,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateLeagueRound)]
pub fn simulate_league_round(
    tournament: JsValue,
    round_number: u32,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::LeagueTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_league_round(
        &tournament,
        round_number,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeLeague)]
pub fn simulate_whole_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::LeagueTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_whole_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = leagueStandings)]
pub fn league_standings(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::LeagueTournament = from_js(tournament)?;
    to_js(&core::league_standings(&tournament))
}

#[wasm_bindgen(js_name = leagueInfo)]
pub fn league_info(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::LeagueTournament = from_js(tournament)?;
    to_js(&core::league_info(&tournament))
}

#[wasm_bindgen(js_name = createAmericanCup)]
pub fn create_american_cup(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::create_default_american_cup(
        &seed.unwrap_or_else(|| "football-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = simulateAmericanCupMatch)]
pub fn simulate_american_cup_match(
    cup: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::simulate_american_cup_match(
        &cup,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateAmericanCupRound)]
pub fn simulate_american_cup_round(
    cup: JsValue,
    round: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::simulate_american_cup_round(
        &cup,
        cup_round(round)?,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAmericanCup)]
pub fn simulate_whole_american_cup(
    cup: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::simulate_whole_american_cup(
        &cup,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAmericanCupFromSeed)]
pub fn simulate_whole_american_cup_from_seed(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::simulate_whole_default_american_cup(
        &seed.unwrap_or_else(|| "football-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = americanCupInfo)]
pub fn american_cup_info(cup: JsValue) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    to_js(&core::american_cup_info(&cup))
}

#[wasm_bindgen(js_name = createAmericanDivisionalLeague)]
pub fn create_american_divisional_league(seed: Option<String>) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::create_default_american_divisional_league(
        &seed.unwrap_or_else(|| "football-four-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = simulateDivisionalLeagueMatch)]
pub fn simulate_divisional_league_match(
    tournament: JsValue,
    division: &str,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_divisional_league_match(
        &tournament,
        division_id(division)?,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateDivisionalLeagueRound)]
pub fn simulate_divisional_league_round(
    tournament: JsValue,
    round_number: u32,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_divisional_league_round(
        &tournament,
        round_number,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeDivisionalLeague)]
pub fn simulate_whole_divisional_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_whole_divisional_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateDivisionalKnockoutMatch)]
pub fn simulate_divisional_knockout_match(
    tournament: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_divisional_knockout_match(
        &tournament,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateEntireDivisionalKnockout)]
pub fn simulate_entire_divisional_knockout(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_entire_divisional_knockout(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAmericanDivisionalLeague)]
pub fn simulate_whole_american_divisional_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_whole_american_divisional_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAmericanDivisionalLeagueFromSeed)]
pub fn simulate_whole_american_divisional_league_from_seed(
    seed: Option<String>,
) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::simulate_whole_default_american_divisional_league(
        &seed.unwrap_or_else(|| "football-four-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = divisionalLeagueInfo)]
pub fn divisional_league_info(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    to_js(&core::divisional_league_info(&tournament))
}

#[wasm_bindgen(js_name = divisionalMovement)]
pub fn divisional_movement(tournament: JsValue, division: &str) -> Result<JsValue, JsValue> {
    let tournament: core::DivisionalTournament = from_js(tournament)?;
    let movement = engine_error(core::divisional_movement(
        &tournament,
        division_id(division)?,
    ))?;
    to_js(&movement)
}

#[wasm_bindgen(js_name = createAmericanThreeDivisionLeague)]
pub fn create_american_three_division_league(seed: Option<String>) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::create_default_american_three_division_league(
        &seed.unwrap_or_else(|| "football-three-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = simulateThreeDivisionLeagueMatch)]
pub fn simulate_three_division_league_match(
    tournament: JsValue,
    division: &str,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_three_division_league_match(
        &tournament,
        division_id(division)?,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateThreeDivisionLeagueRound)]
pub fn simulate_three_division_league_round(
    tournament: JsValue,
    round_number: u32,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_three_division_league_round(
        &tournament,
        round_number,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeThreeDivisionLeague)]
pub fn simulate_whole_three_division_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_whole_three_division_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateThreeDivisionKnockoutMatch)]
pub fn simulate_three_division_knockout_match(
    tournament: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_three_division_knockout_match(
        &tournament,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateEntireThreeDivisionKnockout)]
pub fn simulate_entire_three_division_knockout(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_entire_three_division_knockout(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAmericanThreeDivisionLeague)]
pub fn simulate_whole_american_three_division_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::simulate_whole_american_three_division_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAmericanThreeDivisionLeagueFromSeed)]
pub fn simulate_whole_american_three_division_league_from_seed(
    seed: Option<String>,
) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::simulate_whole_default_american_three_division_league(
        &seed.unwrap_or_else(|| "football-three-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = threeDivisionLeagueInfo)]
pub fn three_division_league_info(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    to_js(&core::three_division_league_info(&tournament))
}

#[wasm_bindgen(js_name = threeDivisionMovement)]
pub fn three_division_movement(tournament: JsValue, division: &str) -> Result<JsValue, JsValue> {
    let tournament: core::ThreeDivisionalTournament = from_js(tournament)?;
    let movement = engine_error(core::three_division_movement(
        &tournament,
        division_id(division)?,
    ))?;
    to_js(&movement)
}

// ---- CAF / African championship formats --------------------------------------

#[wasm_bindgen(js_name = getAfricanTeams)]
pub fn get_african_teams() -> Result<JsValue, JsValue> {
    to_js(core::african::african_teams())
}

#[wasm_bindgen(js_name = getAfricanTeamCount)]
pub fn get_african_team_count() -> usize {
    core::african::AFRICAN_TEAM_COUNT
}

#[wasm_bindgen(js_name = getAfricanCupConstants)]
pub fn get_african_cup_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::african::AFRICAN_CUP_TEAM_COUNT,
        "autoSeeds": core::african::AFRICAN_CUP_AUTO_SEEDS,
        "qualifyingTeams": core::african::AFRICAN_CUP_QUALIFYING_TEAMS,
        "qualifyingMatches": core::african::AFRICAN_CUP_QUALIFYING_MATCHES,
        "totalMatches": core::african::AFRICAN_CUP_TOTAL_MATCHES,
        "roundSequence": core::african::AFRICAN_CUP_ROUND_SEQUENCE,
        "roundLabels": {
            "QUALIFYING": core::african::african_cup_round_label(core::CupRound::Qualifying),
            "ROUND_OF_32": core::african::african_cup_round_label(core::CupRound::RoundOf32),
            "ROUND_OF_16": core::african::african_cup_round_label(core::CupRound::RoundOf16),
            "QUARTER_FINALS": core::african::african_cup_round_label(core::CupRound::QuarterFinals),
            "SEMI_FINALS": core::african::african_cup_round_label(core::CupRound::SemiFinals),
            "FINAL": core::african::african_cup_round_label(core::CupRound::Final),
        }
    }))
}

#[wasm_bindgen(js_name = createAfricanCup)]
pub fn create_african_cup(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::african::create_default_african_cup(
        &seed.unwrap_or_else(|| "caf-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = simulateAfricanCupMatch)]
pub fn simulate_african_cup_match(
    cup: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::african::simulate_african_cup_match(
        &cup,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateAfricanCupRound)]
pub fn simulate_african_cup_round(
    cup: JsValue,
    round: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::african::simulate_african_cup_round(
        &cup,
        cup_round(round)?,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAfricanCup)]
pub fn simulate_whole_african_cup(cup: JsValue, variance: Option<f64>) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::african::simulate_whole_african_cup(
        &cup,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAfricanCupFromSeed)]
pub fn simulate_whole_african_cup_from_seed(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::african::simulate_whole_default_african_cup(
        &seed.unwrap_or_else(|| "caf-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = africanCupInfo)]
pub fn african_cup_info(cup: JsValue) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    to_js(&core::african::african_cup_info(&cup))
}

#[wasm_bindgen(js_name = getAfricanDivisionConstants)]
pub fn get_african_division_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::african::AFRICAN_TEAM_COUNT,
        "divisionIds": core::african::AFRICAN_DIVISION_IDS,
        "divisionCount": core::african::AFRICAN_DIVISION_COUNT,
        "divisionSize": core::african::AFRICAN_DIVISION_SIZE,
        "divisionRounds": core::african::AFRICAN_DIVISION_ROUNDS,
        "divisionMatchCount": core::african::AFRICAN_DIVISION_MATCH_COUNT,
        "totalMatchCount": core::african::AFRICAN_DIVISIONAL_MATCH_COUNT,
        "promotionCount": core::african::AFRICAN_PROMOTION_COUNT,
        "relegationCount": core::african::AFRICAN_RELEGATION_COUNT,
    }))
}

#[wasm_bindgen(js_name = createAfricanDivisionalLeague)]
pub fn create_african_divisional_league(seed: Option<String>) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::african::create_default_african_divisional_league(
        &seed.unwrap_or_else(|| "caf-three-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = simulateAfricanDivisionalMatch)]
pub fn simulate_african_divisional_match(
    tournament: JsValue,
    division: &str,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::african::simulate_african_divisional_match(
        &tournament,
        division_id(division)?,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateAfricanDivisionalRound)]
pub fn simulate_african_divisional_round(
    tournament: JsValue,
    division: &str,
    round_number: u32,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::african::simulate_african_divisional_round(
        &tournament,
        division_id(division)?,
        round_number,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAfricanDivision)]
pub fn simulate_whole_african_division(
    tournament: JsValue,
    division: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::african::simulate_whole_african_division(
        &tournament,
        division_id(division)?,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAfricanDivisionalLeague)]
pub fn simulate_whole_african_divisional_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::african::simulate_whole_african_divisional_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeAfricanDivisionalLeagueFromSeed)]
pub fn simulate_whole_african_divisional_league_from_seed(
    seed: Option<String>,
) -> Result<JsValue, JsValue> {
    let tournament = engine_error(
        core::african::simulate_whole_default_african_divisional_league(
            &seed.unwrap_or_else(|| "caf-three-division-league-2026".to_string()),
        ),
    )?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = africanDivisionalLeagueInfo)]
pub fn african_divisional_league_info(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    to_js(&core::african::african_divisional_league_info(&tournament))
}

#[wasm_bindgen(js_name = africanDivisionMovement)]
pub fn african_division_movement(tournament: JsValue, division: &str) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let movement = engine_error(core::african::african_division_movement(
        &tournament,
        division_id(division)?,
    ))?;
    to_js(&movement)
}

#[wasm_bindgen(js_name = africanDivisionalMovement)]
pub fn african_divisional_movement(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let movement = engine_error(core::african::african_divisional_movement(&tournament))?;
    to_js(&movement)
}

#[wasm_bindgen(js_name = advanceAfricanDivisionalSeason)]
pub fn advance_african_divisional_season(
    tournament: JsValue,
    seed: Option<String>,
) -> Result<JsValue, JsValue> {
    let tournament: core::african::AfricanDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::african::advance_african_divisional_season(
        &tournament,
        seed.as_deref(),
    ))?;
    to_js(&next)
}

// ---- UEFA championship formats --------------------------------------

#[wasm_bindgen(js_name = getUefaTeams)]
pub fn get_uefa_teams() -> Result<JsValue, JsValue> {
    to_js(core::uefa::uefa_teams())
}

#[wasm_bindgen(js_name = getUefaTeamCount)]
pub fn get_uefa_team_count() -> usize {
    core::uefa::UEFA_TEAM_COUNT
}

#[wasm_bindgen(js_name = getUefaCupConstants)]
pub fn get_uefa_cup_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::uefa::UEFA_CUP_TEAM_COUNT,
        "autoSeeds": core::uefa::UEFA_CUP_AUTO_SEEDS,
        "qualifyingTeams": core::uefa::UEFA_CUP_QUALIFYING_TEAMS,
        "qualifyingMatches": core::uefa::UEFA_CUP_QUALIFYING_MATCHES,
        "totalMatches": core::uefa::UEFA_CUP_TOTAL_MATCHES,
        "roundSequence": core::uefa::UEFA_CUP_ROUND_SEQUENCE,
        "roundLabels": {
            "QUALIFYING": core::uefa::uefa_cup_round_label(core::CupRound::Qualifying),
            "ROUND_OF_32": core::uefa::uefa_cup_round_label(core::CupRound::RoundOf32),
            "ROUND_OF_16": core::uefa::uefa_cup_round_label(core::CupRound::RoundOf16),
            "QUARTER_FINALS": core::uefa::uefa_cup_round_label(core::CupRound::QuarterFinals),
            "SEMI_FINALS": core::uefa::uefa_cup_round_label(core::CupRound::SemiFinals),
            "FINAL": core::uefa::uefa_cup_round_label(core::CupRound::Final),
        }
    }))
}

#[wasm_bindgen(js_name = createUefaCup)]
pub fn create_uefa_cup(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::uefa::create_default_uefa_cup(
        &seed.unwrap_or_else(|| "uefa-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = simulateUefaCupMatch)]
pub fn simulate_uefa_cup_match(
    cup: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::uefa::simulate_uefa_cup_match(
        &cup,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateUefaCupRound)]
pub fn simulate_uefa_cup_round(
    cup: JsValue,
    round: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::uefa::simulate_uefa_cup_round(
        &cup,
        cup_round(round)?,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeUefaCup)]
pub fn simulate_whole_uefa_cup(cup: JsValue, variance: Option<f64>) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::uefa::simulate_whole_uefa_cup(
        &cup,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeUefaCupFromSeed)]
pub fn simulate_whole_uefa_cup_from_seed(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::uefa::simulate_whole_default_uefa_cup(
        &seed.unwrap_or_else(|| "uefa-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = uefaCupInfo)]
pub fn uefa_cup_info(cup: JsValue) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    to_js(&core::uefa::uefa_cup_info(&cup))
}

#[wasm_bindgen(js_name = getUefaDivisionConstants)]
pub fn get_uefa_division_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::uefa::UEFA_TEAM_COUNT,
        "divisionIds": core::uefa::UEFA_DIVISION_IDS,
        "divisionCount": core::uefa::UEFA_DIVISION_COUNT,
        "divisionSizes": core::uefa::UEFA_DIVISION_SIZES,
        "divisionRounds": core::uefa::UEFA_DIVISION_ROUNDS,
        "divisionMatchCounts": core::uefa::UEFA_DIVISION_MATCH_COUNTS,
        "totalMatchCount": core::uefa::UEFA_DIVISIONAL_MATCH_COUNT,
        "promotionCount": core::uefa::UEFA_PROMOTION_COUNT,
        "relegationCount": core::uefa::UEFA_RELEGATION_COUNT,
    }))
}

#[wasm_bindgen(js_name = createUefaDivisionalLeague)]
pub fn create_uefa_divisional_league(seed: Option<String>) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::uefa::create_default_uefa_divisional_league(
        &seed.unwrap_or_else(|| "uefa-three-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = simulateUefaDivisionalMatch)]
pub fn simulate_uefa_divisional_match(
    tournament: JsValue,
    division: &str,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::uefa::simulate_uefa_divisional_match(
        &tournament,
        division_id(division)?,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateUefaDivisionalRound)]
pub fn simulate_uefa_divisional_round(
    tournament: JsValue,
    division: &str,
    round_number: u32,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::uefa::simulate_uefa_divisional_round(
        &tournament,
        division_id(division)?,
        round_number,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeUefaDivision)]
pub fn simulate_whole_uefa_division(
    tournament: JsValue,
    division: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::uefa::simulate_whole_uefa_division(
        &tournament,
        division_id(division)?,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeUefaDivisionalLeague)]
pub fn simulate_whole_uefa_divisional_league(
    tournament: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::uefa::simulate_whole_uefa_divisional_league(
        &tournament,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeUefaDivisionalLeagueFromSeed)]
pub fn simulate_whole_uefa_divisional_league_from_seed(
    seed: Option<String>,
) -> Result<JsValue, JsValue> {
    let tournament = engine_error(core::uefa::simulate_whole_default_uefa_divisional_league(
        &seed.unwrap_or_else(|| "uefa-three-division-league-2026".to_string()),
    ))?;
    to_js(&tournament)
}

#[wasm_bindgen(js_name = uefaDivisionalLeagueInfo)]
pub fn uefa_divisional_league_info(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    to_js(&core::uefa::uefa_divisional_league_info(&tournament))
}

#[wasm_bindgen(js_name = uefaDivisionMovement)]
pub fn uefa_division_movement(tournament: JsValue, division: &str) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let movement = engine_error(core::uefa::uefa_division_movement(
        &tournament,
        division_id(division)?,
    ))?;
    to_js(&movement)
}

#[wasm_bindgen(js_name = uefaDivisionalMovement)]
pub fn uefa_divisional_movement(tournament: JsValue) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let movement = engine_error(core::uefa::uefa_divisional_movement(&tournament))?;
    to_js(&movement)
}

#[wasm_bindgen(js_name = advanceUefaDivisionalSeason)]
pub fn advance_uefa_divisional_season(
    tournament: JsValue,
    seed: Option<String>,
) -> Result<JsValue, JsValue> {
    let tournament: core::uefa::UefaDivisionalTournament = from_js(tournament)?;
    let next = engine_error(core::uefa::advance_uefa_divisional_season(
        &tournament,
        seed.as_deref(),
    ))?;
    to_js(&next)
}

// ---- OFC / Oceania championship formats --------------------------------------

#[wasm_bindgen(js_name = getOceaniaTeams)]
pub fn get_oceania_teams() -> Result<JsValue, JsValue> {
    to_js(core::oceania::oceania_teams())
}

#[wasm_bindgen(js_name = getOceaniaTeamCount)]
pub fn get_oceania_team_count() -> usize {
    core::oceania::OCEANIA_TEAM_COUNT
}

#[wasm_bindgen(js_name = getOceaniaCupConstants)]
pub fn get_oceania_cup_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::oceania::OCEANIA_CUP_TEAM_COUNT,
        "autoSeeds": core::oceania::OCEANIA_CUP_AUTO_SEEDS,
        "qualifyingTeams": core::oceania::OCEANIA_CUP_QUALIFYING_TEAMS,
        "qualifyingMatches": core::oceania::OCEANIA_CUP_QUALIFYING_MATCHES,
        "totalMatches": core::oceania::OCEANIA_CUP_TOTAL_MATCHES,
        "roundSequence": core::oceania::OCEANIA_CUP_ROUND_SEQUENCE,
        "roundLabels": {
            "QUALIFYING": core::oceania::oceania_cup_round_label(core::CupRound::Qualifying),
            "QUARTER_FINALS": core::oceania::oceania_cup_round_label(core::CupRound::QuarterFinals),
            "SEMI_FINALS": core::oceania::oceania_cup_round_label(core::CupRound::SemiFinals),
            "FINAL": core::oceania::oceania_cup_round_label(core::CupRound::Final),
        }
    }))
}

#[wasm_bindgen(js_name = createOceaniaCup)]
pub fn create_oceania_cup(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::oceania::create_default_oceania_cup(
        &seed.unwrap_or_else(|| "ofc-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = simulateOceaniaCupMatch)]
pub fn simulate_oceania_cup_match(
    cup: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::oceania::simulate_oceania_cup_match(
        &cup,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateOceaniaCupRound)]
pub fn simulate_oceania_cup_round(
    cup: JsValue,
    round: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::oceania::simulate_oceania_cup_round(
        &cup,
        cup_round(round)?,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeOceaniaCup)]
pub fn simulate_whole_oceania_cup(cup: JsValue, variance: Option<f64>) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    let next = engine_error(core::oceania::simulate_whole_oceania_cup(
        &cup,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeOceaniaCupFromSeed)]
pub fn simulate_whole_oceania_cup_from_seed(seed: Option<String>) -> Result<JsValue, JsValue> {
    let cup = engine_error(core::oceania::simulate_whole_default_oceania_cup(
        &seed.unwrap_or_else(|| "ofc-championship-cup-2026".to_string()),
    ))?;
    to_js(&cup)
}

#[wasm_bindgen(js_name = oceaniaCupInfo)]
pub fn oceania_cup_info(cup: JsValue) -> Result<JsValue, JsValue> {
    let cup: core::CupTournament = from_js(cup)?;
    to_js(&core::oceania::oceania_cup_info(&cup))
}

#[wasm_bindgen(js_name = getOceaniaLeagueConstants)]
pub fn get_oceania_league_constants() -> Result<JsValue, JsValue> {
    to_js(&serde_json::json!({
        "teamCount": core::oceania::OCEANIA_LEAGUE_TEAM_COUNT,
        "roundCount": core::oceania::OCEANIA_LEAGUE_ROUNDS,
        "matchCount": core::oceania::OCEANIA_LEAGUE_MATCH_COUNT,
    }))
}

#[wasm_bindgen(js_name = createOceaniaLeague)]
pub fn create_oceania_league(seed: Option<String>) -> Result<JsValue, JsValue> {
    let league = engine_error(core::oceania::create_default_oceania_league(
        &seed.unwrap_or_else(|| "ofc-single-division-league-2026".to_string()),
    ))?;
    to_js(&league)
}

#[wasm_bindgen(js_name = simulateOceaniaLeagueMatch)]
pub fn simulate_oceania_league_match(
    league: JsValue,
    match_id: &str,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    let next = engine_error(core::oceania::simulate_oceania_league_match(
        &league,
        match_id,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateOceaniaLeagueRound)]
pub fn simulate_oceania_league_round(
    league: JsValue,
    round_number: u32,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    let next = engine_error(core::oceania::simulate_oceania_league_round(
        &league,
        round_number,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeOceaniaLeague)]
pub fn simulate_whole_oceania_league(
    league: JsValue,
    variance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    let next = engine_error(core::oceania::simulate_whole_oceania_league(
        &league,
        variance_or_default(variance),
    ))?;
    to_js(&next)
}

#[wasm_bindgen(js_name = simulateWholeOceaniaLeagueFromSeed)]
pub fn simulate_whole_oceania_league_from_seed(seed: Option<String>) -> Result<JsValue, JsValue> {
    let league = engine_error(core::oceania::simulate_whole_default_oceania_league(
        &seed.unwrap_or_else(|| "ofc-single-division-league-2026".to_string()),
    ))?;
    to_js(&league)
}

#[wasm_bindgen(js_name = oceaniaLeagueInfo)]
pub fn oceania_league_info(league: JsValue) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    to_js(&core::oceania::oceania_league_info(&league))
}

#[wasm_bindgen(js_name = oceaniaLeagueStandings)]
pub fn oceania_league_standings(league: JsValue) -> Result<JsValue, JsValue> {
    let league: core::LeagueTournament = from_js(league)?;
    to_js(&core::oceania::oceania_league_standings(&league))
}
