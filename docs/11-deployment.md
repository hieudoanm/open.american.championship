# 11 — Deployment

## Static export

The landing application is a Next.js static export. Production uses:

- `basePath`: `/open.football.championship`
- `assetPrefix`: `/open.football.championship`
- output: `packages/landing/out`

`pnpm build` first builds the WASM package, copies generated data, compiles the static application, and emits the Pages artifact.

## GitHub Pages

`ci-landing.yaml` builds the site and deploys `packages/landing/out` to GitHub Pages on pushes to `master`.

Production URL:

`https://hieudoanm.github.io/open.football.championship/`

## Rust/WASM CI

`ci-rust.yaml` runs formatting, clippy, core tests, release WASM build, and the Node smoke test. The landing workflow also builds the WASM package because it is a workspace dependency of the static export.

## Data regeneration

Ranking snapshots are generated before build/sync through:

```bash
pnpm rankings:sync
```

The command expects the sibling `open.fifa.world.cup` checkout by default. Set `FIFA_RANKINGS_JSON` to use a different upstream `rankings.json` snapshot.
