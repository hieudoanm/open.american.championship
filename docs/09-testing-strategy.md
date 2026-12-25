# 09 — Testing Strategy

## Rust core

- deterministic PRNG vectors
- exact serialized fingerprints for completed American tournaments
- league/cup/division structure and movement invariants
- invalid-input error behavior
- Asian structural invariants for every merged format
- deterministic whole-competition completion

Commands:

```bash
cargo test --workspace
cargo clippy --workspace --all-targets -- -D warnings
cargo fmt --all -- --check
```

## Rust coverage

`./scripts/test-rust-coverage.sh` enforces 80% line coverage for core and WASM. WASM coverage uses pinned `nightly-2025-06-01` because its LLVM 20 profiling format matches `wasm-bindgen-test`/`minicov`.

## WASM

- `wasm-bindgen-test` API coverage
- generated Node artifact smoke test covering American and Asian APIs
- release bundler artifact build before landing build/test

## Landing

- Vitest/jsdom tests for static pages, hubs, metadata, and simulator initialization logic
- WASM initialization test helper initializes the unified package before both adapters
- Playwright smoke tests cover American completion, Asian completion, format links, and initialization of every Asian conference/variant route

## Python data pipeline

- unittest suite using temporary upstream JSON snapshots
- extraction, sorting, display-name mapping, provenance, output shape, dependency-order errors, and unranked-entry behavior
- coverage.py enforces at least 80% total coverage

## End-to-end gate

Run the full local gate before publishing:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm test:coverage:all
pnpm build
pnpm --filter @open.football.championship/landing test:e2e
pnpm rankings:sync
```
