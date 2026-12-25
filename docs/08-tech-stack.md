# 08 — Tech Stack

## Rust engine

- Rust 2024 edition
- serde/serde_json for serializable tournament state
- indexmap for deterministic FIFA insertion-ordered maps
- anyhow for Asian module error propagation
- no system entropy, wall-clock randomness, browser APIs, or framework dependencies in core logic

## WebAssembly

- wasm-bindgen
- serde-wasm-bindgen for typed American/FIFA object APIs
- JSON-string APIs for Asian and European formats
- wasm-bindgen-test for wasm32 API tests
- generated bundler artifact consumed as `@open.football.championship/simulation-wasm`

## Frontend

- Next.js 16 static export
- React 19
- TypeScript
- Tailwind CSS 4 + DaisyUI
- react-icons
- marked + highlight.js for build-time blog rendering
- html-to-image for browser-side image export utilities
- IndexedDB/localStorage persistence; no backend

## Data pipeline

- Python 3.15 through uv
- standard-library FIFA API scraping/sync implementation
- coverage.py for the Python test gate

## Validation/tooling

- pnpm 12 + Turborepo
- Vitest + Testing Library + jsdom
- Playwright
- ESLint + TypeScript compiler
- Prettier + prettier-plugin-tailwindcss
- cargo fmt/clippy/test
- cargo-llvm-cov and pinned nightly-2025-06-01 for WASM coverage measurement
- GitHub Actions + GitHub Pages
