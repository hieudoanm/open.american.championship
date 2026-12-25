//! Europe 128-club double-elimination cup.
//!
//! Rust port of the former deterministic TypeScript double-elimination engine.
//! Matches are single neutral-venue games decided by extra time / penalties.

use anyhow::bail;
use serde::{Deserialize, Serialize};

use super::format::{FormatDecidedBy, RatedClub, simulate_knockout_match};

pub const DE_CLUBS: usize = 128;
pub const W_ROUNDS: usize = 7;
pub const L_ROUNDS: usize = 12;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeClub {
    pub id: String,
    pub name: String,
    pub country: String,
    pub rating: f64,
    /// 1-based seed.
    pub seed: usize,
}

impl DeClub {
    pub fn rated(&self) -> RatedClub {
        RatedClub {
            id: self.id.clone(),
            name: self.name.clone(),
            country: self.country.clone(),
            rating: self.rating,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum DeBracket {
    W,
    L,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum DeStepBracket {
    W,
    L,
    F,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "lowercase")]
pub enum SlotRef {
    Seed {
        seed: usize,
    },
    Winner {
        bracket: DeBracket,
        round: usize,
        #[serde(rename = "match")]
        match_index: usize,
    },
    Loser {
        bracket: DeBracket,
        round: usize,
        #[serde(rename = "match")]
        match_index: usize,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeMatch {
    /// Resolved club indexes.
    pub home: Option<usize>,
    pub away: Option<usize>,
    pub home_source: SlotRef,
    pub away_source: SlotRef,
    pub home_goals: Option<u16>,
    pub away_goals: Option<u16>,
    pub pen_home: Option<u16>,
    pub pen_away: Option<u16>,
    pub decided_by: Option<FormatDecidedBy>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DeRound {
    pub name: String,
    pub matches: Vec<DeMatch>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DoubleElim {
    pub seed: u64,
    pub clubs: Vec<DeClub>,
    pub winners: Vec<DeRound>,
    pub losers: Vec<DeRound>,
    /// Grand final: index 0 always exists; index 1 is the bracket-reset game.
    #[serde(rename = "final")]
    pub final_: Vec<DeMatch>,
}

// Preserve the TypeScript JSON field name `final` rather than Rust's raw identifier.
impl DoubleElim {
    pub fn final_matches(&self) -> &[DeMatch] {
        &self.final_
    }
}

fn seed_ref(seed: usize) -> SlotRef {
    SlotRef::Seed { seed }
}

fn feeder(kind: &'static str, bracket: DeBracket, round: usize, match_index: usize) -> SlotRef {
    if kind == "winner" {
        SlotRef::Winner {
            bracket,
            round,
            match_index,
        }
    } else {
        SlotRef::Loser {
            bracket,
            round,
            match_index,
        }
    }
}

fn blank_match() -> DeMatch {
    DeMatch {
        home: None,
        away: None,
        home_source: seed_ref(0),
        away_source: seed_ref(0),
        home_goals: None,
        away_goals: None,
        pen_home: None,
        pen_away: None,
        decided_by: None,
    }
}

fn blank_round(name: String, count: usize) -> DeRound {
    DeRound {
        name,
        matches: (0..count).map(|_| blank_match()).collect(),
    }
}

const W_NAMES: [&str; W_ROUNDS] = [
    "Round of 128",
    "Round of 64",
    "Round of 32",
    "Round of 16",
    "Quarter-finals",
    "Semi-finals",
    "Final",
];

/// Build the full static bracket structure for 128 clubs.
pub fn create_double_elim(seed: u64, clubs: Vec<DeClub>) -> anyhow::Result<DoubleElim> {
    if clubs.len() != DE_CLUBS {
        bail!("double elim requires {} clubs", DE_CLUBS);
    }

    // Winners bracket — standard seeded knockout, seed i vs seed n+1-i in R1.
    let mut winners = Vec::new();
    for (r, name) in W_NAMES.iter().enumerate() {
        let count = DE_CLUBS / 2usize.pow(r as u32 + 1);
        let mut round = blank_round(format!("W{} · {}", r + 1, name), count);
        for (i, match_ref) in round.matches.iter_mut().enumerate() {
            if r == 0 {
                match_ref.home_source = seed_ref(i);
                match_ref.away_source = seed_ref(DE_CLUBS - 1 - i);
            } else {
                match_ref.home_source = feeder("winner", DeBracket::W, r - 1, 2 * i);
                match_ref.away_source = feeder("winner", DeBracket::W, r - 1, 2 * i + 1);
            }
        }
        winners.push(round);
    }

    // Losers bracket — alternating intake and consolidation rounds.
    let mut losers: Vec<DeRound> = Vec::new();
    for l in 0..L_ROUNDS {
        let count = if l == 0 {
            DE_CLUBS / 4
        } else if l % 2 == 1 {
            losers[l - 1].matches.len()
        } else {
            losers[l - 1].matches.len() / 2
        };
        let mut round = blank_round(format!("L{}", l + 1), count);
        for (i, match_ref) in round.matches.iter_mut().enumerate() {
            if l == 0 {
                match_ref.home_source = feeder("loser", DeBracket::W, 0, 2 * i);
                match_ref.away_source = feeder("loser", DeBracket::W, 0, 2 * i + 1);
            } else if l % 2 == 1 {
                let w_round = l.div_ceil(2);
                match_ref.home_source = feeder("winner", DeBracket::L, l - 1, i);
                match_ref.away_source = feeder("loser", DeBracket::W, w_round, i);
            } else {
                match_ref.home_source = feeder("winner", DeBracket::L, l - 1, 2 * i);
                match_ref.away_source = feeder("winner", DeBracket::L, l - 1, 2 * i + 1);
            }
        }
        losers.push(round);
    }

    let final_ = vec![DeMatch {
        home: None,
        away: None,
        home_source: feeder("winner", DeBracket::W, W_ROUNDS - 1, 0),
        away_source: feeder("winner", DeBracket::L, L_ROUNDS - 1, 0),
        home_goals: None,
        away_goals: None,
        pen_home: None,
        pen_away: None,
        decided_by: None,
    }];

    let mut de = DoubleElim {
        seed,
        clubs,
        winners,
        losers,
        final_,
    };
    resolve(&mut de);
    Ok(de)
}

fn get_match(
    de: &DoubleElim,
    bracket: DeBracket,
    round: usize,
    match_index: usize,
) -> Option<&DeMatch> {
    match bracket {
        DeBracket::W => de.winners.get(round)?.matches.get(match_index),
        DeBracket::L => de.losers.get(round)?.matches.get(match_index),
    }
}

fn match_winner_index(match_ref: &DeMatch) -> Option<(usize, usize)> {
    if match_ref.home_goals.is_none() || match_ref.home.is_none() || match_ref.away.is_none() {
        return None;
    }
    let home_won =
        if let (Some(pen_home), Some(pen_away)) = (match_ref.pen_home, match_ref.pen_away) {
            pen_home > pen_away
        } else {
            match_ref.home_goals? > match_ref.away_goals?
        };
    let home = match_ref.home?;
    let away = match_ref.away?;
    Some(if home_won { (home, away) } else { (away, home) })
}

fn resolve_slot(de: &DoubleElim, slot: &SlotRef) -> Option<usize> {
    match slot {
        SlotRef::Seed { seed } => Some(*seed),
        SlotRef::Winner {
            bracket,
            round,
            match_index,
        } => match_winner_index(get_match(de, *bracket, *round, *match_index)?)
            .map(|(winner, _)| winner),
        SlotRef::Loser {
            bracket,
            round,
            match_index,
        } => match_winner_index(get_match(de, *bracket, *round, *match_index)?)
            .map(|(_, loser)| loser),
    }
}

fn resolve_match_at(de: &mut DoubleElim, bracket: DeStepBracket, round: usize, match_index: usize) {
    let (home_source, away_source, played) = {
        let Some(match_ref) = (match bracket {
            DeStepBracket::W => de
                .winners
                .get(round)
                .and_then(|r| r.matches.get(match_index)),
            DeStepBracket::L => de
                .losers
                .get(round)
                .and_then(|r| r.matches.get(match_index)),
            DeStepBracket::F => de.final_.get(match_index),
        }) else {
            return;
        };
        (
            match_ref.home_source.clone(),
            match_ref.away_source.clone(),
            match_ref.home_goals.is_some(),
        )
    };
    if played {
        return; // decided matches keep their clubs frozen
    }
    let home = resolve_slot(de, &home_source);
    let away = resolve_slot(de, &away_source);
    let match_ref = match bracket {
        DeStepBracket::W => &mut de.winners[round].matches[match_index],
        DeStepBracket::L => &mut de.losers[round].matches[match_index],
        DeStepBracket::F => &mut de.final_[match_index],
    };
    match_ref.home = home;
    match_ref.away = away;
}

/// Re-resolve every unresolved/invalidated slot after a mutation.
pub fn resolve(de: &mut DoubleElim) {
    for round in 0..de.winners.len() {
        for match_index in 0..de.winners[round].matches.len() {
            resolve_match_at(de, DeStepBracket::W, round, match_index);
        }
    }
    for round in 0..de.losers.len() {
        for match_index in 0..de.losers[round].matches.len() {
            resolve_match_at(de, DeStepBracket::L, round, match_index);
        }
    }
    for match_index in 0..de.final_.len() {
        resolve_match_at(de, DeStepBracket::F, 0, match_index);
    }
}

#[derive(Debug, Clone, Copy)]
pub struct DeRoundStep {
    pub bracket: DeStepBracket,
    pub round: usize,
}

/// Chronological round order across both brackets (dependency-respecting).
pub fn round_order() -> Vec<DeRoundStep> {
    let mut order = Vec::new();
    // W0 L0 W1 L1 L2 W2 L3 L4 W3 L5 L6 W4 L7 L8 W5 L9 L10 W6 L11 F
    for w in 0..W_ROUNDS {
        order.push(DeRoundStep {
            bracket: DeStepBracket::W,
            round: w,
        });
        if w == 0 {
            order.push(DeRoundStep {
                bracket: DeStepBracket::L,
                round: 0,
            });
        } else {
            order.push(DeRoundStep {
                bracket: DeStepBracket::L,
                round: 2 * w - 1,
            });
            if 2 * w < L_ROUNDS {
                order.push(DeRoundStep {
                    bracket: DeStepBracket::L,
                    round: 2 * w,
                });
            }
        }
    }
    order.push(DeRoundStep {
        bracket: DeStepBracket::F,
        round: 0,
    });
    order
}

fn match_playable(match_ref: &DeMatch) -> bool {
    match_ref.home.is_some() && match_ref.away.is_some() && match_ref.home_goals.is_none()
}

fn step_matches(de: &DoubleElim, step: DeRoundStep) -> &[DeMatch] {
    match step.bracket {
        DeStepBracket::W => &de.winners[step.round].matches,
        DeStepBracket::L => &de.losers[step.round].matches,
        DeStepBracket::F => &de.final_,
    }
}

fn simulate_match_at(de: &mut DoubleElim, step: DeRoundStep, match_index: usize) {
    let key = format!(
        "{}{}m{}",
        match step.bracket {
            DeStepBracket::W => "W",
            DeStepBracket::L => "L",
            DeStepBracket::F => "F",
        },
        step.round,
        match_index
    );
    let (home_index, away_index, playable) = {
        let match_ref = &step_matches(de, step)[match_index];
        (match_ref.home, match_ref.away, match_playable(match_ref))
    };
    if !playable {
        return;
    }
    let home = de.clubs[home_index.expect("playable match has home")].rated();
    let away = de.clubs[away_index.expect("playable match has away")].rated();
    let score = simulate_knockout_match(&home, &away, &format!("{}:{}", de.seed, key), true);
    let match_ref = match step.bracket {
        DeStepBracket::W => &mut de.winners[step.round].matches[match_index],
        DeStepBracket::L => &mut de.losers[step.round].matches[match_index],
        DeStepBracket::F => &mut de.final_[match_index],
    };
    match_ref.home_goals = Some(score.home_goals);
    match_ref.away_goals = Some(score.away_goals);
    match_ref.pen_home = score.pen_home_goals;
    match_ref.pen_away = score.pen_away_goals;
    match_ref.decided_by = Some(score.decided_by);
}

fn maybe_add_reset(de: &mut DoubleElim) {
    if de.final_.len() > 1 || de.final_.is_empty() {
        return;
    }
    let gf = &de.final_[0];
    if gf.home_goals.is_none() || gf.away_goals.is_none() {
        return;
    }
    let away_won = if let (Some(pen_home), Some(pen_away)) = (gf.pen_home, gf.pen_away) {
        pen_away > pen_home
    } else {
        gf.away_goals > gf.home_goals
    };
    if !away_won {
        return; // winners-bracket club won — tournament over
    }
    de.final_.push(DeMatch {
        home: gf.home,
        away: gf.away,
        home_source: gf.home_source.clone(),
        away_source: gf.away_source.clone(),
        home_goals: None,
        away_goals: None,
        pen_home: None,
        pen_away: None,
        decided_by: None,
    });
}

/// Simulate the earliest unplayed round in chronological order. Returns false
/// when nothing was playable.
pub fn simulate_next_round(de: &mut DoubleElim) -> bool {
    resolve(de);
    for step in round_order() {
        let playable = step_matches(de, step)
            .iter()
            .enumerate()
            .filter(|(_, match_ref)| match_playable(match_ref))
            .map(|(index, _)| index)
            .collect::<Vec<_>>();
        if playable.is_empty() {
            continue;
        }
        for match_index in playable {
            simulate_match_at(de, step, match_index);
        }
        if step.bracket == DeStepBracket::F {
            maybe_add_reset(de);
        }
        resolve(de);
        return true;
    }
    false
}

/// Simulate the entire remaining tournament.
pub fn simulate_all(de: &mut DoubleElim) {
    for _ in 0..64 {
        if double_elim_info(de).complete || !simulate_next_round(de) {
            break;
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeTeamStatus {
    pub club: usize,
    pub losses: u32,
    pub eliminated: bool,
    pub champion: bool,
    pub matches_played: u32,
}

fn all_matches(de: &DoubleElim) -> Vec<&DeMatch> {
    de.winners
        .iter()
        .flat_map(|round| round.matches.iter())
        .chain(de.losers.iter().flat_map(|round| round.matches.iter()))
        .chain(de.final_.iter())
        .collect()
}

pub fn team_status(de: &DoubleElim) -> Vec<DeTeamStatus> {
    let mut rows: Vec<DeTeamStatus> = (0..de.clubs.len())
        .map(|club| DeTeamStatus {
            club,
            losses: 0,
            eliminated: false,
            champion: false,
            matches_played: 0,
        })
        .collect();
    for match_ref in all_matches(de) {
        if match_ref.home_goals.is_none() || match_ref.home.is_none() || match_ref.away.is_none() {
            continue;
        }
        let home = match_ref.home.expect("checked");
        let away = match_ref.away.expect("checked");
        rows[home].matches_played += 1;
        rows[away].matches_played += 1;
        let home_won =
            if let (Some(pen_home), Some(pen_away)) = (match_ref.pen_home, match_ref.pen_away) {
                pen_home > pen_away
            } else {
                match_ref.home_goals > match_ref.away_goals
            };
        rows[if home_won { away } else { home }].losses += 1;
    }
    for row in &mut rows {
        row.eliminated = row.losses >= 2;
    }
    let info = double_elim_info(de);
    if let Some(champion) = info.champion_club {
        rows[champion].champion = true;
    }
    rows
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DoubleElimInfo {
    pub seed: u64,
    pub matches_played: usize,
    pub matches_total: usize,
    pub complete: bool,
    pub champion_club: Option<usize>,
    pub champion: Option<String>,
}

pub fn double_elim_info(de: &DoubleElim) -> DoubleElimInfo {
    let matches = all_matches(de);
    let played = matches
        .iter()
        .filter(|match_ref| match_ref.home_goals.is_some())
        .count();
    let gf = de.final_.last().expect("double elimination final exists");
    let gf_done = gf.home_goals.is_some();
    let reset_pending = de.final_.len() == 1 && gf_done && {
        let g = &de.final_[0];
        if let (Some(pen_home), Some(pen_away)) = (g.pen_home, g.pen_away) {
            pen_away > pen_home
        } else {
            g.away_goals > g.home_goals
        }
    };
    let mut champion_club = None;
    if gf_done && !reset_pending {
        let home_won = if let (Some(pen_home), Some(pen_away)) = (gf.pen_home, gf.pen_away) {
            pen_home > pen_away
        } else {
            gf.home_goals > gf.away_goals
        };
        champion_club = if home_won { gf.home } else { gf.away };
    }
    DoubleElimInfo {
        seed: de.seed,
        matches_played: played,
        matches_total: matches.len(),
        complete: champion_club.is_some(),
        champion_club,
        champion: champion_club.map(|club| de.clubs[club].name.clone()),
    }
}

/// Winner helper for display.
pub fn match_winner(match_ref: &DeMatch) -> Option<usize> {
    if match_ref.home_goals.is_none() || match_ref.home.is_none() || match_ref.away.is_none() {
        return None;
    }
    let home_won =
        if let (Some(pen_home), Some(pen_away)) = (match_ref.pen_home, match_ref.pen_away) {
            pen_home > pen_away
        } else {
            match_ref.home_goals > match_ref.away_goals
        };
    Some(if home_won {
        match_ref.home?
    } else {
        match_ref.away?
    })
}
