# 06 — API Specification

The public runtime API is the generated `@open.football.championship/simulation-wasm` package. There is no network API.

## American typed-object API

Representative exports:

- metadata: `wasmVersion`, `getAmericanTeams`, `getAmericanTeamCount`, `getRankingSource`, `getRankingSnapshotDate`
- primitives: `hashString`, `createRng`, `pick`, `ratingsFor`, `roundRobinSchedule`, `simulateMatch`
- generic league: `createLeague`, `simulateLeagueMatch`, `simulateLeagueRound`, `simulateWholeLeague`, `leagueStandings`, `leagueInfo`, `leagueChampion`
- cup: `createAmericanCup`, `simulateAmericanCupMatch`, `simulateAmericanCupRound`, `simulateWholeAmericanCup`, `simulateWholeAmericanCupFromSeed`, `americanCupInfo`
- four divisions: `createAmericanDivisionalLeague`, league/knockout mutators, whole-tournament helpers, info, movement
- three divisions: `createAmericanThreeDivisionLeague`, league/knockout mutators, whole-tournament helpers, info, movement

These functions accept and return plain JavaScript objects serialized with serde-compatible camelCase fields. Invalid inputs return rejected/error values rather than panicking.

## Asian JSON API

Representative snake_case exports include:

- embedded data: `ranking_metadata_json`, `asean_teams_json`, `asian_teams_json`, `east_asia_teams_json`, `conference_teams_json`
- league: `new_league`, `simulate_match_json`, `simulate_round_json`, `simulate_whole_league_json`, `league_standings_json`, `league_info_json`
- cups: creation, per-match/per-round/whole simulation, bracket/info helpers
- league phase, top-eight, East Asia, conference, divisional, and four-conference cup creation/mutation/info helpers

The TypeScript adapter in `src/lib/asian-simulation` is the supported consumer-facing interface; UI code should not call raw WASM functions directly.

## Errors and determinism

- Invalid JSON, invalid enum strings, missing ids, and malformed tournament states return structured errors at the WASM boundary.
- No API reads wall-clock time or ambient randomness.
- A seed change may change results; identical inputs must produce identical serialized output.
