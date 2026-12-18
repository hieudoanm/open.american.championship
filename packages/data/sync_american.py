#!/usr/bin/env python3
"""Sync the American (CONCACAF + CONMEBOL) associations from the sibling
open.fifa.world.cup ranking snapshot into csv/, json/, and the generated
packages/simulation/src/american-rankings.ts.

TODO: implement once the team list is decided. Mirror the structure of
open.asian.championship/packages/data/sync_asian.py.
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA_DIR = Path(__file__).resolve().parent


def main() -> None:
    out_json = DATA_DIR / "json" / "american_teams.json"
    out_json.parent.mkdir(parents=True, exist_ok=True)
    if not out_json.exists():
        out_json.write_text("[]
")
    print(f"wrote {out_json} (stub — implement sync)")


if __name__ == "__main__":
    main()
