#!/usr/bin/env python3
"""Extract every CONCACAF and CONMEBOL association from open.fifa.world.cup's
frozen FIFA ranking snapshot and regenerate the derived data products:

  - csv/american_teams.csv      — flat CSV for spreadsheets
  - json/american_teams.json    — JSON mirror synced to the landing
  - packages/simulation/src/american-rankings.ts — generated TypeScript engine data
  - crates/american-champion-core/data/american_teams.json — embedded Rust engine data

Default input is the sibling checkout used as this project's upstream data
source. Override with FIFA_RANKINGS_TS=/path/to/rankings.ts.
"""

import csv
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DATA = Path(__file__).resolve().parent
SOURCE_PATH = Path(
    os.environ.get(
        "FIFA_RANKINGS_TS",
        ROOT.parent / "open.fifa.world.cup/packages/simulation/src/rankings.ts",
    )
)
TS_OUTPUT = ROOT / "packages/simulation/src/american-rankings.ts"
CSV_OUTPUT = DATA / "csv/american_teams.csv"
JSON_OUTPUT = DATA / "json/american_teams.json"
RUST_JSON_OUTPUT = ROOT / "crates/american-champion-core/data/american_teams.json"

CONFEDERATIONS = {"CONCACAF", "CONMEBOL"}
STRING_FIELDS = ["id", "fifaTeamId", "countryCode", "flagUrl"]
NUMBER_FIELDS = ["fifaRank", "previousRank", "totalPoints", "ratedMatches"]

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


def field(block: str, name: str, kind: str):
    pattern = rf"{name}: '([^']*)'" if kind == "str" else rf"{name}: ([0-9.]+)"
    match = re.search(pattern, block)
    if not match:
        raise ValueError(f"missing field {name}")
    return match.group(1) if kind == "str" else float(match.group(1))


def parse_team(block: str):
    team = {f: field(block, f, "str") for f in STRING_FIELDS}
    team["name"] = field(block, "name", "str")
    team["confederation"] = field(block, "confederation", "str")
    team.update({f: field(block, f, "num") for f in NUMBER_FIELDS})

    def num(field_name: str):
        value = team[field_name]
        return int(value) if float(value).is_integer() else value

    return {
        "id": team["id"],
        "fifaTeamId": team["fifaTeamId"],
        "name": team["name"],
        "countryCode": team["countryCode"],
        "confederation": team["confederation"],
        "fifaRank": num("fifaRank"),
        "previousRank": num("previousRank"),
        "totalPoints": team["totalPoints"],
        "ratedMatches": int(team["ratedMatches"]),
        "flagUrl": team["flagUrl"],
        "rankingType": "FIFA",
    }


def main() -> int:
    source = SOURCE_PATH.read_text()
    ranking_source = re.search(
        r"export const RANKING_SOURCE =\s*'([^']+)'", source
    )
    snapshot_date = re.search(
        r"export const RANKING_SNAPSHOT_DATE = '([^']+)'", source
    )
    if not ranking_source or not snapshot_date:
        raise ValueError(f"could not read ranking provenance from {SOURCE_PATH}")

    # Team blocks are flat objects — grab every block tagged CONCACAF or CONMEBOL.
    teams = [
        parse_team(block)
        for block in re.findall(r"\{[^{}]*\}", source)
        if re.search(r"confederation: '(CONCACAF|CONMEBOL)'", block)
    ]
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

    body = f"""import type {{ AmericanTeam }} from './types.js';

// GENERATED BY packages/data/sync_american.py — do not hand-edit.
// Upstream: open.fifa.world.cup/packages/simulation/src/rankings.ts
export const RANKING_SOURCE = '{ranking_source.group(1)}';
export const RANKING_SNAPSHOT_DATE = '{snapshot_date.group(1)}';
export const AMERICAN_TEAM_COUNT = {len(teams)};

export const AMERICAN_TEAMS: readonly AmericanTeam[] = {json.dumps(teams, indent=2)};
"""
    TS_OUTPUT.write_text(body)
    subprocess.run(
        ["pnpm", "exec", "prettier", "--write", str(TS_OUTPUT), "--log-level", "warn"],
        cwd=ROOT,
        check=True,
    )

    print(f"Wrote {len(teams)} American (41 CONCACAF + 10 CONMEBOL) rankings from {SOURCE_PATH}")
    print("Includes six ESTIMATED non-FIFA CONCACAF associations; all others use official FIFA rows.")
    print(f"Snapshot: {snapshot_date.group(1)}")
    print(f"Outputs: {CSV_OUTPUT}, {JSON_OUTPUT}, {TS_OUTPUT}, {RUST_JSON_OUTPUT}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
