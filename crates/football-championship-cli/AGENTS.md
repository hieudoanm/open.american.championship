# AGENTS.md — crates/football-championship-cli

Thin command-line shell over the Europe Swiss-system engine in `football-championship-core`. The binary remains named `champions-league` for compatibility with the former standalone Champions League CLI.

## Rules

- Keep all competition logic in `football-championship-core::europe`; this crate only parses commands, reads/writes tournament JSON state, and prints text/JSON output.
- Default state file is `champions-league.json`; users can override it with `--state`.
- Commands: `new`, `fixtures`, `simulate`, `result`, `standings`, `stats`, `info`, `export`. `--random` samples 32 clubs from the curated embedded database; custom `--clubs` input uses the same CSV schema as `crates/football-championship-core/data/europe_default_clubs.csv`.
- Deterministic behavior is inherited from core — do not add wall-clock, system entropy, or unordered iteration that can affect output.

## Validation

```bash
cargo test -p football-championship-cli
cargo clippy -p football-championship-cli --all-targets -- -D warnings
```

Coverage is enforced by the root `./scripts/test-rust-coverage.sh` at 80% lines.
