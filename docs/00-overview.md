# 00 — Overview

`open.football.championship` is an umbrella deterministic football championship product combining the former American and Asian championship simulators.

The product uses one pure Rust engine, one WebAssembly package, one shared static Next.js application, and one Python ranking-data pipeline. The engine is deterministic: the same seed and inputs always produce the same tournament state.

## Collections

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

## Non-goals

- Live scores or real-world fixture synchronization
- Home/away advantage modeling
- Server-side persistence or accounts
- Preservation of deterministic output compatibility with the former separate engines; the merged engine intentionally unifies match behavior
