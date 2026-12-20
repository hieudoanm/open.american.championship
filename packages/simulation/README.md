# @open.american.championship/simulation

Deterministic American football championship engine — pure TypeScript, zero
runtime dependencies, DOM-free. Consumed by `@open.american.championship/landing`
as a workspace dependency.

> Rust rewrite: `crates/american-champion-core` is the behaviorally exact Rust
> port of this package, and `crates/american-champion-wasm` exposes it through
> WebAssembly. This TypeScript package remains the engine currently consumed by
> the landing application.

## What it owns

- **51-team ranking snapshot** (`src/american-rankings.ts`, generated — do not
  hand-edit): 45 FIFA-ranked CONCACAF + CONMEBOL associations plus 6 estimated
  non-FIFA CONCACAF members (`rankingType: 'ESTIMATED'`).
- **Match model** (`match.ts`): FIFA-rank/points-derived team ratings →
  expected goals → seeded Poisson goals; decisive mode adds extra time and
  goalkeeper-rated penalties.
- **Round-robin league** (`league.ts`): circle-method schedule, per-match /
  per-round / whole-league simulation, standings, champion.
- **American Cup** (`cup.ts`): 51 teams — seeds 1–13 auto-advance to the round
  of 32, seeds 14–51 play 19 qualifying ties, then a seeded single-elimination
  bracket (50 matches).
- **Three Division League** (`divisions3.ts`): Divisions A(16)/B(16)/C(19)
  round robins (411 matches) plus a 24-match knockout — 2+1 promotion
  playoffs for B/C, loser-fed relegation playoffs in every division, and a
  Division A championship bracket where positions 7–10 playoff for the last
  two quarter-final places.
- **Four Division League** (`divisions.ts`): Divisions A(13)/B(13)/C(13)/D(12)
  round robins (300 matches) plus a 26-match knockout — promotion playoffs for
  B–D positions 3–6, loser-fed relegation playoffs in every division, and
  championship playoffs and semi-finals for Division A.

## Formats at a glance

| Creator                             | Teams | Matches  | Structure                                                    |
| ----------------------------------- | ----- | -------- | ------------------------------------------------------------ |
| `createLeague`                      | any   | n(n−1)/2 | single round robin, one bye per round for odd counts         |
| `createAmericanCup`                 | 51    | 50       | qualifying (19) → R32 → R16 → QF → SF → F                    |
| `createAmericanThreeDivisionLeague` | 51    | 411 + 24 | 3 seeded divisions; movement playoffs + championship bracket |
| `createAmericanDivisionalLeague`    | 51    | 300 + 26 | 4 seeded divisions; promote/relegate + championship knockout |

## Determinism

All randomness derives from `${tournamentSeed}:${matchId}` via `createRng` —
identical seeds reproduce identical tournaments. Never use `Math.random()` or
wall-clock time in this package.

## Usage

```ts
import {
  AMERICAN_TEAMS,
  createAmericanCup,
  createAmericanDivisionalLeague,
  simulateWholeAmericanCup,
  americanCupInfo
} from '@open.american.championship/simulation';

const cup = simulateWholeAmericanCup(createAmericanCup('my-seed'));
console.log(americanCupInfo(cup)); // matchesPlayed, championTeamId, …
```

All functions are pure: they take tournament objects and return new ones;
callers own state and persistence (browser localStorage lives in the landing).

## Commands

```bash
pnpm --filter @open.american.championship/simulation build        # tsc → dist/
pnpm --filter @open.american.championship/simulation typecheck    # tsc --noEmit
pnpm --filter @open.american.championship/simulation test         # vitest
pnpm --filter @open.american.championship/simulation lint         # eslint
# or from the repo root: pnpm build / typecheck / test / lint
```

## Conventions

- ESM only (`"type": "module"`); internal imports use `.js` specifiers.
- Strict TypeScript, no `any`; eslint enforces `T[]` over `Array<T>`.
- All matches are neutral — no home/away concept.
- Regenerate `american-rankings.ts` via `pnpm rankings:sync` from the repo
  root (`uv run python sync_american.py` in `packages/data`); see
  `packages/data/AGENTS.md`.
