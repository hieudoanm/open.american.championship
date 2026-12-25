use crate::fifa::engine::{match_id, seeded_positions};
use crate::fifa::types::{Match, Round, Tournament};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

pub const KNOCKOUT_ROUNDS: [Round; 7] = [
    Round::ROUND_128,
    Round::ROUND_64,
    Round::ROUND_32,
    Round::ROUND_16,
    Round::QUARTER_FINALS,
    Round::SEMI_FINALS,
    Round::FINAL,
];

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct LeafRange {
    pub start: u32,
    pub end: u32,
}

/// Each knockout match owns a contiguous block of bracket leaf positions.
/// R128 match n covers leaves 2n..2n+1 (0-based), R64 covers 4, … the final
/// covers all 128. Leaf index follows the seeded placement order produced by
/// `seeded_positions(128)`, so top seeds land in opposite halves.
pub fn leaf_range_for(round: Round, match_number: u32) -> LeafRange {
    let Some(round_index) = KNOCKOUT_ROUNDS.iter().position(|r| *r == round) else {
        return LeafRange { start: 0, end: 0 };
    };
    // i=0 (R128): 64 matches × 2 leaves; i=6 (final): 1 match × 128 leaves.
    let span = 1u32 << (round_index + 1);
    LeafRange {
        start: (match_number - 1) * span,
        end: match_number * span - 1,
    }
}

/// Ordered knockout matches for a round with their bracket geometry.
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct PositionedMatch {
    #[serde(rename = "match")]
    pub match_: Match,
    pub leaf_start: u32,
    pub leaf_end: u32,
}

pub fn positioned_matches(tournament: &Tournament, round: Round) -> Vec<PositionedMatch> {
    let mut positioned = tournament
        .core
        .rounds
        .get(&round)
        .map(|ids| {
            ids.iter()
                .filter_map(|id| tournament.core.matches.get(id))
                .map(|match_| {
                    let range = leaf_range_for(round, match_.match_number);
                    PositionedMatch {
                        match_: match_.clone(),
                        leaf_start: range.start,
                        leaf_end: range.end,
                    }
                })
                .collect::<Vec<_>>()
        })
        .unwrap_or_default();
    positioned.sort_by_key(|entry| entry.leaf_start);
    positioned
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(untagged)]
pub enum Quarter {
    Index(u8),
    Full,
}

impl Quarter {
    pub fn parse(value: &serde_json::Value) -> Option<Self> {
        match value {
            serde_json::Value::Number(n) => n
                .as_u64()
                .and_then(|v| u8::try_from(v).ok())
                .map(Quarter::Index),
            serde_json::Value::String(s) if s == "FULL" => Some(Quarter::Full),
            _ => None,
        }
    }
}

pub const QUARTER_RANGES: [(u8, LeafRange); 4] = [
    (1, LeafRange { start: 0, end: 31 }),
    (2, LeafRange { start: 32, end: 63 }),
    (3, LeafRange { start: 64, end: 95 }),
    (
        4,
        LeafRange {
            start: 96,
            end: 127,
        },
    ),
];

pub fn quarter_range(quarter: Quarter) -> LeafRange {
    match quarter {
        Quarter::Full => LeafRange { start: 0, end: 127 },
        Quarter::Index(index) => QUARTER_RANGES
            .iter()
            .find(|(key, _)| *key == index)
            .map(|(_, range)| *range)
            .unwrap_or(LeafRange { start: 0, end: 0 }),
    }
}

/// Matches in `round` whose leaf range intersects the visible window.
pub fn matches_in_window(
    tournament: &Tournament,
    round: Round,
    window: LeafRange,
) -> Vec<PositionedMatch> {
    positioned_matches(tournament, round)
        .into_iter()
        .filter(|entry| entry.leaf_end >= window.start && entry.leaf_start <= window.end)
        .collect()
}

/// Bracket leaf order: seed s sits at index `seeded_positions(128)[s-1] - 1`.
/// Returns seed → leaf index for labelling positions inside R128 cards.
pub fn seed_to_leaf_index() -> BTreeMap<u32, u32> {
    seeded_positions(128)
        .expect("128 is a power of two")
        .into_iter()
        .enumerate()
        .map(|(index, seed)| (seed as u32, index as u32))
        .collect()
}

/// Winner's next-round match id (mirror of engine.advance_winner).
pub fn next_match_id_for(tournament_id: &str, match_: &Match) -> Option<String> {
    let index = KNOCKOUT_ROUNDS.iter().position(|r| *r == match_.round)?;
    let target_round = *KNOCKOUT_ROUNDS.get(index + 1)?;
    let target_number = match_.match_number.div_ceil(2);
    Some(match_id(tournament_id, target_round, target_number))
}
