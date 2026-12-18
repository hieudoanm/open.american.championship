# 01 — Requirements

## Functional

- **FR-1** `createLeague(teams, seed, name?)` builds a single round-robin
  league for any team count using the circle method; odd counts produce
  exactly one bye per round.
- **FR-2** `simulateLeagueMatch` / `simulateLeagueRound` /
  `simulateWholeLeague` resolve fixtures deterministically; already-played
  matches are immutable.
- **FR-3** `leagueStandings` ranks by points (3-1-0), goal difference,
  goals for, wins, then seed order; `leagueChampion` returns the leader
  only when every match is played.
- **FR-4** `createAmericanCup(seed?, teams?)` builds the 51-team cup:
  19 qualifying ties (seeds 14–32 v 51–33), 16 R32 matches with a fixed
  seeded bracket order, then R16/QF/SF/F — 50 matches total.
- **FR-5** Cup simulation resolves qualifiers into bracket slots
  automatically (`propagateCup`); knockout ties use decisive scoring
  (extra time → penalties).
- **FR-6** `createAmericanDivisionalLeague(seed?, teams?)` splits the
  ordered 51 teams into Divisions A–D and builds 300 league matches plus
  the 14-match knockout skeleton with position qualifiers.
- **FR-7** Divisional knockout resolves dynamically: promotion playoffs
  feed promotion finals; championship playoffs + Division A top two feed
  semi-finals and the final (`propagateDivisional`,
  `simulateDivisionalKnockoutMatch`, `simulateEntireDivisionalKnockout`).
- **FR-8** `divisionalMovement` reports, per division, auto-promoted
  (top 2 of B–D), playoff (positions 3–6), relegated (bottom 2 of A–C)
  and championship-auto (top 2 of A) team ids from final standings.
- **FR-9** `packages/data/sync_american.py` regenerates the 51-team
  snapshot (45 FIFA + 6 ESTIMATED) into `csv/`, `json/`, and
  `packages/simulation/src/american-rankings.ts`.
- **FR-10** Landing home page and `/simulation` hub present the formats;
  simulator routes render league tables, knockout brackets, standings,
  seed/variance controls, JSON export/import and localStorage persistence.

## Non-functional

- **NFR-1** Determinism: identical `(seed, actions)` reproduce identical
  state; no `Math.random()` or wall-clock inside `packages/simulation`.
- **NFR-2** The engine is framework-free, DOM-free, zero-runtime-dep;
  all persistence lives in the landing.
- **NFR-3** All matches are neutral — no home/away concept.
- **NFR-4** `output: 'export'` static site; production basePath
  `/open.american.championship`.
- **NFR-5** Estimated (non-FIFA) teams are marked `ESTIMATED` end-to-end
  and never presented as official FIFA ranks.
