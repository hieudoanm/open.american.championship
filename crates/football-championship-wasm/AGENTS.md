# AGENTS.md — crates/football-championship-wasm

`wasm-bindgen` shell over `football-championship-core`. Root `AGENTS.md` conventions apply.

## Structure

- `src/lib.rs` — American, CAF/African, OFC/Oceania, and UEFA typed-object APIs (`JsValue` ↔ serde types): `Rng`, `hashString`, `create*`/`simulate*`/`*Info`/movement/season functions, and embedded dataset getters.
- `src/fifa_api.rs` — FIFA typed-object API (`JsValue` ↔ serde types) with `fifa*` JavaScript export names.
- `src/asian_api.rs` — Asian JSON-in/JSON-out API (`*_json` functions returning `String`); imports core via `football_championship_core::asian::<module>` paths.
- `src/europe_api.rs` — Europe JSON-in/JSON-out API with `europe*` JavaScript export names covering Swiss tournaments, Swiss+knockout, round-robin leagues, single-elimination cups, and double-elimination cups.
- `scripts/build-wasm.sh` — builds `wasm32-unknown-unknown` release and emits `pkg/` (web) + `pkg-node/` (nodejs) via `wasm-bindgen` 0.2.131.
- `scripts/smoke-wasm.mjs` — Node smoke test against `pkg-node/`; asserts deterministic champions and bracket shapes.
- `tests/wasm_api.rs` (American/CAF/OFC/UEFA), `tests/fifa_wasm_api.rs`, and `tests/europe_wasm_api.rs` — `wasm-bindgen-test` parity checks vs core (`cfg(target_arch = "wasm32")`); `tests/asian_json_api.rs` and `tests/europe_json_api.rs` — host-side JSON API tests.
- `pkg/`, `pkg-node/` — generated, gitignored; never hand-edit.

## Commands

```bash
./scripts/build-wasm.sh
node ./scripts/smoke-wasm.mjs
cargo test -p football-championship-wasm
```

## Rules

- Keep the crate a thin shell: no UI state, browser APIs, or logic that belongs in `football-championship-core`.
- American, CAF/African, OFC/Oceania, and UEFA APIs use `serde_wasm_bindgen` JSON-compatible serialization; preserve absent-or-null `Option` conventions matching the core JSON shape.
- Asian and Europe API boundaries are JSON `String` in/out — landing owns parsing.
- FIFA JavaScript export names must keep the `fifa` prefix and Europe club names the `europe` prefix to avoid collisions in the unified module; CAF/OFC/UEFA names use their distinct confederation names.
- `package.json` `main`/`exports`/`files` point at `pkg/`; keep filenames in sync with `wasm-bindgen` output.
- Determinism contract is inherited from core — do not introduce nondeterminism in bindings.

## Validation

`build-wasm.sh` + `smoke-wasm.mjs` must pass after binding changes; `cargo clippy -D warnings` and `fmt --check` clean; WASM line coverage ≥80% via root `./scripts/test-rust-coverage.sh` (needs `wasm-bindgen-test-runner` + pinned nightly).
