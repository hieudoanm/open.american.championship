# 05 — Data Model

## Team snapshots

All embedded team rows use camelCase JSON fields:

- `id`
- `fifaTeamId`
- `name`
- `countryCode`
- `confederation`
- `fifaRank`
- `previousRank`
- `totalPoints`
- `ratedMatches`
- `flagUrl`

Estimated non-FIFA or unranked entries use explicit deterministic sentinel values and are never presented as official FIFA-ranked rows.

## Shared core concepts

### Team and ratings

Teams derive deterministic attack, midfield, defense, and overall ratings from ranking data. Shared `match_engine` functions convert rating differentials into expected goals, Poisson goals, extra time, and penalties.

### Match state

Matches include participant ids/placeholders, goals, expected goals, status, round/group metadata, and knockout resolution details. Optional fields are omitted consistently in serialized JSON.

### Round-robin league state

A league contains teams, rounds, pairings, byes, standings inputs, seed, variance, and completion metadata. Odd team counts produce one bye per round.

### Knockout state

Knockout ties are single-legged and decisive. Winners propagate deterministically into placeholders in later rounds. Incomplete upstream ties leave downstream participants unresolved.

## American collections

- `LeagueTournament` — generic round-robin league.
- `CupTournament` — qualifying plus round-of-32 single elimination.
- `DivisionalTournament` — four-division league plus playoff/knockout state.
- `ThreeDivisionalTournament` — three-division league plus playoff/knockout state.
- Movement DTOs expose automatic promotion, playoff, automatic relegation, relegation playoff, championship, and final outcomes.

## Asian collections

Asian modules expose serde-serializable state for:

- ASEAN round-robin and tiered leagues
- ASEAN single/double elimination cups
- league-phase cup
- top-eight format
- East Asia league/tier/cup
- conference championships and divisional variants
- four-conference cup

The historical camelCase JSON shapes consumed by the UI are preserved through serde attributes, even though deterministic match behavior is now unified with the shared engine.
