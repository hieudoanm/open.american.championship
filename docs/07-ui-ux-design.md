# 07 — UI/UX Design

Next.js 16 static export, monochrome `american-light` DaisyUI theme,
red reserved for errors, fully-rounded buttons — same design system as
the sibling sites.

## Routes

| Route                          | Status  | Contents                                                   |
| ------------------------------ | ------- | ---------------------------------------------------------- |
| `/`                            | live    | Hero (top-8 ranking card), feature cards, format accordion |
| `/simulation`                  | live    | Format-picker hub: League / Cup groups                     |
| `/simulation/league/divisions` | planned | Four-division league app                                   |
| `/simulation/cup`              | planned | American cup app                                           |

## Shared simulator components (`src/components/simulation/`)

- `SimulationHeader` — back link, format title/description, seed and
  variance controls, New-tournament button with `?` tooltip
  ("Use Random seed…"), JSON export/import.
- `TeamLabel` — flag emoji + country code + name (+ `title` tooltip).
- `LeaguePanel` — standings table with rank tints (green =
  auto-advance/promotion, yellow = playoff zone, red = relegation),
  fixture cards with centered scores.
- `KnockoutMatchCard` — shared knockout card: label + status badge
  (Simulate / Pens / Extra time / Regulation / Waiting / If needed),
  teams with centered score block (main + ET + pens sub-scores), xG
  line, bold winner.

## League app (planned)

Division tabs or stacked sections for A–D; per-division standings +
round fixtures via `LeaguePanel`; knockout section grouped by stage
(promotion playoffs / championship playoffs / semi-finals / final);
movement summary lines per division.

## Cup app (planned)

Qualifying row, then one row per knockout round (R32, R16, QF, SF) via
`KnockoutMatchCard`, separate final card; teams tab listing all 51
seeds with qualifying/R32 entry labels; stats cards; variance/seed
controls; JSON export/import; localStorage persistence.

## Conventions

- Standings tints: green = auto-advance/promote, yellow = playoff
  zone, red = relegated.
- Summary lines show flag + code with full name in `title` attribute.
- Knockout rounds each render on their own row.
