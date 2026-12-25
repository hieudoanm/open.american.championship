# 02 — Features

## FIFA Open World Cup

- 211 associations frozen at the official FIFA ranking snapshot
- ranks 1–45 receive direct entry
- ranks 46–211 play 83 regional preliminary matches
- worse original FIFA rank hosts preliminary and non-final knockout fixtures
- 45 direct qualifiers plus 83 winners reseeded 1–128
- fixed tennis-style bracket placement; no redraws
- configurable realism, upset frequency, home advantage, form, extra time, and penalties
- match, round, and whole-tournament simulation
- round reset, tournament reset, match postponement/resumption
- dashboard, preliminary, bracket, teams, matches, and statistics tabs
- IndexedDB persistence plus JSON/CSV export
- Monte Carlo aggregation of championship odds, best finishes, confederation titles, seed outcomes, and upset rate
- 11-division federation pyramid with double round robins and balanced three-up/three-down seasonal movement

## American Championship

- three-division league: 16/16/19 teams, championship quarter-final path, promotion playoffs, relegation playoffs
- four-division league: 13/13/13/12 teams, championship semi-final path, promotion playoffs, relegation playoffs
- seeded cup: seeds 1–13 advance to round of 32, seeds 14–51 play qualifying ties
- deterministic extra time and penalty shootouts
- movement summaries and zone-colored standings
- browser persistence and JSON import/export

## CAF Championship

- seeded cup: all 54 CAF associations, seeds 1–10 advance to the round of 32, seeds 11–54 play 22 qualifying ties
- three-division league: 18 teams per division in double round robins
- direct three-up/three-down movement applied when advancing completed seasons
- deterministic extra time and penalty shootouts
- browser persistence and JSON import/export

## OFC Championship

- seeded cup: all 13 OFC associations, seeds 1–3 advance to the quarter-finals, seeds 4–13 play five qualifying ties
- one-division league: 13 teams, 13 rounds, 78 matches, one bye per team
- deterministic extra time and penalty shootouts
- browser persistence and JSON import/export

## Asian Championship

- ASEAN all league, tiered league, and top-eight format
- ASEAN single-elimination, double-elimination, and league-phase cups
- East Asia league, tiered league, and cup
- AFC East–West conference championships in 1–4 division variants
- AFC East–West–South–Central conference championships and four-conference cup
- seeded promotion/relegation and cross-conference knockout rules
- browser persistence and JSON import/export

## UEFA international

- seeded cup: all 55 UEFA associations, seeds 1–9 advance to the round of 32, seeds 10–55 play 23 qualifying ties
- three-division league: seeded divisions of 20, 20 and 15 associations
- double round robins: 38 rounds in Divisions A/B and 30 rounds in odd-sized Division C
- direct three-up/three-down movement applied when advancing completed seasons
- deterministic extra time and penalty shootouts
- browser persistence and JSON import/export

## Europe / Champions League

- full Swiss format: 32 clubs and 15 deterministic rounds
- Swiss + knockout format: 10 Swiss rounds, then seeded top-eight quarter-finals, semi-finals, and final
- compact leagues: 16 clubs in single or double round-robin schedules
- cups: 128 clubs in two-legged single-elimination ties with a neutral final, or a full double-elimination bracket
- deterministic score-group Swiss pairing with no rematches and constrained home/away allocation
- browser persistence and JSON import/export

## Shared application

- umbrella simulation hub
- static marketing landing page
- blog with Markdown/frontmatter, syntax highlighting, metadata, and static article pages
- deterministic seed controls
- responsive monochrome DaisyUI interface
- static export with no backend
