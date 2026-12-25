"use client";

import {
  createLeague,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  leagueInfo,
  simulateLeagueMatch,
  simulateLeagueRound,
  simulateWholeLeague,
  type LeagueTournament,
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
import LeaguePanel from "./LeaguePanel";

interface LeagueAppProps {
  createTournament?: (seed: string) => LeagueTournament;
  storageKey?: string;
  defaultSeed?: string;
  seedPrefix?: string;
  filePrefix?: string;
  newLabel?: string;
}

const DEFAULT_STORAGE_KEY = "football-asian-league-v1";
const DEFAULT_SEED = "football-asean-league-2026";

const randomSeed = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

export default function LeagueApp({
  createTournament = createLeague,
  storageKey = DEFAULT_STORAGE_KEY,
  defaultSeed = DEFAULT_SEED,
  seedPrefix = "football-asean",
  filePrefix = "football-asean-league",
  newLabel = "New league",
}: LeagueAppProps = {}) {
  const wasmReady = useSimulationWasmReady();
  const [league, setLeague] = useState<LeagueTournament | null>(null);
  const [seed, setSeed] = useState(defaultSeed);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        setLeague(
          saved
            ? (JSON.parse(saved) as LeagueTournament)
            : createTournament(defaultSeed),
        );
      } catch {
        setLeague(createTournament(defaultSeed));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [createTournament, defaultSeed, storageKey, wasmReady]);

  useEffect(() => {
    if (!league) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(league));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [league, storageKey]);

  const update = useCallback((next: LeagueTournament) => {
    setError(null);
    setLeague(next);
  }, []);

  if (!wasmReady || !league) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = leagueInfo(league);

  const newLeague = (nextSeed = seed) => {
    update(createTournament(nextSeed));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(league, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${filePrefix}-${league.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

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
                const nextSeed = randomSeed(seedPrefix);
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
          <div className="border-base-300 mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => newLeague()}
            >
              <PiArrowCounterClockwise aria-hidden="true" /> {newLabel}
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
              {info.currentRoundIndex !== null && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    update(
                      simulateLeagueRound(
                        league,
                        info.currentRoundIndex as number,
                        variance,
                      ),
                    )
                  }
                >
                  <PiPlay aria-hidden="true" /> Simulate round{" "}
                  {(info.currentRoundIndex as number) + 1}
                </button>
              )}
              {!info.complete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => update(simulateWholeLeague(league, variance))}
                >
                  <PiFastForward aria-hidden="true" /> Simulate league
                </button>
              )}
            </div>
          </div>
        </section>

        <LeaguePanel
          league={league}
          onSimulateMatch={(roundIdx, matchIdx) =>
            update(simulateLeagueMatch(league, roundIdx, matchIdx, variance))
          }
        />
      </div>
    </main>
  );
}
