# 12 — Operations

## Routine maintenance

1. Update dependencies deliberately and run the full validation gates.
2. Regenerate data only after intentionally refreshing the canonical FIFA ranking snapshot.
3. Keep wasm-bindgen crate and CLI versions aligned.
4. Keep WASM API names and serialized state backward-compatible where practical.

## Validation checklist

```bash
cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm test
pnpm test:coverage:all
pnpm build
pnpm --filter @open.football.championship/landing test:e2e
pnpm rankings:sync
git diff --check
```

Python-only validation:

```bash
cd packages/data
uv sync --locked
uv run coverage run -m unittest discover -s tests
uv run coverage report
```

## Troubleshooting

### WASM module fails to initialize

Run `./crates/football-championship-wasm/scripts/build-wasm.sh`, confirm `wasm32-unknown-unknown` is installed, and confirm the wasm-bindgen CLI version matches the crate version. The landing sync script only builds `pkg/` when it is missing; rebuild explicitly after Rust binding changes.

### Unexpected deterministic output changes

Inspect shared `random.rs` and `match_engine.rs` first for American/Asian output changes. FIFA behavior is intentionally self-contained in `src/fifa`; inspect that module separately. Update fingerprints or vectors only when the behavior change is intentional.

### FIFA export names collide or are missing

FIFA JavaScript exports must keep the `fifa` prefix in `src/fifa_api.rs`. Regenerate `pkg/` after changing binding names and update `src/lib/fifa-simulation/wasm.ts` together.

### Stale Next.js route types

Delete `.next` or rerun `pnpm typecheck` after route moves; generated route-validation types can retain removed paths.

### Ranking sync cannot find input

Confirm `packages/data/json/rankings.json` exists. It is committed as the canonical input snapshot. To test another snapshot, set `FIFA_RANKINGS_JSON` explicitly. To refresh the canonical input from the public FIFA API, run `pnpm rankings:fetch` and then `pnpm rankings:sync`.

### Blog internal links miss the production base path

Raw HTML links generated from Markdown do not pass through Next.js routing. `src/lib/blog.ts` must use `/open.football.championship` in production and rewrite site-absolute links before rendering.
