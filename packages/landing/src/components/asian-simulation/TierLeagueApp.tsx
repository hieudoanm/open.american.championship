"use client";

import {
  createTieredLeague,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  simulateLeagueMatch,
  simulateTieredLeagueRound,
  simulateWholeTieredLeague,
  tieredLeagueInfo,
  type TieredLeagueTournament,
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

interface TierLeagueAppProps {
  createTournament?: (seed: string) => TieredLeagueTournament;
  storageKey?: string;
  defaultSeed?: string;
  seedPrefix?: string;
  filePrefix?: string;
}

const randomSeed = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const DEFAULT_STORAGE_KEY = "football-asian-tiered-league-v1";
const DEFAULT_SEED = "football-asean-tiered-league-2026";

export default function TierLeagueApp({
  createTournament = createTieredLeague,
  storageKey = DEFAULT_STORAGE_KEY,
  defaultSeed = DEFAULT_SEED,
  seedPrefix = "football-asean",
  filePrefix = "football-asean-tiered-league",
}: TierLeagueAppProps = {}) {
  const wasmReady = useSimulationWasmReady();
  const [tiered, setTiered] = useState<TieredLeagueTournament | null>(null);
  const [seed, setSeed] = useState<string>(defaultSeed);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<"standings" | "fixtures" | "teams">(
    "standings",
  );
  const [panelRoundIndex, setPanelRoundIndex] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        setTiered(
          saved
            ? (JSON.parse(saved) as TieredLeagueTournament)
            : createTournament(defaultSeed),
        );
      } catch {
        setTiered(createTournament(defaultSeed));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [createTournament, defaultSeed, storageKey, wasmReady]);

  useEffect(() => {
    if (!tiered) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(tiered));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [tiered, storageKey]);

  const update = useCallback((next: TieredLeagueTournament) => {
    setError(null);
    setTiered(next);
  }, []);

  if (!wasmReady || !tiered) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = tieredLeagueInfo(tiered);
  const championName = (teamId: string | undefined) =>
    teamId ? tiered.teams.find((team) => team.id === teamId)?.name : null;
  const TIER_NAMES = ["Elite", "Challenger"] as const;
  const tiers: ["tier1" | "tier2", (typeof tiered)["tier1"]][] = [
    ["tier1", tiered.tier1],
    ["tier2", tiered.tier2],
  ];
  const tierChampions = [
    championName(info.championTeamId),
    championName(info.tier2WinnerTeamId),
  ];

  const newLeague = (nextSeed = seed) => {
    update(createTournament(nextSeed));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(tiered, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${filePrefix}-${tiered.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulateTierMatch =
    (key: "tier1" | "tier2") =>
    (roundIndex: number, matchIndex: number): void => {
      const league = tiered[key];
      if (!league) return;
      update({
        ...tiered,
        [key]: simulateLeagueMatch(league, roundIndex, matchIndex, variance),
      });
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
                          update(
                            JSON.parse(reader.result) as TieredLeagueTournament,
                          );
                      } catch {
                        setError("Invalid tiered league save file.");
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
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">Matches</span>
              <strong className="block text-2xl">
                {info.matchesPlayed}/{info.matchesTotal}
              </strong>
            </div>
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">Rounds</span>
              <strong className="block text-2xl">{info.roundsTotal}</strong>
            </div>
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">{TIER_NAMES[1]}</span>
              <strong className="block truncate text-2xl">
                {tierChampions[1] ?? "Undecided"}
              </strong>
            </div>
            <div className="bg-primary text-primary-content rounded-2xl p-4">
              <span className="text-xs">{TIER_NAMES[0]}</span>
              <strong className="block truncate text-2xl">
                {tierChampions[0] ?? "Undecided"}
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
              {info.currentRoundIndex !== null && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    update(
                      simulateTieredLeagueRound(
                        tiered,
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
                  onClick={() =>
                    update(simulateWholeTieredLeague(tiered, variance))
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate league
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="tabs tabs-boxed border-base-300 bg-base-100 w-fit rounded-full border p-1">
          {(["standings", "fixtures", "teams"] as const).map((name) => (
            <button
              key={name}
              type="button"
              className={`tab rounded-full ${panelTab === name ? "tab-active" : ""}`}
              onClick={() => setPanelTab(name)}
            >
              {name[0].toUpperCase() + name.slice(1)}
            </button>
          ))}
        </div>

        {panelTab === "fixtures" && (
          <div className="border-base-300 bg-base-100 w-fit rounded-2xl border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 text-sm font-semibold">Round</span>
              {tiered.tier1.rounds.map((round, index) => (
                <button
                  key={round.number}
                  type="button"
                  className={`btn btn-sm ${index === panelRoundIndex ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => setPanelRoundIndex(index)}
                >
                  R{round.number}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          className={`grid items-start gap-6 ${tiers.length === 3 ? "xl:grid-cols-3" : "xl:grid-cols-2"}`}
        >
          {tiers.map(([key, league], index) => {
            const indices = league.teams.map((team) =>
              tiered.teams.findIndex((entry) => entry.id === team.id),
            );
            const lo = Math.min(...indices) + 1;
            const hi = Math.max(...indices) + 1;
            const matchCount = league.rounds.flatMap(
              (round) => round.matches,
            ).length;
            return (
              <section key={key}>
                <h2 className="text-xl font-black">{TIER_NAMES[index]}</h2>
                <p className="mt-1 text-sm">
                  Ranks {lo}–{hi} by FIFA ranking; {league.rounds.length} rounds
                  , {matchCount} matches
                  {league.rounds.some((round) => round.byeTeamId) &&
                    ", one bye per round"}
                  .
                </p>
                <LeaguePanel
                  league={league}
                  onSimulateMatch={simulateTierMatch(key)}
                  showStats={false}
                  showTabs={false}
                  showRoundSelector={false}
                  tab={panelTab}
                  onTabChange={setPanelTab}
                  roundIndex={panelRoundIndex}
                  onRoundIndexChange={setPanelRoundIndex}
                />
              </section>
            );
          })}
        </div>
      </div>
    </main>
  );
}
