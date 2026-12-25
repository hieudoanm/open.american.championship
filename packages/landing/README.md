# @open.football.championship/landing

Shared static-export Next.js site for the American and Asian football championship simulators → GitHub Pages at `https://hieudoanm.github.io/open.football.championship/`.

```bash
pnpm --filter @open.football.championship/landing dev    # http://localhost:3000
pnpm --filter @open.football.championship/landing build  # static export → out/
pnpm --filter @open.football.championship/landing test:e2e
```

Routes:

- `/simulation` — umbrella hub
- `/simulation/american` — American league and cup formats
- `/simulation/asian` — ASEAN, East Asia, AFC league-phase/top-eight, divisional, cup, and conference formats
