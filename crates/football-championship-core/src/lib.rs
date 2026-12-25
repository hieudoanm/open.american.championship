//! Deterministic football championship simulation engine.
//!
//! This crate embeds frozen FIFA, American, and Asian ranking snapshots.
//! Shared deterministic random, rating, Poisson-match, round-robin,
//! extra-time, and penalty primitives live at the crate root; American
//! competition formats live in `american`, Asian competition formats live in
//! `asian`, and the self-contained FIFA formats live in `fifa`. All randomness
//! is derived only from the tournament seed and match id.

pub mod american;
pub mod asian;
pub mod fifa;
pub mod match_engine;
pub mod random;
pub mod types;

pub use american::*;
pub use match_engine::*;
pub use random::*;
pub use types::*;
