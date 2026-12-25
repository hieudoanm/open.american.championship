# 05 — Data Model

## Ranking rows

Canonical ranking rows are normalized from the public FIFA API shape and carry provenance:

- `fifaTeamId`
- `name`
- `countryCode`
- `confederation`
- `fifaRank`
- `previousRank`
- `totalPoints`
- `ratedMatches`
- `rankingType` (`OFFICIAL` or `ESTIMATED` where a regional dataset needs a non-FIFA/unranked member)

Estimated non-FIFA or unranked entries use explicit deterministic sentinel values and are never presented as official FIFA-ranked rows.

## FIFA associations

The FIFA collection uses the 211-row `fifa_teams.json` snapshot directly. Associations include ranking, previous ranking, points, rated matches, confederation, and display metadata. Tournament entries preserve both `originalFifaRank` and `mainBracketSeed`; seed position never replaces ranking provenance.

## Shared championship teams

American and Asian collection team models embed ranking metadata plus deterministic ids. Ratings derive from rank/points and feed the shared championship `match_engine` functions for expected goals, Poisson goals, extra time, and penalties.

## Matches

Matches include participant ids/placeholders, goals, expected goals, status, round/group metadata, and knockout resolution details. Optional fields are omitted consistently in serialized JSON. FIFA matches additionally expose host/venue orientation, ranking gap, upset metadata, and postponement state.

## Leagues

A league contains teams, rounds, pairings, byes, standings inputs, seed, variance, and completion metadata. Odd team counts produce one bye per round. FIFA federation divisions use double round robins; American/Asian league formats use their documented single or double round-robin rules.

## FIFA tournament state

A FIFA tournament contains configuration, entries, preliminary allocation, fixtures, bracket topology, current round, snapshots, postponements, validation metadata, statistics inputs, and champion state. The bracket graph stores parent/entry relationships rather than deriving topology in the UI.

## American collections

American state covers:

- round-robin divisional leagues
- three- and four-division tournament shells
- promotion/relegation/championship playoffs
- movement outcomes
- seeded cup brackets

## Asian collections

Asian modules expose serde-serializable state for:

- ASEAN league formats and cups
- East Asia league/tier/cup formats
- AFC conference league and divisional formats
- four-conference league and cup formats
