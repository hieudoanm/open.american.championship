# packages/data — open-american-championship-data

uv Python project producing the American (CONCACAF + CONMEBOL) team
snapshot consumed by `packages/simulation` (generated `*-rankings.ts`) and
mirrored into `packages/landing/src/data/`.

## Data

- `csv/american_teams.csv` + `json/american_teams.json` — 45 CONCACAF + CONMEBOL
  associations sorted by FIFA rank (snapshot 2026-11-18); JSON mirrors to
  `packages/landing/src/data/` via `sync-data.mjs`.
- `packages/simulation/src/american-rankings.ts` — generated engine data
  (`AMERICAN_TEAMS`, `AMERICAN_TEAM_COUNT`); do not hand-edit.

`sync_american.py` parses the sibling `open.fifa.world.cup` ranking snapshot;
override with `FIFA_RANKINGS_TS=/path/to/rankings.ts`.

```bash
pnpm rankings:sync   # from repo root
```
