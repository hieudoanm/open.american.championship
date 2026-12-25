"use client";

import {
  createLeaguePhaseCup,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  leagueInfo,
  leaguePhaseCupInfo,
  leaguePhaseGroups,
  leagueStandings,
  simulateEntireLeaguePhaseKnockout,
  simulateLeaguePhaseLeg,
  simulateLeaguePhaseMatch,
  simulateLeaguePhaseRound,
  simulateWholeLeaguePhase,
  type LeaguePhaseCupTournament,
  type LeaguePhaseLeg,
  type LeaguePhaseTie,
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
import { TeamLabel } from "./TeamLabel";
import LeaguePanel from "./LeaguePanel";

const STORAGE_KEY = "football-asian-league-phase-cup-v1";
const DEFAULT_SEED = "football-asean-league-phase-cup-2026";

const randomSeed = () =>
  `football-asean-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const decidedByLabel = (tie: LeaguePhaseTie): string =>
  tie.decidedBy === "PENALTIES"
    ? "Pens"
    : tie.decidedBy === "EXTRA_TIME"
      ? "Extra time"
      : tie.legs.length === 1
        ? "One leg"
        : "Aggregate";

export default function LeaguePhaseCupApp() {
  const wasmReady = useSimulationWasmReady();
  const [cup, setCup] = useState<LeaguePhaseCupTournament | null>(null);
  const [seed, setSeed] = useState<string>(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        setCup(
          saved
            ? (JSON.parse(saved) as LeaguePhaseCupTournament)
            : createLeaguePhaseCup(DEFAULT_SEED),
        );
      } catch {
        setCup(createLeaguePhaseCup(DEFAULT_SEED));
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

  const update = useCallback((next: LeaguePhaseCupTournament) => {
    setError(null);
    setCup(next);
  }, []);

  if (!wasmReady || !cup) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = leaguePhaseCupInfo(cup);
  const league = leagueInfo(cup.league);
  const teamsById = new Map(cup.teams.map((team) => [team.id, team]));
  const groups = leaguePhaseGroups(cup.teams);
  const groupBadges = Object.fromEntries(
    groups.flatMap((group) =>
      group.teams.map((team) => [team.id, group.label.replace("Group ", "")]),
    ),
  );
  const teamGroups = groups.map((group) => ({
    id: group.id,
    label: group.label,
    teamIds: group.teams.map((team) => team.id),
  }));
  const autoAdvanced = league.complete
    ? leagueStandings(cup.league).slice(0, 2)
    : [];
  const teamTints: Record<string, "success" | "warning"> = Object.fromEntries(
    leagueStandings(cup.league)
      .slice(0, 6)
      .map((row, index) => [
        row.teamId,
        index < 2 ? ("success" as const) : ("warning" as const),
      ]),
  );
  const knockoutColumns = [
    {
      id: "playoffs",
      title: "Playoffs",
      description: "League positions 3–6 · 3v6 and 4v5",
      ties: cup.ties.filter((tie) => tie.id.startsWith("playoff")),
    },
    {
      id: "semi-finals",
      title: "Semi-finals",
      description: "Positions 1–2 meet the playoff winners",
      ties: cup.ties.filter((tie) => tie.id.startsWith("sf-")),
    },
    {
      id: "final",
      title: "Final",
      description: "Neutral championship match",
      ties: cup.ties.filter((tie) => tie.id === "final"),
    },
  ];
  const championName = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;

  const newCup = (nextSeed = seed) => update(createLeaguePhaseCup(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(cup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `football-asean-league-phase-cup-${cup.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulateLeagueMatchAt = (roundIndex: number, matchIndex: number) =>
    update(simulateLeaguePhaseMatch(cup, roundIndex, matchIndex, variance));

  const legPlayable = (tie: LeaguePhaseTie, legIndex: number): boolean => {
    const leg = tie.legs[legIndex];
    if (!leg || leg.firstGoals !== null) return false;
    if (!leg.firstTeamId || !leg.secondTeamId) return false;
    return legIndex === 0 || tie.legs[legIndex - 1].firstGoals !== null;
  };

  const simulateKnockoutTie = (tieId: string) => {
    let next = cup;
    const legCount =
      cup.ties.find((entry) => entry.id === tieId)?.legs.length ?? 0;
    for (let legIndex = 0; legIndex < legCount; legIndex += 1) {
      const tie = next.ties.find((entry) => entry.id === tieId);
      const leg = tie?.legs[legIndex];
      if (!tie || !leg) break;
      const previousPlayed =
        legIndex === 0 || tie.legs[legIndex - 1].firstGoals !== null;
      if (
        leg.firstGoals !== null ||
        !leg.firstTeamId ||
        !leg.secondTeamId ||
        !previousPlayed
      )
        break;
      next = simulateLeaguePhaseLeg(next, tieId, legIndex, variance);
      if (next.ties.find((entry) => entry.id === tieId)?.winnerTeamId) break;
    }
    update(next);
  };

  const legScoreParts = (leg: LeaguePhaseLeg) => ({
    main:
      leg.firstGoals === null || leg.secondGoals === null
        ? "vs"
        : `${leg.firstGoals}–${leg.secondGoals}`,
    extraTime:
      leg.extraTimeFirstGoals !== undefined &&
      leg.extraTimeSecondGoals !== undefined
        ? `${leg.extraTimeFirstGoals}–${leg.extraTimeSecondGoals}`
        : undefined,
    penalties:
      leg.penaltyFirstGoals !== undefined &&
      leg.penaltySecondGoals !== undefined
        ? `${leg.penaltyFirstGoals}–${leg.penaltySecondGoals}`
        : undefined,
  });

  const renderLegScore = (leg: LeaguePhaseLeg) => {
    const score = legScoreParts(leg);
    return (
      <span className="flex min-w-20 flex-col items-center gap-1">
        <span className="bg-primary text-primary-content rounded-lg px-2 py-0.5 font-mono text-sm font-bold">
          {score.main}
        </span>
        {(score.extraTime || score.penalties) && (
          <span className="flex flex-col items-center gap-0.5 font-mono text-[11px] font-semibold">
            {score.extraTime && <span>ET {score.extraTime}</span>}
            {score.penalties && (
              <span className="text-base-content/60">
                Pens {score.penalties}
              </span>
            )}
          </span>
        )}
      </span>
    );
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
                            JSON.parse(
                              reader.result,
                            ) as LeaguePhaseCupTournament,
                          );
                      } catch {
                        setError("Invalid league-phase cup save file.");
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
              <span className="text-xs">League matches</span>
              <strong className="block text-2xl">
                {league.matchesPlayed}/{league.matchesTotal}
              </strong>
            </div>
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">Knockout matches</span>
              <strong className="block text-2xl">
                {info.legsPlayed}/{info.legsTotal}
              </strong>
            </div>
            <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
              <span className="text-xs">Ties decided</span>
              <strong className="block text-2xl">
                {info.tiesDecided}/{info.tiesTotal}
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
              {!league.complete && league.currentRoundIndex !== null && (
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() =>
                    update(
                      simulateLeaguePhaseRound(
                        cup,
                        league.currentRoundIndex as number,
                        variance,
                      ),
                    )
                  }
                >
                  <PiPlay aria-hidden="true" /> Simulate round{" "}
                  {(league.currentRoundIndex as number) + 1}
                </button>
              )}
              {!info.complete && !league.complete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    update(simulateWholeLeaguePhase(cup, variance))
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate league phase
                </button>
              )}
              {league.complete && !info.complete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    update(simulateEntireLeaguePhaseKnockout(cup, variance))
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate knockout
                </button>
              )}
            </div>
          </div>
        </section>

        <LeaguePanel
          league={cup.league}
          onSimulateMatch={simulateLeagueMatchAt}
          showStats={false}
          standingsPreviewCount={6}
          teamBadges={groupBadges}
          teamGroups={teamGroups}
          teamTints={teamTints}
        />

        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-black">Knockout</h2>
              <p className="mt-1 max-w-3xl text-sm">
                Teams play only inside odd/even-seeded Groups A and B, but one
                combined league table decides the qualifiers. League positions
                1–2 auto-advance to the semi-finals; positions 3–6 play one-off
                playoffs (3v6 and 4v5) for the other two semi-final places.
                Every playoff, semi-final, and final tie is a one-off neutral
                match.
              </p>
            </div>
          </div>
          <div className="border-base-300 bg-base-100 rounded-3xl border p-4">
            <h4 className="text-sm font-black">
              Auto-advanced · positions 1–2
            </h4>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[0, 1].map((index) => {
                const row = autoAdvanced[index];
                const team = row ? teamsById.get(row.teamId) : undefined;
                return (
                  <div
                    key={index}
                    className="border-base-300 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold"
                  >
                    <span className="badge badge-primary badge-sm">
                      #{index + 1}
                    </span>
                    {team
                      ? `${flagEmoji(team.countryCode)} ${team.name}`
                      : "After league phase"}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-6">
            {knockoutColumns.map((column) => (
              <section key={column.id}>
                <div className="mb-3">
                  <h3 className="text-lg font-black">{column.title}</h3>
                  <p className="mt-1 text-sm">{column.description}</p>
                </div>
                <div className="grid items-start gap-4 sm:grid-cols-2">
                  {column.ties.map((tie) => {
                    const winner = tie.winnerTeamId
                      ? teamsById.get(tie.winnerTeamId)
                      : undefined;
                    const decided = Boolean(tie.winnerTeamId);
                    return (
                      <section
                        key={tie.id}
                        className="border-base-300 bg-base-100 rounded-3xl border p-5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="text-lg font-black">{tie.label}</h2>
                          {decided && (
                            <span className="badge badge-primary badge-sm">
                              {decidedByLabel(tie)}
                            </span>
                          )}
                        </div>
                        <div className="mt-4 flex flex-col gap-3">
                          {tie.legs.map((leg, legIndex) => {
                            const winnerSide = decided
                              ? leg.firstTeamId === tie.winnerTeamId
                                ? "first"
                                : leg.secondTeamId === tie.winnerTeamId
                                  ? "second"
                                  : null
                              : null;
                            return (
                              <div
                                key={leg.id}
                                className="border-base-300 rounded-2xl border p-3"
                              >
                                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                                  <span>
                                    {tie.legs.length === 1
                                      ? "One-off · neutral"
                                      : `Leg ${legIndex + 1}`}
                                  </span>
                                  {legPlayable(tie, legIndex) && (
                                    <button
                                      type="button"
                                      className="btn btn-xs btn-ghost"
                                      onClick={() =>
                                        update(
                                          simulateLeaguePhaseLeg(
                                            cup,
                                            tie.id,
                                            legIndex,
                                            variance,
                                          ),
                                        )
                                      }
                                    >
                                      <PiPlay aria-hidden="true" /> Simulate
                                    </button>
                                  )}
                                </div>
                                <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                                  <span
                                    className={`truncate ${
                                      winnerSide === "first" ? "font-black" : ""
                                    }`}
                                  >
                                    <TeamLabel
                                      teamId={leg.firstTeamId}
                                      teamsById={teamsById}
                                    />
                                  </span>
                                  {renderLegScore(leg)}
                                  <span
                                    className={`truncate text-right ${winnerSide === "second" ? "font-black" : ""}`}
                                  >
                                    <TeamLabel
                                      teamId={leg.secondTeamId}
                                      teamsById={teamsById}
                                    />
                                  </span>
                                </div>
                                {leg.expectedGoalsFirst !== undefined &&
                                  leg.firstGoals !== null && (
                                    <p className="text-xs">
                                      xG {leg.expectedGoalsFirst.toFixed(2)}–
                                      {leg.expectedGoalsSecond?.toFixed(2)}
                                    </p>
                                  )}
                              </div>
                            );
                          })}
                        </div>
                        {!decided && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm mt-4 w-full"
                            onClick={() => simulateKnockoutTie(tie.id)}
                            disabled={
                              !tie.legs.some((_, legIndex) =>
                                legPlayable(tie, legIndex),
                              )
                            }
                          >
                            <PiFastForward aria-hidden="true" /> Simulate{" "}
                            {tie.id.startsWith("playoff")
                              ? "playoff"
                              : tie.id.startsWith("sf-")
                                ? "semi-final"
                                : "final"}
                          </button>
                        )}
                        {decided && winner && (
                          <p className="mt-4 text-sm font-bold">
                            Winner: {flagEmoji(winner.countryCode)}{" "}
                            {winner.name}
                          </p>
                        )}
                      </section>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
