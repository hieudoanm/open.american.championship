# 00 — Overview

**open.american.championship** is a deterministic American football
championship simulator. It follows the same architecture as the sibling
`open.*.championship` projects: a frozen FIFA world-ranking snapshot, a
framework-free TypeScript engine, and a static Next.js site.

## Field

Tournament formats will cover the American confederations (CONCACAF and
CONMEBOL member associations) once the `packages/data` sync pipeline lands.

## Status

Scaffold: workspace, engine shell (deterministic RNG + Poisson match
simulation + round-robin league), landing shell, and data package stub.
