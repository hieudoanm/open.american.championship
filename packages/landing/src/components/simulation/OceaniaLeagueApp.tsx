"use client";

import {
  DEFAULT_MATCH_VARIANCE,
  OCEANIA_LEAGUE_MATCH_COUNT,
  OCEANIA_LEAGUE_ROUNDS,
  createOceaniaLeague,
  oceaniaLeagueInfo,
  simulateOceaniaLeagueMatch,
  simulateOceaniaLeagueRound,
  simulateWholeOceaniaLeague,
  type LeagueTournament,
  useSimulationWasmReady,
} from "@/lib/simulation";
import { useEffect, useRef, useState } from "react";
import LeaguePanel from "./LeaguePanel";
import {
  PiArrowCounterClockwise,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPlay,
  PiTrophy,
  PiUploadSimple,
} from "react-icons/pi";

const STORAGE_KEY = "ofc-single-division-league-v1";
const DEFAULT_SEED = "ofc-single-division-league-2026";
const FILE_PREFIX = "ofc-single-division-league";

const randomSeed = () =>
  `ofc-single-division-league-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

export default function OceaniaLeagueApp() {
  const wasmReady = useSimulationWasmReady();
  const [league, setLeague] = useState<LeagueTournament | null>(null);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        setLeague(
          saved
            ? (JSON.parse(saved) as LeagueTournament)
            : createOceaniaLeague(DEFAULT_SEED),
        );
      } catch {
        setLeague(createOceaniaLeague(DEFAULT_SEED));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [wasmReady]);

  useEffect(() => {
    if (!league) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(league));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [league]);

  if (!wasmReady || !league) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = oceaniaLeagueInfo(league);
  const teamsById = new Map(league.teams.map((team) => [team.id, team]));
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;
  const nextRound = league.rounds.find((round) =>
    round.matches.some((match) => match.firstGoals === null),
  )?.number;

  const update = (next: LeagueTournament) => {
    setError(null);
    setLeague(next);
  };

  const newLeague = (nextSeed = seed) => update(createOceaniaLeague(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(league, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${FILE_PREFIX}-${league.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulateMatchAt = (roundIndex: number, matchIndex: number): void => {
    const match = league.rounds[roundIndex]?.matches[matchIndex];
    if (!match) return;
    update(simulateOceaniaLeagueMatch(league, match.id, variance));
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
              newLeague(nextSeed);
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
                        update(JSON.parse(reader.result) as LeagueTournament);
                    } catch {
                      setError("Invalid league save file.");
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
            <span className="text-xs">Matches</span>
            <strong className="block text-2xl">
              {info.playedCount}/{info.matchCount}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Rounds</span>
            <strong className="block text-2xl">{OCEANIA_LEAGUE_ROUNDS}</strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Format</span>
            <strong className="block text-2xl">Round robin</strong>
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
            onClick={() => newLeague()}
          >
            <PiArrowCounterClockwise aria-hidden="true" /> New league
          </button>
          <button
            type="button"
            className="btn btn-circle btn-ghost btn-sm tooltip"
            data-tip="Use Random seed to generate a new tournament with different results"
            aria-label="Tip: use Random seed for new results"
          >
            ?
          </button>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {!info.complete && nextRound && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(
                    simulateOceaniaLeagueRound(league, nextRound, variance),
                  )
                }
              >
                <PiPlay aria-hidden="true" /> Simulate round {nextRound}
              </button>
            )}
            {!info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  update(simulateWholeOceaniaLeague(league, variance))
                }
              >
                <PiFastForward aria-hidden="true" /> Simulate league
              </button>
            )}
          </div>
        </div>
      </section>

      <LeaguePanel
        league={league}
        onSimulateMatch={simulateMatchAt}
        showStats={false}
      />

      <section className="border-base-300 bg-base-100 mt-6 rounded-2xl border p-4 text-sm">
        Ranking source: FIFA men’s world ranking snapshot. The field covers all
        13 OFC member associations, including Tuvalu and Kiribati as explicitly
        estimated non-FIFA-ranked entries. Every team plays every other team
        once across {OCEANIA_LEAGUE_ROUNDS} rounds and{" "}
        {OCEANIA_LEAGUE_MATCH_COUNT} matches; one team has a bye in each round.
        Fixture orientation is display-only and all national-team matches are
        neutral.
      </section>
    </main>
  );
}
