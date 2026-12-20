# AGENTS.md — open.american.championship

A pnpm + Turborepo monorepo containing a deterministic American football championship simulator. It combines the static simulator application pattern of `open.champions.league` with the framework-free TypeScript engine and FIFA ranking provenance of `open.fifa.world.cup`. `crates/american-champion-core` is a behaviorally exact Rust port of the simulation engine, with WebAssembly bindings in `crates/american-champion-wasm`; the TypeScript package still powers the current landing application.

## Structure

- `crates/american-champion-core` — pure Rust engine port; embeds `data/american_teams.json`, implements deterministic random/Poisson matches, round-robin leagues, three- and four-division tournaments, movement outcomes, championship knockouts, and the seeded cup.
- `crates/american-champion-wasm` — `wasm-bindgen` bindings; `scripts/build-wasm.sh` emits ignored consumable bundler (`pkg/`) and Node smoke-test (`pkg-node/`) artifacts, and `scripts/smoke-wasm.mjs` validates the WASM runtime.
- `packages/simulation` (`@open.american.championship/simulation`) — pure TypeScript engine: 51-team rankings, deterministic random/Poisson match simulation, round-robin divisions, playoffs, promotion/relegation outcomes, championship knockout, and seeded cup.
- `packages/landing` (`@open.american.championship/landing`) — Next.js 16 static export; marketing page plus `/simulation` hub, `/simulation/league` (with `division-3` and `division-4`), and `/simulation/cup`.
- `packages/data` — uv Python project; `sync_american.py` extracts the American associations from the sibling `open.fifa.world.cup` checkout into `csv/`, `json/`, the generated `packages/simulation/src/*-rankings.ts`, and the embedded `crates/american-champion-core/data/american_teams.json`. `packages/landing/scripts/sync-data.mjs` mirrors the JSON into `src/data/`.

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test
pnpm test:coverage
pnpm rankings:sync
pnpm --filter @open.american.championship/landing test:e2e

cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh
./crates/american-champion-wasm/scripts/build-wasm.sh
node crates/american-champion-wasm/scripts/smoke-wasm.mjs
```

## Conventions

- Keep both engines framework-free and side-effect-free; browser persistence and file download/upload belong only in `packages/landing`.
- Determinism is load-bearing: match randomness must derive only from tournament seed and match id. Never use `Math.random()`, thread-local/random-system entropy, or wall-clock time inside `packages/simulation/src` or `crates/american-champion-core/src`.
- All matches are neutral — no home/away concept anywhere; fixture orientation is display-only.
- The four-division league splits 51 teams into seeded divisions A/B/C/D of 13/13/13/12. Lower divisions promote two automatically plus one playoff winner; positions 3–6 enter those playoffs. In every division, the bottom two demote automatically and the next bottom four playoff to find one more demoted team. Division A positions 1–2 auto-enter the championship semi-finals and positions 3–6 produce two more semi-finalists through two playoffs.
- The three-division league splits 51 teams into seeded divisions A/B/C of 16/16/19. Division A positions 1–6 auto-advance to championship quarter-finals and positions 7–10 playoff for the final two places. For movement, positions 1–2 promote automatically, positions 3–6 playoff for one more promotion place, the bottom two demote automatically, and the next bottom four playoff to find one more demoted team.
- The cup auto-advances seeds 1–13 to the round of 32; seeds 14–51 play 19 qualifying ties. All cup ties are single-legged and decisive.
- Six CONCACAF associations are not FIFA members. Their interpolated positions must remain explicitly marked `ESTIMATED` rather than presented as official FIFA ranks.
- Keep `output: 'export'` in the landing Next config. Production `basePath`/`assetPrefix` are `/open.american.championship`.
- Generated `*-rankings.ts` files and `crates/american-champion-core/data/american_teams.json` are produced by `pnpm rankings:sync` (`uv run` in `packages/data`); do not hand-edit them.
- Preserve the generated Next.js agent-rules block in `packages/landing/AGENTS.md` when editing that file.

## Validation

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and preferably `pnpm --filter @open.american.championship/landing test:e2e` after TypeScript engine or UI changes. Run `pnpm test:coverage` after simulation-engine test changes; the simulation package enforces 80% statement/branch/function/line thresholds. Run `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`, the WASM build script, and the WASM smoke test after Rust engine or binding changes. Run `./scripts/test-rust-coverage.sh` after Rust test changes; it enforces 80% line coverage for both Rust crates and uses pinned `nightly-2025-06-01` for WASM coverage because its LLVM 20 profiling format matches `wasm-bindgen-test`/`minicov`.
