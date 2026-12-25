# 07 — UI/UX Design

## Information architecture

- `/` — umbrella landing page with both collections and format counts.
- `/simulation` — two large collection cards.
- `/simulation/american` — American format picker.
- `/simulation/american/league` — divisional league picker.
- `/simulation/asian` — Asian format picker grouped by ASEAN league, ASEAN cup, East Asia, and conference formats.

## Shared design language

- Monochrome DaisyUI `football-light` theme.
- Fully rounded flat controls.
- Red reserved for destructive/error/degradation signaling.
- Position-zone colors encode outcomes:
  - green: automatic advancement/promotion
  - yellow: advancement/promotion playoff
  - purple: relegation playoff
  - red: automatic relegation/demotion
- Cards use explicit title/header sections; dividers separate playoff rounds rather than unnecessary nested cards.
- xG is shown under each completed match.

## Simulator shell

Each simulator keeps competition controls near progress and status. League-oriented formats expose standings, fixtures, teams, and playoff/knockout views. Multi-division knockout views use division tabs. Progress counters show league and knockout completion separately where applicable.

## Persistence and portability

- Browser saves use reset `football-*` keys; no migration from the former `american-*`, `asean-*`, or `afc-*` keys is required.
- JSON export filenames are football-championship branded.
- Import validates through the same adapter/API boundary before replacing UI state.
