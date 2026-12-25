# 07 — UI/UX Design

## Route hierarchy

- `/` — marketing landing page with three collection cards.
- `/simulation` — umbrella hub with FIFA, American, and Asian collection cards.
- `/simulation/fifa` — FIFA mode picker.
- `/simulation/fifa/seed` — interactive seeded tournament with dashboard, preliminary, bracket, teams, matches, and statistics tabs.
- `/simulation/fifa/monte-carlo` — Monte Carlo configuration and aggregate results.
- `/simulation/fifa/divisions` — federation league pyramid.
- `/simulation/american` — American format picker.
- `/simulation/american/league` — divisional league picker.
- `/simulation/asian` — Asian format picker grouped by ASEAN league, ASEAN cup, East Asia, and conference formats.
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
