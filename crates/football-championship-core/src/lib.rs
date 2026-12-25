//! Deterministic football championship simulation engine.
//!
//! This crate embeds frozen FIFA, American, and Asian ranking snapshots plus a
//! curated European club fallback database. Shared deterministic random, rating,
//! Poisson-match, round-robin, extra-time, and penalty primitives live at the
//! crate root; American competition formats live in `american`, Asian formats in
//! `asian`, European club formats in `europe`, and the self-contained FIFA
//! formats in `fifa`. All randomness is derived only from the tournament seed
//! and match id.

pub mod african;
pub mod american;
pub mod asian;
pub mod europe;
pub mod fifa;
pub mod match_engine;
pub mod oceania;
pub mod random;
pub(crate) mod seeded_cup;
pub mod types;

pub use american::*;
pub use match_engine::*;
pub use random::*;
pub use types::*;
