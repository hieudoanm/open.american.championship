# 10 — Implementation Plan

## Done

- [x] Workspace scaffold (pnpm + turbo, CI, husky, renovate)
- [x] Engine: RNG, match model (xG/ET/pens), league, cup, divisions
- [x] 51-team ranking snapshot pipeline (45 FIFA + 6 ESTIMATED)
- [x] Branding assets pipeline (`assets/` → `public/`)
- [x] Landing: home page, `/simulation` hub, shared components
- [x] Docs series

## In progress / next

- [ ] Simulator apps: `/simulation/league/divisions`, `/simulation/cup`
- [ ] localStorage persistence + JSON import/export wiring
- [ ] Playwright e2e per simulator route
- [ ] GitHub repo creation + first push; Pages deploy verification
- [ ] `hieudoanm.github.io` projects.csv entry + screenshots

## Possible extensions

- Additional formats (plain round robin, other cup variants)
- Dark theme, team-detail pages, statistics dashboard
