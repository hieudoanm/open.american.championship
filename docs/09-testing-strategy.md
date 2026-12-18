# 09 — Testing Strategy

## Engine (vitest, `packages/simulation/tests/engine.test.ts`)

Coverage areas:

- **RNG**: `hashString` stability; `createRng` determinism per seed.
- **Match**: `simulateMatch` deterministic per `(seed, matchId)`; score
  fields populated; decisive mode produces ET/pens fields when level.
- **League**: schedule shape (pairings per round, bye for odd counts);
  full simulation deterministic; standings invariants (played counts,
  goal-difference consistency, points consistency); `leagueChampion` null
  until complete.
- **Cup**: 51-team creation invariants (19 qualifying ties, 16 R32,
  50 total); qualifying winners propagate into R32 slots; full run
  reaches a champion; round sequence order.
- **Four-division**: division sizes `[13,13,13,12]`; 300 league + 26
  knockout matches; promotion/relegation movement per division, including
  loser-fed relegation finals in every division; full run to champion.
- **Three-division**: division sizes `[16,16,19]`; 411 league + 24
  knockout matches; top-six automatic championship qualifiers, positions 7–10
  championship playoffs and re-seeded quarter-final slots, 2+1 promotion
  outcomes, 2+1 demotion outcomes, loser-fed relegation finals, and a
  deterministic full run to champion.
- **Data**: `AMERICAN_TEAM_COUNT = 51`, rank ordering, ESTIMATED
  marking.

## Landing

- `vitest run --passWithNoTests` per package (component tests as they
  land).
- Playwright `e2e/smoke.spec.ts` — asserts the landing hero, simulation hub,
  division-3, division-4 and cup routes render their core controls and match counters.

## Data

- `uv run python sync_american.py` must produce exactly 51 rows
  (45 FIFA + 6 ESTIMATED); CSV row count check per `packages/data`
  AGENTS.md.
