# 03 — User Stories

## Umbrella visitor

- As a visitor, I can open `/simulation` and choose the FIFA, American, Asian, or European championship collection.
- As a visitor, I can understand each format from its hub card before opening it.
- As a visitor, I can navigate back and forth between formats without losing other saved simulations.
- As a reader, I can open `/blog` and read engineering notes as static pages.

## FIFA simulator user

- As a user, I can create a deterministic 211-team World Cup from a seed.
- As a user, I can simulate one match, the current round, or the complete tournament.
- As a user, I can inspect the bracket, preliminary fixtures, teams, matches, and statistics.
- As a user, I can undo/reset rounds, postpone/resume matches, persist progress, and export results.
- As a user, I can run Monte Carlo simulations and compare championship odds.
- As a user, I can simulate multi-season federation divisional movement.

## American simulator user

- As a user, I can choose between three-division, four-division, and cup formats.
- As a user, I can simulate round by round or complete the competition at once.
- As a user, I can inspect promotion, relegation, playoff, and championship outcomes.
- As a user, I can reset a competition with a new seed or export/import its JSON state.

## Asian simulator user

- As a user, I can choose ASEAN, East Asia, and AFC conference competition formats.
- As a user, I can simulate group/league rounds and knockout rounds incrementally.
- As a user, I can inspect tables, brackets, movement places, and champions.
- As a user, I can reset a competition with a new seed or export/import its JSON state.

## Maintainer

- As a maintainer, I can regenerate all ranking datasets with one command.
- As a maintainer, I can fetch newer public FIFA ranking data without depending on another repository checkout.
- As a maintainer, I can validate Rust, WASM, TypeScript, Python, and browser behavior with documented commands.
