#!/usr/bin/env python3
"""Extract every CONCACAF and CONMEBOL association from open.fifa.world.cup's
frozen FIFA ranking snapshot and regenerate the derived data products:

  - csv/american_teams.csv      — flat CSV for spreadsheets
  - json/american_teams.json    — JSON mirror synced to the landing
  - crates/football-championship-core/data/american_teams.json — embedded Rust engine data

Default input is the sibling checkout used as this project's upstream data
source. Override with FIFA_RANKINGS_JSON=/path/to/rankings.json.
"""

import csv
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = Path(__file__).resolve().parent
SOURCE_PATH = Path(
    os.environ.get(
        "FIFA_RANKINGS_JSON",
        ROOT.parent
        / "open.fifa.world.cup/packages/landing/src/data/rankings.json",
    )
)
CSV_OUTPUT = DATA / "csv/american_teams.csv"
JSON_OUTPUT = DATA / "json/american_teams.json"
RUST_JSON_OUTPUT = ROOT / "crates/football-championship-core/data/american_teams.json"

CONFEDERATIONS = {"CONCACAF", "CONMEBOL"}

# CONCACAF has 41 member associations, but six are not FIFA members and are
# therefore absent from the FIFA world-ranking snapshot. Their positions are
# estimates interpolated beside similarly ranked CONCACAF teams, informed by
# the Concacaf Ranking Index. They are explicitly marked ESTIMATED throughout
# the data pipeline so the UI never presents them as official FIFA ranks.
ESTIMATED_NON_FIFA_TEAMS = [
    {
        "id": "concacaf-mtq",
        "fifaTeamId": "concacaf-mtq",
        "name": "Martinique",
        "countryCode": "MTQ",
        "confederation": "CONCACAF",
        "fifaRank": 129.5,
        "previousRank": 129.5,
        "totalPoints": 1130.0,
        "ratedMatches": 0,
        "flagUrl": "",
        "rankingType": "ESTIMATED",
    },
    {
        "id": "concacaf-glp",
        "fifaTeamId": "concacaf-glp",
        "name": "Guadeloupe",
        "countryCode": "GLP",
        "confederation": "CONCACAF",
        "fifaRank": 133.5,
        "previousRank": 133.5,
        "totalPoints": 1095.0,
        "ratedMatches": 0,
        "flagUrl": "",
        "rankingType": "ESTIMATED",
    },
    {
        "id": "concacaf-guf",
        "fifaTeamId": "concacaf-guf",
        "name": "French Guiana",
        "countryCode": "GUF",
        "confederation": "CONCACAF",
        "fifaRank": 161.5,
        "previousRank": 161.5,
        "totalPoints": 990.0,
        "ratedMatches": 0,
        "flagUrl": "",
        "rankingType": "ESTIMATED",
    },
    {
        "id": "concacaf-sma",
        "fifaTeamId": "concacaf-sma",
        "name": "Sint Maarten",
        "countryCode": "SMA",
        "confederation": "CONCACAF",
        "fifaRank": 172.1,
        "previousRank": 172.1,
        "totalPoints": 940.0,
        "ratedMatches": 0,
        "flagUrl": "",
        "rankingType": "ESTIMATED",
    },
    {
        "id": "concacaf-smn",
        "fifaTeamId": "concacaf-smn",
        "name": "Saint Martin",
        "countryCode": "SMN",
        "confederation": "CONCACAF",
        "fifaRank": 172.2,
        "previousRank": 172.2,
        "totalPoints": 935.0,
        "ratedMatches": 0,
        "flagUrl": "",
        "rankingType": "ESTIMATED",
    },
    {
        "id": "concacaf-bon",
        "fifaTeamId": "concacaf-bon",
        "name": "Bonaire",
        "countryCode": "BON",
        "confederation": "CONCACAF",
        "fifaRank": 172.3,
        "previousRank": 172.3,
        "totalPoints": 930.0,
        "ratedMatches": 0,
        "flagUrl": "",
        "rankingType": "ESTIMATED",
    },
]


def clean_number(value):
    number = float(value)
    return int(number) if number.is_integer() else number


def parse_upstream_row(row):
    team_id = str(row["team_id"])
    return {
        "id": f"fifa-{team_id}",
        "fifaTeamId": team_id,
        "name": row["team"],
        "countryCode": row["country_code"],
        "confederation": row["confederation"],
        "fifaRank": clean_number(row["rank"]),
        "previousRank": clean_number(row["prev_rank"]),
        "totalPoints": row["total_points"],
        "ratedMatches": int(row["rated_matches"]),
        "flagUrl": f"https://api.fifa.com/api/v3/picture/flags-sq-2/{row['country_code']}",
        "rankingType": "FIFA",
    }


def parse_normalized_row(row):
    team = dict(row)
    team["rankingType"] = team.get("rankingType", "FIFA")
    return team


def main() -> int:
    payload = json.loads(SOURCE_PATH.read_text())
    if isinstance(payload, dict):
        schedule_id = str(payload.get("schedule", ""))
        rows = payload["rankings"]
        teams = [
            parse_upstream_row(row)
            for row in rows
            if row["confederation"] in CONFEDERATIONS
        ]
    else:
        schedule_id = ""
        teams = [
            parse_normalized_row(row)
            for row in payload
            if row["confederation"] in CONFEDERATIONS
        ]

    date_match = re.search(r"(\d{4})(\d{2})(\d{2})$", schedule_id)
    snapshot_date = (
        f"{date_match.group(1)}-{date_match.group(2)}-{date_match.group(3)}"
        if date_match
        else "unknown"
    )
    teams.extend(ESTIMATED_NON_FIFA_TEAMS)
    teams.sort(key=lambda t: t["fifaRank"])
    if len(teams) != 51 or any(v is None for t in teams for v in t.values()):
        raise ValueError("incomplete American ranking extraction")

    CSV_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    JSON_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with CSV_OUTPUT.open("w", newline="") as fh:
        writer = csv.DictWriter(
            fh, fieldnames=list(teams[0].keys()), lineterminator="\n"
        )
        writer.writeheader()
        writer.writerows(teams)

    json_output = json.dumps(teams, indent=2) + "\n"
    JSON_OUTPUT.write_text(json_output)
    RUST_JSON_OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    RUST_JSON_OUTPUT.write_text(json_output)

    print(f"Wrote {len(teams)} American (41 CONCACAF + 10 CONMEBOL) rankings from {SOURCE_PATH}")
    print("Includes six ESTIMATED non-FIFA CONCACAF associations; all others use official FIFA rows.")
    print(f"Snapshot: {snapshot_date}")
    print(f"Outputs: {CSV_OUTPUT}, {JSON_OUTPUT}, {RUST_JSON_OUTPUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
