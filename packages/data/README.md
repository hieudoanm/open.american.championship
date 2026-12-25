# packages/data — open-football-championship-data

uv Python project owning the canonical FIFA ranking pipeline, Opta European club inputs,
and all global, American, Asian, and European datasets embedded in
`crates/football-championship-core` and mirrored into
`packages/landing/src/data/`.

## Data

- `rankings` — canonical upstream FIFA men's world ranking rows plus provenance.
- `fifa_teams` — all 211 FIFA member associations sorted by rank.
- `american_teams` — 51 CONCACAF + CONMEBOL associations sorted by rank, including six clearly marked estimated non-FIFA CONCACAF associations.
- `asean_teams` — 11 ASEAN associations.
- `asian_teams` — all 46 FIFA-ranked AFC associations.
- `east_asia_teams` — 11 ASEAN plus nine East Asian associations (20 total).
- `conference_teams` — 47 AFC conference associations, including unranked Northern Mariana Islands.
- `ranking_metadata.json` — shared FIFA source and snapshot date provenance.
- `europe_leagues` / `europe_clubs` — committed Opta power-ranking inputs for European club competitions.
- `europe_participants_swiss`, `europe_participants_league`, `europe_participants_cup` — generated 32/16/128-club participant sets.

National-team datasets are emitted as canonical `csv/*.csv` and `json/*.json` output, copied to `crates/football-championship-core/data/` for embedding, and mirrored into `packages/landing/src/data/` by `sync-data.mjs`. European participant outputs are CSV-only in `packages/data` and are converted to landing JSON by `sync-data.mjs`. Do not hand-edit generated files.

## FIFA API tools

- `query.py` — fetches the public FIFA API v3 men's ranking, writes `out/rankings.csv` plus `out/rankings.json`, and refreshes the canonical `json/rankings.json` input snapshot. Run `pnpm rankings:sync` afterward to regenerate validated derived datasets.
- `scrape.py` — scrapes the public FIFA API v3 competition dataset into `out/scrape/` for inspection or future data work.

These tools are network-dependent and are not part of deterministic simulator generation.

## Ranking sync scripts

All sync scripts parse the canonical local `json/rankings.json` snapshot by default (upstream-shaped or normalized rows are accepted); override with `FIFA_RANKINGS_JSON=/path/to/rankings.json` when intentionally testing another snapshot.

- `sync_fifa.py` — canonical 211-team FIFA dataset derived from `json/rankings.json`.
- `sync_american.py` — American dataset.
- `sync_asean.py` — ASEAN dataset.
- `sync_asian.py` — AFC dataset.
- `sync_east_asean.py` — East Asia + ASEAN dataset; requires `json/asean_teams.json`, so run after `sync_asean.py`.
- `sync_conferences.py` — AFC conference dataset.
- `sync_europe.py` — European club participant datasets from the committed Opta CSV inputs.
- `fetch_europe_leagues.py` / `fetch_europe_clubs.py` — network-dependent refresh tools for Opta CSV inputs.
- `rankings_source.py` — shared JSON loader, normalization, canonical writers, and provenance helpers.

```bash
pnpm rankings:sync   # from repo root; runs every sync script in dependency order
pnpm rankings:fetch  # refresh canonical input from the public FIFA API
uv sync              # install test/coverage dependency
uv run coverage run -m unittest discover -s tests
uv run coverage report
```
