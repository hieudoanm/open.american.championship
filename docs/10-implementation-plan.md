# 10 — Implementation Plan

## Completed umbrella phases

1. Build the original deterministic American engine and static simulator.
2. Port the American engine to Rust and expose it through WebAssembly.
3. Rebrand the American repository to `open.football.championship`.
4. Move American routes under `/simulation/american`.
5. Copy the Asian implementation into the umbrella repository.
6. Move Asian routes under `/simulation/asian` while preserving their subroute structure.
7. Merge shared deterministic RNG and match-engine primitives at the Rust core root.
8. Separate American formats into `crates/football-championship-core/src/american` and keep Asian formats in `src/asian`.
9. Merge the WASM crate into `football-championship-wasm` and expose both APIs from one module.
10. Merge ranking-data scripts into one `packages/data` pipeline.
11. Port the FIFA engine into `src/fifa`, expose it with `fifa*` WASM exports, and merge the FIFA UI under `/simulation/fifa`.
12. Merge the FIFA blog and make the FIFA ranking pipeline canonical inside `packages/data`.
13. Port the Champions League Swiss core and CLI, add the missing league/cup/double-elimination/Swiss-knockout logic to Rust/WASM, merge the UI under `/simulation/europe`, and integrate the Opta participant pipeline.

## Ongoing maintenance flow

1. Add or adjust competition behavior in `football-championship-core` with deterministic tests first.
2. Expose only serialization-safe operations through `football-championship-wasm`.
3. Update the typed TypeScript adapter and UI together.
4. Maintain unified coverage and browser gates in CI/local validation.
5. Regenerate ranking snapshots only through `pnpm rankings:sync`.
6. Update docs when commands, routes, formats, or architecture change.

## Extension guidelines

- Add routes below the appropriate `/simulation/{fifa,american,asian,europe}` namespace.
- Keep collection-specific deterministic semantics inside the corresponding Rust module.
- Update data sync scripts, generated mirrors, docs, unit tests, WASM smoke tests, and Playwright initialization coverage together.
