# open.football.championship

A deterministic football championship monorepo — Rust + pnpm/Turborepo with one unified pure Rust engine, WebAssembly bindings, a shared static Next.js site, and one Python data pipeline.

The umbrella product contains two championship collections:

- **American Championship** — all 51 CONCACAF and CONMEBOL member associations, including six clearly marked estimated non-FIFA CONCACAF associations.
- **Asian Championship** — the 11 ASEAN associations, 46 FIFA-ranked AFC associations, the 20-team East Asia + ASEAN set, and the 47-team AFC conference set including unranked Northern Mariana Islands.

## Structure

- `crates/football-championship-core` — pure Rust engine. Shared deterministic RNG, ratings, Poisson match simulation, round-robin scheduling, standings, knockout resolution, extra time, and penalties live at the crate root; American formats live in `src/american`; Asian formats live in `src/asian`.
- `crates/football-championship-wasm` — `wasm-bindgen` bindings exposing the unified Rust engine as plain JavaScript objects plus the Asian JSON API; build script emits consumable bundler and Node.js artifacts.
- `packages/landing` — `@open.football.championship/landing`, a shared Next.js 16 static export deployed to GitHub Pages under `/open.football.championship`.
- `packages/data` — one uv Python project producing all American and Asian ranking snapshots consumed by Rust and the landing app.
- `docs/` — numbered product and architecture specification series.

## Routes

- `/simulation` — umbrella hub
- `/simulation/american` — American formats
  - `/simulation/american/league/division-3`
  - `/simulation/american/league/division-4`
  - `/simulation/american/cup`
- `/simulation/asian` — Asian formats
  - `/simulation/asian/league/{all,tier,top8}`
  - `/simulation/asian/cup/{single,double,league}`
  - `/simulation/asian/east-asia/{league,tier,cup}`
  - `/simulation/asian/conferences/east-west/{1,2,3,4}-division`
  - `/simulation/asian/conferences/east-west-south-central/{1,2}-division`
  - `/simulation/asian/conferences/east-west-south-central/cup`

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — landing on :3000
pnpm build          # WASM + landing static export (out/)
pnpm typecheck && pnpm lint && pnpm test
pnpm test:coverage:all
pnpm rankings:sync  # regenerate all ranking snapshots via packages/data (uv)
```

Rust validation:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh  # core + WASM coverage thresholds: 80% lines
```

Rust coverage requires `cargo-llvm-cov`; WASM coverage also requires `wasm-bindgen-test-runner` and pinned `nightly-2025-06-01` with `llvm-tools` and the `wasm32-unknown-unknown` target. The pinned nightly uses LLVM 20, matching the `minicov` runtime used by `wasm-bindgen-test`.

WebAssembly build and smoke test:

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.131 --locked  # once, if missing
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
```

Generated WASM artifacts are written to ignored `pkg/` (bundler target) and `pkg-node/` (Node smoke-test target) directories. The unified engine is validated with deterministic serialized-output fingerprints, Asian structural invariants, WASM API tests, and a runtime smoke test covering both collections.

## License

MIT
