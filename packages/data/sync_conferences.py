#!/usr/bin/env python3
"""Build the 47-team AFC conference championship dataset."""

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
CORE_JSON_OUTPUT = ROOT / "crates/football-championship-core/data/conference_teams.json"
METADATA_OUTPUT = ROOT / "crates/football-championship-core/data/ranking_metadata.json"
CANONICAL_METADATA_OUTPUT = DATA / "json/ranking_metadata.json"
CSV_OUTPUT = DATA / "csv/conference_teams.csv"
JSON_OUTPUT = DATA / "json/conference_teams.json"

DISPLAY_NAMES = {
    "IR Iran": "Iran",
    "Korea Republic": "South Korea",
    "China PR": "China",
    "DPR Korea": "North Korea",
    "Kyrgyz Republic": "Kyrgyzstan",
    "Macau, China": "Macau",
}


def display_row(row):
    team = dict(row)
    team["name"] = DISPLAY_NAMES.get(team["name"], team["name"])
    return team


def northern_mariana_row():
    return {
        "id": "afc-nmi",
        "fifaTeamId": "nmi",
        "name": "Northern Mariana Islands",
        "countryCode": "NMI",
        "confederation": "AFC",
        "fifaRank": 212,
        "previousRank": 212,
        "totalPoints": 700.0,
        "ratedMatches": 0,
        "flagUrl": "https://api.fifa.com/api/v3/picture/flags-sq-2/NMI",
    }


def main() -> int:
    rows, source, snapshot = load_rankings(SOURCE_PATH)
    afc = [display_row(row) for row in rows if row["confederation"] == "AFC"]
    if len(afc) != 46:
        raise ValueError(f"expected 46 FIFA-ranked AFC associations; got {len(afc)}")
    teams = sorted([*afc, northern_mariana_row()], key=lambda row: row["fifaRank"])
    if len(teams) != 47:
        raise ValueError("incomplete conference ranking extraction")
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
    print(f"Wrote {len(teams)} conference rankings from {SOURCE_PATH}")
    print(f"Snapshot: {snapshot}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
