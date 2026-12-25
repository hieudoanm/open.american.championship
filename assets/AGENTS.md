# AGENTS.md — assets

Canonical branding for open.football.championship.

## Layout

- `branding/svg/*.svg` — canonical logo/favicon sources; `branding/png/` is generated output, never edit PNGs directly.
- `svg-to-png.sh` — renders `*/svg/*` → `*/png/*` (requires `rsvg-convert`).
- `sync-assets.sh` — publishes branding into `packages/landing/public/`.

## Commands

```bash
assets/svg-to-png.sh     # after editing any SVG
assets/sync-assets.sh    # after editing branding SVGs
```

## Conventions

- The brand mark is a white `#FFFFFF` rounded square (`rx=16`, 64 viewBox, no outline) with a black `#111111` football glyph (ball outline + pentagon + seam ticks) — the championship motif. `favicon.svg` and `logo.svg` share the same mark.
- `favicon.ico` is rendered by `sync-assets.sh` via `rsvg-convert` + `magick` when both are installed; otherwise `favicon.svg` is the fallback.
- `og.svg` is the light 1200×630 social card: `#FAFAFA` canvas, borderless white `#FFFFFF` mark tile, `#111111` wordmark. `sync-assets.sh` renders it to `public/og.png`, referenced by the landing's OpenGraph/Twitter metadata.

## Validation

- Re-run `sync-assets.sh` after SVG edits and confirm `packages/landing/public/{logo,favicon}.svg` (+ `favicon.ico`, `og.png`) refresh.
