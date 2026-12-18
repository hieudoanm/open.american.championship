# 09 — Testing Strategy

## Engine (vitest, `packages/simulation/tests/engine.test.ts`)

Coverage areas:

- **RNG**: `hashString` stability; `createRng` determinism per seed.
- **Match**: `simulateMatch` deterministic per `(seed, matchId)`; score
  fields populated; decisive mode produces ET/pens fields when level.
- **League**: schedule shape (pairings per round, bye for odd counts);
  full simulation deterministic; standings invariants (played counts,
  points consistency); `leagueChampion` null until complete.
- **Cup**: 51-team creation invariants (19 qualifying ties, 16 R32,
  50 total); qualifying winners propagate into R32 slots; full run
  reaches a champion; round sequence order.
- **Divisional**: division sizes `[13,13,13,12]`; 300 league + 14
  knockout matches; promotion/relegation movement per division;
  full run to champion.
- **Data**: `AMERICAN_TEAM_COUNT = 51`, rank ordering, ESTIMATED
  marking.

## Landing

- `vitest run --passWithNoTests` per package (component tests as they
  land).
- Playwright `e2e/smoke.spec.ts` — currently asserts the landing hero;
  extend per simulator route (format completion, standings, champion).

## Data

- `uv run python sync_american.py` must produce exactly 51 rows
  (45 FIFA + 6 ESTIMATED); CSV row count check per `packages/data`
  AGENTS.md.
