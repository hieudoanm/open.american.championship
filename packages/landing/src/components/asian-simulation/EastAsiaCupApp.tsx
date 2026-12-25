"use client";

import {
  createEastAsiaCup,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  EAST_ASIA_CUP_ROUND_LABELS,
  EAST_ASIA_CUP_ROUND_SEQUENCE,
  eastAsiaCupInfo,
  simulateEastAsiaCupMatch,
  simulateEastAsiaCupRound,
  simulateWholeEastAsiaCup,
  type EastAsiaCupMatch,
  type EastAsiaCupRound,
  type EastAsiaCupTournament,
} from "@/lib/asian-simulation";
import { useEffect, useRef, useState } from "react";
import { KnockoutMatchCard } from "./KnockoutMatchCard";
import { TeamLabel } from "./TeamLabel";
import {
  PiArrowCounterClockwise,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPlay,
  PiTrophy,
  PiUploadSimple,
} from "react-icons/pi";

const STORAGE_KEY = "football-east-asia-cup-v1";
const DEFAULT_SEED = "football-east-asia-cup-2026";
const FILE_PREFIX = "football-east-asia-cup";

const randomSeed = () =>
  `football-east-asia-cup-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const MatchCard = ({
  cup,
  match,
  onSimulate,
}: {
  cup: EastAsiaCupTournament;
  match: EastAsiaCupMatch;
  onSimulate: (matchId: string) => void;
}) => {
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const roundIndex = EAST_ASIA_CUP_ROUND_SEQUENCE.indexOf(match.round);
  const currentRoundIndex = EAST_ASIA_CUP_ROUND_SEQUENCE.indexOf(
    cup.currentRound,
  );
  const canSimulate =
    match.status === "SCHEDULED" &&
    Boolean(match.firstTeamId && match.secondTeamId) &&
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
};

const RoundColumn = ({
  cup,
  round,
  onSimulate,
}: {
  cup: EastAsiaCupTournament;
  round: EastAsiaCupRound;
  onSimulate: (matchId: string) => void;
}) => {
  const matchIds = cup.rounds[round];
  const matchesById = new Map(cup.matches.map((match) => [match.id, match]));
  return (
    <div className="grid content-start gap-3">
      <div className="bg-base-100 border-base-300 rounded-2xl border px-4 py-3">
        <h2 className="font-black">{EAST_ASIA_CUP_ROUND_LABELS[round]}</h2>
        <p className="text-xs">
          {matchIds.length} match{matchIds.length === 1 ? "" : "es"}
        </p>
      </div>
      {matchIds.map((matchId) => (
        <MatchCard
          key={matchId}
          cup={cup}
          match={matchesById.get(matchId) as EastAsiaCupMatch}
          onSimulate={onSimulate}
        />
      ))}
    </div>
  );
};

export default function EastAsiaCupApp() {
  const wasmReady = useSimulationWasmReady();
  const [cup, setCup] = useState<EastAsiaCupTournament | null>(null);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [tab, setTab] = useState<"bracket" | "teams">("bracket");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        setCup(
          saved
            ? (JSON.parse(saved) as EastAsiaCupTournament)
            : createEastAsiaCup(DEFAULT_SEED),
        );
      } catch {
        setCup(createEastAsiaCup(DEFAULT_SEED));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [wasmReady]);

  useEffect(() => {
    if (!cup) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cup));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [cup]);

  if (!wasmReady || !cup) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = eastAsiaCupInfo(cup);
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const matchesById = new Map(cup.matches.map((match) => [match.id, match]));
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;

  const update = (next: EastAsiaCupTournament) => {
    setError(null);
    setCup(next);
  };

  const newCup = (nextSeed = seed) => update(createEastAsiaCup(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(cup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${FILE_PREFIX}-${cup.seed}.json`;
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
                        update(
                          JSON.parse(reader.result) as EastAsiaCupTournament,
                        );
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
                  update(
                    simulateEastAsiaCupRound(cup, cup.currentRound, variance),
                  )
                }
              >
                <PiPlay aria-hidden="true" /> Simulate {info.currentRoundLabel}
              </button>
            )}
            {!info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => update(simulateWholeEastAsiaCup(cup, variance))}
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
        <>
          <section className="mt-4">
            <div className="bg-base-100 border-base-300 mb-3 rounded-2xl border px-4 py-3">
              <h2 className="font-black">
                {EAST_ASIA_CUP_ROUND_LABELS.QUALIFYING}
              </h2>
              <p className="text-xs">
                {cup.rounds.QUALIFYING.length} match
                {cup.rounds.QUALIFYING.length === 1 ? "" : "es"}
              </p>
            </div>
            <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {cup.rounds.QUALIFYING.map((matchId) => (
                <MatchCard
                  key={matchId}
                  cup={cup}
                  match={matchesById.get(matchId) as EastAsiaCupMatch}
                  onSimulate={(id) =>
                    update(simulateEastAsiaCupMatch(cup, id, variance))
                  }
                />
              ))}
            </div>
          </section>
          <div className="border-base-300 mt-6 border-t" />
          <section className="mt-6 grid items-start gap-6 pb-4 md:grid-cols-2 xl:grid-cols-4">
            {EAST_ASIA_CUP_ROUND_SEQUENCE.filter(
              (round) => round !== "QUALIFYING",
            ).map((round) => (
              <RoundColumn
                key={round}
                cup={cup}
                round={round}
                onSimulate={(id) =>
                  update(simulateEastAsiaCupMatch(cup, id, variance))
                }
              />
            ))}
          </section>
        </>
      )}

      {tab === "teams" && (
        <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cup.teams.map((team, index) => {
            const qualifying = index >= 12;
            const qualifyingMatch = qualifying
              ? cup.matches.find(
                  (match) =>
                    match.round === "QUALIFYING" &&
                    (match.firstTeamId === team.id ||
                      match.secondTeamId === team.id),
                )
              : undefined;
            const opponentId = qualifyingMatch
              ? qualifyingMatch.firstTeamId === team.id
                ? qualifyingMatch.secondTeamId
                : qualifyingMatch.firstTeamId
              : undefined;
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
                    <p className="text-sm">Seed {index + 1}</p>
                  </div>
                  <span className="badge badge-primary">
                    FIFA #{team.fifaRank}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="bg-base-100 border-base-300 rounded-xl border p-3">
                    <span>Entry</span>
                    <strong className="block">
                      {qualifying ? "Qualifying" : "Round of 16"}
                    </strong>
                  </div>
                  <div className="bg-base-100 border-base-300 rounded-xl border p-3">
                    <span>{qualifying ? "Opponent" : "Ranking pts"}</span>
                    <strong className="block truncate">
                      {qualifying
                        ? opponentId
                          ? teamsById.get(opponentId)?.name
                          : "TBD"
                        : team.totalPoints.toFixed(1)}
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
        {cup.rankingSnapshotDate}, extracted from open.fifa.world.cup. The
        combined field covers the 11 ASEAN associations plus nine East Asian
        teams. Seeds 1–12 advance directly to the round of 16; seeds 13–20
        contest four qualifying ties whose winners fill the remaining slots.
        Every tie is single-leg and decisive.
      </section>
    </main>
  );
}
