# AGENTS.md — open.football.championship

A Rust + pnpm/Turborepo monorepo containing the umbrella deterministic Football Championship product. It merges the former FIFA Open World Cup, American championship, Asian championship, and Champions League simulators into one unified Rust/WASM engine package, one shared Next.js landing application, and one canonical Python data pipeline.

## Structure

- `crates/football-championship-core` — pure Rust engine. Shared deterministic primitives are at the crate root (`random.rs`, `match_engine.rs`, `types.rs`); American competition formats are in `src/american`; CAF/African competition formats are in `src/african`; OFC/Oceania competition formats are in `src/oceania`; Asian competition formats are in `src/asian`; European club competition formats are in `src/europe`; UEFA international competition formats are in `src/uefa`; FIFA Open World Cup formats are in `src/fifa`. Embedded snapshots live in `data/*_teams.json` plus `ranking_metadata.json`.
- `crates/football-championship-wasm` — `wasm-bindgen` bindings. `src/lib.rs` exposes the American, CAF/African, OFC/Oceania, and UEFA typed-object APIs, `src/asian_api.rs` exposes the Asian JSON-in/JSON-out API, `src/fifa_api.rs` exposes FIFA APIs with `fifa*` JavaScript names, and `src/europe_api.rs` exposes the European Swiss/league/cup/double-elimination JSON APIs. `scripts/build-wasm.sh` emits ignored bundler (`pkg/`) and Node smoke-test (`pkg-node/`) artifacts; `scripts/smoke-wasm.mjs` validates all APIs.
- `packages/landing/src/lib/simulation` — typed American, CAF/African, OFC/Oceania, and UEFA TypeScript adapter over the WASM API.
- `packages/landing/src/lib/asian-simulation` — typed Asian TypeScript adapter over the same initialized WASM module.
- `packages/landing/src/lib/fifa-simulation` — typed FIFA TypeScript adapter over the same initialized WASM module.
- `packages/landing/src/lib/europe-simulation` — typed European TypeScript adapter over the same initialized WASM module.
- `crates/football-championship-cli` — thin `champions-league` CLI for the Swiss tournament subset of the Europe core.
- `packages/landing` (`@open.football.championship/landing`) — shared Next.js 16 static export. `/simulation` is the umbrella hub; FIFA routes live under `/simulation/fifa`, American routes under `/simulation/american`, CAF/African routes under `/simulation/african`, OFC/Oceania routes under `/simulation/oceania`, Asian routes under `/simulation/asian`, European club routes under `/simulation/europe/clubs`, UEFA international routes under `/simulation/europe/international`, and blog routes under `/blog`.
- `packages/data` — one uv Python project. `query.py`/`scrape.py` fetch public FIFA API data; `sync_fifa.py` normalizes the canonical 211-team snapshot; regional sync scripts derive the American and Asian datasets from the local canonical snapshot; the CAF/African, OFC/Oceania, and UEFA fields are derived directly from that canonical FIFA snapshot in the Rust core and landing adapter; `sync_europe.py` derives European participant sets from committed Opta league/club power-ranking CSVs. `packages/landing/scripts/sync-data.mjs` mirrors canonical JSON into `src/data/`.

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm lint
pnpm test                         # cargo test --workspace plus turbo tests
pnpm test:coverage:all
pnpm rankings:sync
pnpm rankings:fetch
pnpm --filter @open.football.championship/landing test:e2e

cargo fmt --all -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
./scripts/test-rust-coverage.sh
./crates/football-championship-wasm/scripts/build-wasm.sh
node crates/football-championship-wasm/scripts/smoke-wasm.mjs
```

The landing `dev`/`build`/`typecheck`/`test` scripts run `scripts/sync-wasm.mjs`, which builds `crates/football-championship-wasm/pkg` when missing. Under turbo, the WASM package build is also a `^build` dependency of the landing.

## Conventions

- Keep the core framework-free and side-effect-free; browser persistence, file download/upload, IndexedDB/localStorage, and rendering belong only in `packages/landing`.
- Determinism is load-bearing: match randomness must derive only from tournament seed and match id. Never use `Math.random()`, thread-local/system entropy, wall-clock time, or unordered iteration that can affect results inside `crates/football-championship-core/src`.
- American, CAF/African, OFC/Oceania, UEFA international, and Asian matches are neutral — no home/away concept there; fixture orientation is display-only. European club matches use venue orientation and home advantage because those formats model club competitions. The FIFA Open World Cup preliminary and knockout rounds intentionally use the original worse-rank-hosts rule except for the neutral final.
- Tournament JSON uses camelCase field names consumed by the landing. Preserve serde rename attributes and skip optional fields consistently.
- The WASM crate must remain a thin shell. Do not move UI state ownership or browser APIs into Rust.
- The Europe module is also intentionally self-contained because Swiss pairing, venue allocation, double-elimination topology, coefficient/attack/defence ratings, and Opta club data differ from the national-team championship engines. The FIFA module is intentionally self-contained because its association model, home advantage, statistics, bracket snapshots, and divisional pyramid semantics differ from the shared championship engines. Preserve deterministic output compatibility unless a behavior change is intentional.
- Product/user-facing branding is Football Championship. Domain/API names such as `AmericanTeam`, `createAmerican*`, `AMERICAN_*`, and `american_teams.json` intentionally describe the Americas/CONCACAF+CONMEBOL data model; do not rename them merely for branding.
- Keep `output: 'export'` in the landing Next config. Production `basePath`/`assetPrefix` are `/open.football.championship`.
- Generated `crates/football-championship-core/data/*_teams.json` and `ranking_metadata.json` are produced by `pnpm rankings:sync` (`uv run` in `packages/data`); do not hand-edit them.
- Preserve the generated Next.js agent-rules block in `packages/landing/AGENTS.md` when editing that file.

## FIFA Open World Cup formats

- The seeded tournament uses all 211 FIFA associations. Ranks 1–45 receive byes; ranks 46–211 play 83 regional preliminary matches, with the worse-ranked team hosting. The 45 direct qualifiers plus 83 winners are reseeded 1–128 into a fixed tennis-style bracket. There are 210 matches from the preliminary round through the final.
- The Monte Carlo mode repeatedly simulates complete seeded tournaments and aggregates titles, best finishes, confederation results, seed outcomes, and upset rates.
- Federation divisions place ranks 1–200 into ten divisions of twenty and ranks 201–211 into Division 11. Every division plays a double round robin (3,910 matches total in season one), then balanced three-up/three-down movement creates the next season.

## American formats

- The four-division league splits 51 teams into seeded divisions A/B/C/D of 13/13/13/12. Lower divisions promote two automatically plus one playoff winner; positions 3–6 enter those playoffs. In every division, the bottom two demote automatically and the next bottom four playoff to find one more demoted team. Division A positions 1–2 auto-enter the championship semi-finals and positions 3–6 produce two more semi-finalists through two playoffs.
- The three-division league splits 51 teams into seeded divisions A/B/C of 16/16/19. Division A positions 1–6 auto-advance to championship quarter-finals and positions 7–10 playoff for the final two places. For movement, positions 1–2 promote automatically, positions 3–6 playoff for one more promotion place, the bottom two demote automatically, and the next bottom four playoff to find one more demoted team.
- The cup auto-advances seeds 1–13 to the round of 32; seeds 14–51 play 19 qualifying ties. All cup ties are single-legged and decisive.
- Six CONCACAF associations are not FIFA members. Their interpolated positions must remain explicitly marked `ESTIMATED` rather than presented as official FIFA ranks.

## CAF/African formats

- The cup uses all 54 officially FIFA-ranked CAF associations. Seeds 1–10 advance directly to the round of 32; seeds 11–54 play 22 highest-versus-lowest qualifying ties. All ties are single-legged, neutral, and decisive, for 53 total matches.
- The league places seeds 1–18 in Division A, 19–36 in B, and 37–54 in C. Each 18-team division plays a double round robin (34 rounds, 306 matches per division, 918 per season). Positions 1–3 promote directly from B/C, positions 16–18 relegate directly from A/B, and advancing the season applies movement and starts fresh fixtures.

## OFC/Oceania formats

- Both formats use all 13 OFC member associations: 11 FIFA-ranked associations plus Tuvalu and Kiribati as clearly marked `ESTIMATED` non-FIFA entries.
- The cup auto-advances seeds 1–3 to the quarter-finals; seeds 4–13 play five highest-versus-lowest qualifying ties. All ties are single-legged, neutral, and decisive, for 12 total matches.
- The league is one 13-team division playing a single round robin: 13 rounds, 78 matches, one bye per team, with the table leader as champion.

## Asian formats

- The all league is fixed at 11 ASEAN teams, 11 rounds, 55 matches, one bye per team. The tiered league puts seeds 1–6 in Elite and seeds 7–11 in Challenger, each playing a double round robin. The top-eight format auto-qualifies ranks 1–7, plays a ranks 8–11 qualifying round robin, then a top-8 final round robin.
- The ASEAN single/double cups are fixed at 11 teams: seeds 1–5 receive byes; seeds 6–11 play preliminaries 6v11, 7v10, 8v9; winners fill seeds 6–8 of the bracket. The league-phase cup fields 12 teams (11 ASEAN + Australia) in two odd/even-seeded groups of six with one combined table: positions 1–2 auto-advance, 3–6 play playoffs (3v6, 4v5), then one-off semis and a neutral final.
- East Asia formats use the 20-team East Asia + ASEAN dataset: 20-team round robin, Elite/Challenger tiers, and a seeded cup.
- Conference championships use the 47 AFC member associations. East–West uses East 23/West 24 in one division and East 24/West 23 in divisional variants. Divisional routes include 2-, 3-, and 4-division variants with the documented seeded promotion/relegation and cross-conference knockout rules.
- The four-conference variant uses East 11, West/Southeast/Central South 12. Positions 1–6 auto-advance and 7–10 play for two quarter-final places per conference. Its cup advances seeds 1–17 to the round of 32; seeds 18–47 play 15 qualifying ties.
- Northern Mariana Islands is included as an AFC member with clearly marked estimated/unranked values, not as an official FIFA-ranked team.

## UEFA international formats

- The cup uses all 55 officially FIFA-ranked UEFA associations. Seeds 1–9 advance directly to the round of 32; seeds 10–55 play 23 highest-vs-lowest qualifying ties. There are 54 total single-legged decisive matches.
- The three-division league places seeds 1–20 in Division A, 21–40 in Division B, and 41–55 in Division C. Every division plays a double round robin: 38 rounds/380 matches in A and B, 30 rounds/210 matches in odd-sized C, 970 total per season.
- Movement is direct three-up/three-down at both boundaries and is applied only when advancing a completed season; the 20/20/15 division sizes are preserved.

## Europe / Champions League formats

- The Swiss format uses 32 clubs. The full Swiss variant plays 15 rounds; the Swiss+knockout variant plays 10 rounds then advances the top eight to seeded two-legged quarter-finals, semi-finals, and final.
- Pairing is deterministic for a state/seed, enforces no rematches, uses score-group preference and Edmonds maximum-cardinality matching, and keeps home/away allocations within the documented ceil/floor split.
- League formats use 16 clubs in single or double round-robin schedules. Cup formats use 128 clubs in two-legged single-elimination ties with a one-off final, or a full double-elimination bracket.
- European participant sets are derived from committed Opta league and club power-ranking CSVs, not from FIFA national-team rankings.

## Validation

Run `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, and preferably `pnpm --filter @open.football.championship/landing test:e2e` after engine or UI changes. Run `cargo fmt --all -- --check`, `cargo clippy --workspace --all-targets -- -D warnings`, `cargo test --workspace`, the WASM build script, and the WASM smoke test after Rust engine or binding changes. Run `pnpm test:coverage:all` after test or data-pipeline changes; Rust, landing, and Python coverage must each remain at least 80%.
