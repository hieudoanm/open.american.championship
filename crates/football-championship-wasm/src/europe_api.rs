//! Europe/Champions League bindings within the unified football championship WASM engine.
//! Thin JSON-in/JSON-out shell: the landing app owns all UI state.

use football_championship_core::europe::clubs::{default_clubs, parse_clubs_csv, sample_clubs};
use football_championship_core::europe::cup::Cup;
use football_championship_core::europe::double_elim;
use football_championship_core::europe::league;
use football_championship_core::europe::rng::Rng;
use football_championship_core::europe::swiss_knockout;
use football_championship_core::europe::tournament::{CLUB_COUNT, sample_tournament};
use football_championship_core::europe::types::{Club, Tournament};
use serde::de::DeserializeOwned;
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

fn parse_state(json: &str) -> Result<Tournament, JsValue> {
    Tournament::from_json(json).map_err(err)
}

fn parse_cup(json: &str) -> Result<Cup, JsValue> {
    Cup::from_json(json).map_err(err)
}

// ---- Swiss tournament --------------------------------------------------------

#[wasm_bindgen(js_name = europeDefaultClubsJson)]
pub fn default_clubs_json() -> String {
    to_json(&default_clubs()).unwrap_or_else(|_| "[]".to_string())
}

#[wasm_bindgen(js_name = europeParseClubsCsvJson)]
pub fn parse_clubs_csv_json(csv: &str) -> Result<String, JsValue> {
    to_json(&parse_clubs_csv(csv).map_err(err)?)
}

#[wasm_bindgen(js_name = europeNewTournament)]
pub fn new_tournament(
    clubs_json: &str,
    seed: u64,
    random: bool,
    rounds: u32,
) -> Result<String, JsValue> {
    let tournament = if random {
        let mut rng = Rng::new(seed);
        let pool: Vec<Club> = parse_json(clubs_json)?;
        let clubs = sample_clubs(&pool, CLUB_COUNT, &mut rng);
        Tournament::with_rounds(clubs, seed, rounds).map_err(err)?
    } else {
        let clubs: Vec<Club> = parse_json(clubs_json)?;
        Tournament::with_rounds(clubs, seed, rounds).map_err(err)?
    };
    to_json(&tournament)
}

#[wasm_bindgen(js_name = europeNewDefaultTournament)]
pub fn new_default_tournament(seed: u64, random: bool) -> Result<String, JsValue> {
    let tournament = if random {
        sample_tournament(&default_clubs(), seed).map_err(err)?
    } else {
        let mut ranked = default_clubs();
        ranked.sort_by(|a, b| {
            b.coefficient
                .partial_cmp(&a.coefficient)
                .unwrap_or(std::cmp::Ordering::Equal)
                .then_with(|| a.id.cmp(&b.id))
        });
        ranked.truncate(CLUB_COUNT);
        Tournament::new(ranked, seed).map_err(err)?
    };
    to_json(&tournament)
}

#[wasm_bindgen(js_name = europeGenerateRound)]
pub fn generate_round(state_json: &str) -> Result<String, JsValue> {
    let mut tournament = parse_state(state_json)?;
    tournament.generate_round().map_err(err)?;
    to_json(&tournament)
}

#[wasm_bindgen(js_name = europeSimulateRound)]
pub fn simulate_round(state_json: &str) -> Result<String, JsValue> {
    let mut tournament = parse_state(state_json)?;
    tournament.simulate_round().map_err(err)?;
    to_json(&tournament)
}

#[wasm_bindgen(js_name = europeSimulateMatch)]
pub fn simulate_match(state_json: &str, round: usize, m: usize) -> Result<String, JsValue> {
    let mut tournament = parse_state(state_json)?;
    tournament.simulate_match(round, m).map_err(err)?;
    to_json(&tournament)
}

#[wasm_bindgen(js_name = europeRecordResult)]
pub fn record_result(
    state_json: &str,
    round: usize,
    m: usize,
    home_goals: u16,
    away_goals: u16,
) -> Result<String, JsValue> {
    let mut tournament = parse_state(state_json)?;
    tournament
        .record_result(round, m, home_goals, away_goals)
        .map_err(err)?;
    to_json(&tournament)
}

#[wasm_bindgen(js_name = europeStandings)]
pub fn standings(state_json: &str) -> Result<String, JsValue> {
    let tournament = parse_state(state_json)?;
    to_json(&tournament.standings())
}

#[wasm_bindgen(js_name = europeStats)]
pub fn stats(state_json: &str) -> Result<String, JsValue> {
    let tournament = parse_state(state_json)?;
    to_json(&tournament.stats())
}

#[wasm_bindgen(js_name = europeInfo)]
pub fn info(state_json: &str) -> Result<String, JsValue> {
    let tournament = parse_state(state_json)?;
    let standings = tournament.standings();
    let leader = standings.first();
    let info = serde_json::json!({
        "name": tournament.name,
        "seed": tournament.seed,
        "clubs": tournament.clubs.len(),
        "rounds_played": tournament.rounds.len(),
        "rounds_total": tournament.rounds_total,
        "complete": tournament.is_complete(),
        "leader": leader.map(|row| serde_json::json!({
            "name": row.name, "points": row.points, "rank": row.rank,
        })),
        "champion": if tournament.is_complete() { leader.map(|row| row.name.clone()) } else { None },
    });
    to_json(&info)
}

#[wasm_bindgen(js_name = europeExportState)]
pub fn export_state(state_json: &str) -> Result<String, JsValue> {
    let tournament = parse_state(state_json)?;
    to_json(&tournament)
}

// ---- Cup (128-club single elimination) ---------------------------------------

#[wasm_bindgen(js_name = europeNewCup)]
pub fn new_cup(clubs_json: &str, seed: u64) -> Result<String, JsValue> {
    let clubs: Vec<Club> = parse_json(clubs_json)?;
    to_json(&Cup::new(clubs, seed).map_err(err)?)
}

#[wasm_bindgen(js_name = europeCupSimulateMatch)]
pub fn cup_simulate_match(state_json: &str, round: usize, m: usize) -> Result<String, JsValue> {
    let mut cup = parse_cup(state_json)?;
    cup.simulate_match(round, m).map_err(err)?;
    to_json(&cup)
}

#[wasm_bindgen(js_name = europeCupSimulateRound)]
pub fn cup_simulate_round(state_json: &str, round: usize) -> Result<String, JsValue> {
    let mut cup = parse_cup(state_json)?;
    cup.simulate_round(round).map_err(err)?;
    to_json(&cup)
}

#[wasm_bindgen(js_name = europeCupRecordResult)]
pub fn cup_record_result(
    state_json: &str,
    round: usize,
    m: usize,
    home_goals: u16,
    away_goals: u16,
) -> Result<String, JsValue> {
    let mut cup = parse_cup(state_json)?;
    cup.record_result(round, m, home_goals, away_goals)
        .map_err(err)?;
    to_json(&cup)
}

#[wasm_bindgen(js_name = europeCupInfo)]
pub fn cup_info(state_json: &str) -> Result<String, JsValue> {
    let cup = parse_cup(state_json)?;
    to_json(&cup.info())
}

// ---- Compact league -----------------------------------------------------------

#[wasm_bindgen(js_name = europeNewLeague)]
pub fn new_league(clubs_json: &str, seed: u64, double: bool) -> Result<String, JsValue> {
    let clubs = parse_json(clubs_json)?;
    to_json(&league::create_league(seed, clubs, double).map_err(err)?)
}

#[wasm_bindgen(js_name = europeSimulateLeagueMatch)]
pub fn simulate_league_match_json(
    state_json: &str,
    round: usize,
    m: usize,
) -> Result<String, JsValue> {
    let mut state: league::League = parse_json(state_json)?;
    league::simulate_league_match_at(&mut state, round, m).map_err(err)?;
    to_json(&state)
}

#[wasm_bindgen(js_name = europeSimulateLeagueRound)]
pub fn simulate_league_round_json(state_json: &str, round: usize) -> Result<String, JsValue> {
    let mut state: league::League = parse_json(state_json)?;
    league::simulate_league_round(&mut state, round).map_err(err)?;
    to_json(&state)
}

#[wasm_bindgen(js_name = europeRecordLeagueResult)]
pub fn record_league_result_json(
    state_json: &str,
    round: usize,
    m: usize,
    home_goals: u16,
    away_goals: u16,
) -> Result<String, JsValue> {
    let mut state: league::League = parse_json(state_json)?;
    league::record_league_result(&mut state, round, m, home_goals, away_goals).map_err(err)?;
    to_json(&state)
}

#[wasm_bindgen(js_name = europeLeagueStandings)]
pub fn league_standings_json(state_json: &str) -> Result<String, JsValue> {
    let state: league::League = parse_json(state_json)?;
    to_json(&league::league_standings(&state))
}

#[wasm_bindgen(js_name = europeLeagueInfo)]
pub fn league_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: league::League = parse_json(state_json)?;
    to_json(&league::league_info(&state))
}

// ---- Swiss top-8 knockout ------------------------------------------------------

#[wasm_bindgen(js_name = europeBuildKnockout)]
pub fn build_knockout_json(seed: u64, qualifiers_json: &str) -> Result<String, JsValue> {
    let qualifiers = parse_json(qualifiers_json)?;
    to_json(&swiss_knockout::build_knockout(seed, qualifiers).map_err(err)?)
}

#[wasm_bindgen(js_name = europeSimulateKoLeg)]
pub fn simulate_ko_leg_json(state_json: &str, tie_id: &str, leg: usize) -> Result<String, JsValue> {
    let mut state: swiss_knockout::Knockout = parse_json(state_json)?;
    swiss_knockout::simulate_ko_leg(&mut state, tie_id, leg);
    to_json(&state)
}

#[wasm_bindgen(js_name = europeSimulateKoRound)]
pub fn simulate_ko_round_json(state_json: &str, round: &str) -> Result<String, JsValue> {
    let round = match round {
        "QF" => swiss_knockout::KoRoundName::QF,
        "SF" => swiss_knockout::KoRoundName::SF,
        "F" => swiss_knockout::KoRoundName::F,
        other => return Err(err(format!("unknown knockout round {other}"))),
    };
    let mut state: swiss_knockout::Knockout = parse_json(state_json)?;
    swiss_knockout::simulate_ko_round(&mut state, round);
    to_json(&state)
}

#[wasm_bindgen(js_name = europeRecordKoLeg)]
pub fn record_ko_leg_json(
    state_json: &str,
    tie_id: &str,
    leg: usize,
    home_goals: u16,
    away_goals: u16,
) -> Result<String, JsValue> {
    let mut state: swiss_knockout::Knockout = parse_json(state_json)?;
    swiss_knockout::record_ko_leg(&mut state, tie_id, leg, home_goals, away_goals);
    to_json(&state)
}

#[wasm_bindgen(js_name = europeKnockoutInfo)]
pub fn knockout_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: swiss_knockout::Knockout = parse_json(state_json)?;
    to_json(&swiss_knockout::knockout_info(&state))
}

// ---- Double-elimination cup ------------------------------------------------------

#[wasm_bindgen(js_name = europeCreateDoubleElim)]
pub fn create_double_elim_json(seed: u64, clubs_json: &str) -> Result<String, JsValue> {
    let clubs = parse_json(clubs_json)?;
    to_json(&double_elim::create_double_elim(seed, clubs).map_err(err)?)
}

#[wasm_bindgen(js_name = europeSimulateDoubleElimNextRound)]
pub fn simulate_double_elim_next_round_json(state_json: &str) -> Result<String, JsValue> {
    let mut state: double_elim::DoubleElim = parse_json(state_json)?;
    double_elim::simulate_next_round(&mut state);
    to_json(&state)
}

#[wasm_bindgen(js_name = europeSimulateDoubleElimAll)]
pub fn simulate_double_elim_all_json(state_json: &str) -> Result<String, JsValue> {
    let mut state: double_elim::DoubleElim = parse_json(state_json)?;
    double_elim::simulate_all(&mut state);
    to_json(&state)
}

#[wasm_bindgen(js_name = europeDoubleElimInfo)]
pub fn double_elim_info_json(state_json: &str) -> Result<String, JsValue> {
    let state: double_elim::DoubleElim = parse_json(state_json)?;
    to_json(&double_elim::double_elim_info(&state))
}

#[wasm_bindgen(js_name = europeDoubleElimTeamStatus)]
pub fn double_elim_team_status_json(state_json: &str) -> Result<String, JsValue> {
    let state: double_elim::DoubleElim = parse_json(state_json)?;
    to_json(&double_elim::team_status(&state))
}
