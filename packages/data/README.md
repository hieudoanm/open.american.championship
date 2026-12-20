# packages/data — open-american-championship-data

uv Python project producing the American (CONCACAF + CONMEBOL) team
snapshot consumed by `packages/simulation` (generated `*-rankings.ts`), embedded
in `crates/american-champion-core`, and mirrored into `packages/landing/src/data/`.

## Data

- `csv/american_teams.csv` + `json/american_teams.json` — 51 CONCACAF + CONMEBOL
  associations sorted by rank (snapshot 2026-11-18), including six clearly
  marked estimated non-FIFA CONCACAF associations; JSON mirrors to
  `packages/landing/src/data/` via `sync-data.mjs`.
- `packages/simulation/src/american-rankings.ts` — generated TypeScript engine data
  (`AMERICAN_TEAMS`, `AMERICAN_TEAM_COUNT`); do not hand-edit.
- `crates/american-champion-core/data/american_teams.json` — embedded Rust
  engine data; do not hand-edit.

`sync_american.py` parses the sibling `open.fifa.world.cup` ranking snapshot;
override with `FIFA_RANKINGS_TS=/path/to/rankings.ts`.

```bash
pnpm rankings:sync   # from repo root
```
