import contextlib
import csv
import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import rankings_source
import sync_american
import sync_asean
import sync_asian
import sync_conferences
import sync_east_asean
import sync_europe
import sync_fifa

DATA_DIR = Path(__file__).resolve().parents[1]
ASIAN_ROWS = json.loads((DATA_DIR / "json/asian_teams.json").read_text())


def upstream_row(row):
    return {
        "rank": row["fifaRank"],
        "prev_rank": row["previousRank"],
        "team": row["name"],
        "country_code": row["countryCode"],
        "confederation": row["confederation"],
        "total_points": row["totalPoints"],
        "rated_matches": row["ratedMatches"],
        "team_id": row["fifaTeamId"],
    }


def upstream_payload():
    rows = [upstream_row(row) for row in ASIAN_ROWS]
    rows.append(
        {
            "rank": 1,
            "prev_rank": 1,
            "team": "Test Non AFC",
            "country_code": "TNA",
            "confederation": "UEFA",
            "total_points": 1500.0,
            "rated_matches": 100,
            "team_id": "999999",
        }
    )
    return {
        "schedule": "FRS_Male_Football_20261118",
        "language": "en",
        "count": len(rows),
        "rankings": rows,
    }


@contextlib.contextmanager
def patched_outputs(module, tmp: Path, stem: str, source: Path):
    csv_output = tmp / "csv" / f"{stem}_teams.csv"
    json_output = tmp / "json" / f"{stem}_teams.json"
    core_output = tmp / "core" / f"{stem}_teams.json"
    metadata_output = tmp / "core" / "ranking_metadata.json"
    canonical_metadata = tmp / "json" / "ranking_metadata.json"
    patches = [
        patch.object(module, "SOURCE_PATH", source),
        patch.object(module, "CSV_OUTPUT", csv_output),
        patch.object(module, "JSON_OUTPUT", json_output),
        patch.object(module, "CORE_JSON_OUTPUT", core_output),
        patch.object(module, "METADATA_OUTPUT", metadata_output),
        patch.object(module, "CANONICAL_METADATA_OUTPUT", canonical_metadata),
    ]
    if hasattr(module, "ASEAN_JSON"):
        patches.append(patch.object(module, "ASEAN_JSON", tmp / "json/asean_teams.json"))
    for path in [csv_output, json_output, core_output, metadata_output, canonical_metadata]:
        path.parent.mkdir(parents=True, exist_ok=True)
    with contextlib.ExitStack() as stack:
        for item in patches:
            stack.enter_context(item)
        yield {
            "csv": csv_output,
            "json": json_output,
            "core": core_output,
            "metadata": metadata_output,
            "canonical_metadata": canonical_metadata,
        }


def run_main(module) -> None:
    with contextlib.redirect_stdout(io.StringIO()):
        assert module.main() == 0


def american_upstream_payload():
    rows = []
    for index in range(35):
        rows.append(
            {
                "rank": index + 1,
                "prev_rank": index + 1,
                "team": f"CONCACAF Team {index + 1}",
                "country_code": f"C{index:02d}",
                "confederation": "CONCACAF",
                "total_points": 1400.0 - index,
                "rated_matches": 10,
                "team_id": str(100000 + index),
            }
        )
    for index in range(10):
        rows.append(
            {
                "rank": index + 36,
                "prev_rank": index + 36,
                "team": f"CONMEBOL Team {index + 1}",
                "country_code": f"S{index:02d}",
                "confederation": "CONMEBOL",
                "total_points": 1300.0 - index,
                "rated_matches": 10,
                "team_id": str(200000 + index),
            }
        )
    return {"schedule": "FRS_Male_Football_20261118", "rankings": rows}

def fifa_upstream_payload(count=211):
    rows = []
    for index in range(count):
        rows.append(
            {
                "rank": index + 1,
                "prev_rank": index + 1,
                "team": f"FIFA Team {index + 1}",
                "country_code": f"F{index:03d}",
                "confederation": "UEFA" if index % 2 else "AFC",
                "total_points": 2000.0 - index,
                "rated_matches": 10,
                "team_id": str(300000 + index),
            }
        )
    return {"schedule": "FRS_Male_Football_20261118", "rankings": rows}


@contextlib.contextmanager
def patched_american_outputs(tmp: Path, source: Path):
    csv_output = tmp / "csv/american_teams.csv"
    json_output = tmp / "json/american_teams.json"
    rust_output = tmp / "core/american_teams.json"
    for path in [csv_output, json_output, rust_output]:
        path.parent.mkdir(parents=True, exist_ok=True)
    with (
        patch.object(sync_american, "SOURCE_PATH", source),
        patch.object(sync_american, "CSV_OUTPUT", csv_output),
        patch.object(sync_american, "JSON_OUTPUT", json_output),
        patch.object(sync_american, "RUST_JSON_OUTPUT", rust_output),
    ):
        yield {"csv": csv_output, "json": json_output, "rust": rust_output}


class SyncScriptTest(unittest.TestCase):
    def setUp(self):
        self.tmp_context = tempfile.TemporaryDirectory()
        self.tmp = Path(self.tmp_context.name)
        self.source = self.tmp / "rankings.json"
        self.source.write_text(json.dumps(upstream_payload()))

    def tearDown(self):
        self.tmp_context.cleanup()

    def assert_outputs(self, paths, expected_count):
        self.assertTrue(paths["csv"].exists())
        with paths["csv"].open() as fh:
            rows = list(csv.DictReader(fh))
        self.assertEqual(len(rows), expected_count)
        for key in ["json", "core"]:
            data = json.loads(paths[key].read_text())
            self.assertEqual(len(data), expected_count)
            self.assertEqual(
                [team["fifaRank"] for team in data],
                sorted(team["fifaRank"] for team in data),
            )
        metadata = json.loads(paths["metadata"].read_text())
        self.assertIn("rankingScheduleId=FRS_Male_Football_20261118", metadata["source"])
        self.assertEqual(metadata["snapshotDate"], "2026-11-18")
        self.assertEqual(paths["canonical_metadata"].read_text(), paths["metadata"].read_text())
        return json.loads(paths["json"].read_text())


    def test_sync_fifa_writes_complete_211_team_dataset(self):
        source = self.tmp / "fifa-rankings.json"
        source.write_text(json.dumps(fifa_upstream_payload()))
        with patched_outputs(sync_fifa, self.tmp, "fifa", source) as paths:
            run_main(sync_fifa)
            teams = self.assert_outputs(paths, 211)
            self.assertEqual(teams[0]["name"], "FIFA Team 1")
            self.assertEqual(teams[-1]["fifaRank"], 211)
            self.assertEqual(paths["core"].read_text(), paths["json"].read_text())

    def test_sync_fifa_rejects_incomplete_extraction(self):
        source = self.tmp / "incomplete-fifa-rankings.json"
        source.write_text(json.dumps(fifa_upstream_payload(210)))
        with patched_outputs(sync_fifa, self.tmp, "fifa", source):
            with self.assertRaisesRegex(ValueError, "incomplete FIFA ranking extraction"):
                sync_fifa.main()

    def test_sync_american_adds_estimated_non_fifa_rows(self):
        source = self.tmp / "american-rankings.json"
        source.write_text(json.dumps(american_upstream_payload()))
        with patched_american_outputs(self.tmp, source) as paths:
            run_main(sync_american)
            teams = json.loads(paths["json"].read_text())
            self.assertEqual(len(teams), 51)
            self.assertEqual(paths["rust"].read_text(), paths["json"].read_text())
            estimated = [team for team in teams if team.get("rankingType") == "ESTIMATED"]
            self.assertEqual(len(estimated), 6)
            self.assertIn("Martinique", {team["name"] for team in estimated})
            with paths["csv"].open() as fh:
                self.assertEqual(len(list(csv.DictReader(fh))), 51)

    def test_sync_american_rejects_incomplete_extraction(self):
        source = self.tmp / "incomplete-american-rankings.json"
        payload = american_upstream_payload()
        payload["rankings"] = payload["rankings"][:-1]
        source.write_text(json.dumps(payload))
        with patched_american_outputs(self.tmp, source):
            with self.assertRaisesRegex(ValueError, "incomplete American ranking extraction"):
                sync_american.main()

    def test_shared_loader_normalizes_upstream_rows(self):
        rows, source, snapshot = rankings_source.load_rankings(self.source)
        self.assertEqual(len(rows), len(ASIAN_ROWS) + 1)
        self.assertIn("rankingScheduleId=FRS_Male_Football_20261118", source)
        self.assertEqual(snapshot, "2026-11-18")
        japan = next(row for row in rows if row["name"] == "Japan")
        self.assertEqual(japan["id"], "fifa-43819")
        self.assertIsInstance(japan["fifaRank"], int)
        self.assertIsInstance(japan["totalPoints"], float)

    def test_shared_loader_accepts_normalized_lists(self):
        normalized = self.tmp / "normalized.json"
        normalized.write_text(json.dumps(ASIAN_ROWS[:2]))
        rows, source, snapshot = rankings_source.load_rankings(normalized)
        self.assertEqual(len(rows), 2)
        self.assertEqual(source, "unknown")
        self.assertEqual(snapshot, "unknown")
        self.assertEqual(rows[0]["name"], "Japan")

    def test_shared_loader_rejects_invalid_provenance(self):
        invalid = self.tmp / "invalid.json"
        invalid.write_text("{}")
        with self.assertRaisesRegex(ValueError, "could not read ranking provenance"):
            rankings_source.load_rankings(invalid)
        with self.assertRaisesRegex(ValueError, "could not read ranking provenance"):
            rankings_source.load_rankings(self.tmp / "missing.json")

    def test_number_and_date_helpers(self):
        self.assertEqual(rankings_source.clean_number(12.0), 12)
        self.assertEqual(rankings_source.clean_number(12.5), 12.5)
        self.assertEqual(rankings_source.snapshot_date(""), "unknown")
        self.assertEqual(rankings_source.canonical_source(""), "unknown")

    def test_sync_asean_writes_csv_json_core_and_metadata(self):
        with patched_outputs(sync_asean, self.tmp, "asean", self.source) as paths:
            run_main(sync_asean)
            teams = self.assert_outputs(paths, 11)
            self.assertEqual(teams[0]["name"], "Thailand")
            self.assertEqual(len(teams), len(sync_asean.ASEAN_NAMES))

    def test_sync_asian_writes_all_afc_rows(self):
        with patched_outputs(sync_asian, self.tmp, "asian", self.source) as paths:
            run_main(sync_asian)
            teams = self.assert_outputs(paths, 46)
            self.assertNotIn("Test Non AFC", {team["name"] for team in teams})
            self.assertEqual(teams[0]["name"], "Japan")

    def test_sync_east_asia_merges_asean_and_east_asian_rows(self):
        with patched_outputs(sync_asean, self.tmp, "asean", self.source):
            run_main(sync_asean)
        with patched_outputs(sync_east_asean, self.tmp, "east_asia", self.source) as paths:
            run_main(sync_east_asean)
            teams = self.assert_outputs(paths, 20)
            names = {team["name"] for team in teams}
            self.assertIn("South Korea", names)
            self.assertIn("China", names)
            self.assertIn("North Korea", names)
            self.assertIn("Macau", names)
            self.assertIn("Thailand", names)

    def test_extract_team_reports_missing_east_asian_association(self):
        with self.assertRaisesRegex(ValueError, "missing East Asian association"):
            sync_east_asean.extract_team([], "Japan", "Japan")

    def test_sync_conferences_appends_unranked_northern_mariana(self):
        with patched_outputs(sync_conferences, self.tmp, "conference", self.source) as paths:
            run_main(sync_conferences)
            teams = self.assert_outputs(paths, 47)
            self.assertEqual(teams[-1]["name"], "Northern Mariana Islands")
            self.assertEqual(teams[-1]["countryCode"], "NMI")
            self.assertEqual(teams[-1]["ratedMatches"], 0)
            self.assertEqual(len([team for team in teams if team["fifaRank"] != 212]), 46)
            self.assertIn("Iran", {team["name"] for team in teams})


    def write_europe_fixture(self):
        leagues_path = self.tmp / "europe_leagues.csv"
        clubs_path = self.tmp / "europe_clubs.csv"
        with leagues_path.open("w", newline="") as fh:
            writer = csv.DictWriter(
                fh,
                fieldnames=["leagueId", "leagueName", "countryName", "confederationName", "confederationRank"],
            )
            writer.writeheader()
            for index in range(15):
                writer.writerow(
                    {
                        "leagueId": f"league-{index}",
                        "leagueName": f"League {index}",
                        "countryName": f"Country {index}",
                        "confederationName": "Europe",
                        "confederationRank": index + 1,
                    }
                )
            writer.writerow(
                {
                    "leagueId": "league-second",
                    "leagueName": "Second Division",
                    "countryName": "Country 0",
                    "confederationName": "Europe",
                    "confederationRank": 99,
                }
            )
            writer.writerow(
                {
                    "leagueId": "non-europe",
                    "leagueName": "Non Europe",
                    "countryName": "Elsewhere",
                    "confederationName": "South America",
                    "confederationRank": 1,
                }
            )
        with clubs_path.open("w", newline="") as fh:
            writer = csv.DictWriter(
                fh,
                fieldnames=["leagueId", "contestantId", "contestantName", "rank", "confederation", "currentRating"],
            )
            writer.writeheader()
            rank = 1
            for league_index in range(15):
                for club_index in range(10):
                    writer.writerow(
                        {
                            "leagueId": f"league-{league_index}",
                            "contestantId": f"club-{league_index}-{club_index}",
                            "contestantName": f"Club {league_index}-{club_index}",
                            "rank": rank,
                            "confederation": "Europe",
                            "currentRating": 99.0 - rank * 0.1,
                        }
                    )
                    rank += 1
            for club_index in range(10):
                writer.writerow(
                    {
                        "leagueId": "league-second",
                        "contestantId": f"second-{club_index}",
                        "contestantName": f"Second Division Club {club_index}",
                        "rank": club_index + 1,
                        "confederation": "Europe",
                        "currentRating": 99.0,
                    }
                )
            writer.writerow(
                {
                    "leagueId": "non-europe",
                    "contestantId": "non-europe-club",
                    "contestantName": "Non Europe Club",
                    "rank": rank,
                    "confederation": "South America",
                    "currentRating": 50.0,
                }
            )
        return leagues_path, clubs_path

    def test_sync_europe_writes_three_participant_sets(self):
        leagues_path, clubs_path = self.write_europe_fixture()
        out_dir = self.tmp / "out"
        out_dir.mkdir()
        json_dir = self.tmp / "json-out"
        json_dir.mkdir()
        with (
            patch.object(sync_europe, "LEAGUES_CSV", leagues_path),
            patch.object(sync_europe, "CLUBS_CSV", clubs_path),
            patch.object(sync_europe, "OUT_DIR", out_dir),
            patch.object(sync_europe, "JSON_DIR", json_dir),
        ):
            run_main(sync_europe)
        expected = {
            "europe_participants_swiss.csv": 32,
            "europe_participants_league.csv": 16,
            "europe_participants_cup.csv": 128,
        }
        for filename, count in expected.items():
            with (out_dir / filename).open() as fh:
                rows = list(csv.DictReader(fh))
            self.assertEqual(len(rows), count)
            self.assertNotIn("Non Europe Club", {row["club"] for row in rows})
            self.assertNotIn("Second Division", {row["league"] for row in rows})
        with (out_dir / "europe_participants_swiss.csv").open() as fh:
            swiss = list(csv.DictReader(fh))
        self.assertEqual(len({row["association"] for row in swiss}), 14)
        self.assertEqual(sum(1 for row in swiss if row["association"] == "Country 0"), 4)
        self.assertEqual(sum(1 for row in swiss if row["association"] == "Country 13"), 1)
        json_expected = {
            "europe_participants.json": 32,
            "europe_league_participants.json": 16,
            "europe_participants128.json": 128,
        }
        for filename, count in json_expected.items():
            rows = json.loads((json_dir / filename).read_text())
            self.assertEqual(len(rows), count)
            self.assertEqual(len({row["id"] for row in rows}), count)
            self.assertIsInstance(rows[0]["associationRank"], int)
            self.assertIsInstance(rows[0]["rating"], float)

    def test_europe_association_ranking_prefers_best_league(self):
        leagues = {
            "second": {
                "leagueId": "second",
                "countryName": "England",
                "confederationRank": "30",
            },
            "first": {
                "leagueId": "first",
                "countryName": "England",
                "confederationRank": "1",
            },
        }
        self.assertEqual(sync_europe.association_ranking(leagues)[0]["leagueId"], "first")

    def test_east_asia_requires_asean_json_first(self):
        with patched_outputs(sync_east_asean, self.tmp, "east_asia", self.source):
            with self.assertRaisesRegex(ValueError, "run `uv run python sync_asean.py` first"):
                sync_east_asean.main()


if __name__ == "__main__":
    unittest.main()
