# 02 — Features

## crates/american-champion-core

| Module                     | Purpose                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------ |
| `types.rs`                 | Serde domain model matching the TypeScript JSON shapes                               |
| `random.rs`                | UTF-16-aware FNV-1a hashing and JavaScript-compatible seeded PRNG                    |
| `match_engine.rs`          | Rating-derived xG, Poisson goals, extra time, and penalties                          |
| `league.rs`                | Generic circle-method round robin and standings                                      |
| `cup.rs`                   | 51-team qualifying + single-elimination cup                                          |
| `divisions.rs`             | Four-division league, movement, and championship knockout                            |
| `divisions3.rs`            | Three-division league, movement, re-seeded quarter-finals, and championship knockout |
| `rankings.rs`              | Embedded 51-team ranking snapshot                                                    |
| `data/american_teams.json` | Generated Rust ranking snapshot — do not hand-edit                                   |

## crates/american-champion-wasm

`wasm-bindgen` + `serde-wasm-bindgen` bindings expose rankings, hashing/PRNG helpers, team ratings, round-robin schedules, direct match simulation, tournament creation, stepwise simulation, whole-tournament simulation, standings/info, and movement functions as plain JavaScript objects. `scripts/build-wasm.sh` builds web-target artifacts in `pkg/` (the consumable pnpm package `@open.american.championship/simulation-wasm`) plus Node artifacts in `pkg-node/`; `scripts/smoke-wasm.mjs` validates the WASM runtime. Generated artifacts are ignored.

## packages/landing/src/lib/simulation

Typed TypeScript adapter over the WASM JSON API — owns no competition logic. `types.ts` mirrors the Serde domain model, `data.ts` exposes the generated `AMERICAN_TEAMS` snapshot, `wasm.ts`/`useSimulationWasmReady.ts` initialize the module, and `index.ts` wraps every engine call plus the `AMERICAN_CUP_*`, `DIVISION_*`, `THREE_DIVISION_*`, and `LEAGUE_KNOCKOUT_STAGE_LABELS` constants.

## packages/landing

| Surface                      | Contents                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| `/`                          | Hero with top-8 ranking card, feature cards, format accordion                            |
| `/simulation`                | Format-picker hub grouped by League / Cup                                                |
| `src/lib/flags.ts`           | FIFA/CONCACAF country-code → flag-emoji map (51 codes)                                   |
| `src/lib/seo.ts`             | Site metadata, URLs, basePath                                                            |
| `src/components/simulation/` | Shared simulator UI: `SimulationHeader`, `TeamLabel`, `LeaguePanel`, `KnockoutMatchCard` |
| `scripts/sync-data.mjs`      | Mirrors `american_teams.json` into `src/data/` (tolerant of missing files)               |

## packages/data

| Script             | Output                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `sync_american.py` | `csv/american_teams.csv`, `json/american_teams.json`, `crates/american-champion-core/data/american_teams.json` — 45 parsed FIFA rows + 6 hard-coded ESTIMATED rows |
