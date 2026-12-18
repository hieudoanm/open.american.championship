# 00 — Overview

**open.american.championship** is a deterministic American football
championship simulator. It follows the same architecture as the sibling
`open.*.championship` projects: a frozen FIFA world-ranking snapshot, a
framework-free TypeScript engine, and a static Next.js site.

## Field

The field is the 45 CONCACAF + CONMEBOL member associations from the frozen
FIFA world-ranking snapshot (2026-11-18), synced by `packages/data`.

## Status

Scaffold: workspace, engine (deterministic RNG + Poisson match simulation +
round-robin league), 45-team ranking snapshot, landing shell. Tournament
formats land next.
