# open.football.championship

A deterministic football championship monorepo — Rust + pnpm/Turborepo with one pure Rust engine, one WebAssembly package, one shared static Next.js site, and one canonical Python data pipeline.

The umbrella product contains six championship collections:

- **FIFA Open World Cup** — all 211 FIFA member associations in regional preliminaries, a seeded 128-team bracket, Monte Carlo analysis, and an 11-division federation league pyramid.
- **American Championship** — all 51 CONCACAF and CONMEBOL member associations, including six clearly marked estimated non-FIFA CONCACAF associations.
- **Asian Championship** — the 11 ASEAN associations, 46 FIFA-ranked AFC associations, the 20-team East Asia + ASEAN set, and the 47-team AFC conference set including unranked Northern Mariana Islands.
- **CAF Championship** — all 54 officially FIFA-ranked CAF member associations in a seeded knockout cup and a three-division league with direct three-up/three-down seasonal movement.
- **OFC Championship** — all 13 OFC member associations in a seeded knockout cup and a one-division round-robin league, with Tuvalu and Kiribati clearly marked as estimated non-FIFA entries.
- **Europe** — European club formats derived from Opta league and club power ratings, plus all 55 UEFA member associations in a seeded international knockout cup and a 20/20/15 three-division league with direct three-up/three-down seasonal movement.

## Structure

- `crates/football-championship-core` — pure Rust engine. Shared deterministic RNG, ratings, Poisson match simulation, round-robin scheduling, standings, knockout resolution, extra time, and penalties live at the crate root; American formats live in `src/american`; CAF/African formats live in `src/african`; OFC/Oceania formats live in `src/oceania`; Asian formats live in `src/asian`; European club formats live in `src/europe`; UEFA international formats live in `src/uefa`; the self-contained FIFA formats live in `src/fifa`.
- `crates/football-championship-wasm` — `wasm-bindgen` bindings exposing the unified Rust engine as plain JavaScript objects plus collection-specific APIs; the build script emits consumable bundler and Node.js artifacts.
- `crates/football-championship-cli` — a thin Swiss-format command-line interface binary (`champions-league`) over the shared Europe core.
- `packages/landing` — `@open.football.championship/landing`, a shared Next.js 16 static export deployed to GitHub Pages under `/open.football.championship`.
- `packages/data` — one uv Python project owning the FIFA ranking snapshot pipeline and all global, American, CAF/African, OFC/Oceania, Asian, and European datasets consumed by Rust and the landing app.
- `docs/` — numbered product and architecture specification series.

## Routes

- `/simulation` — umbrella hub
- `/simulation/fifa` — FIFA Open World Cup formats
  - `/simulation/fifa/seed`
  - `/simulation/fifa/monte-carlo`
  - `/simulation/fifa/divisions`
- `/simulation/american` — American formats
  - `/simulation/american/league/division-3`
  - `/simulation/american/league/division-4`
  - `/simulation/american/cup`
- `/simulation/african` — CAF formats
  - `/simulation/african/cup`
  - `/simulation/african/league`
- `/simulation/oceania` — OFC formats
  - `/simulation/oceania/cup`
  - `/simulation/oceania/league`
- `/simulation/asian` — Asian formats
  - `/simulation/asian/league/{all,tier,top8}`
  - `/simulation/asian/cup/{single,double,league}`
  - `/simulation/asian/east-asia/{league,tier,cup}`
  - `/simulation/asian/conferences/east-west/{1,2,3,4}-division`
  - `/simulation/asian/conferences/east-west-south-central/{1,2}-division`
  - `/simulation/asian/conferences/east-west-south-central/cup`
- `/simulation/europe` — European club and UEFA international formats
  - `/simulation/europe/clubs/swiss/{full,knockout}`
  - `/simulation/europe/clubs/league/{single,double}`
  - `/simulation/europe/clubs/cup/{single,double}`
  - `/simulation/europe/international/{cup,league}`
- `/blog` — engineering notes and announcements

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — landing on :3000
pnpm build          # WASM + landing static export (out/)
pnpm typecheck && pnpm lint && pnpm test
pnpm test:coverage:all
pnpm rankings:sync  # regenerate all ranking snapshots via packages/data (uv)
pnpm rankings:fetch # fetch public FIFA rows into out/ and the canonical input snapshot
```

Rust validation:

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh  # core, CLI + WASM coverage thresholds: 80% lines
```

Rust coverage requires `cargo-llvm-cov`; WASM coverage also requires `wasm-bindgen-test-runner` and pinned `nightly-2025-06-01` with `llvm-tools` and the `wasm32-unknown-unknown` target. The pinned nightly uses LLVM 20, matching the `minicov` runtime used by `wasm-bindgen-test`.

WebAssembly build and smoke test:

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.131 --locked  # once, if missing
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
```

Generated WASM artifacts are written to ignored `pkg/` (bundler target) and `pkg-node/` (Node smoke-test target) directories. The unified engine is validated with deterministic serialized-output fingerprints, FIFA bracket/divisional/engine tests, CAF, OFC, and UEFA structural invariants, Asian structural invariants, European Swiss/league/cup/double-elimination invariants, WASM API tests, and a runtime smoke test covering all collections.

## License

MIT
