# 11 — Deployment

## GitHub Pages

The landing is a static export deployed to:

`https://hieudoanm.github.io/open.football.championship/`

Production configuration:

- `output: "export"`
- `basePath`/`assetPrefix`: `/open.football.championship`
- artifact directory: `packages/landing/out`

`pnpm build` first builds/syncs the WASM package, copies generated data, compiles the static application, and emits the Pages artifact.

## CI

`ci-landing.yaml` runs on relevant landing, engine, data, asset, and workspace changes:

1. install Node/pnpm/Rust/wasm-bindgen
2. install dependencies
3. lint
4. typecheck
5. test
6. build static export
7. upload and deploy the Pages artifact on `master`

## Rust/WASM/data CI

`ci-rust.yaml` runs formatting, clippy, core tests, release WASM build, Node smoke test, and Python data-pipeline tests/coverage. The landing workflow also builds the WASM package because it is a workspace dependency of the static export.

## Data regeneration

```bash
pnpm rankings:sync
```

The command uses canonical local `packages/data/json/rankings.json` by default; upstream-shaped and normalized rows are both accepted. Set `FIFA_RANKINGS_JSON` only when intentionally validating a different ranking snapshot. `pnpm rankings:fetch` downloads current public FIFA ranking rows into `packages/data/out/` and refreshes the canonical input snapshot; run `pnpm rankings:sync` afterward to validate it and regenerate all derived datasets.
