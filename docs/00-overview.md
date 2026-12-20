# 00 — Overview

**open.american.championship** is a deterministic American football
championship simulator covering the CONCACAF and CONMEBOL confederations.
It follows the same architecture as the sibling `open.*.championship`
projects: a frozen FIFA world-ranking snapshot (plus clearly marked
estimated rankings for non-FIFA CONCACAF members), a framework-free
TypeScript engine, a behaviorally exact Rust/WebAssembly rewrite, and a static
Next.js site.

## Field

51 teams, seeded by rank:

- **45 FIFA-ranked associations** — every CONMEBOL member (10) and every
  CONCACAF member that holds FIFA membership (35), extracted from the
  sibling `open.fifa.world.cup` frozen ranking snapshot (2026-11-18).
- **6 estimated non-FIFA CONCACAF associations** — Martinique, Guadeloupe,
  French Guiana, Sint Maarten, Saint Martin, Bonaire. CONCACAF has 41
  members but these six are not FIFA members, so they are absent from the
  FIFA ranking. Their positions are estimates interpolated beside
  similarly ranked CONCACAF teams (informed by the Concacaf Ranking
  Index) and are explicitly marked `rankingType: 'ESTIMATED'` throughout
  the data pipeline so the UI never presents them as official FIFA ranks.

Top seeds: Argentina (#2), Brazil (#6), Colombia (#10), Mexico (#13),
USA (#16), Uruguay (#20).

## Formats

| Format                | Engine                                                | Field    | Structure                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| --------------------- | ----------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Three Division League | `divisions3.ts` (`createAmericanThreeDivisionLeague`) | 51 teams | Divisions A (16), B (16), C (19) — contiguous rank slices, each a single round robin (411 league matches). Division A positions 1–6 auto-advance to championship quarter-finals, positions 7–10 playoff for the last two quarter-final places, then semi-finals and a final decide the champion. For movement between divisions, positions 1–2 promote automatically, positions 3–6 playoff for one more promotion place, the bottom two demote automatically, and the next four contest a relegation playoff whose final loser also demotes (24 knockout matches total). |
| Four Division League  | `divisions.ts` (`createAmericanDivisionalLeague`)     | 51 teams | Divisions A (13), B (13), C (13), D (12) — contiguous rank slices, each a single round robin (300 league matches, one bye per round in odd divisions). Top two of B–D auto-promote; positions 3–6 play promotion playoffs (3v6, 4v5 → final) for one more promotion place. In every division, the bottom two demote automatically and the next four contest a relegation playoff whose final loser also demotes. Division A positions 1–2 auto-enter the championship semi-finals; positions 3–6 play two playoffs whose winners join them.                               |
| American Cup          | `cup.ts` (`createAmericanCup`)                        | 51 teams | Seeds 1–13 auto-advance to the round of 32; seeds 14–51 play 19 qualifying ties (14v51 … 32v33). Winners fill the remaining R32 slots via a seeded bracket order. R32 → R16 → QF → SF → neutral final — 50 decisive matches, with extra time and penalties when required.                                                                                                                                                                                                                                                                                                 |

## Match model

- Team ratings derive deterministically from rank and total points:
  `overall` (52–97) blends rank strength (45%) and points strength (55%);
  attack/defense/goalkeeper ratings add small per-team variance hashed
  from the team id.
- Expected goals: `1.34 × exp((attack − opponent defence) / 25)`,
  clamped to 0.1–5, then jittered by a seeded log-uniform factor.
- Goals are Poisson-distributed (cap 12). League matches can end in
  draws; knockout matches add extra time at 34% of regulation xG and a
  goalkeeper-rated penalty shootout when still level.
- All randomness derives from `${tournamentSeed}:${matchId}` — the same
  seed reproduces the entire tournament exactly.

## Application routes

- `/` — marketing and provenance overview.
- `/simulation` — format hub.
- `/simulation/league` — league-format hub.
- `/simulation/league/division-3` — interactive three-division league with
  division tables, fixtures, teams, promotion/relegation playoffs, movement
  outcomes, and championship quarter-finals.
- `/simulation/league/division-4` — interactive four-division league with
  division tables, fixtures, teams, playoffs, movement outcomes, and
  championship knockout.
- `/simulation/cup` — interactive qualifying-round and round-of-32 cup
  bracket.

## Status

TypeScript engine, Rust/WebAssembly engine port, simulator applications,
deterministic tests, ranking sync, and static-export landing are implemented.
