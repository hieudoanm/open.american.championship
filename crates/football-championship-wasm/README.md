# football-championship-wasm

`wasm-bindgen` bindings exposing `football-championship-core` to JavaScript. Four API surfaces share one crate:

- **American API** (`src/lib.rs`) — typed objects in/out via `serde_wasm_bindgen` (JS objects matching the serialized core types).
- **Asian API** (`src/asian_api.rs`) — JSON-in/JSON-out functions (`*_json` suffix) returning `String`; the landing parses them itself.
- **FIFA API** (`src/fifa_api.rs`) — typed objects in/out via `serde_wasm_bindgen`; JavaScript exports are prefixed `fifa*` to avoid collisions in the unified module.
- **Europe API** (`src/europe_api.rs`) — JSON-in/JSON-out functions prefixed `europe*` covering the Swiss formats, round-robin leagues, single-elimination cup, and double-elimination cup.

The crate must remain a thin shell — no UI state ownership or browser APIs in Rust.

## Layout

- `src/lib.rs` — American typed-object API: `Rng` class, `hashString`, ratings/match helpers, league/cup/division constructors and stepwise simulators (`create*`, `simulate*Match/Round/Whole*`, `*Info`, standings/movement getters), embedded dataset exports (`get_american_teams`, `get_american_team_count`, `get_ranking_snapshot_date`, `wasm_version`).
- `src/fifa_api.rs` — FIFA typed-object API: association/metadata getters, tournament creation and lifecycle simulation, reset/postponement, validation, statistics/export, bracket geometry, and federation division helpers.
- `src/asian_api.rs` — Asian JSON API: dataset/metadata getters (`*_teams_json`, `ranking_metadata_json`), league/tiered-league/top-8/league-phase cup factories and simulators, ASEAN single/double-elimination cups, East Asia formats, and 47-team AFC conference league/division/cup functions.
- `src/europe_api.rs` — Europe JSON API: default/custom Swiss tournament lifecycle, standings/stats/history, Swiss+knockout bracket construction/simulation/manual results, round-robin league lifecycle, 128-club cup lifecycle, and double-elimination bracket lifecycle.
- `scripts/build-wasm.sh` — release-builds `wasm32-unknown-unknown`, runs `wasm-bindgen` twice into `pkg/` (`--target web`, bundler) and `pkg-node/` (`--target nodejs` + `package.json` `{"type":"commonjs"}`).
- `scripts/smoke-wasm.mjs` — Node smoke test over `pkg-node` asserting deterministic champions, bracket shapes, and stepwise state transitions.
- `tests/wasm_api.rs`, `tests/fifa_wasm_api.rs`, and `tests/europe_wasm_api.rs` — `wasm-bindgen-test` suites (`#![cfg(target_arch = "wasm32")]`) comparing WASM exports against core directly.
- `tests/asian_json_api.rs` and `tests/europe_json_api.rs` — host-side tests for the Asian and Europe JSON APIs.
- `pkg/`, `pkg-node/` — generated artifacts; gitignored build output, not hand-edited.

## Commands

From repo root:

```bash
./crates/football-championship-wasm/scripts/build-wasm.sh   # emits pkg/ + pkg-node/
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
cargo test -p football-championship-wasm
cargo clippy -p football-championship-wasm --all-targets -- -D warnings
```

Requires `wasm32-unknown-unknown` target and `wasm-bindgen-cli` 0.2.131 (see root README). WASM coverage uses pinned `nightly-2025-06-01` + `wasm-bindgen-test-runner`; gate is 80% lines via `./scripts/test-rust-coverage.sh`.

## Conventions

- `Option` fields follow the same absent-or-null conventions as the serialized data model; keep `serde_wasm_bindgen` JSON-compatible serialization.
- The landing consumes `pkg/` via `@open.football.championship/simulation-wasm` (`main`/`exports` point at `pkg/`); keep `package.json` exports in sync with generated filenames.
- Asian and Europe API functions take/return JSON `String`s — do not leak Rust types across that boundary.
- FIFA JavaScript export names must keep the `fifa` prefix; Europe names must keep the `europe` prefix.
- Error mapping: `JsValue::from_str` on wasm32, `JsValue::NULL` off-target (see `asian_api::err`).
