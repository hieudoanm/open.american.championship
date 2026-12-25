"use client";

import {
  ASEAN_TEAMS,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  CUP_ROUND_LABELS,
  cupInfo,
  cupMatchReady,
  cupRoundSequence,
  simulateCupMatch,
  simulateCupRound,
  simulateWholeCup,
  type CupMatch,
  type CupRound,
  type CupTournament,
} from "@/lib/asian-simulation";
import type { ReactNode } from "react";
import { KnockoutMatchCard } from "./KnockoutMatchCard";
import { TeamLabel } from "./TeamLabel";
import { useEffect, useRef, useState } from "react";
import {
  PiArrowCounterClockwise,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPlay,
  PiTrophy,
  PiUploadSimple,
} from "react-icons/pi";

const randomSeed = () =>
  `football-asean-cup-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

export function CupMatchCard({
  cup,
  match,
  onSimulate,
}: {
  cup: CupTournament;
  match: CupMatch;
  onSimulate: (matchId: string) => void;
}) {
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const sequence = cupRoundSequence(cup);
  const roundIndex = sequence.indexOf(match.round);
  const currentRoundIndex = sequence.indexOf(cup.currentRound);
  const canSimulate =
    cupMatchReady(match) &&
    roundIndex !== -1 &&
    roundIndex <= currentRoundIndex;

  return (
    <KnockoutMatchCard
      match={match}
      teamsById={teamsById}
      canSimulate={canSimulate}
      onSimulate={() => onSimulate(match.id)}
    />
  );
}

export function CupRoundColumn({
  cup,
  round,
  onSimulate,
}: {
  cup: CupTournament;
  round: CupRound;
  onSimulate: (matchId: string) => void;
}) {
  const matchIds = cup.rounds[round];
  return (
    <div className="grid content-start gap-3">
      <div className="bg-base-100 border-base-300 rounded-2xl border px-4 py-3">
        <h2 className="font-black">{CUP_ROUND_LABELS[round]}</h2>
        <p className="text-xs">
          {matchIds.length} match{matchIds.length === 1 ? "" : "es"}
        </p>
      </div>
      {matchIds.map((matchId) => (
        <CupMatchCard
          key={matchId}
          cup={cup}
          match={cup.matches[matchId]}
          onSimulate={onSimulate}
        />
      ))}
    </div>
  );
}

export default function CupShell({
  storageKey,
  defaultSeed,
  filePrefix,
  createTournament,
  renderBracket,
  formatNote,
}: {
  storageKey: string;
  defaultSeed: string;
  filePrefix: string;
  createTournament: (seed: string) => CupTournament;
  renderBracket: (
    cup: CupTournament,
    onSimulate: (matchId: string) => void,
  ) => ReactNode;
  formatNote: string;
}) {
  const wasmReady = useSimulationWasmReady();
  const [cup, setCup] = useState<CupTournament | null>(null);
  const [seed, setSeed] = useState(defaultSeed);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [tab, setTab] = useState<"bracket" | "teams">("bracket");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(storageKey);
        setCup(
          saved
            ? (JSON.parse(saved) as CupTournament)
            : createTournament(defaultSeed),
        );
      } catch {
        setCup(createTournament(defaultSeed));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [createTournament, defaultSeed, storageKey, wasmReady]);

  useEffect(() => {
    if (!cup) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(cup));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [cup, storageKey]);

  if (!wasmReady || !cup) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = cupInfo(cup);
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;

  const update = (next: CupTournament) => {
    setError(null);
    setCup(next);
  };

  const newCup = (nextSeed = seed) => update(createTournament(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(cup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${filePrefix}-${cup.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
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
              newCup(nextSeed);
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
                        update(JSON.parse(reader.result) as CupTournament);
                    } catch {
                      setError("Invalid cup save file.");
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
              {info.matchesPlayed}/{info.matchesTotal}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Current round</span>
            <strong className="block truncate text-2xl">
              {info.complete ? "Complete" : info.currentRoundLabel}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Goals</span>
            <strong className="block text-2xl">{info.goals}</strong>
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
            onClick={() => newCup()}
          >
            <PiArrowCounterClockwise aria-hidden="true" /> New cup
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
            {!info.complete && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(simulateCupRound(cup, cup.currentRound, variance))
                }
              >
                <PiPlay aria-hidden="true" /> Simulate {info.currentRoundLabel}
              </button>
            )}
            {!info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => update(simulateWholeCup(cup, variance))}
              >
                <PiFastForward aria-hidden="true" /> Simulate cup
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="tabs tabs-boxed border-base-300 bg-base-100 mt-6 w-fit rounded-full border p-1">
        {(["bracket", "teams"] as const).map((name) => (
          <button
            key={name}
            type="button"
            className={`tab rounded-full ${tab === name ? "tab-active" : ""}`}
            onClick={() => setTab(name)}
          >
            {name[0].toUpperCase() + name.slice(1)}
          </button>
        ))}
      </div>

      {tab === "bracket" && (
        <section className="mt-4 pb-4">
          {renderBracket(cup, (id) =>
            update(simulateCupMatch(cup, id, variance)),
          )}
        </section>
      )}

      {tab === "teams" && (
        <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cup.teams.map((team, index) => {
            const bye = index < 5;
            const preliminaryOpponent = !bye
              ? cup.rounds.PRELIMINARY.map((id) => cup.matches[id]).find(
                  (match) =>
                    match.firstTeamId === team.id ||
                    match.secondTeamId === team.id,
                )
              : undefined;
            const opponentId =
              preliminaryOpponent?.firstTeamId === team.id
                ? preliminaryOpponent.secondTeamId
                : preliminaryOpponent?.firstTeamId;
            return (
              <article
                key={team.id}
                className="border-base-300 bg-base-100 rounded-2xl border p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold">
                      <TeamLabel team={team} />
                    </h3>
                    <p className="text-sm">ASEAN seed {index + 1}</p>
                  </div>
                  <span className="badge badge-primary">
                    FIFA #{team.fifaRank}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="bg-base-100 border-base-300 rounded-xl border p-3">
                    <span>Entry</span>
                    <strong className="block">
                      {bye ? "Quarter-final bye" : "Preliminary"}
                    </strong>
                  </div>
                  <div className="bg-base-100 border-base-300 rounded-xl border p-3">
                    <span>{bye ? "Ranking pts" : "Opponent"}</span>
                    <strong className="block truncate">
                      {bye
                        ? team.totalPoints.toFixed(1)
                        : opponentId
                          ? teamsById.get(opponentId)?.name
                          : "TBD"}
                    </strong>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section className="border-base-300 bg-base-100 mt-6 rounded-2xl border p-4 text-sm">
        Ranking source: FIFA men’s world ranking snapshot{" "}
        {cup.rankingSnapshotDate}, extracted from open.fifa.world.cup. ASEAN
        seeds 1–5 (
        {ASEAN_TEAMS.slice(0, 5)
          .map((team) => team.name)
          .join(", ")}
        ) receive byes. {formatNote}
      </section>
    </main>
  );
}
