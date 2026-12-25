# 10 — Implementation Plan

## Completed foundations

1. Build the original deterministic American engine and static simulator.
2. Port the engine to Rust and expose it through WebAssembly.
3. Rebrand the repository and product to `open.football.championship`.
4. Move American routes under `/simulation/american`.
5. Copy the Asian implementation into the umbrella repository.
6. Move Asian routes under `/simulation/asian` while preserving their subroute structure.
7. Merge shared deterministic RNG and match-engine primitives at the Rust core root.
8. Separate American formats into `crates/football-championship-core/src/american` and keep Asian formats in `src/asian`.
9. Merge the WASM crate into `football-championship-wasm` and expose both APIs from one module.
10. Merge ranking-data scripts into one `packages/data` pipeline using the upstream JSON snapshot.

## Remaining operational work

1. Keep documentation synchronized as formats evolve.
2. Maintain unified coverage and browser gates in CI.
3. Publish the completed umbrella implementation.
4. After validation and publication, remove the superseded standalone `open.asian.championship` repository only with explicit owner confirmation.

## Evolution guidelines

- Add shared mechanics at the core root only when both collections can use them.
- Add collection-specific rules in `src/american` or `src/asian`.
- Add routes below the appropriate `/simulation/{american,asian}` namespace.
- Update data sync scripts, generated mirrors, docs, unit tests, WASM smoke tests, and Playwright initialization coverage together.
