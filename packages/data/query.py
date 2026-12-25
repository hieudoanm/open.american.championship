#!/usr/bin/env python3
"""Fetch FIFA/Coca-Cola Men's World Ranking and save CSV + JSON.

Hits the public FIFA API v3 rankings endpoint and writes one row per team:

  out/rankings.csv  — flat table, one row per ranked team
  out/rankings.json — same records plus the raw API response metadata

Run:  python3 query.py            # default schedule + language
      python3 query.py --schedule FRS_Male_Football_20261118 --language en
"""

import argparse
import csv
import json
import sys
import urllib.request
from pathlib import Path

API = "https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule"
DEFAULT_SCHEDULE = "FRS_Male_Football_20261118"
HERE = Path(__file__).parent
OUT = HERE / "out"
# Committed copy consumed by the landing site via static import.
CANONICAL_JSON = HERE / "json" / "rankings.json"
LANDING_JSON = HERE.parent / "landing" / "src" / "data" / "rankings.json"

# CSV column order — stable contract for downstream consumers.
COLUMNS = [
    "rank",
    "prev_rank",
    "movement",
    "team",
    "country_code",
    "confederation",
    "total_points",
    "prev_points",
    "rated_matches",
    "team_id",
    "confederation_id",
    "country_id",
]


def localized_name(team_names: list[dict], language: str) -> str:
    """Pick the best locale match, falling back to the first entry."""
    if not team_names:
        return ""
    for entry in team_names:
        if entry.get("Locale", "").startswith(language):
            return entry.get("Description", "")
    return team_names[0].get("Description", "")


def fetch(schedule: str, language: str) -> dict:
    url = f"{API}?rankingScheduleId={schedule}&language={language}"
    req = urllib.request.Request(
        url, headers={"User-Agent": "open.football.championship/0.0.1"}
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def flatten(result: dict, language: str) -> dict:
    return {
        "rank": result.get("Rank"),
        "prev_rank": result.get("PrevRank"),
        "movement": result.get("RankingMovement"),
        "team": localized_name(result.get("TeamName") or [], language),
        "country_code": result.get("IdCountry"),
        "confederation": result.get("ConfederationName"),
        "total_points": result.get("TotalPoints"),
        "prev_points": result.get("PrevPoints"),
        "rated_matches": result.get("RatedMatches"),
        "team_id": result.get("IdTeam"),
        "confederation_id": result.get("IdConfederation"),
        "country_id": result.get("IdCountry"),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--schedule",
        default=DEFAULT_SCHEDULE,
        help="rankingScheduleId (default: %(default)s)",
    )
    parser.add_argument(
        "--language", default="en", help="API language parameter (default: %(default)s)"
    )
    parser.add_argument(
        "--out", type=Path, default=OUT, help="output directory (default: %(default)s)"
    )
    args = parser.parse_args()

    payload = fetch(args.schedule, args.language)
    results = payload.get("Results") or []
    if not results:
        print("error: API returned no Results", file=sys.stderr)
        sys.exit(1)

    rows = sorted(
        (flatten(r, args.language) for r in results),
        key=lambda r: (r["rank"] is None, r["rank"]),
    )

    args.out.mkdir(parents=True, exist_ok=True)
    csv_path = args.out / "rankings.csv"
    json_path = args.out / "rankings.json"

    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)

    payload = {
        "schedule": args.schedule,
        "language": args.language,
        "count": len(rows),
        "rankings": rows,
    }
    text = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"

    json_path.write_text(text, encoding="utf-8")
    CANONICAL_JSON.parent.mkdir(parents=True, exist_ok=True)
    CANONICAL_JSON.write_text(text, encoding="utf-8")
    LANDING_JSON.parent.mkdir(parents=True, exist_ok=True)
    LANDING_JSON.write_text(text, encoding="utf-8")

    print(f"{len(rows)} teams -> {csv_path} + {json_path} + {CANONICAL_JSON} + {LANDING_JSON}")


if __name__ == "__main__":
    sys.exit(main())
