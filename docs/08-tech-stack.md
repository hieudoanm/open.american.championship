# 08 — Tech Stack

## Core

- Rust 2024 edition
- serde/serde_json for serializable tournament state
- anyhow for Asian module error propagation
- no system randomness or time in core logic

## WebAssembly

- wasm-bindgen 0.131-compatible CLI/crate versions
- serde-wasm-bindgen for typed American object APIs
- JSON-string APIs for Asian formats
- wasm-pack-compatible bundler output generated with `wasm-bindgen --target web`
- Node-target output for runtime smoke tests

## Frontend

- Node.js 26
- pnpm 12 + Turborepo
- Next.js 16 static export
- React 19
- TypeScript
- Tailwind CSS + DaisyUI
- Vitest + Testing Library + jsdom
- Playwright for browser end-to-end tests

## Data

- Python 3.12+ through uv
- standard-library JSON/CSV extraction and generation
- coverage.py for the Python test gate

## Infrastructure

- GitHub Actions
- GitHub Pages static deployment
- cargo-llvm-cov and pinned nightly-2025-06-01 for WASM coverage measurement
