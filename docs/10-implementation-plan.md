# 10 — Implementation Plan

## Done

- [x] Workspace scaffold (pnpm + turbo, CI, husky, renovate)
- [x] Engine: RNG, match model (xG/ET/pens), league, cup, divisions
- [x] Rust engine rewrite (`american-champion-core`) plus WASM bindings (`american-champion-wasm`)
- [x] 51-team ranking snapshot pipeline (45 FIFA + 6 ESTIMATED)
- [x] Branding assets pipeline (`assets/` → `public/`)
- [x] Landing: home page, `/simulation` hub, shared components
- [x] Simulator apps: `/simulation/league/division-3`, `/simulation/league/division-4`, `/simulation/cup`
- [x] localStorage persistence + JSON import/export wiring
- [x] Playwright e2e per simulator route
- [x] GitHub repo creation + first push
- [x] Docs series

## Remaining

- [ ] Pages deploy verification
- [ ] `hieudoanm.github.io` projects.csv entry + screenshots

## Possible extensions

- Switch the landing runtime from the TypeScript package to the WASM engine
- Additional formats (plain round robin, other cup variants)
- Dark theme, team-detail pages, statistics dashboard
