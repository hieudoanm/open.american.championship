//! Deterministic football championship simulation engine.
//!
//! This crate embeds frozen FIFA, American, African, Asian, and UEFA national-team
//! ranking snapshots plus curated OFC national-team and European club fallback data.
//! Shared deterministic random, rating, Poisson-match, round-robin, extra-time, and
//! penalty primitives live at the crate root; confederation-specific formats live in
//! `american`, `african`, `asian`, `europe`, `oceania`, and `uefa`, and the
//! self-contained FIFA formats live in `fifa`. All randomness is derived only from
//! the tournament seed and match id.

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
pub mod uefa;

pub use american::*;
pub use match_engine::*;
pub use random::*;
pub use types::*;
