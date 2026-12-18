# AGENTS.md — open.american.championship

A pnpm + Turborepo monorepo containing a deterministic American football championship simulator. It combines the static simulator application pattern of `open.champions.league` with the framework-free TypeScript engine and FIFA ranking provenance of `open.fifa.world.cup`.

## Structure

- `packages/simulation` (`@open.american.championship/simulation`) — pure TypeScript engine: rankings, deterministic random/Poisson match simulation, round-robin league, seeded cup.
- `packages/landing` (`@open.american.championship/landing`) — Next.js 16 static export; marketing page plus `/simulation` hub.
- `packages/data` — uv Python project; `sync_american.py` extracts the American associations from the sibling `open.fifa.world.cup` checkout into `csv/`, `json/`, and the generated `packages/simulation/src/*-rankings.ts`. `packages/landing/scripts/sync-data.mjs` mirrors the JSON into `src/data/`.

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test
pnpm rankings:sync
pnpm --filter @open.american.championship/landing test:e2e
```

## Conventions

- Keep the engine framework-free and side-effect-free; browser persistence and file download/upload belong only in `packages/landing`.
- Determinism is load-bearing: match randomness must derive only from tournament seed and match id. Never use `Math.random()` or wall-clock time inside `packages/simulation/src`.
- All matches are neutral — no home/away concept anywhere; fixture orientation is display-only.
- Keep `output: 'export'` in the landing Next config. Production `basePath`/`assetPrefix` are `/open.american.championship`.
- Generated `*-rankings.ts` files are produced by `pnpm rankings:sync` (`uv run` in `packages/data`); do not hand-edit them.
- Preserve the generated Next.js agent-rules block in `packages/landing/AGENTS.md` when editing that file.

## Validation

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and preferably `pnpm --filter @open.american.championship/landing test:e2e` after engine or UI changes.
