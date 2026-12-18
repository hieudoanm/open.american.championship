# 04 — Architecture

pnpm + Turborepo monorepo; same shape as `open.asian.championship`.

```
open.american.championship/
├── packages/
│   ├── simulation/          @open.american.championship/simulation
│   │   ├── src/
│   │   │   ├── index.ts            # barrel exports
│   │   │   ├── types.ts            # domain model
│   │   │   ├── random.ts           # hashString, createRng, pick
│   │   │   ├── match.ts            # ratingsFor, simulateMatch (xG/ET/pens)
│   │   │   ├── league.ts           # round robin + standings
│   │   │   ├── cup.ts              # 51-team cup
│   │   │   ├── divisions.ts        # four-division league + knockout
│   │   │   └── american-rankings.ts# GENERATED — do not hand-edit
│   │   └── tests/engine.test.ts
│   ├── landing/             @open.american.championship/landing
│   │   ├── src/app/               # /, /simulation (+ simulator routes)
│   │   ├── src/components/simulation/  # shared simulator components
│   │   ├── src/lib/                # seo.ts, flags.ts
│   │   ├── src/data/               # mirrored american_teams.json
│   │   ├── scripts/sync-data.mjs
│   │   └── e2e/smoke.spec.ts
│   └── data/                open-american-championship-data (uv)
│       ├── sync_american.py        # FIFA snapshot → csv/json/TS
│       ├── csv/american_teams.csv
│       ├── json/american_teams.json
│       └── .python-version         # 3.15.3
├── assets/                  # canonical branding + render/sync scripts
├── docs/                    # this series
└── .github/workflows/ci.yaml
```

## Data flow

```
open.fifa.world.cup rankings.ts
        │  packages/data/sync_american.py (uv)
        ▼
packages/data/{csv,json}/american_teams.*
packages/simulation/src/american-rankings.ts   (generated, engine data)
        │  packages/landing/scripts/sync-data.mjs
        ▼
packages/landing/src/data/american_teams.json   (landing mirror)
```

## Key flows

- **League**: `createLeague` → per-round `simulateLeagueRound` →
  `leagueStandings`.
- **Cup**: `createAmericanCup` → `simulateAmericanCupRound(round)` in
  `AMERICAN_CUP_ROUND_SEQUENCE` order → `propagateCup` fills winner
  slots → `americanCupInfo`.
- **Divisional**: `createAmericanDivisionalLeague` → four per-division
  leagues + knockout skeleton → `simulateDivisionalLeagueRound(n)`
  across all divisions → once a division completes,
  `propagateDivisional` resolves position qualifiers →
  `simulateDivisionalKnockoutMatch` / `simulateEntireDivisionalKnockout`
  → champion + `divisionalMovement` per division.

## Conventions

- Engine: pure functions, `structuredClone`-style immutable updates,
  deterministic per `${seed}:${matchId}`.
- Landing: `output: 'export'`, production basePath
  `/open.american.championship`, monochrome `american-light` DaisyUI
  theme, localStorage persistence keys per format.
