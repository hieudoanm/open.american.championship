# AGENTS.md — crates/football-championship-core

Pure Rust deterministic engine for the umbrella football championship product (FIFA + American + CAF/African + OFC/Oceania + Asian + UEFA international + Europe/Champions League formats). Root `AGENTS.md` conventions apply; this file covers crate-specific rules.

## Structure

- `src/types.rs`, `src/random.rs`, `src/match_engine.rs` — shared primitives at crate root: domain types, deterministic PRNG (`hash_string`-seeded), ratings/expected-goals/Poisson match simulation, extra time, penalties.
- `src/american/` — `league.rs` (round robin), `divisions.rs` (four-division 13/13/13/12), `divisions3.rs` (three-division 16/16/19), `cup.rs` (seeded cup, seeds 14–51 play 19 qualifying ties), `rankings.rs` (embedded snapshot accessor).
- `src/african/` — `data.rs` CAF snapshot derivation, `cup.rs` (54-team seeded cup, seeds 11–54 play 22 qualifying ties), and `divisions.rs` (three 18-team double-round-robin divisions with direct three-up/three-down seasonal movement).
- `src/seeded_cup.rs` — shared seeded qualifying-plus-round-of-32 cup implementation used by the American and CAF cups.
- `src/fifa/` — self-contained FIFA Open World Cup engine: `engine.rs` (211-team tournament), `bracket.rs` geometry, `divisions.rs` federation pyramid, `league.rs`, `statistics.rs`, `export.rs`, `random.rs`, `types.rs`. It intentionally preserves original FIFA deterministic semantics, including worse-rank hosting.
- `src/europe/` — self-contained Champions League club engines: Swiss pairing/venue/standings/stats (`pairing.rs`, `blossom.rs`, `venue.rs`, `standings.rs`, `stats.rs`, `tournament.rs`), 32-club Swiss+top-eight knockout (`swiss_knockout.rs`), 16-club single/double round-robin leagues (`league.rs`), 128-club single-elimination cup (`cup.rs`), 128-club double-elimination cup (`double_elim.rs`), curated default clubs (`clubs.rs`), and deterministic format primitives (`format.rs`, `matchsim.rs`, `rng.rs`).
- `src/oceania/` — `data.rs` OFC snapshot derivation with estimated Tuvalu/Kiribati entries, `cup.rs` (13-team qualifying-plus-quarterfinal cup), and `league.rs` (one 13-team single-round-robin division).
- `src/uefa/` — `data.rs` snapshot accessors, `cup.rs` (seeded 55-team UEFA cup), and `divisions.rs` (20/20/15 three-division double-round-robin league).
- `src/asian/` — `data.rs` snapshot accessors; `league.rs`/`leaguephase.rs`/`top8.rs` (ASEAN leagues); `cup.rs` (single/double/league-phase cups); `eastasia.rs` (20-team East Asia + ASEAN); `conferences.rs`/`confcup.rs` (47-team AFC); `divisions.rs` (divisional conferences); `matchsim.rs`/`types.rs` shared helpers. Asian modules are namespaced — use `football_championship_core::asian::<module>` paths.
- `data/` — generated national-team ranking snapshots embedded via `include_str!` plus the curated `europe_default_clubs.csv` fallback database. Ranking snapshots are produced by `pnpm rankings:sync` (`packages/data`) and mirrored to `packages/landing/src/data/` by `sync-data.mjs`.
- `tests/engine.rs`, `tests/african_invariants.rs`, `tests/oceania_invariants.rs`, `tests/uefa_invariants.rs`, `tests/fifa_engine.rs`, `tests/fifa_bracket.rs`, `tests/fifa_divisions.rs`, `tests/asian_invariants.rs`, `tests/europe_invariants.rs`, `tests/europe_cup.rs`, `tests/europe_formats.rs` — format invariants and deterministic vectors.

## Commands

```bash
cargo test -p football-championship-core
cargo clippy -p football-championship-core --all-targets -- -D warnings
./scripts/test-rust-coverage.sh   # from repo root; 80% line coverage gate
```

## Rules

- Determinism is load-bearing: randomness derives only from tournament seed and match id. No system entropy, wall-clock time, or unordered iteration affecting results.
- American, CAF/African, OFC/Oceania, UEFA international, and Asian matches are neutral — no home/away concept; fixture orientation is display-only. The FIFA module intentionally implements the original worse-rank-hosts rule except for the neutral final. European club matches use venue orientation and home advantage because those formats model club competitions.
- Tournament JSON uses camelCase consumed by the landing; preserve serde renames and `skip_serializing_if` behavior.
- Framework-free and side-effect-free: no browser APIs, UI state, or I/O beyond embedded `include_str!` data.
- Non-FIFA/estimated associations (6 CONCACAF, Northern Mariana Islands, Tuvalu, Kiribati) must stay explicitly marked — never present interpolated values as official FIFA ranks.
- Do not hand-edit `data/*_teams.json` or `ranking_metadata.json`; regenerate via `pnpm rankings:sync`.
- Domain names like `AmericanTeam`, `american_teams.json`, `AMERICAN_*` describe the data model, not branding — do not rename for the umbrella product name.

## Validation

`cargo test -p football-championship-core`, clippy `-D warnings`, `cargo fmt --check`, and the root `test-rust-coverage.sh` (≥80% lines) must pass. Engine changes also require the WASM build + smoke test and landing tests per root `AGENTS.md`.
