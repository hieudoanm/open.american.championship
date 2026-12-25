#!/usr/bin/env python3
"""Scrape the public FIFA API v3 for the 2026 World Cup dataset.

Pulls every endpoint the API exposes for a competition season plus the
Men's World Ranking, and writes a self-contained dataset under out/scrape/:

  competitions.json   seasons.json        stages.json
  matches.json/.csv   match_details.json  match_events.json
  teams.json          stadiums.json       countries.json
  confederations.json rankings.json/.csv

Endpoints (undocumented but stable; verified against api.fifa.com):
  /competitions, /seasons, /stages,
  /calendar/matches, /live/football/{c}/{s}/{st}/{m},
  /timelines/{c}/{s}/{st}/{m}, /teams/{id}, /stadiums/{id},
  /countries, /confederations,
  /fifarankings/rankings/rankingsbyschedule

Known limits of the API:
  - /calendar/matches returns at most `count` results per call and its
    continuation cursor does not advance, so one call with count=500
    must cover the whole season (WC2026 = 104 matches).
  - There is no schedule-discovery endpoint for rankings; pass known
    rankingScheduleId values via --schedules.
  - /calendar/standing and list-style /teams are dead endpoints.

Run:  python3 scrape.py                      # full WC2026 + default ranking
      python3 scrape.py --no-details         # fixtures only, no per-match calls
      python3 scrape.py --schedules FRS_Male_Football_20261118 FRS_Women_Football_20260402
"""

import argparse
import csv
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://api.fifa.com/api/v3"
HERE = Path(__file__).parent
OUT = HERE / "out" / "scrape"
UA = "open.football.championship/0.0.1 (+https://github.com/hieudoanm/open.football.championship)"

# FIFA World Cup 2026 (USA/CAN/MEX).
DEFAULT_COMPETITION = "17"
DEFAULT_SEASON = "285023"
DEFAULT_SCHEDULES = ["FRS_Male_Football_20261118"]
MATCH_COUNT = 500  # hard ceiling; must cover the whole season in one call
DELAY = 0.1  # seconds between requests — be polite to a public API

MATCH_COLUMNS = [
    "id_match",
    "date",
    "local_date",
    "competition",
    "season",
    "stage",
    "group",
    "match_day",
    "home_team_id",
    "home_team",
    "home_score",
    "away_team_id",
    "away_team",
    "away_score",
    "stadium",
    "city",
    "attendance",
    "status",
    "id_competition",
    "id_season",
    "id_stage",
    "id_group",
]


def pick_name(names: list[dict] | None, language: str) -> str:
    """Best locale match from FIFA's [{Locale, Description}] name arrays."""
    if not names:
        return ""
    for entry in names:
        if entry.get("Locale", "").lower().startswith(language.lower()):
            return entry.get("Description", "")
    return names[0].get("Description", "")


def pick_team_name(team: dict | None, language: str) -> str:
    return pick_name((team or {}).get("TeamName"), language) or (
        (team or {}).get("ShortClubName") or ""
    )


def fetch(path: str, params: dict, language: str) -> dict | list | None:
    """GET {API}/{path} with query params; FIFA returns `null` for misses."""
    params = {**params, "language": language}
    query = "&".join(
        f"{k}={urllib.parse.quote(str(v), safe='')}" for k, v in params.items()
    )
    url = f"{API}/{path}?{query}"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def fetch_results(path: str, params: dict, language: str) -> list:
    payload = fetch(path, params, language)
    if payload is None:
        return []
    return payload.get("Results") or []


def dump(out_dir: Path, name: str, data) -> Path:
    path = out_dir / name
    path.write_text(
        json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    return path


def write_csv(path: Path, columns: list[str], rows: list[dict]) -> None:
    with path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def flatten_match(m: dict, language: str) -> dict:
    home, away = m.get("Home") or {}, m.get("Away") or {}
    stadium = m.get("Stadium") or {}
    return {
        "id_match": m.get("IdMatch"),
        "date": m.get("Date"),
        "local_date": m.get("LocalDate"),
        "competition": pick_name(m.get("CompetitionName"), language),
        "season": pick_name(m.get("SeasonName"), language),
        "stage": pick_name(m.get("StageName"), language),
        "group": pick_name(m.get("GroupName"), language),
        "match_day": m.get("MatchDay"),
        "home_team_id": home.get("IdTeam"),
        "home_team": pick_team_name(home, language),
        "home_score": m.get("HomeTeamScore", home.get("Score")),
        "away_team_id": away.get("IdTeam"),
        "away_team": pick_team_name(away, language),
        "away_score": m.get("AwayTeamScore", away.get("Score")),
        "stadium": pick_name(stadium.get("Name"), language),
        "city": pick_name(stadium.get("CityName"), language),
        "attendance": m.get("Attendance") or stadium.get("Capacity"),
        "status": m.get("MatchStatus"),
        "id_competition": m.get("IdCompetition"),
        "id_season": m.get("IdSeason"),
        "id_stage": m.get("IdStage"),
        "id_group": m.get("IdGroup"),
    }


def flatten_event(e: dict, language: str) -> dict:
    return {
        "id_match": e.get("IdMatch"),
        "event_id": e.get("EventId"),
        "timestamp": e.get("Timestamp"),
        "match_minute": e.get("MatchMinute"),
        "period": e.get("Period"),
        "type": pick_name(e.get("TypeLocalized"), language) or e.get("Type"),
        "type_code": e.get("Type"),
        "team_id": e.get("IdTeam"),
        "player_id": e.get("IdPlayer"),
        "player": pick_name(e.get("PlayerName"), language),
        "description": pick_name(e.get("Description"), language)
        or pick_name(e.get("EventDescription"), language),
        "home_goals": e.get("HomeGoals"),
        "away_goals": e.get("AwayGoals"),
        "qualifiers": json.dumps(e.get("Qualifiers") or [], ensure_ascii=False),
    }


def ranking_row(result: dict, language: str) -> dict:
    return {
        "rank": result.get("Rank"),
        "prev_rank": result.get("PrevRank"),
        "movement": result.get("RankingMovement"),
        "team": pick_name(result.get("TeamName"), language),
        "country_code": result.get("IdCountry"),
        "confederation": result.get("ConfederationName"),
        "total_points": result.get("TotalPoints"),
        "prev_points": result.get("PrevPoints"),
        "rated_matches": result.get("RatedMatches"),
        "team_id": result.get("IdTeam"),
        "confederation_id": result.get("IdConfederation"),
        "country_id": result.get("IdCountry"),
        "schedule": result.get("RankingScheduleId"),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--competition", default=DEFAULT_COMPETITION)
    parser.add_argument("--season", default=DEFAULT_SEASON)
    parser.add_argument(
        "--schedules",
        nargs="*",
        default=DEFAULT_SCHEDULES,
        help="rankingScheduleId values to scrape",
    )
    parser.add_argument("--language", default="en")
    parser.add_argument(
        "--no-details",
        action="store_true",
        help="skip per-match live/football and timelines calls",
    )
    parser.add_argument("--no-teams", action="store_true", help="skip /teams lookups")
    parser.add_argument(
        "--out", type=Path, default=OUT, help="output directory (default: %(default)s)"
    )
    parser.add_argument(
        "--delay", type=float, default=DELAY, help="seconds between requests"
    )
    args = parser.parse_args()

    out = args.out
    out.mkdir(parents=True, exist_ok=True)
    lang = args.language
    written: list[Path] = []

    def step(label: str, fn):
        time.sleep(args.delay)
        result = fn()
        n = len(result) if isinstance(result, (list, dict)) else result
        print(f"  {label}: {n if n is not None else 'null'}")
        return result

    # --- competition / season / stage metadata -------------------------------
    competition = step(
        "competition",
        lambda: fetch(f"competitions/{args.competition}", {}, lang),
    )
    competitions = [competition] if isinstance(competition, dict) else []
    seasons = step(
        "seasons",
        lambda: fetch_results(
            "seasons", {"idCompetition": args.competition, "count": 50}, lang
        ),
    )
    stages = step(
        "stages",
        lambda: fetch_results(
            "stages",
            {"idCompetition": args.competition, "idSeason": args.season, "count": 50},
            lang,
        ),
    )
    written += [
        dump(out, "competitions.json", competitions),
        dump(out, "seasons.json", seasons),
        dump(out, "stages.json", stages),
    ]

    # --- matches --------------------------------------------------------------
    matches = step(
        "matches",
        lambda: fetch_results(
            "calendar/matches",
            {
                "idCompetition": args.competition,
                "idSeason": args.season,
                "count": MATCH_COUNT,
            },
            lang,
        ),
    )
    if not matches:
        print(
            "error: no matches returned — check --competition/--season", file=sys.stderr
        )
        sys.exit(1)

    match_rows = [flatten_match(m, lang) for m in matches]
    match_rows.sort(key=lambda r: (r["date"] or "", r["id_match"] or ""))
    matches_path = dump(out, "matches.json", match_rows)
    csv_path = out / "matches.csv"
    write_csv(csv_path, MATCH_COLUMNS, match_rows)
    written += [matches_path, csv_path]
    print(f"  matches.csv: {len(match_rows)} rows")

    # --- per-match detail + events -------------------------------------------
    details, events, event_rows = {}, [], []
    if not args.no_details:
        for m in matches:
            c, s, st, mid = (
                m.get("IdCompetition"),
                m.get("IdSeason"),
                m.get("IdStage"),
                m.get("IdMatch"),
            )
            if not all((c, s, st, mid)):
                continue
            detail = step(
                f"match {mid}",
                lambda c=c, s=s, st=st, mid=mid: fetch(
                    f"live/football/{c}/{s}/{st}/{mid}", {}, lang
                ),
            )
            if isinstance(detail, dict):
                details[mid] = detail
            timeline = step(
                f"events {mid}",
                lambda c=c, s=s, st=st, mid=mid: fetch(
                    f"timelines/{c}/{s}/{st}/{mid}", {}, lang
                ),
            )
            if isinstance(timeline, dict):
                for e in timeline.get("Event") or []:
                    e = dict(e)
                    e["IdMatch"] = mid
                    events.append(e)
                    event_rows.append(flatten_event(e, lang))
        written += [
            dump(out, "match_details.json", details),
            dump(out, "match_events.json", events),
        ]
        ev_csv = out / "match_events.csv"
        EVENT_COLUMNS = list(event_rows[0].keys()) if event_rows else ["id_match"]
        write_csv(ev_csv, EVENT_COLUMNS, event_rows)
        written.append(ev_csv)
        print(f"  match_events.csv: {len(event_rows)} rows")

    # --- reference data --------------------------------------------------------
    team_ids = sorted(
        {r["home_team_id"] for r in match_rows if r["home_team_id"]}
        | {r["away_team_id"] for r in match_rows if r["away_team_id"]}
    )
    teams = []
    if not args.no_teams:
        for tid in team_ids:
            team = step(f"team {tid}", lambda tid=tid: fetch(f"teams/{tid}", {}, lang))
            if isinstance(team, dict):
                teams.append(team)
        written.append(dump(out, "teams.json", teams))

    stadium_ids = sorted(
        {
            (m.get("Stadium") or {}).get("IdStadium")
            for m in matches
            if (m.get("Stadium") or {}).get("IdStadium")
        }
    )
    stadiums = [
        s
        for sid in stadium_ids
        if isinstance(
            s := step(
                f"stadium {sid}", lambda sid=sid: fetch(f"stadiums/{sid}", {}, lang)
            ),
            dict,
        )
    ]
    written.append(dump(out, "stadiums.json", stadiums))

    countries = step(
        "countries", lambda: fetch_results("countries", {"count": 500}, lang)
    )
    confederations = step(
        "confederations", lambda: fetch_results("confederations", {}, lang)
    )
    written += [
        dump(out, "countries.json", countries),
        dump(out, "confederations.json", confederations),
    ]

    # --- rankings ---------------------------------------------------------------
    ranking_rows = []
    for schedule in args.schedules:
        payload = step(
            f"ranking {schedule}",
            lambda schedule=schedule: fetch(
                "fifarankings/rankings/rankingsbyschedule",
                {"rankingScheduleId": schedule},
                lang,
            ),
        )
        if isinstance(payload, dict):
            ranking_rows += [ranking_row(r, lang) for r in payload.get("Results") or []]
    if ranking_rows:
        ranking_rows.sort(key=lambda r: (r["rank"] is None, r["rank"]))
        ranking_csv = out / "rankings.csv"
        RANKING_COLUMNS = [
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
            "schedule",
        ]
        write_csv(ranking_csv, RANKING_COLUMNS, ranking_rows)
        written += [dump(out, "rankings.json", ranking_rows), ranking_csv]

    print(f"\n{len(written)} files -> {out}")
    for p in written:
        print(f"  {p}")


if __name__ == "__main__":
    sys.exit(main())
