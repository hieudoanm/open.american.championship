# packages/data — open-football-championship-data

uv Python project producing all American and Asian ranking snapshots embedded in
`crates/football-championship-core` and mirrored into
`packages/landing/src/data/`.

## Data

- `american_teams` — 51 CONCACAF + CONMEBOL associations sorted by rank, including six clearly marked estimated non-FIFA CONCACAF associations.
- `asean_teams` — 11 ASEAN associations.
- `asian_teams` — all 46 FIFA-ranked AFC associations.
- `east_asia_teams` — 11 ASEAN plus nine East Asian associations (20 total).
- `conference_teams` — 47 AFC conference associations, including unranked Northern Mariana Islands.
- `ranking_metadata.json` — shared FIFA source and snapshot date provenance.

Each dataset is emitted as canonical `csv/*.csv` and `json/*.json` output, copied to `crates/football-championship-core/data/` for embedding, and mirrored into `packages/landing/src/data/` by `sync-data.mjs`. Do not hand-edit generated files.

## Scripts

All scripts parse the sibling `open.fifa.world.cup` JSON ranking snapshot; override with `FIFA_RANKINGS_JSON=/path/to/rankings.json`.

- `sync_american.py` — American dataset.
- `sync_asean.py` — ASEAN dataset.
- `sync_asian.py` — AFC dataset.
- `sync_east_asean.py` — East Asia + ASEAN dataset; requires `json/asean_teams.json`, so run after `sync_asean.py`.
- `sync_conferences.py` — AFC conference dataset.
- `rankings_source.py` — shared JSON loader, normalization, canonical writers, and provenance helpers.

```bash
pnpm rankings:sync   # from repo root; runs every sync script in dependency order
uv sync              # install test/coverage dependency
uv run coverage run -m unittest discover -s tests
uv run coverage report
```
