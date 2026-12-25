"use client";

import {
  createTopEight,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  simulateTopEightFinalRound,
  simulateTopEightFinalMatch,
  simulateTopEightMatch,
  simulateTopEightRound,
  simulateWholeTopEight,
  simulateWholeTopEightFinal,
  topEightInfo,
  type TopEightTournament,
} from "@/lib/asian-simulation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  PiArrowCounterClockwise,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPlay,
  PiUploadSimple,
} from "react-icons/pi";
import { flagEmoji } from "@/lib/flags";
import LeaguePanel from "./LeaguePanel";

const STORAGE_KEY = "football-asian-top-eight-v1";
const DEFAULT_SEED = "football-asean-top-eight-2026";

const randomSeed = () =>
  `football-asean-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

export default function TopEightApp() {
  const wasmReady = useSimulationWasmReady();
  const [tournament, setTournament] = useState<TopEightTournament | null>(null);
  const [seed, setSeed] = useState<string>(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        setTournament(
          saved
            ? (JSON.parse(saved) as TopEightTournament)
            : createTopEight(DEFAULT_SEED),
        );
      } catch {
        setTournament(createTopEight(DEFAULT_SEED));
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

  const update = useCallback((next: TopEightTournament) => {
    setError(null);
    setTournament(next);
  }, []);

  if (!wasmReady || !tournament) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = topEightInfo(tournament);
  const playoff = tournament.playoff;
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  const championName = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;

  const newTournament = (nextSeed = seed) => update(createTopEight(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(tournament, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `football-asean-top-eight-${tournament.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulatePlayoffMatch = (roundIndex: number, matchIndex: number) =>
    update(simulateTopEightMatch(tournament, roundIndex, matchIndex, variance));

  const simulateFinalMatch = (roundIndex: number, matchIndex: number) =>
    update(
      simulateTopEightFinalMatch(tournament, roundIndex, matchIndex, variance),
    );

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8">
      <div className="flex flex-col gap-6">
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
                className="input input-sm input-bordered w-48"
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
                            JSON.parse(reader.result) as TopEightTournament,
                          );
                      } catch {
                        setError("Invalid top-eight save file.");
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
              <span className="text-xs">Qualifying matches</span>
              <strong className="block text-2xl">
                {info.playoff.matchesPlayed}/{info.playoff.matchesTotal}
              </strong>
            </div>
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">Final matches</span>
              <strong className="block text-2xl">
                {info.final
                  ? `${info.final.matchesPlayed}/${info.final.matchesTotal}`
                  : "–"}
              </strong>
            </div>
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">Qualified</span>
              <strong className="block text-2xl">
                {info.qualifiedCount}/8
              </strong>
            </div>
            <div className="bg-primary text-primary-content rounded-2xl p-4">
              <span className="text-xs">Champion</span>
              <strong className="block truncate text-2xl">
                {championName ?? "Undecided"}
              </strong>
            </div>
          </div>
          <div className="border-base-300 mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => newTournament()}
            >
              <PiArrowCounterClockwise aria-hidden="true" /> New tournament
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
              {!info.playoff.complete &&
                info.playoff.currentRoundIndex !== null && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      update(
                        simulateTopEightRound(
                          tournament,
                          info.playoff.currentRoundIndex as number,
                          variance,
                        ),
                      )
                    }
                  >
                    <PiPlay aria-hidden="true" /> Simulate qualifying round{" "}
                    {(info.playoff.currentRoundIndex as number) + 1}
                  </button>
                )}
              {info.final &&
                info.final.currentRoundIndex !== null &&
                !info.complete && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      update(
                        simulateTopEightFinalRound(
                          tournament,
                          info.final?.currentRoundIndex as number,
                          variance,
                        ),
                      )
                    }
                  >
                    <PiPlay aria-hidden="true" /> Simulate final round{" "}
                    {(info.final.currentRoundIndex as number) + 1}
                  </button>
                )}
              {!info.complete && !info.playoff.complete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    update(simulateWholeTopEight(tournament, variance))
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate qualifying
                </button>
              )}
              {info.final && !info.complete && info.playoff.complete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    update(simulateWholeTopEightFinal(tournament, variance))
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate final
                </button>
              )}
            </div>
          </div>
        </section>

        <section className="border-base-300 bg-base-100 rounded-3xl border p-5">
          <h2 className="text-xl font-black">Auto-qualified · ranks 1–7</h2>
          <p className="mt-1 text-sm">
            The top seven FIFA-ranked ASEAN teams advance without playing.
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {tournament.autoQualified.map((team) => (
              <div
                key={team.id}
                className="border-base-300 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold"
              >
                <span aria-hidden="true">{flagEmoji(team.countryCode)}</span>
                <span className="truncate">{team.name}</span>
                <span className="text-xs">#{team.fifaRank}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xl font-black">Qualifying · ranks 8–11</h2>
          <p className="mt-1 text-sm">
            Four teams, three rounds, six matches — the winner takes the eighth
            and final berth.
          </p>
          <LeaguePanel
            league={playoff}
            onSimulateMatch={simulatePlayoffMatch}
          />
        </section>

        <section>
          <h2 className="text-xl font-black">
            Final · top eight — single round robin
          </h2>
          <p className="mt-1 text-sm">
            Ranks 1–7 plus the qualifying winner: seven rounds, 28 matches to
            crown the champion.
          </p>
          {tournament.final ? (
            <LeaguePanel
              league={tournament.final}
              onSimulateMatch={simulateFinalMatch}
            />
          ) : (
            <div className="border-base-300 bg-base-100 mt-4 rounded-3xl border p-5">
              <p className="text-sm">
                The final stage unlocks once the qualifying stage produces its
                winner.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
