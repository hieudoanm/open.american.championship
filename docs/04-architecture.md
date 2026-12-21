# 04 — Architecture

pnpm + Turborepo monorepo; same shape as `open.asian.championship`.

```
open.american.championship/
├── crates/
│   ├── american-champion-core/   pure Rust behavioral port of the engine
│   │   ├── src/{types,random,match_engine,league,cup,divisions,divisions3,rankings}.rs
│   │   ├── data/american_teams.json # GENERATED — embedded Rust snapshot
│   │   └── tests/engine.rs          # deterministic parity/invariant tests
│   ├── american-champion-wasm/   wasm-bindgen JavaScript API
│   │   ├── src/lib.rs
│   │   └── scripts/{build-wasm.sh,smoke-wasm.mjs}
├── packages/
│   ├── landing/             @open.american.championship/landing
│   │   ├── src/app/               # /, /simulation (+ simulator routes)
│   │   ├── src/components/simulation/  # shared simulator components
│   │   ├── src/lib/simulation/    # typed WASM adapter (types/data/wasm/index)
│   │   ├── src/lib/                # seo.ts, flags.ts
│   │   ├── src/data/               # mirrored american_teams.json
│   │   ├── scripts/{sync-data.mjs,sync-wasm.mjs}
│   │   └── e2e/smoke.spec.ts
│   └── data/                open-american-championship-data (uv)
│       ├── sync_american.py        # FIFA snapshot → csv/json/Rust JSON
│       ├── csv/american_teams.csv
│       ├── json/american_teams.json
│       └── .python-version         # 3.15.3
├── assets/                  # canonical branding + render/sync scripts
├── docs/                    # this series
└── .github/workflows/ci-rust.yaml
```

## Data flow

```
open.fifa.world.cup rankings.ts
        │  packages/data/sync_american.py (uv)
        ▼
packages/data/{csv,json}/american_teams.*
crates/american-champion-core/data/american_teams.json (generated, Rust data)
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

- Engines: pure functions, immutable value updates, deterministic per
  `${seed}:${matchId}`. The landing talks to `american-champion-core`
  exclusively through the WASM adapter.
- Landing: `output: 'export'`, production basePath
  `/open.american.championship`, monochrome `american-light` DaisyUI
  theme, localStorage persistence keys per format.
