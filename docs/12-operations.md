# 12 — Operations

## Commands

```bash
pnpm install
pnpm dev            # turbo dev — landing on :3000
pnpm build          # simulation dist/ + landing out/
pnpm typecheck && pnpm lint && pnpm test
pnpm rankings:sync  # packages/data (uv) → csv/json/TS + embedded Rust JSON
pnpm --filter @open.american.championship/landing test:e2e

cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./crates/american-champion-wasm/scripts/build-wasm.sh
node crates/american-champion-wasm/scripts/smoke-wasm.mjs
```

Data refresh:

```bash
cd packages/data && uv sync && uv run python sync_american.py
# or from root: pnpm rankings:sync
# override upstream: FIFA_RANKINGS_TS=/path/to/rankings.ts
```

Assets:

```bash
./assets/svg-to-png.sh    # branding/svg → branding/png (rsvg-convert)
./assets/sync-assets.sh   # branding → packages/landing/public/
```

## CI

`.github/workflows/ci.yaml` — pnpm 12.30.1, Node from `.nvmrc`,
`pnpm install --frozen-lockfile`, lint → typecheck → test → build,
Pages artifact + deploy on `master` only. A parallel `rust` job runs fmt,
clippy, tests, the release WASM build, and the Node WASM smoke test.

## Troubleshooting

- **`pnpm rankings:sync` fails on Python version** — `.python-version`
  must match `pyproject.toml` `requires-python` (`==3.15.3`); run
  `uv python pin 3.15.3` in `packages/data` if needed.
- **Stale saves after format changes** — bump the localStorage key
  version suffix (e.g. `-v1` → `-v2`) so old JSON is ignored.
- **Asset edits not showing** — edit `assets/branding/svg/*` only,
  then run both asset scripts; never hand-edit `public/` or `png/`.
- **Engine nondeterminism** — never use `Math.random()`, system entropy,
  wall-clock time, or order-dependent iteration in `packages/simulation/src`
  or `crates/american-champion-core/src`.
- **WASM build cannot find wasm-bindgen** — install the CLI matching the crate
  dependency: `cargo install wasm-bindgen-cli --version 0.2.130 --locked`.
- **Node smoke test treats CommonJS as ESM** — rebuild through
  `scripts/build-wasm.sh`; it writes `pkg-node/package.json` with
  `{ "type": "commonjs" }`.
