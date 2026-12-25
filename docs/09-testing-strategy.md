# 09 — Testing Strategy

## Rust core

- deterministic vector tests for RNG and match behavior
- exact serialized fingerprints for completed American tournaments
- FIFA engine tests for preliminary allocation, bracket generation, progression, validation, export, statistics, reset/postponement, and deterministic whole-tournament behavior
- FIFA bracket geometry tests
- FIFA divisional tests for season creation, completion, movement, advancement, and validation
- Asian structural invariants for every merged format
- European Swiss pairing/venue/standings invariants plus league, cup, Swiss-knockout, double-elimination, and UEFA international structural tests
- invalid-input and incomplete-tournament edge cases

## Rust coverage

`./scripts/test-rust-coverage.sh` enforces 80% line coverage for core, CLI, and WASM. WASM coverage uses pinned `nightly-2025-06-01` because its LLVM 20 profiling format matches `wasm-bindgen-test`/`minicov`.

## WASM

- `wasm-bindgen-test` API coverage for all collections
- generated Node artifact smoke test covering APIs for every collection
- release build validated by `crates/football-championship-wasm/scripts/build-wasm.sh`

## Landing

- Vitest/jsdom tests for static pages, hubs, metadata, blog rendering, and simulator initialization logic
- FIFA component tests for seeded simulation, Monte Carlo, divisions, bracket/statistics/team/match views, persistence, export, and WASM adapter behavior
- American/CAF/OFC/Asian/UEFA/European component tests for standings, knockout logic, persistence, and adapters
- WASM initialization test helper initializes the unified package before all adapters
- Playwright smoke tests cover umbrella navigation, FIFA initialization plus preliminary/Monte Carlo execution, American completion, Asian completion, European club and UEFA international initialization/completion, format links, blog rendering, and initialization of every Asian conference/variant route

## Python data pipeline

- unit tests cover normalized/upstream input forms, output shape, counts, sort order, metadata, European participant allocations, incomplete extraction errors, missing ASEAN dependencies, unranked/estimated rows, and helper behavior
- coverage.py enforces at least 80% total coverage

## End-to-end validation commands

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
pnpm typecheck
pnpm lint
pnpm test
pnpm test:coverage:all
pnpm build
pnpm --filter @open.football.championship/landing test:e2e
pnpm rankings:sync
git diff --check
```
