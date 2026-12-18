# assets/

Canonical branding for **open.american.championship** — open, machine-readable data for the American championship simulator.

## Layout

```
assets/
├── AGENTS.md                  # conventions for agents working here
├── README.md                  # this file
├── svg-to-png.sh              # render branding/svg/*.svg → branding/png/*.png
├── sync-assets.sh             # publish branding into packages/landing/public/
└── branding/
    ├── svg/                   # canonical sources — edit these
    │   ├── logo.svg           # app logo
    │   ├── favicon.svg        # browser favicon mark
    │   └── og.svg             # 1200×630 social share card
    └── png/                   # generated output — never edit by hand
        ├── logo.png
        ├── favicon.png
        └── og.png
```

## The brand mark

A borderless white (`#FFFFFF`) rounded square (`rx=16` on a 64 viewBox) carrying a black
(`#111111`) football glyph — ball outline, pentagon and seam ticks — the
championship motif. `logo.svg` and `favicon.svg` share the same mark.

The social card uses a white-ish `#FAFAFA` canvas, the borderless white mark tile, and
the black-ish wordmark.

## Commands

```bash
./assets/svg-to-png.sh    # SVG → PNG (requires rsvg-convert / librsvg)
./assets/sync-assets.sh   # branding → packages/landing/public/
                          # (og.png needs rsvg-convert; favicon.ico needs magick)
```
