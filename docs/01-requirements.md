# 01 — Requirements

## Functional requirements

1. Simulate FIFA, American, CAF/African, OFC/Oceania, Asian, UEFA international, and European club championship formats deterministically in the browser.
2. Support stepwise match/round simulation and whole-tournament simulation.
3. Persist simulator progress locally without accounts or a backend.
4. Export tournament state/results where the UI exposes export controls.
5. Keep FIFA routes under `/simulation/fifa`, American routes under `/simulation/american`, CAF routes under `/simulation/african`, OFC routes under `/simulation/oceania`, Asian routes under `/simulation/asian`, European club routes under `/simulation/europe/clubs`, and UEFA international routes under `/simulation/europe/international`.
6. Present `/simulation` as an umbrella hub linking all six collections.
7. Provide a static blog under `/blog` for announcements and engineering notes.
8. Build as a static GitHub Pages export.
9. Regenerate all ranking datasets through one canonical local data pipeline.

## Data requirements

- FIFA: exactly 211 FIFA member associations.
- American: 51 CONCACAF/CONMEBOL associations, including estimated entries for six non-FIFA CONCACAF members.
- CAF: 54 officially FIFA-ranked associations.
- OFC: 13 member associations, including estimated entries for Tuvalu and Kiribati.
- ASEAN: 11 associations.
- AFC: 46 FIFA-ranked associations.
- East Asia + ASEAN: 20 associations.
- AFC conferences: 47 associations, with Northern Mariana Islands explicitly unranked/estimated.
- Europe: 32-club Swiss, 16-club league, and 128-club cup participant sets derived from committed Opta power-ranking CSV inputs; UEFA international formats use the 55 UEFA associations from the canonical FIFA snapshot.
- FIFA/American/CAF/OFC/Asian/UEFA datasets must carry snapshot provenance and remain reproducible from the canonical normalized FIFA ranking snapshot; European datasets must remain reproducible from the committed Opta CSV inputs.

## Quality requirements

- Rust and TypeScript lint/typecheck gates pass.
- Rust, landing, and Python coverage each remain at least 80%.
- WASM artifacts build reproducibly and pass a runtime smoke test.
- Playwright smoke tests cover umbrella navigation, all six collections, FIFA WASM initialization/interaction, Asian route initialization, and blog rendering.
