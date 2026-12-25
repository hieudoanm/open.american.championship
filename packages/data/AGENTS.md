# AGENTS.md — packages/data

uv Python project for all football championship ranking snapshots.

- `sync_american.py` — extracts CONCACAF/CONMEBOL associations from the sibling `open.fifa.world.cup` checkout.
- `sync_asean.py` — extracts the 11 ASEAN associations.
- `sync_asian.py` — extracts all 46 FIFA-ranked AFC associations.
- `sync_east_asean.py` — merges ASEAN output with nine East Asian associations (20 total); it requires `json/asean_teams.json` and must run after `sync_asean.py`.
- `sync_conferences.py` — builds the 47-team AFC conference set, appending unranked Northern Mariana Islands.
- `rankings_source.py` — shared loader/writer helpers for the upstream `rankings.json` format. Override the source with `FIFA_RANKINGS_JSON`.
- Outputs go to `csv/`, `json/`, and embedded `crates/football-championship-core/data/`; `packages/landing/scripts/sync-data.mjs` mirrors JSON into `src/data/`.

The embedded Rust JSON snapshots must not be hand-edited. Regenerate via `pnpm rankings:sync` from the repo root. Python coverage is validated with `uv run coverage run -m unittest discover -s tests && uv run coverage report` and must remain at least 80%.
