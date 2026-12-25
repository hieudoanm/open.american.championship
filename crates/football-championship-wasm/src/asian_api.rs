//! Asian championship JSON bindings within the unified football championship WASM engine.
//! Thin JSON-in/JSON-out shell: the landing app owns all UI state.

use football_championship_core::asian::confcup;
use football_championship_core::asian::conferences;
use football_championship_core::asian::cup;
use football_championship_core::asian::data;
use football_championship_core::asian::divisions;
use football_championship_core::asian::eastasia;
use football_championship_core::asian::league;
use football_championship_core::asian::leaguephase;
use football_championship_core::asian::matchsim;
use football_championship_core::asian::top8;
use football_championship_core::asian::types::{
    AseanTeam, ConferenceCupRound, ConferenceCupTournament, ConferenceStage, ConferenceTournament,
    CupMatch, CupRound, CupTournament, DivisionId, DivisionalTournament, EastAsiaCupRound,
    EastAsiaCupTournament, LeaguePhaseCupTournament, LeagueTournament, TieredLeagueTournament,
    TopEightTournament,
};
use serde::de::DeserializeOwned;
use serde_json::json;
use wasm_bindgen::prelude::*;

#[cfg(target_arch = "wasm32")]
fn err(e: impl std::fmt::Display) -> JsValue {
    JsValue::from_str(&e.to_string())
}

#[cfg(not(target_arch = "wasm32"))]
fn err(_e: impl std::fmt::Display) -> JsValue {
    JsValue::NULL
}

fn parse_json<T: DeserializeOwned>(json: &str) -> Result<T, JsValue> {
    serde_json::from_str(json).map_err(err)
}

fn to_json<T: serde::Serialize>(value: &T) -> Result<String, JsValue> {
    serde_json::to_string(value).map_err(err)
}

fn parse_teams(teams_json: &str) -> Result<Option<Vec<AseanTeam>>, JsValue> {
    if teams_json.trim().is_empty() {
        Ok(None)
    } else {
        serde_json::from_str(teams_json).map(Some).map_err(err)
    }
}

fn enum_from_json<T: DeserializeOwned>(value: &str) -> Result<T, JsValue> {
    serde_json::from_str(&format!("\"{value}\"")).map_err(err)
}

// ---- ranking data and match primitives --------------------------------------

#[wasm_bindgen]
pub fn ranking_metadata_json() -> String {
    to_json(&json!({
        "source": data::ranking_source(),
        "snapshotDate": data::ranking_snapshot_date(),
        "aseanTeamCount": data::ASEAN_TEAM_COUNT,
        "asianTeamCount": data::ASIAN_TEAM_COUNT,
        "eastAsiaTeamCount": data::EAST_ASIA_TEAM_COUNT,
        "conferenceTeamCount": data::CONFERENCE_TEAM_COUNT,
    }))
    .unwrap_or_else(|_| "{}".to_string())
}

#[wasm_bindgen]
pub fn asean_teams_json() -> String {
    to_json(&data::asean_teams()).unwrap_or_else(|_| "[]".to_string())
}

#[wasm_bindgen]
pub fn asian_teams_json() -> String {
    to_json(&data::asian_teams()).unwrap_or_else(|_| "[]".to_string())
}

#[wasm_bindgen]
pub fn east_asia_teams_json() -> String {
    to_json(&data::east_asia_teams()).unwrap_or_else(|_| "[]".to_string())
}

#[wasm_bindgen]
pub fn conference_teams_json() -> String {
    to_json(&data::conference_teams()).unwrap_or_else(|_| "[]".to_string())
}

#[wasm_bindgen]
pub fn ratings_for_json(team_json: &str) -> Result<String, JsValue> {
    let team: AseanTeam = parse_json(team_json)?;
    to_json(&matchsim::ratings_for(&team))
}

#[wasm_bindgen]
pub fn expected_goals_json(
    attack_team_json: &str,
    defending_team_json: &str,
) -> Result<f64, JsValue> {
    let attack: AseanTeam = parse_json(attack_team_json)?;
    let defending: AseanTeam = parse_json(defending_team_json)?;
    Ok(matchsim::expected_goals(&attack, &defending))
}

// ---- round-robin and tiered leagues -----------------------------------------

#[wasm_bindgen]
pub fn new_league(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&league::create_league(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn new_tiered_league(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&league::create_tiered_league(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_league_match_json(
    state_json: &str,
    round_index: usize,
    match_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeagueTournament = parse_json(state_json)?;
    to_json(
        &league::simulate_league_match(state, round_index, match_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_league_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeagueTournament = parse_json(state_json)?;
    to_json(&league::simulate_league_round(state, round_index, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_league_json(state_json: &str, variance: f64) -> Result<String, JsValue> {
    let state: LeagueTournament = parse_json(state_json)?;
    to_json(&league::simulate_whole_league(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn league_standings_json(state_json: &str) -> Result<String, JsValue> {
    let state: LeagueTournament = parse_json(state_json)?;
    to_json(&league::league_standings(&state))
}

#[wasm_bindgen]
pub fn league_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: LeagueTournament = parse_json(state_json)?;
    to_json(&league::league_info(&state))
}

#[wasm_bindgen]
pub fn simulate_tiered_league_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TieredLeagueTournament = parse_json(state_json)?;
    to_json(&league::simulate_tiered_league_round(state, round_index, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_tiered_league_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TieredLeagueTournament = parse_json(state_json)?;
    to_json(&league::simulate_whole_tiered_league(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn tiered_league_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: TieredLeagueTournament = parse_json(state_json)?;
    to_json(&league::tiered_league_info(&state))
}

// ---- ASEAN cups --------------------------------------------------------------

#[wasm_bindgen]
pub fn new_cup(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&cup::create_cup(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn new_double_elimination_cup(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&cup::create_double_elimination_cup(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn cup_round_sequence_json(state_json: &str) -> Result<String, JsValue> {
    let state: CupTournament = parse_json(state_json)?;
    to_json(&cup::cup_round_sequence(&state))
}

#[wasm_bindgen]
pub fn cup_match_ready_json(match_json: &str) -> Result<bool, JsValue> {
    let match_entry: CupMatch = parse_json(match_json)?;
    Ok(cup::cup_match_ready(&match_entry))
}

#[wasm_bindgen]
pub fn simulate_cup_match_json(
    state_json: &str,
    match_id: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: CupTournament = parse_json(state_json)?;
    to_json(&cup::simulate_cup_match(state, match_id, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_cup_round_json(
    state_json: &str,
    round: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: CupTournament = parse_json(state_json)?;
    let round: CupRound = enum_from_json(round)?;
    to_json(&cup::simulate_cup_round(state, round, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_cup_json(state_json: &str, variance: f64) -> Result<String, JsValue> {
    let state: CupTournament = parse_json(state_json)?;
    to_json(&cup::simulate_whole_cup(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn cup_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: CupTournament = parse_json(state_json)?;
    to_json(&cup::cup_info(&state))
}

// ---- League-phase cup --------------------------------------------------------

#[wasm_bindgen]
pub fn new_league_phase_cup(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&leaguephase::create_league_phase_cup(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn league_phase_groups_json(teams_json: &str) -> Result<String, JsValue> {
    let teams: Vec<AseanTeam> = parse_json(teams_json)?;
    to_json(&leaguephase::league_phase_groups(&teams))
}

#[wasm_bindgen]
pub fn simulate_league_phase_match_json(
    state_json: &str,
    round_index: usize,
    match_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(
        &leaguephase::simulate_league_phase_match(state, round_index, match_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_league_phase_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(
        &leaguephase::simulate_league_phase_round(state, round_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_whole_league_phase_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(&leaguephase::simulate_whole_league_phase(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_league_phase_leg_json(
    state_json: &str,
    tie_id: &str,
    leg_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(
        &leaguephase::simulate_league_phase_leg(state, tie_id, leg_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_league_phase_tie_json(
    state_json: &str,
    tie_id: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(&leaguephase::simulate_league_phase_tie(state, tie_id, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_entire_league_phase_knockout_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(
        &leaguephase::simulate_entire_league_phase_knockout(state, Some(variance)).map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn league_phase_cup_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: LeaguePhaseCupTournament = parse_json(state_json)?;
    to_json(&leaguephase::league_phase_cup_info(&state))
}

// ---- Top eight ---------------------------------------------------------------

#[wasm_bindgen]
pub fn new_top_eight(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&top8::create_top_eight(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_top_eight_match_json(
    state_json: &str,
    round_index: usize,
    match_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(
        &top8::simulate_top_eight_match(state, round_index, match_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_top_eight_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(&top8::simulate_top_eight_round(state, round_index, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_top_eight_json(state_json: &str, variance: f64) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(&top8::simulate_whole_top_eight(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_top_eight_final_match_json(
    state_json: &str,
    round_index: usize,
    match_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(
        &top8::simulate_top_eight_final_match(state, round_index, match_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_top_eight_final_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(&top8::simulate_top_eight_final_round(state, round_index, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_top_eight_final_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(&top8::simulate_whole_top_eight_final(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_entire_top_eight_json(state_json: &str, variance: f64) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(&top8::simulate_entire_top_eight(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn top_eight_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: TopEightTournament = parse_json(state_json)?;
    to_json(&top8::top_eight_info(&state))
}

// ---- East Asia formats -------------------------------------------------------

#[wasm_bindgen]
pub fn new_east_asia_league(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&eastasia::create_east_asia_league(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn new_east_asia_tiered_league(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&eastasia::create_east_asia_tiered_league(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn new_east_asia_cup(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&eastasia::create_east_asia_cup(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_east_asia_cup_match_json(
    state_json: &str,
    match_id: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: EastAsiaCupTournament = parse_json(state_json)?;
    to_json(&eastasia::simulate_east_asia_cup_match(state, match_id, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_east_asia_cup_round_json(
    state_json: &str,
    round: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: EastAsiaCupTournament = parse_json(state_json)?;
    let round: EastAsiaCupRound = enum_from_json(round)?;
    to_json(&eastasia::simulate_east_asia_cup_round(state, round, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_east_asia_cup_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: EastAsiaCupTournament = parse_json(state_json)?;
    to_json(&eastasia::simulate_whole_east_asia_cup(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn east_asia_cup_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: EastAsiaCupTournament = parse_json(state_json)?;
    to_json(&eastasia::east_asia_cup_info(&state))
}

// ---- Four-conference cup -----------------------------------------------------

#[wasm_bindgen]
pub fn new_four_conference_cup(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(&confcup::create_four_conference_cup(Some(seed), teams.as_deref()).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_conference_cup_match_json(
    state_json: &str,
    match_id: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceCupTournament = parse_json(state_json)?;
    to_json(&confcup::simulate_conference_cup_match(state, match_id, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_conference_cup_round_json(
    state_json: &str,
    round: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceCupTournament = parse_json(state_json)?;
    let round: ConferenceCupRound = enum_from_json(round)?;
    to_json(&confcup::simulate_conference_cup_round(state, round, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_conference_cup_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceCupTournament = parse_json(state_json)?;
    to_json(&confcup::simulate_whole_conference_cup(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn conference_cup_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: ConferenceCupTournament = parse_json(state_json)?;
    to_json(&confcup::conference_cup_info(&state))
}

// ---- Conference championships ------------------------------------------------

#[wasm_bindgen]
pub fn new_east_west_conference_championship(
    seed: &str,
    teams_json: &str,
) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(
        &conferences::create_east_west_conference_championship(Some(seed), teams.as_deref())
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn new_four_conference_championship(seed: &str, teams_json: &str) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    to_json(
        &conferences::create_four_conference_championship(Some(seed), teams.as_deref())
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_conference_league_match_json(
    state_json: &str,
    conference_id: &str,
    round_index: usize,
    match_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(
        &conferences::simulate_conference_league_match(
            state,
            conference_id,
            round_index,
            match_index,
            Some(variance),
        )
        .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_conference_league_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(
        &conferences::simulate_conference_league_round(state, round_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_whole_conference_league_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(&conferences::simulate_whole_conference_league(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_conference_match_json(
    state_json: &str,
    match_id: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(&conferences::simulate_conference_match(state, match_id, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_conference_stage_json(
    state_json: &str,
    stage: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    let stage: ConferenceStage = enum_from_json(stage)?;
    to_json(&conferences::simulate_conference_stage(state, stage, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_entire_conference_knockout_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(&conferences::simulate_entire_conference_knockout(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_conference_championship_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(
        &conferences::simulate_whole_conference_championship(state, Some(variance)).map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn conference_championship_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: ConferenceTournament = parse_json(state_json)?;
    to_json(&conferences::conference_championship_info(&state))
}

// ---- Divisional conference championships ------------------------------------

#[wasm_bindgen]
pub fn new_divisional_championship(
    kind: &str,
    seed: &str,
    teams_json: &str,
) -> Result<String, JsValue> {
    let teams = parse_teams(teams_json)?;
    let state = match kind {
        "ewd" | "3" | "three" => {
            divisions::create_east_west_division_championship(Some(seed), teams.as_deref())
                .map_err(err)?
        }
        "ew4" | "4" | "four" => {
            divisions::create_east_west_four_division_championship(Some(seed), teams.as_deref())
                .map_err(err)?
        }
        "ew2" | "2" | "two" => {
            divisions::create_east_west_two_division_championship(Some(seed), teams.as_deref())
                .map_err(err)?
        }
        "sc2" => {
            divisions::create_south_central_two_division_championship(Some(seed), teams.as_deref())
                .map_err(err)?
        }
        _ => return Err(err(format!("Unknown divisional championship kind {kind}"))),
    };
    to_json(&state)
}

#[wasm_bindgen]
pub fn divisional_stage_sequence_json(state_json: &str) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(&divisions::divisional_stage_sequence(&state))
}

#[wasm_bindgen]
pub fn simulate_divisional_league_match_json(
    state_json: &str,
    conference_id: &str,
    division_id: &str,
    round_index: usize,
    match_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    let division: DivisionId = enum_from_json(division_id)?;
    to_json(
        &divisions::simulate_divisional_league_match(
            state,
            conference_id,
            division,
            round_index,
            match_index,
            Some(variance),
        )
        .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_divisional_league_round_json(
    state_json: &str,
    round_index: usize,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(
        &divisions::simulate_divisional_league_round(state, round_index, Some(variance))
            .map_err(err)?,
    )
}

#[wasm_bindgen]
pub fn simulate_whole_divisional_league_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(&divisions::simulate_whole_divisional_league(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_divisional_match_json(
    state_json: &str,
    match_id: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(&divisions::simulate_divisional_match(state, match_id, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_divisional_stage_json(
    state_json: &str,
    stage: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    let stage: ConferenceStage = enum_from_json(stage)?;
    to_json(&divisions::simulate_divisional_stage(state, stage, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_entire_divisional_knockout_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(&divisions::simulate_entire_divisional_knockout(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn simulate_whole_divisional_championship_json(
    state_json: &str,
    variance: f64,
) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(&divisions::simulate_whole_divisional_championship(state, Some(variance)).map_err(err)?)
}

#[wasm_bindgen]
pub fn divisional_championship_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: DivisionalTournament = parse_json(state_json)?;
    to_json(&divisions::divisional_championship_info(&state))
}
