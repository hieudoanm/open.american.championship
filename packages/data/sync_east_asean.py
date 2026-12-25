#!/usr/bin/env python3
"""Build the 20-team East Asia + ASEAN dataset."""

import json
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
CORE_JSON_OUTPUT = ROOT / "crates/football-championship-core/data/east_asia_teams.json"
METADATA_OUTPUT = ROOT / "crates/football-championship-core/data/ranking_metadata.json"
CANONICAL_METADATA_OUTPUT = DATA / "json/ranking_metadata.json"
CSV_OUTPUT = DATA / "csv/east_asia_teams.csv"
JSON_OUTPUT = DATA / "json/east_asia_teams.json"
ASEAN_JSON = DATA / "json/asean_teams.json"

EAST_ASIA_NAMES = {
    "Japan": "Japan",
    "Korea Republic": "South Korea",
    "China PR": "China",
    "DPR Korea": "North Korea",
    "Hong Kong": "Hong Kong",
    "Chinese Taipei": "Chinese Taipei",
    "Mongolia": "Mongolia",
    "Macau, China": "Macau",
    "Guam": "Guam",
}


def extract_team(rows, fifa_name: str, display_name: str):
    for row in rows:
        if row["name"] == fifa_name:
            team = dict(row)
            team["name"] = display_name
            return team
    raise ValueError(f"missing East Asian association: {fifa_name}")


def main() -> int:
    rows, source, snapshot = load_rankings(SOURCE_PATH)
    if not ASEAN_JSON.exists():
        raise ValueError(f"missing {ASEAN_JSON} — run `uv run python sync_asean.py` first")
    teams = json.loads(ASEAN_JSON.read_text())
    teams += [extract_team(rows, fifa_name, display_name) for fifa_name, display_name in EAST_ASIA_NAMES.items()]
    teams.sort(key=lambda row: row["fifaRank"])
    if len(teams) != 20:
        raise ValueError(f"incomplete East Asia + ASEAN ranking extraction: expected 20, got {len(teams)}")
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
    print(f"Wrote {len(teams)} East Asia + ASEAN rankings from {SOURCE_PATH}")
    print(f"Snapshot: {snapshot}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
