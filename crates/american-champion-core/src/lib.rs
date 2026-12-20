//! Deterministic American football championship simulation engine.
//!
//! This crate is a behavioral Rust port of `packages/simulation`. It embeds the
//! frozen 51-team CONCACAF/CONMEBOL ranking snapshot and implements the generic
//! round-robin league, three- and four-division tournaments, and seeded cup.
//! All randomness is derived only from the tournament seed and match id.

pub mod cup;
pub mod divisions;
pub mod divisions3;
pub mod league;
pub mod match_engine;
pub mod random;
pub mod rankings;
pub mod types;

pub use cup::*;
pub use divisions::*;
pub use divisions3::*;
pub use league::*;
pub use match_engine::*;
pub use random::*;
pub use rankings::*;
pub use types::*;
