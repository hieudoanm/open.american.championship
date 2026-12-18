# open.american.championship

A deterministic American football championship simulator — pnpm + Turborepo monorepo with a framework-free TypeScript engine and a Next.js static-export site.

> Scaffold stage: engine (round-robin league) and landing shells are in place with the 45-team CONCACAF/CONMEBOL ranking snapshot; tournament formats land next.

## Structure

- `packages/simulation` — `@open.american.championship/simulation`, pure TypeScript engine (deterministic RNG, Poisson match simulation, round-robin league)
- `packages/landing` — `@open.american.championship/landing`, Next.js 16 static export → GitHub Pages (`/open.american.championship` basePath in production)
- `packages/data` — uv Python project producing the 45-team CONCACAF/CONMEBOL rankings snapshot consumed by the engine
- `docs/` — numbered spec series (see `docs/README.md`)

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — landing on :3000
pnpm build          # turbo build — simulation dist/ + landing static export (out/)
pnpm typecheck && pnpm lint && pnpm test
pnpm rankings:sync  # regenerate ranking snapshot via packages/data (uv)
```

## License

MIT
