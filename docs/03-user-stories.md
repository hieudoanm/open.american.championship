# 03 — User Stories

## Umbrella visitor

- As a visitor, I can open `/simulation` and choose either the American or Asian championship collection.
- As a visitor, I can understand which confederations and teams are included.
- As a visitor, I can navigate back and forth between formats without losing other saved simulations.

## American simulator user

- As a user, I can simulate one match, one round, or an entire league/cup.
- As a user, I can inspect division standings, fixtures, teams, promotion/relegation zones, playoffs, and championship knockouts.
- As a user, I can export a tournament and import it later.
- As a user, I can reset deterministic state and reproduce the same result from the same seed.

## Asian simulator user

- As a user, I can choose among ASEAN league/cup formats, East Asia formats, and AFC conference formats.
- As a user, I can initialize every simulator in the browser without a server.
- As a user, I can simulate complete multi-stage competitions while inspecting group/league tables and knockout propagation.
- As a user, I can compare deterministic outcomes by changing the seed.

## Maintainer

- As a maintainer, I can regenerate all ranking datasets with one command.
- As a maintainer, I can validate Rust, WASM, TypeScript, Python, and browser behavior with documented commands.
- As a maintainer, I can deploy a static artifact to GitHub Pages without a backend.
