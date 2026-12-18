# packages/data — open-american-championship-data

uv Python project producing the American (CONCACAF + CONMEBOL) team
snapshot consumed by `packages/simulation` (generated `*-rankings.ts`) and
mirrored into `packages/landing/src/data/`.

## Status

Stub — `sync_american.py` currently writes an empty `american_teams.json`.
Implement by mirroring `open.asian.championship/packages/data/sync_asian.py`,
filtering the sibling `open.fifa.world.cup` FIFA ranking snapshot to the
American confederations.

```bash
pnpm rankings:sync   # from repo root
```
