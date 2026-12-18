# 00 — Overview

**open.american.championship** is a deterministic American football
championship simulator covering the CONCACAF and CONMEBOL confederations.
It follows the same architecture as the sibling `open.*.championship`
projects: a frozen FIFA world-ranking snapshot (plus clearly marked
estimated rankings for non-FIFA CONCACAF members), a framework-free
TypeScript engine, and a static Next.js site.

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

| Format               | Engine                                            | Field    | Structure                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | ------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| American Cup         | `cup.ts` (`createAmericanCup`)                    | 51 teams | Seeds 1–13 auto-advance to the round of 32; seeds 14–51 play 19 qualifying ties (14v51 … 32v33); winners fill the remaining R32 slots via a seeded bracket order. R32 → R16 → QF → SF → neutral final — 50 decisive matches, extra time and penalties when required.                                                                                                                                                     |
| Four Division League | `divisions.ts` (`createAmericanDivisionalLeague`) | 51 teams | Divisions A (13), B (13), C (13), D (12) — contiguous FIFA-rank slices, each a round robin (300 league matches, one bye per round in odd divisions). Promotion/relegation: top two of B–D auto-promote, positions 3–6 play a promotion playoff (3v6, 4v5 → final); bottom two of A–C relegate. Division A positions 3–6 play championship playoffs (3v6, 4v5), the top two advance to semi-finals — 14 knockout matches. |

## Match model

- Team ratings derive deterministically from FIFA rank and total points:
  `overall` (52–97) blends rank strength (45%) and points strength (55%);
  attack/defense/goalkeeper ratings add small per-team variance hashed
  from the team id.
- Expected goals: `1.34 × exp((attack − opponent defence) / 25)`,
  clamped to 0.1–5, then jittered by a seeded log-uniform factor.
- Goals are Poisson-distributed (cap 12). League matches are decided at
  regulation; knockout matches (`decisive: true`) add extra time at 34%
  of regulation xG and a goalkeeper-rated penalty shootout when still
  level.
- All randomness derives from `${tournamentSeed}:${matchId}` — same seed
  reproduces the entire tournament exactly.

## Status

Engine complete (league, cup, divisional league + tests). Landing has the
marketing page and `/simulation` hub; simulator apps are in progress.
