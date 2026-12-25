# 04 — Architecture

## Monorepo layout

```text
crates/
  football-championship-core/
    src/
      random.rs            # shared deterministic RNG/hash primitives
      match_engine.rs      # shared championship ratings, xG, goals, ET, penalties
      types.rs             # shared national-team/match types
      american/            # American league/cup formats
      african/             # CAF cup and divisional league formats
      oceania/             # OFC cup and single-division league formats
      asian/               # Asian leagues/cups/conference formats
      europe/              # European Swiss/league/cup club formats
      uefa/                # UEFA international cup and divisional league
      fifa/                # self-contained FIFA World Cup/divisions engine
  football-championship-cli/
    src/main.rs            # champions-league Swiss CLI
  football-championship-wasm/
    src/lib.rs             # American/CAF/OFC/UEFA typed-object wasm API
    src/asian_api.rs       # Asian JSON-in/JSON-out wasm API
    src/fifa_api.rs        # FIFA typed-object wasm API with fifa* exports
    src/europe_api.rs      # European JSON-in/JSON-out wasm API
packages/
  landing/                 # shared Next.js static application and blog
  data/                    # canonical Python/uv FIFA ranking pipeline
```

## Engine boundaries

The core is pure Rust and side-effect-free. Shared deterministic primitives live at the crate root and are reused by the national-team championship collections. Collection-specific tournament orchestration lives in the confederation modules. European club logic lives in `src/europe` because its pairing, venues, coefficients, and bracket topology differ from national-team formats. UEFA international logic lives in `src/uefa` and reuses the shared national-team championship primitives.

The FIFA engine is intentionally self-contained in `src/fifa`: its association model, worse-rank-hosts rule, statistics, bracket snapshots, and divisional pyramid semantics differ from the championship engines. This preserves deterministic compatibility with the original FIFA implementation while still shipping in the same core crate and WASM module.

The WASM crate is a thin serialization shell. It owns no UI state and performs no browser I/O. American-family and FIFA APIs serialize structured JavaScript values through `serde-wasm-bindgen`; Asian and European APIs use JSON strings because those formats historically exposed JSON-in/JSON-out contracts. FIFA JavaScript export names are prefixed with `fifa` and Europe names with `europe` to avoid collisions in the unified module.

## Landing boundaries

- `src/lib/fifa-simulation` adapts the FIFA WASM API into typed synchronous helpers.
- `src/lib/simulation` adapts the American/CAF/OFC/UEFA WASM API into typed synchronous helpers.
- `src/lib/asian-simulation` adapts the Asian WASM API into typed synchronous helpers.
- `src/lib/europe-simulation` adapts the European WASM API into typed synchronous helpers.
- All adapters initialize the same WASM module instance.
- Components own browser persistence, JSON/CSV import/export, tab state, and rendering only.
- Competition state always remains plain serializable data.
- Blog Markdown is rendered at build time by `src/lib/blog.ts` using marked and highlight.js.

## Data flow

```text
public FIFA API (optional refresh via packages/data/query.py)
  -> packages/data canonical rankings.json
  -> packages/data sync scripts
  -> packages/data/{csv,json}
  -> crates/football-championship-core/data
  -> compile-time include_str! embedding
  -> football-championship-wasm
  -> packages/landing adapters and UI
```

For Europe, committed Opta league/club CSV inputs feed `sync_europe.py`, which generates participant CSV files mirrored into landing JSON. The curated `europe_default_clubs.csv` embedded in core is the CLI/default Swiss fallback database and is intentionally separate from the full Opta extraction.

`packages/landing/scripts/sync-data.mjs` also copies canonical JSON into `src/data/` for direct UI metadata use. Runtime simulation never fetches ranking data over the network.
