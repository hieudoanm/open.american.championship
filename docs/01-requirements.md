# 01 — Requirements

## Functional requirements

1. Simulate complete tournaments deterministically in the browser.
2. Support stepwise match/round simulation and whole-tournament simulation.
3. Serialize and restore every tournament state as JSON.
4. Export and import tournament JSON files in the UI.
5. Provide neutral-site matches only; ordering is display-only.
6. Resolve knockout ties through extra time and penalties when necessary.
7. Keep American routes under `/simulation/american` and Asian routes under `/simulation/asian`.
8. Present `/simulation` as an umbrella hub linking both collections.
9. Use one shared WebAssembly module for both collections.
10. Regenerate all ranking datasets through one data pipeline.

## Data requirements

- American: 51 CONCACAF/CONMEBOL associations, including estimated entries for six non-FIFA CONCACAF members.
- ASEAN: 11 associations.
- AFC: 46 FIFA-ranked associations.
- East Asia + ASEAN: 20 associations.
- AFC conferences: 47 associations, including unranked Northern Mariana Islands.
- Every generated dataset must carry snapshot provenance and remain reproducible from `open.fifa.world.cup` ranking data.

## Quality requirements

- Rust and TypeScript lint/typecheck gates pass.
- Rust, landing, and Python coverage each remain at least 80%.
- WASM artifacts build reproducibly and pass a runtime smoke test.
- Static export succeeds and Playwright browser smoke tests pass.
