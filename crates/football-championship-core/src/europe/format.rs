//! Shared deterministic primitives for the Europe league and knockout formats.
//!
//! These functions intentionally mirror the former TypeScript `format/random.ts`
//! and `format/simulate.ts` implementations bit-for-bit, including UTF-16 string
//! hashing and JavaScript-style wrapping integer arithmetic.

use serde::{Deserialize, Serialize};

pub const BASE_LAMBDA: f64 = 1.45;
pub const HOME_BOOST: f64 = 1.32;
pub const AWAY_DAMP: f64 = 0.78;
pub const RATING_NORM: f64 = 72.0;
pub const MAX_GOALS: u16 = 12;

pub fn hash_string(value: &str) -> u32 {
    let mut hash = 2_166_136_261u32;
    for unit in value.encode_utf16() {
        hash ^= u32::from(unit);
        hash = hash.wrapping_mul(16_777_619);
    }
    hash
}

#[derive(Debug, Clone)]
pub struct FormatRng {
    state: u32,
}

impl FormatRng {
    pub fn new(seed: &str) -> Self {
        Self {
            state: hash_string(seed).max(1),
        }
    }

    pub fn next_f64(&mut self) -> f64 {
        self.state = self.state.wrapping_add(0x6d2b79f5);
        let mut value = self.state;
        value = (value ^ (value >> 15)).wrapping_mul(value | 1);
        value ^= value.wrapping_add((value ^ (value >> 7)).wrapping_mul(value | 61));
        f64::from(value ^ (value >> 14)) / 4_294_967_296.0
    }
}

pub fn poisson(lambda: f64, rng: &mut FormatRng) -> u16 {
    let limit = (-lambda).exp();
    let mut product = 1.0;
    let mut count = 0u16;
    loop {
        count += 1;
        product *= rng.next_f64();
        if !(product > limit && count < 12) {
            break;
        }
    }
    count - 1
}

pub fn clamp(value: f64, minimum: f64, maximum: f64) -> f64 {
    value.max(minimum).min(maximum)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RatedClub {
    pub id: String,
    pub name: String,
    pub country: String,
    pub rating: f64,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum FormatDecidedBy {
    Regulation,
    ExtraTime,
    Penalties,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Scoreline {
    pub home_goals: u16,
    pub away_goals: u16,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub et_home_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub et_away_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pen_home_goals: Option<u16>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pen_away_goals: Option<u16>,
    pub decided_by: FormatDecidedBy,
}

pub fn expected_goals(attack: f64, opp_defence: f64, is_home: bool) -> f64 {
    let att = (attack / RATING_NORM).powf(0.9);
    let def = (opp_defence / RATING_NORM).powf(-0.7);
    let venue = if is_home { HOME_BOOST } else { AWAY_DAMP };
    clamp(BASE_LAMBDA * att * def * venue, 0.05, 6.0)
}

pub fn expected_goals_neutral(attack: f64, opp_defence: f64) -> f64 {
    clamp(
        BASE_LAMBDA * (attack / RATING_NORM).powf(0.9) * (opp_defence / RATING_NORM).powf(-0.7),
        0.05,
        6.0,
    )
}

/// League-style simulation — draws allowed.
pub fn simulate_league_match(home: &RatedClub, away: &RatedClub, seed: &str) -> Scoreline {
    let mut rng = FormatRng::new(seed);
    let lh = expected_goals(home.rating, away.rating, true);
    let la = expected_goals(away.rating, home.rating, false);
    Scoreline {
        home_goals: poisson(lh, &mut rng).min(MAX_GOALS),
        away_goals: poisson(la, &mut rng).min(MAX_GOALS),
        et_home_goals: None,
        et_away_goals: None,
        pen_home_goals: None,
        pen_away_goals: None,
        decided_by: FormatDecidedBy::Regulation,
    }
}

/// Cup-style simulation — always decisive: extra time, then penalties.
pub fn simulate_knockout_match(
    home: &RatedClub,
    away: &RatedClub,
    seed: &str,
    neutral_venue: bool,
) -> Scoreline {
    let mut rng = FormatRng::new(seed);
    let lh = if neutral_venue {
        expected_goals_neutral(home.rating, away.rating)
    } else {
        expected_goals(home.rating, away.rating, true)
    };
    let la = if neutral_venue {
        expected_goals_neutral(away.rating, home.rating)
    } else {
        expected_goals(away.rating, home.rating, false)
    };
    let mut home_goals = poisson(lh, &mut rng).min(MAX_GOALS);
    let mut away_goals = poisson(la, &mut rng).min(MAX_GOALS);
    let mut decided_by = FormatDecidedBy::Regulation;
    let mut et_home_goals = None;
    let mut et_away_goals = None;
    let mut pen_home_goals = None;
    let mut pen_away_goals = None;

    if home_goals == away_goals {
        let et_home = poisson(lh * 0.34, &mut rng);
        let et_away = poisson(la * 0.34, &mut rng);
        et_home_goals = Some(et_home);
        et_away_goals = Some(et_away);
        home_goals += et_home;
        away_goals += et_away;
        if home_goals != away_goals {
            decided_by = FormatDecidedBy::ExtraTime;
        }
    }

    if home_goals == away_goals {
        let edge = clamp(0.73 + (home.rating - away.rating) / 400.0, 0.66, 0.8);
        let inverse = clamp(0.73 + (away.rating - home.rating) / 400.0, 0.66, 0.8);
        let mut ph = 0u16;
        let mut pa = 0u16;
        for kick in 0..5u16 {
            if rng.next_f64() < edge {
                ph += 1;
            }
            if rng.next_f64() < inverse {
                pa += 1;
            }
            let remaining = 4 - kick;
            if ph > pa + remaining + 1 || pa > ph + remaining + 1 {
                break;
            }
        }
        while ph == pa {
            if rng.next_f64() < edge {
                ph += 1;
            }
            if rng.next_f64() < inverse {
                pa += 1;
            }
        }
        pen_home_goals = Some(ph);
        pen_away_goals = Some(pa);
        decided_by = FormatDecidedBy::Penalties;
    }

    Scoreline {
        home_goals,
        away_goals,
        et_home_goals,
        et_away_goals,
        pen_home_goals,
        pen_away_goals,
        decided_by,
    }
}

pub fn knockout_winner(score: &Scoreline) -> WinnerSide {
    if let (Some(ph), Some(pa)) = (score.pen_home_goals, score.pen_away_goals) {
        return if ph > pa {
            WinnerSide::Home
        } else {
            WinnerSide::Away
        };
    }
    if score.home_goals > score.away_goals {
        WinnerSide::Home
    } else {
        WinnerSide::Away
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WinnerSide {
    Home,
    Away,
}
