# open.american.championship

A deterministic American football championship simulator — pnpm + Turborepo monorepo with a framework-free TypeScript engine and a Next.js static-export site.

> Includes all 51 CONCACAF and CONMEBOL member associations: 45 FIFA-ranked teams plus six clearly marked estimated non-FIFA CONCACAF associations.

## Structure

- `packages/simulation` — `@open.american.championship/simulation`, pure TypeScript engine (deterministic RNG, Poisson match simulation, four-division league, playoffs, and seeded cup)
- `packages/landing` — `@open.american.championship/landing`, Next.js 16 static export → GitHub Pages (`/open.american.championship` basePath in production)
- `packages/data` — uv Python project producing the 51-team CONCACAF/CONMEBOL rankings snapshot consumed by the engine
- `docs/` — numbered spec series (see `docs/README.md`)

## Formats

- **Three-Division League** — divisions A/B/C of 16/16/19 teams, single round robins, 2+1 promotion playoffs, relegation playoffs, and a Division A championship knockout where positions 7–10 playoff for the final two quarter-final places.
- **Four-Division League** — divisions A/B/C/D of 13/13/13/12 teams, single round robins, promotion playoffs, relegation playoffs, and a four-team Division A championship knockout.
- **Championship Cup** — seeds 1–13 advance to the round of 32; seeds 14–51 play 19 qualifying ties before a single-elimination bracket.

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
