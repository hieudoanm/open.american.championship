"use client";

import {
  AMERICAN_CUP_ROUND_LABELS,
  AMERICAN_CUP_ROUND_SEQUENCE,
  americanCupInfo,
  createAmericanCup,
  DEFAULT_MATCH_VARIANCE,
  simulateAmericanCupMatch,
  simulateAmericanCupRound,
  simulateWholeAmericanCup,
  type CupInfo,
  type CupMatch,
  type CupRound,
  type CupTournament,
  useSimulationWasmReady,
} from "@/lib/simulation";
import { useEffect, useRef, useState } from "react";
import { KnockoutMatchCard } from "./KnockoutMatchCard";
import { rankingLabel } from "@/lib/rankings";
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

export interface FootballCupConfig {
  storageKey: string;
  defaultSeed: string;
  filePrefix: string;
  seedPrefix: string;
  autoSeeds: number;
  directEntryLabel?: string;
  description: string;
  roundSequence: readonly CupRound[];
  roundLabels: Record<CupRound, string>;
  createCup: (seed: string) => CupTournament;
  cupInfo: (cup: CupTournament) => CupInfo;
  simulateMatch: (
    cup: CupTournament,
    matchId: string,
    variance: number,
  ) => CupTournament;
  simulateRound: (
    cup: CupTournament,
    round: CupRound,
    variance: number,
  ) => CupTournament;
  simulateWhole: (cup: CupTournament, variance: number) => CupTournament;
}

const AMERICAN_CUP_CONFIG: FootballCupConfig = {
  storageKey: "football-championship-cup-v1",
  defaultSeed: "football-championship-cup-2026",
  filePrefix: "football-championship-cup",
  seedPrefix: "football-championship-cup",
  autoSeeds: 13,
  description:
    "The field covers all 51 CONCACAF and CONMEBOL member associations. Seeds 1–13 advance directly to the round of 32; seeds 14–51 contest 19 qualifying ties (highest vs lowest) whose winners fill the remaining round-of-32 slots.",
  roundSequence: AMERICAN_CUP_ROUND_SEQUENCE,
  roundLabels: AMERICAN_CUP_ROUND_LABELS,
  createCup: createAmericanCup,
  cupInfo: americanCupInfo,
  simulateMatch: simulateAmericanCupMatch,
  simulateRound: simulateAmericanCupRound,
  simulateWhole: simulateWholeAmericanCup,
};

const randomSeed = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const MatchCard = ({
  cup,
  match,
  roundSequence,
  onSimulate,
}: {
  cup: CupTournament;
  match: CupMatch;
  roundSequence: readonly CupRound[];
  onSimulate: (matchId: string) => void;
}) => {
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const roundIndex = roundSequence.indexOf(match.round);
  const currentRoundIndex = roundSequence.indexOf(cup.currentRound);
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

export default function FootballCupApp({
  config = AMERICAN_CUP_CONFIG,
}: {
  config?: FootballCupConfig;
}) {
  const wasmReady = useSimulationWasmReady();
  const [cup, setCup] = useState<CupTournament | null>(null);
  const [seed, setSeed] = useState(config.defaultSeed);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [tab, setTab] = useState<"bracket" | "teams">("bracket");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(config.storageKey);
        setCup(
          saved
            ? (JSON.parse(saved) as CupTournament)
            : config.createCup(config.defaultSeed),
        );
      } catch {
        setCup(config.createCup(config.defaultSeed));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [wasmReady, config]);

  useEffect(() => {
    if (!cup) return;
    try {
      localStorage.setItem(config.storageKey, JSON.stringify(cup));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [cup, config.storageKey]);

  if (!wasmReady || !cup) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = config.cupInfo(cup);
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const matchesById = new Map(cup.matches.map((match) => [match.id, match]));
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;

  const update = (next: CupTournament) => {
    setError(null);
    setCup(next);
  };

  const newCup = (nextSeed = seed) => update(config.createCup(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(cup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${config.filePrefix}-${cup.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const knockoutRounds = config.roundSequence.filter(
    (round) => round !== "QUALIFYING" && round !== "FINAL",
  );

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
              const nextSeed = randomSeed(config.seedPrefix);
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
                  update(config.simulateRound(cup, cup.currentRound, variance))
                }
              >
                <PiPlay aria-hidden="true" /> Simulate {info.currentRoundLabel}
              </button>
            )}
            {!info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => update(config.simulateWhole(cup, variance))}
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
            className={`tab rounded-full ${tab === name ? "tab-active bg-primary text-primary-content" : ""}`}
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
              <h2 className="font-black">{config.roundLabels.QUALIFYING}</h2>
              <p className="text-xs">
                {(cup.rounds.QUALIFYING ?? []).length} match
                {(cup.rounds.QUALIFYING ?? []).length === 1 ? "" : "es"}
              </p>
            </div>
            <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {(cup.rounds.QUALIFYING ?? []).map((matchId) => (
                <MatchCard
                  key={matchId}
                  cup={cup}
                  match={matchesById.get(matchId) as CupMatch}
                  roundSequence={config.roundSequence}
                  onSimulate={(id) =>
                    update(config.simulateMatch(cup, id, variance))
                  }
                />
              ))}
            </div>
          </section>
          <div className="border-base-300 mt-6 border-t" />
          {knockoutRounds.map((round) => (
            <section key={round} className="mt-6">
              <div className="bg-base-100 border-base-300 mb-3 rounded-2xl border px-4 py-3">
                <h2 className="font-black">{config.roundLabels[round]}</h2>
                <p className="text-xs">
                  {(cup.rounds[round] ?? []).length} match
                  {(cup.rounds[round] ?? []).length === 1 ? "" : "es"}
                </p>
              </div>
              <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {(cup.rounds[round] ?? []).map((matchId) => (
                  <MatchCard
                    key={matchId}
                    cup={cup}
                    match={matchesById.get(matchId) as CupMatch}
                    roundSequence={config.roundSequence}
                    onSimulate={(id) =>
                      update(config.simulateMatch(cup, id, variance))
                    }
                  />
                ))}
              </div>
            </section>
          ))}
          <section className="border-base-300 mt-2 border-t pt-6">
            <h2 className="text-xl font-black">{config.roundLabels.FINAL}</h2>
            <p className="mt-1 text-sm">
              The two semi-final winners meet in the neutral final.
            </p>
            <div className="mt-4 grid max-w-xl items-start gap-3">
              {(cup.rounds.FINAL ?? []).map((matchId) => (
                <MatchCard
                  key={matchId}
                  cup={cup}
                  match={matchesById.get(matchId) as CupMatch}
                  roundSequence={config.roundSequence}
                  onSimulate={(id) =>
                    update(config.simulateMatch(cup, id, variance))
                  }
                />
              ))}
            </div>
          </section>
        </>
      )}

      {tab === "teams" && (
        <section className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cup.teams.map((team, index) => {
            const qualifying = index >= config.autoSeeds;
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
                    {rankingLabel(team.fifaRank, team.rankingType)}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="bg-base-100 border-base-300 rounded-xl border p-3">
                    <span>Entry</span>
                    <strong className="block">
                      {qualifying
                        ? "Qualifying"
                        : (config.directEntryLabel ?? "Round of 32")}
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
        {cup.rankingSnapshotDate}. {config.description} Every tie is single-leg
        and decisive.
      </section>
    </main>
  );
}
