//! Swiss + knockout top-8 bracket.
//!
//! Rust port of the former TypeScript `swissknockout.ts` engine. Quarter-finals,
//! semi-finals and the final are two-legged home-and-away ties decided by
//! aggregate, then extra time and penalties in the second leg.

use anyhow::bail;
use serde::{Deserialize, Serialize};

use super::format::{
    FormatDecidedBy, FormatRng, RatedClub, clamp, expected_goals, poisson, simulate_league_match,
};

pub const KO_ROUNDS: [KoRoundName; 3] = [KoRoundName::QF, KoRoundName::SF, KoRoundName::F];

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum KoRoundName {
    QF,
    SF,
    F,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct QualifiedClub {
    pub id: String,
    pub name: String,
    pub country: String,
    pub rating: f64,
    /// Swiss standing rank — 1 is the top seed.
    pub rank: usize,
}

impl QualifiedClub {
    pub fn rated(&self) -> RatedClub {
        RatedClub {
            id: self.id.clone(),
            name: self.name.clone(),
            country: self.country.clone(),
            rating: self.rating,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KoLeg {
    /// Club indexes into `Knockout.clubs` — null while TBD.
    pub home: Option<usize>,
    pub away: Option<usize>,
    pub home_goals: Option<u16>,
    pub away_goals: Option<u16>,
    pub et_home: Option<u16>,
    pub et_away: Option<u16>,
    pub pen_home: Option<u16>,
    pub pen_away: Option<u16>,
    pub decided_by: Option<FormatDecidedBy>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct KoTie {
    pub id: String,
    pub round: KoRoundName,
    /// The two legs — index 0 is the first leg.
    pub legs: Vec<KoLeg>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Knockout {
    pub seed: u64,
    /// Exactly 8 clubs in seed order (index 0 = rank 1).
    pub clubs: Vec<QualifiedClub>,
    pub ties: Vec<KoTie>,
}

fn empty_leg() -> KoLeg {
    KoLeg {
        home: None,
        away: None,
        home_goals: None,
        away_goals: None,
        et_home: None,
        et_away: None,
        pen_home: None,
        pen_away: None,
        decided_by: None,
    }
}

/// QF pairings on seed indexes: 1v8, 4v5, 2v7, 3v6 (0-based).
const QF_PAIRS: [(usize, usize); 4] = [(0, 7), (3, 4), (1, 6), (2, 5)];

/// Build the bracket from the top-8 Swiss qualifiers (any order — sorted by rank internally).
pub fn build_knockout(seed: u64, qualifiers: Vec<QualifiedClub>) -> anyhow::Result<Knockout> {
    if qualifiers.len() != 8 {
        bail!("knockout requires 8 qualifiers, got {}", qualifiers.len());
    }
    let mut clubs = qualifiers;
    clubs.sort_by_key(|club| club.rank);
    let mut ties = Vec::new();

    for (index, (better, worse)) in QF_PAIRS.into_iter().enumerate() {
        let mut tie = KoTie {
            id: format!("qf{index}"),
            round: KoRoundName::QF,
            legs: vec![empty_leg(), empty_leg()],
        };
        orient_tie(&mut tie, better, worse);
        ties.push(tie);
    }

    ties.push(KoTie {
        id: "sf0".to_string(),
        round: KoRoundName::SF,
        legs: vec![empty_leg(), empty_leg()],
    });
    ties.push(KoTie {
        id: "sf1".to_string(),
        round: KoRoundName::SF,
        legs: vec![empty_leg(), empty_leg()],
    });
    ties.push(KoTie {
        id: "f".to_string(),
        round: KoRoundName::F,
        legs: vec![empty_leg(), empty_leg()],
    });

    Ok(Knockout { seed, clubs, ties })
}

/// Leg orientation: worse seed hosts leg 1, better seed hosts leg 2.
fn orient_tie(tie: &mut KoTie, better_idx: usize, worse_idx: usize) {
    tie.legs[0].home = Some(worse_idx);
    tie.legs[0].away = Some(better_idx);
    tie.legs[1].home = Some(better_idx);
    tie.legs[1].away = Some(worse_idx);
}

/// The two participant club indexes of a tie (unordered), if decided.
pub fn tie_clubs(tie: &KoTie) -> Option<(usize, usize)> {
    let leg = tie.legs.first()?;
    match (leg.home, leg.away) {
        (Some(home), Some(away)) => Some((home, away)),
        _ => None,
    }
}

/// Goals scored by each participant across both legs.
pub fn tie_goals(tie: &KoTie) -> Option<(u32, u32, (usize, usize))> {
    let clubs = tie_clubs(tie)?;
    let mut ga = 0u32;
    let mut gb = 0u32;
    for leg in &tie.legs {
        let (home_goals, away_goals) = (leg.home_goals?, leg.away_goals?);
        if leg.home == Some(clubs.0) {
            ga += u32::from(home_goals);
            gb += u32::from(away_goals);
        } else {
            ga += u32::from(away_goals);
            gb += u32::from(home_goals);
        }
    }
    Some((ga, gb, clubs))
}

/// Winner club index once the tie is decided, else null.
pub fn tie_winner(tie: &KoTie) -> Option<usize> {
    let last = tie.legs.last()?;
    if last.home_goals.is_none() || last.away_goals.is_none() {
        return None;
    }
    if let (Some(pen_home), Some(pen_away)) = (last.pen_home, last.pen_away) {
        return Some(if pen_home > pen_away {
            last.home?
        } else {
            last.away?
        });
    }
    let (ga, gb, clubs) = tie_goals(tie)?;
    if ga == gb {
        None
    } else {
        Some(if ga > gb { clubs.0 } else { clubs.1 })
    }
}

fn leg_seed(ko: &Knockout, tie_id: &str, leg: usize) -> String {
    format!("{}:ko:{}:l{}", ko.seed, tie_id, leg)
}

fn finish_drawn_tie(
    ko: &Knockout,
    tie: &KoTie,
    leg_idx: usize,
) -> (u16, u16, Option<u16>, Option<u16>, FormatDecidedBy) {
    let leg = &tie.legs[leg_idx];
    let home = &ko.clubs[leg.home.expect("decided leg must have home")].rated();
    let away = &ko.clubs[leg.away.expect("decided leg must have away")].rated();
    let mut rng = FormatRng::new(&format!("{}:decider", leg_seed(ko, &tie.id, leg_idx + 1)));
    // Advance the stream a little so ET differs from regulation.
    for _ in 0..8 {
        rng.next_f64();
    }

    let lh = expected_goals(home.rating, away.rating, true);
    let la = expected_goals(away.rating, home.rating, false);
    let et_home = poisson(lh * 0.34, &mut rng).min(6);
    let et_away = poisson(la * 0.34, &mut rng).min(6);
    if et_home != et_away {
        return (et_home, et_away, None, None, FormatDecidedBy::ExtraTime);
    }

    let edge_home = clamp(0.73 + (home.rating - away.rating) / 400.0, 0.66, 0.8);
    let edge_away = clamp(0.73 + (away.rating - home.rating) / 400.0, 0.66, 0.8);
    let mut ph = 0u16;
    let mut pa = 0u16;
    for kick in 0..5u16 {
        if rng.next_f64() < edge_home {
            ph += 1;
        }
        if rng.next_f64() < edge_away {
            pa += 1;
        }
        let remaining = 4 - kick;
        if ph > pa + remaining + 1 || pa > ph + remaining + 1 {
            break;
        }
    }
    while ph == pa {
        if rng.next_f64() < edge_home {
            ph += 1;
        }
        if rng.next_f64() < edge_away {
            pa += 1;
        }
    }
    (0, 0, Some(ph), Some(pa), FormatDecidedBy::Penalties)
}

fn tie_index(ko: &Knockout, tie_id: &str) -> Option<usize> {
    ko.ties.iter().position(|tie| tie.id == tie_id)
}

/// After the deciding leg is played and the aggregate is level, extend that
/// leg with extra time / penalties so the tie is always decided.
fn maybe_decide_tie(ko: &mut Knockout, tie_id: &str, leg_idx: usize) {
    let Some(index) = tie_index(ko, tie_id) else {
        return;
    };
    if leg_idx != ko.ties[index].legs.len() - 1 {
        return;
    }
    {
        let tie = &ko.ties[index];
        let last = tie.legs.last().expect("knockout ties have legs");
        if last.home_goals.is_none()
            || last.away_goals.is_none()
            || (last.pen_home.is_some() && last.pen_away.is_some())
            || tie_winner(tie).is_some()
            || tie.legs[0].home_goals.is_none()
        {
            return;
        }
    }

    let extra = {
        let tie = ko.ties[index].clone();
        finish_drawn_tie(ko, &tie, leg_idx)
    };
    let last = ko.ties[index]
        .legs
        .last_mut()
        .expect("knockout ties have legs");
    if let Some(home_goals) = last.home_goals.as_mut() {
        *home_goals += extra.0;
    }
    if let Some(away_goals) = last.away_goals.as_mut() {
        *away_goals += extra.1;
    }
    last.et_home = Some(extra.0);
    last.et_away = Some(extra.1);
    last.pen_home = extra.2;
    last.pen_away = extra.3;
    last.decided_by = Some(extra.4);
}

/// Propagate decided tie winners into later-round slots and orient their legs
/// by seed (lower `rank` hosts the second leg).
fn propagate(ko: &mut Knockout) {
    for round in KO_ROUNDS {
        let round_ties: Vec<(usize, String)> = ko
            .ties
            .iter()
            .enumerate()
            .filter(|(_, tie)| tie.round == round)
            .map(|(index, tie)| (index, tie.id.clone()))
            .collect();
        for (filtered_index, (source_index, _)) in round_ties.iter().enumerate() {
            let Some(winner) = tie_winner(&ko.ties[*source_index]) else {
                continue;
            };
            if round == KoRoundName::F {
                continue;
            }
            let target_id = if round == KoRoundName::QF {
                format!("sf{}", filtered_index / 2)
            } else {
                "f".to_string()
            };
            let Some(target_index) = tie_index(ko, &target_id) else {
                continue;
            };
            {
                let leg = &mut ko.ties[target_index].legs[0];
                if leg.home.is_none() {
                    leg.home = Some(winner);
                } else if leg.away.is_none() && leg.home != Some(winner) {
                    leg.away = Some(winner);
                }
            }
            let a = ko.ties[target_index].legs[0].home;
            let b = ko.ties[target_index].legs[0].away;
            if let (Some(a), Some(b)) = (a, b) {
                let (better, worse) = if ko.clubs[a].rank <= ko.clubs[b].rank {
                    (a, b)
                } else {
                    (b, a)
                };
                orient_tie(&mut ko.ties[target_index], better, worse);
            }
        }
    }
}

/// Simulate one unplayed leg of a tie (no-op if played/TBD).
pub fn simulate_ko_leg(ko: &mut Knockout, tie_id: &str, leg_idx: usize) {
    let Some(index) = tie_index(ko, tie_id) else {
        return;
    };
    if leg_idx >= ko.ties[index].legs.len()
        || ko.ties[index].legs[leg_idx].home.is_none()
        || ko.ties[index].legs[leg_idx].home_goals.is_some()
    {
        return;
    }

    let score = {
        let tie = &ko.ties[index];
        let leg = &tie.legs[leg_idx];
        let home = ko.clubs[leg.home.expect("playable leg has home")].rated();
        let away = ko.clubs[leg.away.expect("playable leg has away")].rated();
        simulate_league_match(&home, &away, &leg_seed(ko, tie_id, leg_idx + 1))
    };
    let leg = &mut ko.ties[index].legs[leg_idx];
    leg.home_goals = Some(score.home_goals);
    leg.away_goals = Some(score.away_goals);
    leg.et_home = score.et_home_goals;
    leg.et_away = score.et_away_goals;
    leg.pen_home = score.pen_home_goals;
    leg.pen_away = score.pen_away_goals;
    leg.decided_by = Some(score.decided_by);
    maybe_decide_tie(ko, tie_id, leg_idx);
    propagate(ko);
}

/// Simulate every unplayed leg of every tie in a round.
pub fn simulate_ko_round(ko: &mut Knockout, round: KoRoundName) {
    let ties: Vec<(String, usize)> = ko
        .ties
        .iter()
        .filter(|tie| tie.round == round)
        .map(|tie| (tie.id.clone(), tie.legs.len()))
        .collect();
    for (tie_id, leg_count) in ties {
        for leg in 0..leg_count {
            simulate_ko_leg(ko, &tie_id, leg);
        }
    }
}

/// Record a manual scoreline for one leg; level aggregates on the decider are
/// auto-settled by simulated ET/pens.
pub fn record_ko_leg(
    ko: &mut Knockout,
    tie_id: &str,
    leg_idx: usize,
    home_goals: u16,
    away_goals: u16,
) {
    let Some(index) = tie_index(ko, tie_id) else {
        return;
    };
    if leg_idx >= ko.ties[index].legs.len()
        || ko.ties[index].legs[leg_idx].home.is_none()
        || ko.ties[index].legs[leg_idx].home_goals.is_some()
    {
        return;
    }
    {
        let leg = &mut ko.ties[index].legs[leg_idx];
        leg.home_goals = Some(home_goals);
        leg.away_goals = Some(away_goals);
        leg.et_home = None;
        leg.et_away = None;
        leg.pen_home = None;
        leg.pen_away = None;
        leg.decided_by = Some(FormatDecidedBy::Regulation);
    }
    maybe_decide_tie(ko, tie_id, leg_idx);
    propagate(ko);
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct KoInfo {
    pub seed: u64,
    pub ties_total: usize,
    pub ties_decided: usize,
    pub legs_played: usize,
    pub legs_total: usize,
    pub complete: bool,
    pub champion: Option<String>,
}

pub fn knockout_info(ko: &Knockout) -> KoInfo {
    let legs: Vec<&KoLeg> = ko.ties.iter().flat_map(|tie| tie.legs.iter()).collect();
    let legs_played = legs.iter().filter(|leg| leg.home_goals.is_some()).count();
    let decided = ko
        .ties
        .iter()
        .filter(|tie| tie_winner(tie).is_some())
        .count();
    let final_tie = ko.ties.iter().find(|tie| tie.round == KoRoundName::F);
    let champion_idx = final_tie.and_then(tie_winner);
    KoInfo {
        seed: ko.seed,
        ties_total: ko.ties.len(),
        ties_decided: decided,
        legs_played,
        legs_total: legs.len(),
        complete: champion_idx.is_some(),
        champion: champion_idx.map(|index| ko.clubs[index].name.clone()),
    }
}
