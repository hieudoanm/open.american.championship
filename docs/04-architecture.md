# 04 — Architecture

## Monorepo layout

```text
crates/
  football-championship-core/
    src/
      random.rs            # shared deterministic RNG/hash primitives
      match_engine.rs      # shared ratings, xG, goals, ET, penalties
      types.rs             # shared American-facing team/match types
      american/            # American league/cup formats
      asian/               # Asian leagues/cups/conference formats
  football-championship-wasm/
    src/lib.rs             # American typed-object wasm API
    src/asian_api.rs       # Asian JSON-in/JSON-out wasm API
packages/
  landing/                 # shared Next.js static application
  data/                    # unified Python/uv ranking pipeline
```

## Engine boundaries

The core is pure Rust and side-effect-free. Shared deterministic primitives live at the crate root and are reused by both collections. Collection-specific tournament orchestration lives in `src/american` or `src/asian`.

The WASM crate is a thin serialization shell. It owns no UI state and performs no browser I/O. American APIs serialize structured JavaScript values through `serde-wasm-bindgen`; Asian APIs use JSON strings because those formats historically exposed JSON-in/JSON-out contracts.

## Landing boundaries

- `src/lib/simulation` adapts the American WASM API into typed synchronous helpers.
- `src/lib/asian-simulation` adapts the Asian WASM API into typed synchronous helpers.
- Both adapters initialize the same WASM module instance.
- Components own localStorage, JSON import/export, tab state, and rendering only.
- Competition state always remains plain serializable data.

## Data flow

```text
open.fifa.world.cup rankings.json
  -> packages/data sync scripts
  -> packages/data/{csv,json}
  -> crates/football-championship-core/data
  -> compile-time include_str! embedding
  -> football-championship-wasm
  -> packages/landing adapters and UI
```

`packages/landing/scripts/sync-data.mjs` also copies canonical JSON into `src/data/` for direct UI metadata use.
