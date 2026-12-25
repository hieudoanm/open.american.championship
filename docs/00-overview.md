# 00 — Overview

`open.football.championship` is an umbrella deterministic football championship product combining the former FIFA Open World Cup, American championship, Asian championship, and Champions League simulators.

The product uses one pure Rust engine crate, one WebAssembly package, one shared static Next.js application, and one canonical Python ranking-data pipeline. Determinism is load-bearing: the same seed and inputs always produce the same tournament state.

## Collections

### FIFA Open World Cup

- all 211 FIFA member associations
- regional preliminary round, fixed seeded 128-team bracket, Monte Carlo analysis, and an 11-division federation league pyramid
- official FIFA ranking snapshot provenance

### American Championship

- 51 CONCACAF and CONMEBOL member associations
- 45 FIFA-ranked teams plus six clearly marked estimated non-FIFA CONCACAF associations
- three-division league, four-division league, and seeded cup

### Asian Championship

- 11 ASEAN associations
- all 46 FIFA-ranked AFC associations
- 20-team East Asia + ASEAN dataset
- 47-team AFC conference dataset including unranked Northern Mariana Islands
- ASEAN leagues/cups, East Asia formats, AFC conference championships, divisional variants, and four-conference cup

### Europe / Champions League

- 128 European clubs in single-elimination and double-elimination cup formats
- 16 clubs in single or double round-robin league formats
- 32 clubs in a full 15-round Swiss format or 10-round Swiss phase feeding a top-eight knockout
- deterministic Swiss pairing, venue allocation, extra time, and penalties powered by committed Opta power-ranking inputs

## Non-goals

- live scores or real-world fixture synchronization
- server-side persistence or accounts
- detailed venue, travel, or crowd modeling
- preserving deterministic output compatibility across intentionally different collection engines except where a collection documents that compatibility
