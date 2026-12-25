# 06 — API Specification

The public runtime API is the generated `@open.football.championship/simulation-wasm` package. There is no network API.

## American typed-object API

Exports are unprefixed and collection-specific names begin with `American`:

- metadata: `wasmVersion`, `getAmericanTeams`, `getAmericanTeamCount`, `getRankingSource`, `getRankingSnapshotDate`
- utilities: `hashString`, `createRngState`, `nextRandom`, ratings/schedule helpers
- cup: `createAmericanCup`, `simulateAmericanCupMatch`, `simulateAmericanCupRound`, `simulateWholeAmericanCup`, `simulateWholeAmericanCupFromSeed`, `americanCupInfo`
- four divisions: `createAmericanDivisionalLeague`, league/knockout mutators, whole-tournament helpers, info, movement
- three divisions: `createAmericanThreeDivisionLeague`, league/knockout mutators, whole-tournament helpers, info, movement

## CAF/OFC/UEFA typed-object APIs

These APIs follow the American typed-object pattern in `src/lib.rs`:

- CAF names use `African`: `getAfricanTeams`, cup constants/create/simulate/info helpers, division constants/create/simulate/info/movement helpers, and `advanceAfricanDivisionalSeason`.
- UEFA names use `Uefa`: `getUefaTeams`, cup constants/create/simulate/info helpers, division constants/create/simulate/info/movement helpers, and `advanceUefaDivisionalSeason`.
- OFC names use `Oceania`: `getOceaniaTeams`, cup constants/create/simulate/info helpers, and league constants/create/simulate/info/standings helpers.

The TypeScript adapter in `src/lib/simulation` is the supported consumer-facing interface; UI code should not call raw WASM functions directly.

## Asian JSON API

Exports use snake-case JSON-in/JSON-out names, including:

- embedded data: `ranking_metadata_json`, `asean_teams_json`, `asian_teams_json`, `east_asia_teams_json`, `conference_teams_json`
- league creation/simulation/info helpers
- cups: creation, per-match/per-round/whole simulation, bracket/info helpers
- conference championship and divisional variants

The TypeScript adapter in `src/lib/asian-simulation` is the supported consumer-facing interface; UI code should not call raw WASM functions directly.

## Europe JSON API

The Europe API uses JSON-in/JSON-out helpers exposed from `src/europe_api.rs`, including:

- embedded club parsing and Swiss lifecycle/statistics helpers (`europe_*` core functions)
- cup creation, match/round simulation, manual result recording, and info helpers
- league creation, round simulation, manual result recording, standings, and info helpers
- Swiss top-eight knockout construction, round simulation, manual leg recording, and info helpers
- double-elimination creation, round stepping, whole-bracket simulation, team status, and info helpers

The TypeScript adapter in `src/lib/europe-simulation` is the supported consumer-facing interface.

## FIFA typed-object API

Exports are prefixed with `fifa` to avoid collisions in the unified module:

- metadata/constants: `fifaWasmVersion`, `fifaGetAssociations`, `fifaGetRankingSource`, `fifaGetRankingSnapshotDate`, `fifaGetConstants`
- deterministic helpers: `fifaHashString`, `fifaMatchId`, `fifaSeededPositions`, `fifaRatingsFor`
- tournament setup: `fifaAllocatePreliminary`, `fifaDefaultConfiguration`, `fifaCreateTournament`
- simulation: `fifaSimulateFootballMatch`, `fifaSimulateMatch`, `fifaSimulateRound`, `fifaSimulateWholeTournament`, `fifaSimulateTournamentInPlace`
- state operations: `fifaResetRound`, `fifaResetTournament`, `fifaPostponeMatch`, `fifaResumePostponedMatch`, `fifaValidateTournament`
- analysis/export: `fifaComputeStatistics`, `fifaExportTournamentJson`, `fifaExportMatchesCsv`
- bracket geometry: `fifaLeafRangeFor`, `fifaPositionedMatches`, `fifaMatchesInWindow`, `fifaQuarterRange`, `fifaSeedToLeafIndex`, `fifaNextMatchIdFor`
- federation divisions: `fifaCreateDivisionalLeague`, info/constants/standings helpers, match/round/division/whole-season simulators, movement, season advancement, validation

The TypeScript adapter in `src/lib/fifa-simulation` is the supported consumer-facing interface.

## Errors

- Invalid JSON, invalid enum strings, missing ids, and malformed tournament states return structured errors at the WASM boundary.
- Adapters surface those errors as thrown JavaScript exceptions.
- UI controls catch expected simulation errors and display concise messages; they do not mutate engine state outside WASM helpers.
