"use client";

import {
  AFRICAN_DIVISION_IDS,
  DEFAULT_MATCH_VARIANCE,
  advanceAfricanDivisionalSeason,
  africanDivisionMovement,
  africanDivisionalLeagueInfo,
  createAfricanDivisionalLeague,
  leagueInfo,
  leagueStandings,
  simulateAfricanDivisionalMatch,
  simulateAfricanDivisionalRound,
  simulateWholeAfricanDivision,
  simulateWholeAfricanDivisionalLeague,
  type AfricanDivisionId,
  type AfricanDivisionalTournament,
  useSimulationWasmReady,
} from "@/lib/simulation";
import { useEffect, useRef, useState } from "react";
import LeaguePanel from "./LeaguePanel";
import {
  PiArrowCounterClockwise,
  PiArrowUpRight,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPlay,
  PiTrophy,
  PiUploadSimple,
} from "react-icons/pi";

const STORAGE_KEY = "caf-three-division-league-v1";
const DEFAULT_SEED = "caf-three-division-league-2026";
const FILE_PREFIX = "caf-three-division-league";

const randomSeed = () =>
  `caf-three-division-league-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const divisionRule = (divisionId: AfricanDivisionId): string => {
  if (divisionId === "A") {
    return "The winner is the CAF league champion. Positions 16–18 are relegated directly to Division B.";
  }
  if (divisionId === "B") {
    return "Positions 1–3 are promoted directly to Division A; positions 16–18 are relegated directly to Division C.";
  }
  return "Positions 1–3 are promoted directly to Division B. There is no relegation from Division C.";
};

type RowTint = "success" | "error" | "warning" | "purple";

const divisionTints = (
  tournament: AfricanDivisionalTournament,
  divisionId: AfricanDivisionId,
): Partial<Record<string, RowTint>> => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId,
  );
  if (!division) return {};
  const rows = leagueStandings(division.league);
  const tints: Partial<Record<string, RowTint>> = {};
  for (const row of rows) {
    if (divisionId !== "A" && row.rank <= 3) tints[row.teamId] = "success";
    if (divisionId !== "C" && row.rank > rows.length - 3)
      tints[row.teamId] = "error";
  }
  return tints;
};

const movementSummary = (
  tournament: AfricanDivisionalTournament,
  divisionId: AfricanDivisionId,
): string[] => {
  if (!africanDivisionalLeagueInfo(tournament).complete) return [];
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  const movement = africanDivisionMovement(tournament, divisionId);
  const names = (ids: string[]) =>
    ids.map((id) => teamsById.get(id)?.name ?? id).join(", ");
  const rows: string[] = [];
  if (movement.championTeamId) {
    rows.push(
      `${divisionId === "A" ? "CAF league champion" : `Division ${divisionId} winner`}: ${names([movement.championTeamId])}`,
    );
  }
  if (movement.promotedTeamIds.length) {
    rows.push(`Promoted: ${names(movement.promotedTeamIds)}`);
  }
  if (movement.relegatedTeamIds.length) {
    rows.push(`Relegated: ${names(movement.relegatedTeamIds)}`);
  }
  return rows;
};

export default function AfricanDivisionalLeagueApp() {
  const wasmReady = useSimulationWasmReady();
  const [tournament, setTournament] =
    useState<AfricanDivisionalTournament | null>(null);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [selectedDivision, setSelectedDivision] =
    useState<AfricanDivisionId>("A");
  const [leagueTab, setLeagueTab] = useState<
    "standings" | "fixtures" | "teams"
  >("standings");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        setTournament(
          saved
            ? (JSON.parse(saved) as AfricanDivisionalTournament)
            : createAfricanDivisionalLeague(DEFAULT_SEED),
        );
      } catch {
        setTournament(createAfricanDivisionalLeague(DEFAULT_SEED));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [wasmReady]);

  useEffect(() => {
    if (!tournament) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tournament));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [tournament]);

  if (!wasmReady || !tournament) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = africanDivisionalLeagueInfo(tournament);
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;
  const division = tournament.divisions.find(
    (entry) => entry.id === selectedDivision,
  );
  const selectedDivisionInfo = division ? leagueInfo(division.league) : null;
  const nextRound = division?.league.rounds.find((round) =>
    round.matches.some((match) => match.firstGoals === null),
  )?.number;

  const update = (next: AfricanDivisionalTournament) => {
    setError(null);
    setTournament(next);
  };

  const newTournament = (nextSeed = seed) =>
    update(createAfricanDivisionalLeague(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(tournament, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${FILE_PREFIX}-s${tournament.season}-${tournament.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulateMatchAt = (roundIndex: number, matchIndex: number): void => {
    if (!division) return;
    const match = division.league.rounds[roundIndex]?.matches[matchIndex];
    if (!match) return;
    update(
      simulateAfricanDivisionalMatch(
        tournament,
        selectedDivision,
        match.id,
        variance,
      ),
    );
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
      <section className="border-base-300 bg-base-100 rounded-3xl border p-5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs font-semibold">
            Variance
            <select
              className="select select-sm select-bordered"
              value={variance}
              onChange={(event) => setVariance(Number(event.target.value))}
            >
              <option value={0.15}>Calm</option>
              <option value={0.35}>Balanced</option>
              <option value={0.6}>Wild</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold">
            Seed
            <input
              className="input input-sm input-bordered w-56"
              value={seed}
              onChange={(event) => setSeed(event.target.value)}
            />
          </label>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => {
              const nextSeed = randomSeed();
              setSeed(nextSeed);
              newTournament(nextSeed);
            }}
          >
            <PiDiceFive aria-hidden="true" /> Random
          </button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={exportJson}
            >
              <PiDownloadSimple aria-hidden="true" /> Export
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => fileRef.current?.click()}
            >
              <PiUploadSimple aria-hidden="true" /> Import
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  const reader = new FileReader();
                  reader.onload = () => {
                    try {
                      if (typeof reader.result === "string")
                        update(
                          JSON.parse(
                            reader.result,
                          ) as AfricanDivisionalTournament,
                        );
                    } catch {
                      setError("Invalid divisional league save file.");
                    }
                  };
                  reader.readAsText(file);
                }
                event.target.value = "";
              }}
            />
          </div>
        </div>
        {error && <p className="text-error mt-3 text-sm">{error}</p>}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Season</span>
            <strong className="block text-2xl">{tournament.season}</strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Matches</span>
            <strong className="block text-2xl">
              {info.playedCount}/{info.matchCount}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Divisions complete</span>
            <strong className="block text-2xl">
              {info.completedDivisions}/{info.divisionCount}
            </strong>
          </div>
          <div className="bg-primary text-primary-content rounded-2xl p-4">
            <span className="text-xs">Champion</span>
            <strong className="flex items-center gap-2 truncate text-2xl">
              <PiTrophy aria-hidden="true" />
              {champion ?? "Undecided"}
            </strong>
          </div>
        </div>
        <div className="border-base-300 mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => newTournament()}
          >
            <PiArrowCounterClockwise aria-hidden="true" /> New league
          </button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {!info.complete && nextRound && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(
                    simulateAfricanDivisionalRound(
                      tournament,
                      selectedDivision,
                      nextRound,
                      variance,
                    ),
                  )
                }
              >
                <PiPlay aria-hidden="true" /> Simulate round {nextRound}
              </button>
            )}
            {!info.complete && division && !selectedDivisionInfo?.complete && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(
                    simulateWholeAfricanDivision(
                      tournament,
                      selectedDivision,
                      variance,
                    ),
                  )
                }
              >
                <PiFastForward aria-hidden="true" /> Simulate division
              </button>
            )}
            {!info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  update(
                    simulateWholeAfricanDivisionalLeague(tournament, variance),
                  )
                }
              >
                <PiFastForward aria-hidden="true" /> Simulate season
              </button>
            )}
            {info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  update(advanceAfricanDivisionalSeason(tournament))
                }
              >
                <PiArrowUpRight aria-hidden="true" /> Advance to season{" "}
                {tournament.season + 1}
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="border-base-300 bg-base-100 mt-6 rounded-3xl border p-5">
        <h2 className="text-xl font-black">League rules</h2>
        <div className="mt-3 grid gap-3 text-sm md:grid-cols-3">
          {AFRICAN_DIVISION_IDS.map((divisionId) => (
            <div
              key={divisionId}
              className="border-base-300 rounded-2xl border p-4"
            >
              <h3 className="font-black">Division {divisionId}</h3>
              <p className="mt-1 text-xs opacity-70">
                {divisionRule(divisionId)}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm opacity-70">
          Divisions are seeded by CAF ranking order: positions 1–18 in A, 19–36
          in B, and 37–54 in C. Every team plays a double round robin — 34
          rounds and 306 matches per division, 918 matches per season. Promotion
          and relegation are direct: three up and three down at each boundary.
          Movement is applied only when you advance to the next season.
        </p>
      </section>

      {division && (
        <section className="mt-6">
          <div className="tabs tabs-boxed border-base-300 bg-base-100 w-fit rounded-full border p-1">
            {AFRICAN_DIVISION_IDS.map((divisionId) => (
              <button
                key={divisionId}
                type="button"
                className={`tab rounded-full ${selectedDivision === divisionId ? "tab-active" : ""}`}
                onClick={() => setSelectedDivision(divisionId)}
              >
                Division {divisionId}
              </button>
            ))}
          </div>
          <div className="border-base-300 bg-base-100 mt-4 rounded-3xl border p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-4xl">
                <h2 className="text-2xl font-black">{division.label}</h2>
                <p className="mt-1 text-sm opacity-70">
                  {divisionRule(selectedDivision)}
                </p>
                {movementSummary(tournament, selectedDivision).map((line) => (
                  <p key={line} className="mt-2 text-sm font-semibold">
                    {line}
                  </p>
                ))}
              </div>
              <div className="tabs tabs-boxed border-base-300 bg-base-100 rounded-full border p-1">
                {(["standings", "fixtures", "teams"] as const).map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={`tab rounded-full ${leagueTab === name ? "tab-active" : ""}`}
                    onClick={() => setLeagueTab(name)}
                  >
                    {name[0].toUpperCase() + name.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <LeaguePanel
              key={`${tournament.season}-${division.id}`}
              league={division.league}
              onSimulateMatch={simulateMatchAt}
              showStats={false}
              showTabs={false}
              tab={leagueTab}
              teamTints={divisionTints(tournament, selectedDivision)}
            />
          </div>
        </section>
      )}

      <section className="border-base-300 bg-base-100 mt-6 rounded-2xl border p-4 text-sm">
        Ranking source: FIFA men’s world ranking snapshot{" "}
        {tournament.rankingSnapshotDate}. The field covers all 54 CAF member
        associations. Fixture orientation is display-only; all national-team
        matches are neutral and deterministic from the season seed plus match
        id.
      </section>
    </main>
  );
}
