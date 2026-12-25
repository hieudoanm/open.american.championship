//! Deterministic FIFA Open World Cup simulation engine.
//!
//! The FIFA engine intentionally remains self-contained inside this module:
//! its association model, home advantage, statistics, bracket snapshots, and
//! divisional pyramid semantics differ from the championship engines at the
//! crate root. Keeping the implementation unchanged preserves deterministic
//! output compatibility with the original standalone FIFA project.

pub mod bracket;
pub mod divisions;
pub mod engine;
pub mod export;
pub mod league;
pub mod random;
pub mod statistics;
pub mod types;

pub use bracket::{
    KNOCKOUT_ROUNDS, LeafRange, PositionedMatch, Quarter, leaf_range_for, matches_in_window,
    next_match_id_for, positioned_matches, quarter_range, seed_to_leaf_index,
};
pub use divisions::{
    DIVISION_COUNT, DIVISIONAL_MATCH_COUNT, INITIAL_DIVISION_SIZES, PROMOTION_COUNT,
    RELEGATION_COUNT, STANDARD_DIVISION_SIZE, advance_divisional_season, create_divisional_league,
    division_movement, divisional_league_info, divisional_movement, simulate_divisional_match,
    simulate_divisional_round, simulate_whole_division, simulate_whole_divisional_league,
    validate_divisional_league,
};
pub use engine::{
    CONFEDERATION_ORDER, MatchResult, PreliminaryAllocation, RANKING_SNAPSHOT_DATE, RANKING_SOURCE,
    ROUND_SEQUENCE, RoundCalendar, WinnerSide, allocate_preliminary, associations,
    create_tournament, default_configuration, default_settings, match_id, postpone_match,
    ratings_for, reset_round, reset_tournament, resume_postponed_match, round_calendar,
    round_label, seeded_positions, simulate_football_match, simulate_match, simulate_round,
    simulate_tournament_in_place, simulate_whole_tournament, validate_tournament,
};
pub use export::{export_matches_csv, export_tournament_json};
pub use league::{
    DEFAULT_LEAGUE_VARIANCE, LeagueMatchScore, RoundRobinRound, create_round_robin_league,
    league_info, league_standings, league_team, round_robin_schedule, simulate_league_match,
    simulate_league_round, simulate_neutral_league_match, simulate_whole_league,
};
pub use random::{Rng, clamp, create_rng, hash_string, poisson};
pub use statistics::{compute_statistics, compute_statistics_default};
pub use types::*;
