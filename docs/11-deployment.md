# 11 — Deployment

GitHub Pages static export, same pipeline as the sibling repos.

- `packages/landing/next.config.ts`: `output: 'export'`,
  `trailingSlash: true`, production `basePath`/`assetPrefix` =
  `/open.american.championship` (empty in dev).
- CI (`.github/workflows/ci-rust.yaml`) runs on push to `master` (paths:
  `packages/**`, `scripts/**`, lockfile/workspace/turbo/package.json,
  the workflow itself): install → lint → typecheck → test → build →
  `actions/upload-pages-artifact` from `packages/landing/out` →
  `actions/deploy-pages`.
- Repo settings need Pages source = "GitHub Actions" (same as siblings).
- Live URL: `https://hieudoanm.github.io/open.american.championship/`.

## Checklist for first deploy

1. `gh repo create hieudoanm/open.american.championship --public
--source . --push`
2. Enable Pages → Source: GitHub Actions.
3. Verify `/open.american.championship/` serves the static export.
