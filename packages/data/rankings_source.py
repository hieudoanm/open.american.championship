"""Shared loaders and writers for frozen FIFA ranking JSON snapshots."""

import csv
import json
import re
from pathlib import Path

API_SOURCE_TEMPLATE = "https://api.fifa.com/api/v3/fifarankings/rankings/rankingsbyschedule?rankingScheduleId={schedule}&language=en"


def clean_number(value):
    number = float(value)
    return int(number) if number.is_integer() else number


def canonical_source(schedule: str) -> str:
    return API_SOURCE_TEMPLATE.format(schedule=schedule) if schedule else "unknown"


def snapshot_date(schedule: str) -> str:
    match = re.search(r"(\d{4})(\d{2})(\d{2})$", schedule or "")
    if not match:
        return "unknown"
    return f"{match.group(1)}-{match.group(2)}-{match.group(3)}"


def parse_upstream_row(row):
    team_id = str(row["team_id"])
    country_code = row["country_code"]
    return {
        "id": f"fifa-{team_id}",
        "fifaTeamId": team_id,
        "name": row["team"],
        "countryCode": country_code,
        "confederation": row["confederation"],
        "fifaRank": clean_number(row["rank"]),
        "previousRank": clean_number(row["prev_rank"]),
        "totalPoints": float(row["total_points"]),
        "ratedMatches": int(row["rated_matches"]),
        "flagUrl": f"https://api.fifa.com/api/v3/picture/flags-sq-2/{country_code}",
    }


def normalize_row(row):
    if "team_id" in row or "prev_rank" in row:
        return parse_upstream_row(row)
    team = dict(row)
    team["fifaRank"] = clean_number(team["fifaRank"])
    team["previousRank"] = clean_number(team["previousRank"])
    team["totalPoints"] = float(team["totalPoints"])
    team["ratedMatches"] = int(team["ratedMatches"])
    return team


def load_rankings(path: Path):
    """Return `(rows, source, snapshot_date)` from upstream or normalized JSON."""
    try:
        payload = json.loads(path.read_text())
    except (OSError, json.JSONDecodeError) as exc:
        raise ValueError(f"could not read ranking provenance from {path}") from exc

    if isinstance(payload, dict) and isinstance(payload.get("rankings"), list):
        schedule = str(payload.get("schedule", ""))
        rows = [parse_upstream_row(row) for row in payload["rankings"]]
        return rows, canonical_source(schedule), snapshot_date(schedule)
    if isinstance(payload, list):
        rows = [normalize_row(row) for row in payload]
        return rows, "unknown", "unknown"
    raise ValueError(f"could not read ranking provenance from {path}")


def write_team_outputs(
    teams,
    csv_output: Path,
    json_output: Path,
    core_json_output: Path,
    *,
    source: str | None = None,
    snapshot: str | None = None,
    metadata_output: Path | None = None,
    canonical_metadata_output: Path | None = None,
):
    csv_output.parent.mkdir(parents=True, exist_ok=True)
    json_output.parent.mkdir(parents=True, exist_ok=True)
    core_json_output.parent.mkdir(parents=True, exist_ok=True)

    with csv_output.open("w", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(teams[0].keys()), lineterminator="\n")
        writer.writeheader()
        writer.writerows(teams)

    output = json.dumps(teams, indent=2) + "\n"
    json_output.write_text(output)
    core_json_output.write_text(output)

    if metadata_output is not None and canonical_metadata_output is not None:
        metadata_output.parent.mkdir(parents=True, exist_ok=True)
        canonical_metadata_output.parent.mkdir(parents=True, exist_ok=True)
        metadata = json.dumps(
            {"source": source or "unknown", "snapshotDate": snapshot or "unknown"},
            indent=2,
        ) + "\n"
        metadata_output.write_text(metadata)
        canonical_metadata_output.write_text(metadata)
