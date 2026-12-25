#!/usr/bin/env python3
"""Build the canonical normalized 211-association FIFA dataset."""

import os
import sys
from pathlib import Path

from rankings_source import load_rankings, write_team_outputs

ROOT = Path(__file__).resolve().parents[2]
DATA = Path(__file__).resolve().parent
SOURCE_PATH = Path(
    os.environ.get(
        "FIFA_RANKINGS_JSON",
        DATA / "json/rankings.json",
    )
)
CORE_JSON_OUTPUT = ROOT / "crates/football-championship-core/data/fifa_teams.json"
METADATA_OUTPUT = ROOT / "crates/football-championship-core/data/ranking_metadata.json"
CANONICAL_METADATA_OUTPUT = DATA / "json/ranking_metadata.json"
CSV_OUTPUT = DATA / "csv/fifa_teams.csv"
JSON_OUTPUT = DATA / "json/fifa_teams.json"


def main() -> int:
    rows, source, snapshot = load_rankings(SOURCE_PATH)
    teams = sorted(rows, key=lambda row: row["fifaRank"])
    if len(teams) != 211:
        raise ValueError(f"incomplete FIFA ranking extraction: expected 211, got {len(teams)}")
    write_team_outputs(
        teams,
        CSV_OUTPUT,
        JSON_OUTPUT,
        CORE_JSON_OUTPUT,
        source=source,
        snapshot=snapshot,
        metadata_output=METADATA_OUTPUT,
        canonical_metadata_output=CANONICAL_METADATA_OUTPUT,
    )
    print(f"Wrote {len(teams)} FIFA rankings from {SOURCE_PATH}")
    print(f"Snapshot: {snapshot}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
