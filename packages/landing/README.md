# @open.football.championship/landing

Shared static-export Next.js site for the FIFA, American, CAF/African, OFC/Oceania, Asian, UEFA international, and European club football championship simulators → GitHub Pages at `https://hieudoanm.github.io/open.football.championship/`.

```bash
pnpm --filter @open.football.championship/landing dev    # http://localhost:3000
pnpm --filter @open.football.championship/landing build  # static export → out/
pnpm --filter @open.football.championship/landing test:e2e
```

Routes:

- `/simulation` — umbrella hub
- `/simulation/fifa` — FIFA Open World Cup seeded, Monte Carlo, and federation division formats
- `/blog` — announcements and engineering notes
- `/simulation/american` — American league and cup formats
- `/simulation/african` — CAF knockout cup and three-division league formats
- `/simulation/oceania` — OFC knockout cup and one-division league formats
- `/simulation/asian` — ASEAN, East Asia, AFC league-phase/top-eight, divisional, cup, and conference formats
- `/simulation/europe` — European club formats under `clubs/` plus UEFA international cup and three-division league formats under `international/`
