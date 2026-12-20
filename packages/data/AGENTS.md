# AGENTS.md — packages/data

uv Python project for the American championship ranking snapshot.

- `sync_american.py` — extracts CONCACAF/CONMEBOL associations from the sibling `open.fifa.world.cup` checkout → `csv/`, `json/american_teams.json`, generated `packages/simulation/src/american-rankings.ts`, and embedded `crates/american-champion-core/data/american_teams.json`.
- `packages/landing/scripts/sync-data.mjs` mirrors the JSON into `src/data/` (tolerant of missing files).

Generated `*-rankings.ts` files and the embedded Rust JSON snapshot must not be hand-edited. Regenerate via `pnpm rankings:sync` from the repo root.
