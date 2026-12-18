# AGENTS.md — packages/simulation

Pure TypeScript, zero-runtime-dependency American championship engine. It owns the generated 51-team ranking snapshot, deterministic Poisson match simulation, three- and four-division round-robin leagues, promotion/championship playoffs, and seeded cup.

Keep all functions pure and DOM-free. Engine output must be reproducible from the same tournament seed. Run `pnpm --filter @open.american.championship/simulation typecheck`, `lint`, `test`, and `build` after changes.
