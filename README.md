# open.american.championship

A deterministic American football championship simulator — pnpm + Turborepo monorepo with a framework-free TypeScript engine powering the current static site, plus a behaviorally exact Rust/WebAssembly rewrite in `crates/`.

> Includes all 51 CONCACAF and CONMEBOL member associations: 45 FIFA-ranked teams plus six clearly marked estimated non-FIFA CONCACAF associations.

## Structure

- `crates/american-champion-core` — pure Rust engine: embedded 51-team ranking snapshot, deterministic RNG, Poisson match simulation, round-robin leagues, divisional playoffs, movement outcomes, championship knockouts, and seeded cup
- `crates/american-champion-wasm` — `wasm-bindgen` bindings exposing the Rust engine as plain JavaScript objects; build script emits consumable bundler and Node.js artifacts
- `packages/simulation` — `@open.american.championship/simulation`, original pure TypeScript engine currently consumed by the landing app
- `packages/landing` — `@open.american.championship/landing`, Next.js 16 static export → GitHub Pages (`/open.american.championship` basePath in production)
- `packages/data` — uv Python project producing the 51-team CONCACAF/CONMEBOL rankings snapshot consumed by both engines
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
pnpm test:coverage  # simulation coverage thresholds: 80% statements/branches/functions/lines
pnpm rankings:sync  # regenerate ranking snapshot via packages/data (uv)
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
cargo install wasm-bindgen-cli --version 0.2.130 --locked  # once, if missing
./crates/american-champion-wasm/scripts/build-wasm.sh
node crates/american-champion-wasm/scripts/smoke-wasm.mjs
```

Generated WASM artifacts are written to ignored `pkg/` (bundler target) and `pkg-node/` (Node smoke-test target) directories. The Rust engine is validated for exact JSON parity with the TypeScript engine for completed cup, three-division, and four-division tournaments.

## License

MIT
