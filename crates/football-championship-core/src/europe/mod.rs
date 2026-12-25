//! Europe / Champions League club competition engines.
//!
//! Pure Rust, no I/O, wasm-safe. All state lives in the serializable
//! [`Tournament`] struct; the CLI, WASM bindings and landing app are thin
//! shells over this crate.

pub mod blossom;
pub mod clubs;
pub mod cup;
pub mod double_elim;
pub mod format;
pub mod league;
pub mod matchsim;
pub mod pairing;
pub mod rng;
pub mod standings;
pub mod stats;
pub mod swiss_knockout;
pub mod tournament;
pub mod types;
pub mod venue;

pub use tournament::{CLUB_COUNT, ROUNDS, sample_tournament};
pub use types::{Club, Match, MatchResult, Round, TeamState, Tournament};
