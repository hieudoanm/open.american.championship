# 12 — Operations

## Routine maintenance

1. Update dependencies deliberately; do not use floating `latest` versions.
2. Regenerate data after upstream FIFA ranking snapshot changes.
3. Run the full validation gate before publishing.
4. Keep WASM CLI and crate versions aligned.
5. Keep generated `pkg/`, `pkg-node/`, `.next/`, and `out/` artifacts out of version control.

## Full validation gate

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs

pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage:all
pnpm build
pnpm --filter @open.football.championship/landing test:e2e

cd packages/data
uv sync --locked
uv run coverage run -m unittest discover -s tests
uv run coverage report
```

## Incident patterns

### WASM module fails to initialize

Rebuild with `./crates/football-championship-wasm/scripts/build-wasm.sh`, then run the Node smoke test. Check that both landing adapters use the same package and that generated artifacts are not stale.

### Deterministic output changed unexpectedly

Inspect shared `random.rs` and `match_engine.rs` first. Changes there affect both American and Asian outputs. Update fingerprints only when the behavior change is intentional.

### Stale Next.js route types

Delete `.next` or rerun `pnpm typecheck` after route moves; generated route-validation types can retain removed paths.

### Ranking sync fails

Confirm the sibling `open.fifa.world.cup` checkout exists and contains `packages/landing/src/data/rankings.json`, or set `FIFA_RANKINGS_JSON` explicitly.
