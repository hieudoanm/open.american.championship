---
title: "Hello: the FIFA Open World Cup Simulator is live"
description:
  "All 211 FIFA member associations enter one knockout draw — 83 preliminaries,
  a seeded 128-team bracket, and 210 simulated matches, running entirely in your
  browser."
author: "hieudoan"
date: "2026-12-17"
order: 1
tags: ["announcement", "simulator", "world-cup"]
---

# Hello: the FIFA Open World Cup Simulator is live

Every football fan has asked it: _what if every country in the world entered the
same World Cup?_ The [FIFA Open World Cup Simulator](/simulation/fifa/) is our answer
— a deterministic tournament engine that stages exactly that.

## The format

- **211 associations** enter automatically, frozen at the official 18 November
  2026 FIFA/Coca-Cola Men's World Ranking.
- **166 teams** (ranks 46–211) fight through **83 preliminary matches**, paired
  regionally inside their confederation — the worse-ranked team always hosts.
- The **83 winners join 45 direct qualifiers** and are reseeded 1–128 by
  original FIFA rank.
- The bracket uses **tennis-style seeded placement**: seeds 1–2 land in opposite
  halves, 3–4 in opposite halves, 5–8 in separate quarters.
- From there it's **127 knockout matches** — Round of 128 through the final —
  for **210 matches total**, September to May.

## What you can do

- Simulate a single match, a whole round, or the entire tournament at once.
- Watch the bracket fill in live — quarter-by-quarter navigation, SVG
  connectors, search and confederation filters.
- Inspect every upset: each match records its ranking gap, xG, and the RNG seed
  that produced it.
- Undo a round, reset with a new random seed, postpone and resume matches.
- Persist your tournament in IndexedDB and export results as JSON or CSV.

No accounts, no API keys, no backend — the whole thing runs client-side and
reproduces exactly: same seed, same champion.

The engine itself is documented in the next post:
[How the simulation works](/blog/how-the-simulation-works/).
