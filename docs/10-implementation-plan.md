# 10 — Implementation Plan

## Done

- [x] Workspace scaffold (pnpm + turbo, CI, husky, renovate)
- [x] Engine: RNG, match model (xG/ET/pens), league, cup, divisions
- [x] 51-team ranking snapshot pipeline (45 FIFA + 6 ESTIMATED)
- [x] Branding assets pipeline (`assets/` → `public/`)
- [x] Landing: home page, `/simulation` hub, shared components
- [x] Docs series

## In progress / next

- [x] Simulator apps: `/simulation/league/division-3`,
  `/simulation/league/division-4`, `/simulation/cup`
- [x] localStorage persistence + JSON import/export wiring
- [x] Playwright e2e per simulator route
- [ ] GitHub repo creation + first push; Pages deploy verification
- [ ] `hieudoanm.github.io` projects.csv entry + screenshots

## Possible extensions

- Additional formats (plain round robin, other cup variants)
- Dark theme, team-detail pages, statistics dashboard
