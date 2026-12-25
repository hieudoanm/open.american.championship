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

American, CAF, OFC, Asian, and UEFA national-team models embed ranking metadata plus deterministic ids. European clubs instead carry association, Opta coefficient/attack/defence or rating, seed, league, and club-rank metadata derived from the Opta power-ranking CSVs. Europe uses its own deterministic `matchsim`/`format` goal and knockout-resolution functions because venue orientation, coefficients, and club ratings differ from the national-team championship engines.

## Matches

Matches include participant ids/placeholders, goals, expected goals, status, round/group metadata, and knockout resolution details. Optional fields are omitted consistently in serialized JSON. FIFA matches additionally expose host/venue orientation, ranking gap, upset metadata, and postponement state.

## Leagues

A league contains teams, rounds, pairings, byes, standings inputs, seed, variance, and completion metadata. Odd team counts produce one bye per round. FIFA federation divisions use double round robins; American/CAF/OFC/Asian/UEFA league formats use their documented single or double round-robin rules.

## FIFA tournament state

A FIFA tournament contains configuration, entries, preliminary allocation, fixtures, bracket topology, current round, snapshots, postponements, validation metadata, statistics inputs, and champion state. The bracket graph stores parent/entry relationships rather than deriving topology in the UI.

## American collections

American state covers:

- round-robin divisional leagues
- three- and four-division tournament shells
- promotion/relegation/championship playoffs
- movement outcomes
- seeded cup brackets

## CAF, OFC, and UEFA national-team collections

CAF, OFC, and UEFA state covers:

- seeded cup brackets with qualifying rounds feeding fixed knockout slots
- CAF and UEFA multi-division league shells, memberships, movement outcomes, season state, and champions
- OFC single-division round-robin league state and champion
- ranking snapshot provenance and explicit estimated/unranked markers where applicable

## Asian collections

Asian modules expose serde-serializable state for:

- ASEAN league formats and cups
- East Asia league/tier/cup formats
- AFC conference league and divisional formats
- four-conference league and cup formats

## European club competitions

European state covers:

- Swiss tournament clubs, opponents, venue history, floating history, rounds, standings inputs, and deterministic RNG state
- 16-club single/double round-robin league state
- 128-club two-legged single-elimination cup state, including extra time and penalties
- full winners/losers/final double-elimination bracket topology and per-club loss status
- Swiss top-eight knockout ties and legs
