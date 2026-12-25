---
title: "How the simulation works"
description:
  "Inside the engine: frozen rankings, regional preliminaries, recursive seeded
  placement, Poisson match simulation, and per-match deterministic randomness."
author: "hieudoan"
date: "2026-12-17"
order: 2
tags: ["engineering", "simulator", "tournament-engine"]
---

# How the simulation works

The simulator is a pure Rust engine compiled to WebAssembly — no React, no
network, fully deterministic. The FIFA formats live in
`crates/football-championship-core/src/fifa`, while the landing application
uses a typed TypeScript adapter only for serialization, rendering, and browser
persistence. This post walks through what happens between "generate tournament"
and "champion".

## 1. Frozen rankings

All 211 FIFA member associations ship as bundled data (`fifa_teams.json`),
snapshotted from the official FIFA API on 2026-11-18. Each association carries
its rank, previous rank, total points, rated matches, confederation, and flag.

Two rules matter:

- Rankings are **frozen at tournament creation** and never updated.
- `originalFifaRank` and `mainBracketSeed` are **separate properties** — a
  team's seed is its position among the 128 qualifiers, not a replacement for
  its ranking.

## 2. Preliminary round — 83 matches

Teams ranked 46–211 enter; ranks 1–45 get byes. The 166 entrants are split into
regional groups by confederation (with a deterministic cross-confederation
bucket for odd leftovers), then paired highest-vs-lowest within each region.

**Home advantage is structural**: the team with the _worse_ original FIFA rank
hosts, so minnows always get a home tie. Winners keep their original rank and
advance; losers are eliminated.

## 3. Seeding — 128 qualifiers

Once all 83 preliminaries are complete, the 128 qualifiers (45 direct + 83
winners) are sorted by original FIFA rank and assigned main-bracket seeds 1–128.
The bracket is generated **once** — never redrawn, reseeded, or moved.

Placement uses a recursive seeded algorithm (`seededPositions`):

```ts
let positions = [1, 2];
while (positions.length < size) {
  const complement = positions.length * 2 + 1;
  positions = positions.flatMap((seed) => [seed, complement - seed]);
}
```

Each doubling interleaves every seed with its mirror image, which produces the
classic tennis draw: 1v128, 64v65, 32v97, … with seeds 1–2 in opposite halves,
3–4 split across halves, and 5–8 in four different quarters.

## 4. Match simulation

Each match derives team ratings (attack / defense / goalkeeper) from rank +
points, then:

1. Computes expected goals for home and away.
2. Applies attacking vs. defensive strength, home advantage, and form.
3. Rolls goals from a **Poisson distribution** — low-ranked teams can and do
   win; favorites are never guaranteed.
4. Level after 90 minutes → simulate extra time → still level → penalty
   shootout.

Settings exposed in the UI: realism (`SIMPLE`/`BALANCED`/`ADVANCED`), upset
frequency (`LOW`/`NORMAL`/`HIGH`), home advantage (`OFF`/`NORMAL`/`STRONG`),
team form, extra time, and penalties.

## 5. Determinism

Every match simulates with `createRng(`${randomSeed}:${matchId}`)` — a per-match
seed derived from the tournament seed. Results are stable regardless of
simulation order, and the same seed always reproduces the same 210-match
tournament. Each completed match also stores its seed, xG, and upset flag, so
any result can be audited or replayed.

## 6. State and progression

- Tournament state is immutable: `simulateMatch`/`simulateRound` return a new
  `Tournament` via `structuredClone`; snapshots per round power one-click undo.
- `validateTournament` enforces the acceptance table after every run: 166 prelim
  entrants, 45 direct qualifiers, 83+64+32+16+8+4+2+1 fixtures, 210 total
  matches, exactly one champion, 210 eliminations, no duplicate bracket
  positions.
- Progress persists to IndexedDB, so a half-played tournament survives a reload.
  JSON and CSV exports cover the full match list.

The bracket itself is just a graph: `firstEntryId`/`secondEntryId` define
topology, `homeEntryId`/`awayEntryId` define the fixture (worse rank hosts,
except the neutral final), and winners write into their parent's slot.
Everything else — quarter views, filters, statistics — is derived from that
graph.

Want to try it? [Open the simulator](/simulation/fifa/seed/) and press _Simulate
preliminary round_.
