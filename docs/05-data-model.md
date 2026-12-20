# 05 — Data Model

TypeScript types live in `packages/landing/src/lib/simulation/types.ts`; mirrored Serde types live in `crates/american-champion-core/src/`. Both representations are JSON-serializable and use the same field names, enum strings, nullability, and optional-field conventions.

## Teams

```ts
interface AmericanTeam {
  id: string; // 'fifa-43922' or 'concacaf-mtq'
  fifaTeamId: string;
  name: string;
  countryCode: string; // FIFA/CONCACAF 3-letter, e.g. 'MEX'
  confederation: 'CONCACAF' | 'CONMEBOL';
  fifaRank: number; // may be fractional for ESTIMATED teams
  previousRank: number;
  totalPoints: number;
  ratedMatches: number; // 0 for ESTIMATED teams
  flagUrl: string; // '' for ESTIMATED teams
  rankingType: 'FIFA' | 'ESTIMATED';
}
```

## League (generic round robin)

- `LeagueMatch` — `id` (`r{n}-m{m}`), `round`, `firstTeamId`,
  `secondTeamId`, `firstGoals`/`secondGoals` (`null` until played),
  optional `expectedGoalsFirst/Second`. Byes are represented on the round,
  not as matches.
- `LeagueRound` — `number`, `matches[]`, `byeTeamId | null`.
- `LeagueTournament` — `format: 'ROUND_ROBIN_LEAGUE'`, `id`, `name`,
  `seed`, `teams` (rank-ordered), `rounds[]`, `championTeamId`.
- `LeagueStandingRow` — rank, team identity fields (incl.
  `countryCode`, `confederation`, `fifaRank`, `rankingType`), W-D-L,
  GF/GA/GD, points.

## Divisional league

- `DivisionId` = `'A' | 'B' | 'C' | 'D'`; `DIVISION_SIZES` =
  `{ A: 13, B: 13, C: 13, D: 12 }`.
- `DivisionLeague` — `{ id, label, league: LeagueTournament }`.
- `DivisionPositionQualifier` — `{ divisionId, position }`.
- `LeagueKnockoutStage` = `'PROMOTION_PLAYOFF' | 'RELEGATION_PLAYOFF'
| 'CHAMPIONSHIP_PLAYOFF' | 'QUARTER_FINALS' | 'SEMI_FINALS' | 'FINAL'`.
- `LeagueKnockoutMatch` — `id`, `stage`, optional `divisionId`,
  `matchNumber`, `label`, `status`, team slots (`firstTeamId`/
  `secondTeamId`), source labels (`firstSource`/`secondSource`,
  `firstQualifier`/`secondQualifier`), `winnerTarget` and optional
  `loserTarget` (`{ matchId, slot }`), scores incl. ET/pens, xG, `winnerTeamId`,
  `decidedBy`.
- `DivisionalTournament` — `format: 'FOUR_DIVISION_LEAGUE'`, identity
  fields, `rankingSnapshotDate`, `teams`, `divisions[]`, `matches[]`
  (knockout skeleton), `status`, `championTeamId`.

Knockout skeleton (26 matches): B/C/D each get promotion playoff
semi-finals (3v6, 4v5) + promotion final; every division gets two
relegation playoffs among the four teams immediately above the bottom two,
with losers feeding a relegation final whose loser is the third demoted
team; Division A gets championship playoff semi-finals (3v6, 4v5); Division
A top two auto-advance to two semi-finals; one final.

Three-division knockout skeleton (24 matches): B/C each get promotion
playoffs (3v6, 4v5) + a promotion final whose winner takes the third
promotion place; A/B/C each get two relegation playoffs among the four
teams immediately above the bottom two, with losers feeding a relegation
final whose loser is the third demoted team; Division A positions 7–10
contest two championship playoffs whose winners are re-seeded by league
position into the last two quarter-final slots alongside positions 1–6,
then semi-finals and a final.

## Cup

- `CupRound` = `'QUALIFYING' | 'ROUND_OF_32' | 'ROUND_OF_16' |
'QUARTER_FINALS' | 'SEMI_FINALS' | 'FINAL'`.
- `CupMatch` — `id`, `round`, `matchNumber`, `label`, `status`, team
  slots, source labels, scores incl. ET/pens, xG, `winnerTeamId`,
  `decidedBy`.
- `CupTournament` — `format: 'AMERICAN_CUP'`, identity fields,
  `rankingSnapshotDate`, `teams`, `matches[]` (50), `rounds` (map of
  round → match ids), `status`, `currentRound`, `championTeamId`.

Bracket: seeds 1–13 auto to R32; qualifying winners (19 ties, seeds
14–32 v 51–33) fill remaining R32 slots via `R32_SEED_ORDER`.

## Decision types

`DecisionType` = `'REGULATION' | 'EXTRA_TIME' | 'PENALTIES'` — recorded
on every completed knockout match.

## Browser persistence

Landing simulator apps persist whole tournament JSON in localStorage,
one key per format (`american-three-division-league-v3`,
`american-four-division-league-v2` and `american-championship-cup-v1`), with JSON export/import as the
portable format.
