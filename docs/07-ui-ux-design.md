# 07 — UI/UX Design

## Route hierarchy

- `/` — marketing landing page with six collection cards.
- `/simulation` — umbrella hub with FIFA, American, CAF, OFC, Asian, and European collection cards.
- `/simulation/fifa` — FIFA mode picker.
- `/simulation/fifa/seed` — interactive seeded tournament with dashboard, preliminary, bracket, teams, matches, and statistics tabs.
- `/simulation/fifa/monte-carlo` — Monte Carlo configuration and aggregate results.
- `/simulation/fifa/divisions` — federation league pyramid.
- `/simulation/american` — American format picker.
- `/simulation/american/league` — divisional league picker.
- `/simulation/african` — CAF cup and three-division league picker.
- `/simulation/oceania` — OFC cup and single-division league picker.
- `/simulation/asian` — Asian format picker grouped by ASEAN league, ASEAN cup, East Asia, and conference formats.
- `/simulation/europe` — Europe picker for club and international collections.
- `/simulation/europe/clubs` — club picker grouped by Swiss, league, and cup formats.
- `/simulation/europe/clubs/swiss/{full,knockout}` — Swiss simulators.
- `/simulation/europe/clubs/league/{single,double}` — compact league simulators.
- `/simulation/europe/clubs/cup/{single,double}` — 128-club cup simulators.
- `/simulation/europe/international` — UEFA international picker.
- `/simulation/europe/international/cup` — 55-association UEFA cup simulator.
- `/simulation/europe/international/league` — 20/20/15 three-division UEFA league simulator.
- `/blog` — static blog index and article pages.

## Visual system

- monochrome DaisyUI theme
- red reserved for errors/destructive states
- flat cards, compact controls, responsive grids
- zone colors communicate qualification/promotion/relegation in standings
- bracket connectors and round/quarter navigation support large FIFA brackets

## Interaction model

- Controls are grouped near the top of each simulator.
- Stepwise controls act on the current round; whole-competition controls remain visually distinct.
- Seed reset is explicit and does not silently overwrite progress.
- Persistence is automatic where supported, but users can reset/export/import state.
- Large tournaments use filters, tabs, pagination, and detail panels rather than rendering every control at once.

## Accessibility

- semantic headings and buttons
- labels/placeholders for search and seed controls
- keyboard-accessible links/buttons/selects
- no color-only communication where text badges or labels are practical
