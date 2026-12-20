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

`wasm-bindgen` + `serde-wasm-bindgen` bindings expose rankings, hashing/PRNG helpers, team ratings, round-robin schedules, direct match simulation, tournament creation, stepwise simulation, whole-tournament simulation, standings/info, and movement functions as plain JavaScript objects. `scripts/build-wasm.sh` builds bundler artifacts in `pkg/` (including a copied `package.json` for the consumable npm artifact) plus Node artifacts in `pkg-node/`; `scripts/smoke-wasm.mjs` validates the WASM runtime. Generated artifacts are ignored.

## packages/simulation (TypeScript engine used by the current landing app)

| Module                 | Exports                                                                                                                                                                                                                                                                                                                                                                                            | Purpose                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `types.ts`             | `AmericanTeam`, `LeagueMatch`, `LeagueRound`, `LeagueTournament`, `LeagueStandingRow`, `DecisionType`, `DivisionId`, `KnockoutStatus`, `DivisionLeague`, `DivisionPositionQualifier`, `LeagueKnockoutStage`, `LeagueKnockoutMatch`, `DivisionalTournament`, `CupRound`, `CupMatch`, `CupTournament`                                                                                                | Domain model                                                      |
| `random.ts`            | `hashString`, `createRng`, `pick`                                                                                                                                                                                                                                                                                                                                                                  | FNV-1a hashing + seeded PRNG                                      |
| `match.ts`             | `DEFAULT_MATCH_VARIANCE`, `TeamRatings`, `ratingsFor`, `MatchScore`, `simulateMatch`                                                                                                                                                                                                                                                                                                               | Rating-derived xG, Poisson goals, ET + penalties in decisive mode |
| `league.ts`            | `roundRobinSchedule`, `createLeague`, `simulateLeagueMatch`, `simulateLeagueRound`, `simulateWholeLeague`, `leagueStandings`, `leagueChampion`, `leagueInfo`                                                                                                                                                                                                                                       | Generic round-robin engine                                        |
| `cup.ts`               | `AMERICAN_CUP_*` constants, `AMERICAN_CUP_ROUND_SEQUENCE`, `AMERICAN_CUP_ROUND_LABELS`, `createAmericanCup`, `simulateAmericanCupMatch`, `simulateAmericanCupRound`, `simulateWholeAmericanCup`, `americanCupInfo`                                                                                                                                                                                 | 51-team qualifying + knockout cup                                 |
| `divisions.ts`         | `DIVISION_IDS`, `DIVISION_SIZES`, `AMERICAN_LEAGUE_*` constants, `LEAGUE_KNOCKOUT_STAGE_LABELS`, `createAmericanDivisionalLeague`, `simulateDivisionalLeagueMatch`, `simulateDivisionalLeagueRound`, `simulateWholeDivisionalLeague`, `simulateDivisionalKnockoutMatch`, `simulateEntireDivisionalKnockout`, `simulateWholeAmericanDivisionalLeague`, `divisionalLeagueInfo`, `divisionalMovement` | Four-division league + knockout                                   |
| `american-rankings.ts` | `RANKING_SOURCE`, `RANKING_SNAPSHOT_DATE`, `AMERICAN_TEAM_COUNT`, `AMERICAN_TEAMS`                                                                                                                                                                                                                                                                                                                 | Generated 51-team snapshot                                        |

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
| `sync_american.py` | `csv/american_teams.csv`, `json/american_teams.json`, `packages/simulation/src/american-rankings.ts`, `crates/american-champion-core/data/american_teams.json` — 45 parsed FIFA rows + 6 hard-coded ESTIMATED rows |
