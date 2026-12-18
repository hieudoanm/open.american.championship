# 07 — UI/UX Design

Next.js 16 static export, monochrome `american-light` DaisyUI theme,
red reserved for errors, fully-rounded buttons — same design system as
the sibling sites.

## Routes

| Route                | Status | Contents                                                   |
| -------------------- | ------ | ---------------------------------------------------------- |
| `/`                  | live   | Hero (top-8 ranking card), feature cards, format links     |
| `/simulation`        | live   | Format-picker hub: division-3, division-4 and cup          |
| `/simulation/league` | live   | League-format picker                                       |
| `/simulation/league/division-3` | live | Three-division league app                    |
| `/simulation/league/division-4` | live | Four-division league app                     |
| `/simulation/cup`    | live   | American cup app                                           |

## Shared simulator components (`src/components/simulation/`)

- `SimulationHeader` — back link, format title/description, seed and
  variance controls, New-tournament button with `?` tooltip
  ("Use Random seed…"), JSON export/import.
- `TeamLabel` — flag emoji + country code + name (+ `title` tooltip).
- `LeaguePanel` — standings table with rank tints (green =
  auto-advance/promotion, yellow = promotion playoff zone, purple =
  relegation playoff zone, red = relegation),
  fixture cards with centered scores.
- `KnockoutMatchCard` — shared knockout card: label + status badge
  (Simulate / Pens / Extra time / Regulation / Waiting / If needed),
  teams with centered score block (main + ET + pens sub-scores), xG
  line, bold winner.

## League apps

Three-division division tabs switch between A–C in both the divisions and
playoffs/knockout views. In Division A the top six are green and positions
7–10 yellow for the championship playoffs; in Divisions B/C the top two
are green and positions 3–6 yellow. In every division the bottom two are
red and the next four purple. Each knockout tab shows only that division's
championship/promotion and relegation sections, with ties and finals on
separate divider rows.

Four-division division tabs switch between A–D in both the divisions and
playoffs/knockout views; the selected division renders standings, round
fixtures and teams via `LeaguePanel`, with movement summary lines for
promotion, relegation and championship qualification. Each knockout tab
shows only that division's championship/promotion and relegation sections.
Within those cards, every round has its own divider row: playoffs,
promotion/championship/relegation finals, semi-finals and final.

## Cup app

A qualifying-round section is followed by one titled section per knockout
round (R32, R16, QF, SF) via `KnockoutMatchCard`, then a separated final
section. The teams tab lists all 51 seeds with qualifying/R32 entry labels;
stats cards, variance/seed controls, JSON export/import and localStorage
persistence are implemented.

## Conventions

- Standings tints: green = auto-advance/promote, yellow = promotion playoff
  zone, purple = relegation playoff zone, red = relegated.
- Summary lines show flag + code with full name in `title` attribute.
- Knockout rounds each render on their own row.
