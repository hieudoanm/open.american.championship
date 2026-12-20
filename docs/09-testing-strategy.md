# 09 — Testing Strategy

## Rust engine (`cargo test --workspace`, `crates/american-champion-core/tests/engine.rs`)

Coverage areas:

- Exact PRNG/hash vectors from the TypeScript engine.
- 51-team snapshot confederation and `ESTIMATED` counts.
- Round-robin shape, completion, standings invariants, and repeatability.
- Full cup/four-division/three-division runs: exact match counts, status,
  champions, movement counts, and stable serialized-output fingerprints.
- Error behavior for wrong team counts and unknown match/division ids.
- Stepwise simulation, already-played/no-op behavior, incomplete knockouts,
  corrupted references, movement before knockout completion, labels, base36,
  rating bounds, and deterministic extra-time/penalty branches.

The core integration suite has 15 tests. `./scripts/test-rust-coverage.sh`
runs `cargo llvm-cov` with an 80% line-coverage floor for
`american-champion-core`.

The serialized fingerprints were generated after verifying byte-level data
parity with the TypeScript engine for all three completed default tournaments.
`crates/american-champion-wasm/scripts/smoke-wasm.mjs` additionally validates
that the generated Node WASM artifact produces the same champions, bracket
sizes, plain-object round maps, null fields, and movement outputs.

`crates/american-champion-wasm/tests/wasm_api.rs` has seven
`wasm-bindgen-test` integration tests covering primitive exports, constants,
serialization errors, generic leagues, cup rounds, both divisional formats,
whole-tournament wrappers, movement APIs, and error propagation. WASM coverage
uses pinned `nightly-2025-06-01` because its LLVM 20 profiling format matches
the `minicov` runtime required by `wasm-bindgen-test` 0.3.80. The coverage
script enforces an 80% line-coverage floor for `american-champion-wasm`.

## Rust engine (cargo test, `crates/american-champion-core`)

Coverage areas mirror the former TypeScript suite:

- **RNG**: `hash_string` stability; `Rng` determinism per seed.
- **Match**: `simulate_match` deterministic per `(seed, match_id)`; score
  fields populated; decisive mode produces ET/pens fields when level.
- **League**: schedule shape (pairings per round, bye for odd counts);
  full simulation deterministic; standings invariants (played counts,
  goal-difference consistency, points consistency); `league_champion` null
  until complete.
- **Cup**: 51-team creation invariants (19 qualifying ties, 16 R32,
  50 total); qualifying winners propagate into R32 slots; full run
  reaches a champion; round sequence order.
- **Four-division**: division sizes `[13,13,13,12]`; 300 league + 26
  knockout matches; promotion/relegation movement per division, including
  loser-fed relegation finals in every division; full run to champion.
- **Three-division**: division sizes `[16,16,19]`; 411 league + 24
  knockout matches; top-six automatic championship qualifiers, positions 7–10
  championship playoffs and re-seeded quarter-final slots, 2+1 promotion
  outcomes, 2+1 demotion outcomes, loser-fed relegation finals, and a
  deterministic full run to champion.
- **Data**: `AMERICAN_TEAM_COUNT = 51`, rank ordering, ESTIMATED
  marking.
- **Edge cases**: deterministic pick bounds, zero variance, explicit
  extra-time/penalty vectors, unknown ids, invalid team counts, no-op repeated
  matches, incomplete knockouts, empty leagues, and zero-goal cup info.

- **RNG**: `hashString` stability; `createRng` determinism per seed.
- **Match**: `simulateMatch` deterministic per `(seed, matchId)`; score
  fields populated; decisive mode produces ET/pens fields when level.
- **League**: schedule shape (pairings per round, bye for odd counts);
  full simulation deterministic; standings invariants (played counts,
  goal-difference consistency, points consistency); `leagueChampion` null
  until complete.
- **Cup**: 51-team creation invariants (19 qualifying ties, 16 R32,
  50 total); qualifying winners propagate into R32 slots; full run
  reaches a champion; round sequence order.
- **Four-division**: division sizes `[13,13,13,12]`; 300 league + 26
  knockout matches; promotion/relegation movement per division, including
  loser-fed relegation finals in every division; full run to champion.
- **Three-division**: division sizes `[16,16,19]`; 411 league + 24
  knockout matches; top-six automatic championship qualifiers, positions 7–10
  championship playoffs and re-seeded quarter-final slots, 2+1 promotion
  outcomes, 2+1 demotion outcomes, loser-fed relegation finals, and a
  deterministic full run to champion.
- **Data**: `AMERICAN_TEAM_COUNT = 51`, rank ordering, ESTIMATED
  marking.
- **Edge cases**: deterministic pick bounds, zero variance, explicit
  extra-time/penalty vectors, unknown ids, invalid team counts, no-op repeated
  matches, incomplete knockouts, empty leagues, and zero-goal cup info.

## Landing

- `vitest run --passWithNoTests` per package (component tests as they
  land).
- Playwright `e2e/smoke.spec.ts` — asserts the landing hero, simulation hub,
  division-3, division-4 and cup routes render their core controls and match counters.

## Data

- `uv run python sync_american.py` must produce exactly 51 rows
  (45 FIFA + 6 ESTIMATED); CSV row count check per `packages/data`
  AGENTS.md.
