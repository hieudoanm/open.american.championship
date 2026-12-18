# 06 — API Specification

Engine surface (`@open.american.championship/simulation`), all pure and
framework-free.

## random.ts

- `hashString(value: string): number` — FNV-1a 32-bit hash.
- `createRng(seed: string): () => number` — deterministic PRNG in
  [0, 1); state seeded by `hashString` (fallback constant when 0).
- `pick<T>(rng, items): T` — uniform pick.

## match.ts

- `DEFAULT_MATCH_VARIANCE = 0.35`.
- `ratingsFor(team): TeamRatings` — `{ overall, attack, defense,
goalkeeper }` derived from FIFA rank (45%) + total points (55%),
  clamped 48–99; per-team variance hashed from `team.id`.
- `simulateMatch(first, second, matchId, tournamentSeed, variance?,
decisive?) → MatchScore` — `{ firstGoals, secondGoals,
extraTime*Goals?, penalty*Goals?, expectedGoalsFirst,
expectedGoalsSecond, winnerSide?, decidedBy }`.
  - xG: `1.34 × exp((attack − oppDefence)/25)` clamped 0.1–5, jittered
    by seeded log-uniform factor (`variance × 0.9`), Poisson (cap 12).
  - `decisive: true` → extra time at 0.34× lambda when level, then
    goalkeeper-rated penalties (best of 5, sudden death).

## league.ts

- `roundRobinSchedule(teamIds) → { pairings, byeTeamId }[]` — circle
  method; odd counts yield one bye per round.
- `createLeague(teams, seed, name?) → LeagueTournament` — teams sorted
  by `fifaRank`; match ids `r{n}-m{m}`.
- `simulateLeagueMatch(t, matchId, variance?) → LeagueTournament` —
  no-op on played/bye matches.
- `simulateLeagueRound(t, roundNumber, variance?)`.
- `simulateWholeLeague(t, variance?)`.
- `leagueStandings(t) → LeagueStandingRow[]` — 3-1-0, GD, GF, wins,
  seed order.
- `leagueChampion(t) → AmericanTeam | null` — null until complete.
- `leagueInfo(t)` — counts `{ format, teamCount, roundCount,
matchCount, playedCount }`.

## cup.ts

- Constants: `AMERICAN_CUP_TEAM_COUNT = 51`,
  `AMERICAN_CUP_AUTO_SEEDS = 13`, `AMERICAN_CUP_QUALIFYING_TEAMS = 38`,
  `AMERICAN_CUP_QUALIFYING_MATCHES = 19`,
  `AMERICAN_CUP_TOTAL_MATCHES = 50`,
  `AMERICAN_CUP_ROUND_SEQUENCE`, `AMERICAN_CUP_ROUND_LABELS`.
- `createAmericanCup(seed?, teams?) → CupTournament` — throws unless
  exactly 51 teams.
- `simulateAmericanCupMatch(cup, matchId, variance?)` — decisive
  scoring, sets `winnerTeamId`, runs `propagateCup`.
- `simulateAmericanCupRound(cup, round, variance?)`.
- `simulateWholeAmericanCup(cup, variance?)`.
- `americanCupInfo(cup)` — `{ matchesPlayed, matchesTotal,
currentRound, currentRoundLabel, complete, championTeamId, goals }`.

## divisions.ts

- Constants: `DIVISION_IDS`, `DIVISION_SIZES`,
  `AMERICAN_LEAGUE_MATCH_COUNT = 300`,
  `AMERICAN_LEAGUE_KNOCKOUT_MATCH_COUNT = 14`,
  `LEAGUE_KNOCKOUT_STAGE_LABELS`.
- `createAmericanDivisionalLeague(seed?, teams?) →
DivisionalTournament` — throws unless 51 teams.
- `simulateDivisionalLeagueMatch(t, divisionId, matchId, variance?)`.
- `simulateDivisionalLeagueRound(t, roundNumber, variance?)` — same
  round number across all divisions that have it.
- `simulateWholeDivisionalLeague(t, variance?)`.
- `simulateDivisionalKnockoutMatch(t, matchId, variance?)` — decisive.
- `simulateEntireDivisionalKnockout(t, variance?)` — resolves every
  ready knockout match (≤20 iterations).
- `simulateWholeAmericanDivisionalLeague(t, variance?)` — league +
  full knockout.
- `divisionalLeagueInfo(t)` — league/knockout played+total, complete,
  champion.
- `divisionalMovement(t, divisionId)` — `{ automaticPromotionTeamIds,
playoffTeamIds, relegatedTeamIds, championshipAutoTeamIds }`.

## american-rankings.ts (generated)

`RANKING_SOURCE`, `RANKING_SNAPSHOT_DATE`, `AMERICAN_TEAM_COUNT = 51`,
`AMERICAN_TEAMS`.
