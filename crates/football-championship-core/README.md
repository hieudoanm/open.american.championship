# football-championship-core

Pure Rust deterministic engine for the open.football.championship product — FIFA Open World Cup, American (CONCACAF + CONMEBOL), Asian (ASEAN, AFC, East Asia), and Europe / Champions League club championship formats. Framework-free and side-effect-free; all randomness derives only from the tournament seed and match id.

## Layout

- `src/types.rs` — shared domain types: teams, matches, rounds, standings, competition formats. Tournament JSON uses camelCase field names consumed by the landing app.
- `src/random.rs` — deterministic PRNG seeded via `hash_string`; never use system entropy or wall-clock time.
- `src/match_engine.rs` — ratings lookup, expected-goals model, Poisson match simulation, extra time, penalty shootouts. American/Asian championship matches are neutral; collection-specific modules implement their documented venue rules.
- `src/american/` — American formats over the 51-team snapshot:
  - `league.rs` — round-robin league
  - `divisions.rs` — four-division league (A/B/C/D, 13/13/13/12) with promotion/relegation playoffs
  - `divisions3.rs` — three-division league (16/16/19)
  - `cup.rs` — seeded cup, seeds 1–13 auto-advance, seeds 14–51 play 19 qualifying ties
  - `rankings.rs` — embedded `american_teams.json` snapshot accessor (`OnceLock`)
- `src/fifa/` — self-contained FIFA Open World Cup engine: 211-team associations, regional preliminaries, seeded 128-team bracket, statistics/export, Monte Carlo primitives, round-robin leagues, and the 11-division federation pyramid. The module intentionally preserves the original FIFA deterministic semantics, including worse-rank hosting.
- `src/europe/` — Europe / Champions League club formats: deterministic Swiss pairing/venue allocation/standings/stats, full Swiss and Swiss+top-eight knockout, 16-club single/double round-robin leagues, and 128-club single/double-elimination cups.
- `src/asian/` — Asian formats; modules are not re-exported at `asian` level, import via `football_championship_core::asian::<module>`:
  - `data.rs` — embedded snapshot accessors for `asean_teams`, `asian_teams`, `east_asia_teams`, `conference_teams`, `ranking_metadata`
  - `league.rs`, `leaguephase.rs`, `top8.rs` — ASEAN league variants
  - `cup.rs` — ASEAN single/double-elimination and league-phase cups
  - `eastasia.rs` — 20-team East Asia + ASEAN league/tiered/cup formats
  - `conferences.rs`, `confcup.rs` — 47-team AFC conference championships and cup
  - `divisions.rs` — divisional conference formats
  - `matchsim.rs`, `types.rs` — shared Asian match simulation and types
- `data/` — embedded ranking snapshots (`*_teams.json`, `ranking_metadata.json`) plus curated `europe_default_clubs.csv`. Generated snapshots are produced by `pnpm rankings:sync` from repo root; do not hand-edit them.
- `tests/` — `engine.rs` (American engine invariants, deterministic vectors), `fifa_engine.rs`/`fifa_bracket.rs`/`fifa_divisions.rs` (FIFA invariants), `asian_invariants.rs` (Asian format invariants), and `europe_invariants.rs`/`europe_cup.rs`/`europe_formats.rs` (Europe format invariants).

## Commands

```bash
cargo test -p football-championship-core
cargo clippy -p football-championship-core --all-targets -- -D warnings
cargo fmt --all -- --check   # from repo root
```

Rust coverage is gated at 80% lines via `./scripts/test-rust-coverage.sh` from the repo root (requires `cargo-llvm-cov`).

## Conventions

- Determinism is load-bearing: match randomness must derive only from tournament seed and match id. Never use `Math.random()`-equivalents, thread-local/system entropy, wall-clock time, or unordered iteration that can affect results.
- Keep the crate framework-free and side-effect-free; browser persistence, file download/upload, and rendering belong only in `packages/landing`.
- Preserve serde rename attributes and skip optional fields consistently — the landing consumes this JSON shape.
- Six non-FIFA CONCACAF associations and Northern Mariana Islands must remain explicitly marked `ESTIMATED`/unranked, never presented as official FIFA ranks.
- Regenerate generated `data/*_teams.json` snapshots via `pnpm rankings:sync`; never hand-edit them. `europe_default_clubs.csv` is a curated fallback database, not an Opta extraction.
