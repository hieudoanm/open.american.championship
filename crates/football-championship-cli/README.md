# football-championship-cli

Command-line interface for the Europe / Champions League Swiss-system subset of the unified `football-championship-core` engine. The installed binary is named `champions-league` for compatibility with the former standalone repository.

```bash
cargo run -p football-championship-cli -- new --seed 42
cargo run -p football-championship-cli -- fixtures
cargo run -p football-championship-cli -- simulate
cargo run -p football-championship-cli -- standings
cargo run -p football-championship-cli -- stats
```

State is stored as serialized tournament JSON (default `champions-league.json`). Use `--state <path>` to choose another file, `--random` to sample a field, and `--clubs <csv>` to provide a custom club database.
