# 05 — Data Model

All types live in `packages/simulation/src/types.ts` and are JSON-serializable.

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
  `secondTeamId | null`, `firstGoals`/`secondGoals` (`null` until played),
  optional `expectedGoalsFirst/Second`.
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
- `LeagueKnockoutStage` = `'PROMOTION_PLAYOFF' | 'CHAMPIONSHIP_PLAYOFF'
| 'SEMI_FINALS' | 'FINAL'`.
- `LeagueKnockoutMatch` — `id`, `stage`, optional `divisionId`,
  `matchNumber`, `label`, `status`, team slots (`firstTeamId`/
  `secondTeamId`), source labels (`firstSource`/`secondSource`,
  `firstQualifier`/`secondQualifier`), `winnerTarget`
  (`{ matchId, slot }`), scores incl. ET/pens, xG, `winnerTeamId`,
  `decidedBy`.
- `DivisionalTournament` — `format: 'FOUR_DIVISION_LEAGUE'`, identity
  fields, `rankingSnapshotDate`, `teams`, `divisions[]`, `matches[]`
  (knockout skeleton), `status`, `championTeamId`.

Knockout skeleton (14 matches): B/C/D each get promotion playoff
semi-finals (3v6, 4v5) + promotion final; Division A gets championship
playoff semi-finals (3v6, 4v5); Division A top two auto-advance to two
semi-finals; one final.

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

## Browser persistence (planned)

Landing simulator apps persist whole tournament JSON in localStorage,
one key per format (e.g. `american-four-division-league-v1`,
`american-cup-v1`), with JSON export/import as the portable format.
