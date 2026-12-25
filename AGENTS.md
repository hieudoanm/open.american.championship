# AGENTS.md — open.football.championship

A Rust + pnpm/Turborepo monorepo containing the umbrella deterministic Football Championship product. It merges the former American and Asian championship simulators into one unified Rust/WASM engine, one shared Next.js landing application, and one Python ranking-data pipeline. The application combines the static simulator application pattern of `open.champions.league` with the FIFA ranking provenance of `open.fifa.world.cup`.

## Structure

- `crates/football-championship-core` — pure Rust engine. Shared deterministic primitives are at the crate root (`random.rs`, `match_engine.rs`, `types.rs`); American competition formats are in `src/american`; Asian competition formats are in `src/asian`. Embedded snapshots live in `data/*_teams.json` plus `ranking_metadata.json`.
- `crates/football-championship-wasm` — `wasm-bindgen` bindings. `src/lib.rs` exposes the American typed-object API and `src/asian_api.rs` exposes the Asian JSON-in/JSON-out API. `scripts/build-wasm.sh` emits ignored bundler (`pkg/`) and Node smoke-test (`pkg-node/`) artifacts; `scripts/smoke-wasm.mjs` validates both APIs.
- `packages/landing/src/lib/simulation` — typed American TypeScript adapter over the WASM API.
- `packages/landing/src/lib/asian-simulation` — typed Asian TypeScript adapter over the same initialized WASM module.
- `packages/landing` (`@open.football.championship/landing`) — shared Next.js 16 static export. `/simulation` is the umbrella hub; American routes live under `/simulation/american` and Asian routes under `/simulation/asian`.
- `packages/data` — one uv Python project. `sync_american.py` extracts the American associations; `sync_asean.py`, `sync_asian.py`, `sync_east_asean.py`, and `sync_conferences.py` build the Asian datasets from the sibling `open.fifa.world.cup` checkout. `packages/landing/scripts/sync-data.mjs` mirrors canonical JSON into `src/data/`.

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test                         # cargo test --workspace plus turbo tests
pnpm test:coverage:all
pnpm rankings:sync
pnpm --filter @open.football.championship/landing test:e2e

cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
```

The landing `dev`/`build`/`typecheck`/`test` scripts run `scripts/sync-wasm.mjs`, which builds `crates/football-championship-wasm/pkg` when missing. Under turbo, the WASM package build is also a `^build` dependency of the landing.

## Conventions

- Keep the core framework-free and side-effect-free; browser persistence, file download/upload, and rendering belong only in `packages/landing`.
- Determinism is load-bearing: match randomness must derive only from tournament seed and match id. Never use `Math.random()`, thread-local/system entropy, wall-clock time, or unordered iteration that can affect results inside `crates/football-championship-core/src`.
- All matches are neutral — no home/away concept anywhere; fixture orientation is display-only.
- Tournament JSON uses camelCase field names consumed by the landing. Preserve serde rename attributes and skip optional fields consistently.
- The WASM crate must remain a thin shell. Do not move UI state ownership or browser APIs into Rust.
- Product/user-facing branding is Football Championship. Domain/API names such as `AmericanTeam`, `createAmerican*`, `AMERICAN_*`, and `american_teams.json` intentionally describe the Americas/CONCACAF+CONMEBOL data model; do not rename them merely for branding.
- Keep `output: 'export'` in the landing Next config. Production `basePath`/`assetPrefix` are `/open.football.championship`.
- Generated `crates/football-championship-core/data/*_teams.json` and `ranking_metadata.json` are produced by `pnpm rankings:sync` (`uv run` in `packages/data`); do not hand-edit them.
- Preserve the generated Next.js agent-rules block in `packages/landing/AGENTS.md` when editing that file.

## American formats

- The four-division league splits 51 teams into seeded divisions A/B/C/D of 13/13/13/12. Lower divisions promote two automatically plus one playoff winner; positions 3–6 enter those playoffs. In every division, the bottom two demote automatically and the next bottom four playoff to find one more demoted team. Division A positions 1–2 auto-enter the championship semi-finals and positions 3–6 produce two more semi-finalists through two playoffs.
- The three-division league splits 51 teams into seeded divisions A/B/C of 16/16/19. Division A positions 1–6 auto-advance to championship quarter-finals and positions 7–10 playoff for the final two places. For movement, positions 1–2 promote automatically, positions 3–6 playoff for one more promotion place, the bottom two demote automatically, and the next bottom four playoff to find one more demoted team.
- The cup auto-advances seeds 1–13 to the round of 32; seeds 14–51 play 19 qualifying ties. All cup ties are single-legged and decisive.
- Six CONCACAF associations are not FIFA members. Their interpolated positions must remain explicitly marked `ESTIMATED` rather than presented as official FIFA ranks.

## Asian formats

- The all league is fixed at 11 ASEAN teams, 11 rounds, 55 matches, one bye per team. The tiered league puts seeds 1–6 in Elite and seeds 7–11 in Challenger, each playing a double round robin. The top-eight format auto-qualifies ranks 1–7, plays a ranks 8–11 qualifying round robin, then a top-8 final round robin.
- The ASEAN single/double cups are fixed at 11 teams: seeds 1–5 receive byes; seeds 6–11 play preliminaries 6v11, 7v10, 8v9; winners fill seeds 6–8 of the bracket. The league-phase cup fields 12 teams (11 ASEAN + Australia) in two odd/even-seeded groups of six with one combined table: positions 1–2 auto-advance, 3–6 play playoffs (3v6, 4v5), then one-off semis and a neutral final.
- East Asia formats use the 20-team East Asia + ASEAN dataset: 20-team round robin, Elite/Challenger tiers, and a seeded cup.
- Conference championships use the 47 AFC member associations. East–West uses East 23/West 24 in one division and East 24/West 23 in divisional variants. Divisional routes include 2-, 3-, and 4-division variants with the documented seeded promotion/relegation and cross-conference knockout rules.
- The four-conference variant uses East 11, West/Southeast/Central South 12. Positions 1–6 auto-advance and 7–10 play for two quarter-final places per conference. Its cup advances seeds 1–17 to the round of 32; seeds 18–47 play 15 qualifying ties.
- Northern Mariana Islands is included as an AFC member with clearly marked estimated/unranked values, not as an official FIFA-ranked team.

## Validation

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and preferably `pnpm --filter @open.football.championship/landing test:e2e` after engine or UI changes. Run `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`, the WASM build script, and the WASM smoke test after Rust engine or binding changes. Run `pnpm test:coverage:all` after test or data-pipeline changes; Rust, landing, and Python coverage must each remain at least 80%.
