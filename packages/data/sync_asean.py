#!/usr/bin/env python3
"""Extract the 11 ASEAN associations into the ASEAN dataset."""

import os
import sys
from pathlib import Path

from rankings_source import load_rankings, write_team_outputs

ROOT = Path(__file__).resolve().parents[2]
DATA = Path(__file__).resolve().parent
SOURCE_PATH = Path(
    os.environ.get(
        "FIFA_RANKINGS_JSON",
        ROOT.parent / "open.fifa.world.cup/packages/landing/src/data/rankings.json",
    )
)
CORE_JSON_OUTPUT = ROOT / "crates/football-championship-core/data/asean_teams.json"
METADATA_OUTPUT = ROOT / "crates/football-championship-core/data/ranking_metadata.json"
CANONICAL_METADATA_OUTPUT = DATA / "json/ranking_metadata.json"
CSV_OUTPUT = DATA / "csv/asean_teams.csv"
JSON_OUTPUT = DATA / "json/asean_teams.json"

ASEAN_NAMES = [
    "Vietnam",
    "Thailand",
    "Indonesia",
    "Malaysia",
    "Philippines",
    "Singapore",
    "Myanmar",
    "Cambodia",
    "Laos",
    "Brunei",
    "Timor-Leste",
]


def main() -> int:
    rows, source, snapshot = load_rankings(SOURCE_PATH)
    by_name = {row["name"]: row for row in rows}
    missing = [name for name in ASEAN_NAMES if name not in by_name]
    if missing:
        raise ValueError(f"missing ASEAN association: {missing[0]}")
    teams = sorted((dict(by_name[name]) for name in ASEAN_NAMES), key=lambda row: row["fifaRank"])
    if len(teams) != 11:
        raise ValueError("incomplete ASEAN ranking extraction")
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
    print(f"Wrote {len(teams)} ASEAN rankings from {SOURCE_PATH}")
    print(f"Snapshot: {snapshot}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
