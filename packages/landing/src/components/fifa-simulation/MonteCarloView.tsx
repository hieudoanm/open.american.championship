"use client";

import { Fragment, useMemo, useRef, useState } from "react";
import type { FC } from "react";
import {
  PiChartBar,
  PiPlay,
  PiShuffle,
  PiStop,
  PiTrophy,
} from "react-icons/pi";
import {
  ASSOCIATIONS,
  DEFAULT_SETTINGS,
  createTournament,
  defaultConfiguration,
  randomSeedString,
  simulateTournamentInPlace,
} from "@/lib/fifa-simulation";
import type {
  Association,
  Confederation,
  SimulationSettings,
  Tournament,
} from "@/lib/fifa-simulation";
import { FINISH_LABELS, Flag, finishGroup } from "./shared";

const CONFEDERATIONS: Confederation[] = [
  "UEFA",
  "CONMEBOL",
  "CONCACAF",
  "CAF",
  "AFC",
  "OFC",
];

const SIMS_PER_CHUNK = 20;

interface MonteCarloResults {
  simulations: number;
  championCounts: Record<string, number>;
  confederationWins: Record<string, number>;
  titlesBySeed: Record<number, number>;
  finishCounts: Record<string, Record<number, number>>;
  finishSeeds: Record<string, Record<number, string[]>>;
  totalUpsets: number;
  totalGoals: number;
}

const emptyResults = (): MonteCarloResults => ({
  simulations: 0,
  championCounts: {},
  confederationWins: {},
  titlesBySeed: {},
  finishCounts: {},
  finishSeeds: {},
  totalUpsets: 0,
  totalGoals: 0,
});

const accumulate = (
  results: MonteCarloResults,
  state: Tournament,
  associationsById: Map<string, Association>,
): void => {
  results.simulations += 1;
  if (state.championEntryId) {
    const champion = state.entries[state.championEntryId];
    const association = associationsById.get(champion.associationId);
    if (association) {
      results.championCounts[association.id] =
        (results.championCounts[association.id] ?? 0) + 1;
      results.confederationWins[association.confederation] =
        (results.confederationWins[association.confederation] ?? 0) + 1;
      const seed = champion.mainBracketSeed;
      if (seed) {
        results.titlesBySeed[seed] = (results.titlesBySeed[seed] ?? 0) + 1;
      }
    }
  }
  for (const match of Object.values(state.matches)) {
    if (match.simulation?.upset) results.totalUpsets += 1;
    results.totalGoals += (match.homeScore ?? 0) + (match.awayScore ?? 0);
  }
  for (const entry of Object.values(state.entries)) {
    const group = finishGroup(entry, state.currentRound);
    const assocId = entry.associationId;
    const counts = (results.finishCounts[assocId] ??= {});
    counts[group] = (counts[group] ?? 0) + 1;
    const seedLists = (results.finishSeeds[assocId] ??= {});
    const list = (seedLists[group] ??= []);
    if (list.length < 10) list.push(state.randomSeed);
  }
};

const MonteCarloView: FC = () => {
  const [count, setCount] = useState(10000);
  const [seed, setSeed] = useState("monte-carlo");
  const [settings, setSettings] =
    useState<SimulationSettings>(DEFAULT_SETTINGS);
  const [bestSearch, setBestSearch] = useState("");
  const [bestConfederation, setBestConfederation] = useState("ALL");
  const [expandedTeam, setExpandedTeam] = useState<string>();
  const [replay, setReplay] = useState<{
    seed: string;
    champion?: string;
    runnerUp?: string;
    semiFinalists: string[];
    teamFinish?: string;
    totalGoals: number;
    upsets: number;
  }>();
  const templateRef = useRef<Tournament | undefined>(undefined);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState<MonteCarloResults>();
  const cancelRef = useRef(false);

  const associationsById = useMemo(
    () => new Map(ASSOCIATIONS.map((a) => [a.id, a])),
    [],
  );

  const start = async () => {
    const total = Math.max(1, Math.min(100000, Math.floor(count)));
    cancelRef.current = false;
    setRunning(true);
    setResults(undefined);
    setExpandedTeam(undefined);
    setReplay(undefined);
    setProgress({ done: 0, total });

    const aggregate = emptyResults();
    const template = createTournament(ASSOCIATIONS, {
      ...defaultConfiguration(2026, seed),
      settings,
    });
    templateRef.current = template;

    for (let done = 0; done < total; done += SIMS_PER_CHUNK) {
      if (cancelRef.current) break;
      const end = Math.min(done + SIMS_PER_CHUNK, total);
      for (let i = done; i < end; i += 1) {
        // The WASM engine returns a fresh tournament; the template is never
        // mutated, so no structuredClone is needed per run.
        const state = simulateTournamentInPlace(
          { ...template, randomSeed: `${seed}-${i}` },
          ASSOCIATIONS,
        );
        accumulate(aggregate, state, associationsById);
      }
      setProgress({ done: end, total });
      await new Promise((resolve) => setTimeout(resolve, 0));
    }

    setRunning(false);
    if (!cancelRef.current) setResults(aggregate);
  };

  const stop = () => {
    cancelRef.current = true;
  };

  const replayRun = (runSeed: string, associationId: string) => {
    const template = templateRef.current;
    if (!template) return;
    const state = simulateTournamentInPlace(
      { ...template, randomSeed: runSeed },
      ASSOCIATIONS,
    );
    const nameOf = (entryId: string | undefined): string | undefined => {
      const entry = entryId ? state.entries[entryId] : undefined;
      return entry
        ? associationsById.get(entry.associationId)?.name
        : undefined;
    };
    const championEntry = state.championEntryId
      ? state.entries[state.championEntryId]
      : undefined;
    const runnerUpEntry = Object.values(state.entries).find(
      (entry) => entry.eliminatedInRound === "FINAL",
    );
    const semiFinalists = Object.values(state.entries)
      .filter((entry) => entry.eliminatedInRound === "SEMI_FINALS")
      .map((entry) => associationsById.get(entry.associationId)?.name)
      .filter((name): name is string => Boolean(name));
    const teamEntry = Object.values(state.entries).find(
      (entry) => entry.associationId === associationId,
    );
    let totalGoals = 0;
    let upsets = 0;
    for (const match of Object.values(state.matches)) {
      totalGoals += (match.homeScore ?? 0) + (match.awayScore ?? 0);
      if (match.simulation?.upset) upsets += 1;
    }
    setReplay({
      seed: runSeed,
      champion: championEntry ? nameOf(championEntry.id) : undefined,
      runnerUp: runnerUpEntry ? nameOf(runnerUpEntry.id) : undefined,
      semiFinalists,
      teamFinish: teamEntry
        ? FINISH_LABELS[finishGroup(teamEntry, state.currentRound)]
        : undefined,
      totalGoals,
      upsets,
    });
  };

  const champions = useMemo(() => {
    if (!results) return [];
    return Object.entries(results.championCounts)
      .map(([associationId, titles]) => ({
        association: associationsById.get(associationId),
        titles,
      }))
      .filter((row) => row.association)
      .sort((a, b) => b.titles - a.titles)
      .slice(0, 20);
  }, [results, associationsById]);

  const seeds = useMemo(() => {
    if (!results) return [];
    return Object.entries(results.titlesBySeed)
      .map(([seed, titles]) => ({ seed: Number(seed), titles }))
      .sort((a, b) => a.seed - b.seed);
  }, [results]);

  const bestFinishes = useMemo(() => {
    if (!results) return [];
    return ASSOCIATIONS.map((association) => {
      const counts = results.finishCounts[association.id] ?? {};
      const groups = Object.keys(counts).map(Number);
      const best = groups.length > 0 ? Math.min(...groups) : 8;
      return {
        association,
        group: best,
        times: counts[best] ?? 0,
      };
    }).sort(
      (a, b) =>
        a.group - b.group ||
        b.times - a.times ||
        a.association.name.localeCompare(b.association.name),
    );
  }, [results]);

  const visibleFinishes = useMemo(() => {
    const normalized = bestSearch.trim().toLowerCase();
    return bestFinishes.filter(
      ({ association }) =>
        (!normalized || association.name.toLowerCase().includes(normalized)) &&
        (bestConfederation === "ALL" ||
          association.confederation === bestConfederation),
    );
  }, [bestFinishes, bestSearch, bestConfederation]);

  const simulations = results?.simulations ?? 0;
  const maxConfedWins = Math.max(
    1,
    ...CONFEDERATIONS.map((c) => results?.confederationWins[c] ?? 0),
  );

  return (
    <main className="bg-base-200/45 min-h-screen">
      <section className="border-base-300 bg-base-100 border-b">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-end justify-between gap-5 px-4 py-8">
          <div className="max-w-3xl">
            <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
              Monte Carlo simulation
            </p>
            <h1 className="m-0 mt-2 text-4xl font-bold tracking-tight text-balance">
              Run the World Cup a thousand times
            </h1>
            <p className="text-base-content/60 mt-3 mb-0 text-base leading-7">
              Every simulation plays all 210 matches from a fresh seeded draw.
              Aggregate the outcomes to see which nations actually win it all —
              and how often the favourites fall.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="border-base-300 rounded-xl border px-4 py-3">
              <p className="m-0 text-2xl font-bold tabular-nums">211</p>
              <p className="text-base-content/50 m-0 text-xs">teams</p>
            </div>
            <div className="border-base-300 rounded-xl border px-4 py-3">
              <p className="m-0 text-2xl font-bold tabular-nums">210</p>
              <p className="text-base-content/50 m-0 text-xs">matches</p>
            </div>
            <div className="border-base-300 rounded-xl border px-4 py-3">
              <p className="m-0 text-2xl font-bold tabular-nums">
                {simulations.toLocaleString()}
              </p>
              <p className="text-base-content/50 m-0 text-xs">tournaments</p>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1800px] space-y-6 px-4 py-6">
        <section className="border-base-300 bg-base-100 rounded-2xl border p-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-4">
              <label className="form-control">
                <span className="label-text text-base-content/60 mr-2 mb-2 text-xs font-semibold">
                  Realism
                </span>
                <select
                  className="select select-bordered select-sm w-32"
                  value={settings.realism}
                  disabled={running}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      realism: event.target
                        .value as SimulationSettings["realism"],
                    }))
                  }
                >
                  <option value="SIMPLE">Simple</option>
                  <option value="BALANCED">Balanced</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </label>
              <label className="form-control">
                <span className="label-text text-base-content/60 mr-2 mb-2 text-xs font-semibold">
                  Upsets
                </span>
                <select
                  className="select select-bordered select-sm w-28"
                  value={settings.upsetFrequency}
                  disabled={running}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      upsetFrequency: event.target
                        .value as SimulationSettings["upsetFrequency"],
                    }))
                  }
                >
                  <option value="LOW">Low</option>
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">High</option>
                </select>
              </label>
              <label className="form-control">
                <span className="label-text text-base-content/60 mr-2 mb-2 text-xs font-semibold">
                  Home advantage
                </span>
                <select
                  className="select select-bordered select-sm w-28"
                  value={settings.homeAdvantage}
                  disabled={running}
                  onChange={(event) =>
                    setSettings((current) => ({
                      ...current,
                      homeAdvantage: event.target
                        .value as SimulationSettings["homeAdvantage"],
                    }))
                  }
                >
                  <option value="OFF">Off</option>
                  <option value="NORMAL">Normal</option>
                  <option value="STRONG">Strong</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <label className="form-control">
                <span className="label-text text-base-content/60 mr-2 mb-2 text-xs font-semibold">
                  Seed prefix
                </span>
                <input
                  type="text"
                  value={seed}
                  disabled={running}
                  onChange={(event) => setSeed(event.target.value)}
                  className="input input-bordered input-sm w-44"
                />
              </label>
              <button
                type="button"
                onClick={() => setSeed(randomSeedString())}
                disabled={running}
                className="btn btn-outline btn-sm"
              >
                <PiShuffle className="h-4 w-4" aria-hidden="true" />
                Random
              </button>
            </div>
            <div className="flex flex-wrap items-end gap-4">
              <label className="form-control">
                <span className="label-text text-base-content/60 mr-2 mb-2 text-xs font-semibold">
                  Simulations
                </span>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={count}
                  disabled={running}
                  onChange={(event) =>
                    setCount(Number(event.target.value) || 0)
                  }
                  className="input input-bordered input-sm w-32"
                />
              </label>
              {running ? (
                <button
                  type="button"
                  onClick={stop}
                  className="btn btn-neutral btn-sm"
                >
                  <PiStop className="h-4 w-4" aria-hidden="true" />
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  onClick={start}
                  className="btn btn-primary btn-sm"
                >
                  <PiPlay className="h-4 w-4" aria-hidden="true" />
                  Run Monte Carlo
                </button>
              )}
            </div>
            {running ? (
              <div className="flex items-center gap-3">
                <progress
                  className="progress progress-primary w-full"
                  value={progress.done}
                  max={progress.total}
                />
                <span className="text-base-content/60 shrink-0 text-xs tabular-nums">
                  {progress.done.toLocaleString()} /{" "}
                  {progress.total.toLocaleString()}
                </span>
              </div>
            ) : null}
          </div>
          <p className="text-base-content/45 mt-3 mb-0 text-xs">
            Each tournament uses seed{" "}
            <code className="text-xs">
              {seed || "monte-carlo"}-0 … {seed || "monte-carlo"}-
              {(count - 1).toLocaleString()}
            </code>{" "}
            — fully deterministic and reproducible.
          </p>
        </section>

        {results ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-base-300 bg-base-100 rounded-xl border p-4">
                <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
                  Tournaments played
                </p>
                <p className="m-0 mt-2 text-3xl font-bold tabular-nums">
                  {results.simulations.toLocaleString()}
                </p>
              </div>
              <div className="border-base-300 bg-base-100 rounded-xl border p-4">
                <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
                  Distinct champions
                </p>
                <p className="m-0 mt-2 text-3xl font-bold tabular-nums">
                  {Object.keys(results.championCounts).length}
                </p>
              </div>
              <div className="border-base-300 bg-base-100 rounded-xl border p-4">
                <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
                  Upsets per tournament
                </p>
                <p className="m-0 mt-2 text-3xl font-bold tabular-nums">
                  {(results.totalUpsets / simulations).toFixed(1)}
                </p>
              </div>
              <div className="border-base-300 bg-base-100 rounded-xl border p-4">
                <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
                  Goals per match
                </p>
                <p className="m-0 mt-2 text-3xl font-bold tabular-nums">
                  {(results.totalGoals / (simulations * 210)).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-5">
              <section className="border-base-300 bg-base-100 rounded-2xl border p-5 xl:col-span-3">
                <h2 className="m-0 flex items-center gap-2 text-lg font-bold">
                  <PiTrophy
                    className="text-primary h-5 w-5"
                    aria-hidden="true"
                  />
                  Championship odds
                </h2>
                <p className="text-base-content/50 mt-1 mb-4 text-xs">
                  Top 20 nations by titles across {simulations.toLocaleString()}{" "}
                  simulated tournaments.
                </p>
                <div className="overflow-x-auto">
                  <table className="table-sm table w-full">
                    <thead>
                      <tr>
                        <th className="w-10">#</th>
                        <th>Nation</th>
                        <th>Confederation</th>
                        <th className="text-right">Titles</th>
                        <th className="text-right">Win rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {champions.map((row, index) => (
                        <tr key={row.association?.id}>
                          <td className="text-base-content/40 tabular-nums">
                            {index + 1}
                          </td>
                          <td>
                            <span className="flex items-center gap-2">
                              <Flag association={row.association} />
                              <span className="font-semibold">
                                {row.association?.name}
                              </span>
                            </span>
                          </td>
                          <td className="text-base-content/60 text-xs">
                            {row.association?.confederation}
                          </td>
                          <td className="text-right font-bold tabular-nums">
                            {row.titles}
                          </td>
                          <td className="text-right tabular-nums">
                            {((row.titles / simulations) * 100).toFixed(2)}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="space-y-6 xl:col-span-2">
                <section className="border-base-300 bg-base-100 rounded-2xl border p-5">
                  <h2 className="m-0 text-lg font-bold">
                    Confederation titles
                  </h2>
                  <div className="mt-4 space-y-3">
                    {CONFEDERATIONS.map((confederation) => {
                      const wins =
                        results.confederationWins[confederation] ?? 0;
                      return (
                        <div key={confederation}>
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold">
                              {confederation}
                            </span>
                            <span className="text-base-content/50 tabular-nums">
                              {wins.toLocaleString()} (
                              {((wins / simulations) * 100).toFixed(1)}%)
                            </span>
                          </div>
                          <progress
                            className="progress progress-primary mt-1 w-full"
                            value={wins}
                            max={maxConfedWins}
                          />
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="border-base-300 bg-base-100 rounded-2xl border p-5">
                  <h2 className="m-0 text-lg font-bold">
                    Titles by bracket seed
                  </h2>
                  <p className="text-base-content/50 mt-1 mb-3 text-xs">
                    How often each seeded position lifted the trophy.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {seeds.map(({ seed: bracketSeed, titles }) => (
                      <span
                        key={bracketSeed}
                        className="border-base-300 bg-base-200/60 rounded-lg border px-2.5 py-1 text-xs tabular-nums"
                        title={`Seed ${bracketSeed}: ${titles} titles`}
                      >
                        <span className="text-base-content/50">
                          #{bracketSeed}
                        </span>{" "}
                        <span className="font-bold">{titles}</span>
                      </span>
                    ))}
                  </div>
                </section>
              </div>
            </div>

            <section className="border-base-300 bg-base-100 rounded-2xl border p-5">
              <h2 className="m-0 text-lg font-bold">
                Best finish across all teams
              </h2>
              <p className="text-base-content/50 mt-1 mb-4 text-xs">
                The farthest round each association reached in any of the{" "}
                {simulations.toLocaleString()} simulated tournaments, and how
                often they got there.
              </p>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <input
                  value={bestSearch}
                  onChange={(event) => setBestSearch(event.target.value)}
                  placeholder="Search association"
                  className="input input-bordered input-sm bg-base-100 w-56"
                />
                <select
                  value={bestConfederation}
                  onChange={(event) => setBestConfederation(event.target.value)}
                  className="select select-bordered select-sm bg-base-100"
                >
                  <option value="ALL">All confederations</option>
                  {CONFEDERATIONS.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
                <span className="text-base-content/50 ml-auto text-xs tabular-nums">
                  {visibleFinishes.length} of {bestFinishes.length} teams
                </span>
              </div>
              <div className="max-h-[480px] overflow-y-auto">
                <table className="table-sm table w-full">
                  <thead>
                    <tr>
                      <th className="w-10">#</th>
                      <th>Nation</th>
                      <th>Confederation</th>
                      <th>Best finish</th>
                      <th className="text-right">Times achieved</th>
                      <th className="text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleFinishes.map((row, index) => {
                      const runSeeds =
                        results?.finishSeeds[row.association.id]?.[row.group] ??
                        [];
                      const expanded = expandedTeam === row.association.id;
                      return (
                        <Fragment key={row.association.id}>
                          <tr>
                            <td className="text-base-content/40 tabular-nums">
                              {index + 1}
                            </td>
                            <td>
                              <span className="flex items-center gap-2">
                                <Flag association={row.association} />
                                <span className="font-semibold">
                                  {row.association.name}
                                </span>
                              </span>
                            </td>
                            <td className="text-base-content/60 text-xs">
                              {row.association.confederation}
                            </td>
                            <td className="font-semibold">
                              {FINISH_LABELS[row.group]}
                            </td>
                            <td className="text-right tabular-nums">
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedTeam(
                                    expanded ? undefined : row.association.id,
                                  );
                                  setReplay(undefined);
                                }}
                                className="btn btn-ghost btn-xs"
                              >
                                {row.times.toLocaleString()}
                              </button>
                            </td>
                            <td className="text-right tabular-nums">
                              {((row.times / simulations) * 100).toFixed(1)}%
                            </td>
                          </tr>
                          {expanded ? (
                            <tr>
                              <td colSpan={6} className="bg-base-200/50">
                                <div className="flex flex-wrap items-center gap-2 py-1 text-xs">
                                  <span className="text-base-content/60">
                                    Runs achieving this finish:
                                  </span>
                                  {runSeeds.map((runSeed) => (
                                    <button
                                      key={runSeed}
                                      type="button"
                                      onClick={() =>
                                        replayRun(runSeed, row.association.id)
                                      }
                                      className="badge badge-outline hover:badge-primary cursor-pointer"
                                    >
                                      {runSeed}
                                    </button>
                                  ))}
                                  {row.times > runSeeds.length ? (
                                    <span className="text-base-content/40">
                                      +
                                      {(
                                        row.times - runSeeds.length
                                      ).toLocaleString()}{" "}
                                      more
                                    </span>
                                  ) : null}
                                  {replay ? (
                                    <div className="text-base-content/70 mt-2 grid w-full gap-x-6 gap-y-1 text-xs sm:grid-cols-2 lg:grid-cols-3">
                                      <div>
                                        Run <code>{replay.seed}</code>
                                      </div>
                                      <div>
                                        Champion:{" "}
                                        <span className="font-bold">
                                          {replay.champion ?? "—"}
                                        </span>
                                      </div>
                                      <div>
                                        Runner-up: {replay.runnerUp ?? "—"}
                                      </div>
                                      <div>
                                        Semi-finalists:{" "}
                                        {replay.semiFinalists.join(", ") || "—"}
                                      </div>
                                      <div>
                                        Finish in this run:{" "}
                                        <span className="font-bold">
                                          {replay.teamFinish ?? "—"}
                                        </span>
                                      </div>
                                      <div>
                                        {replay.totalGoals} goals ·{" "}
                                        {replay.upsets} upsets
                                      </div>
                                    </div>
                                  ) : null}
                                </div>
                              </td>
                            </tr>
                          ) : null}
                        </Fragment>
                      );
                    })}
                    {visibleFinishes.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="text-base-content/50 py-8 text-center"
                        >
                          No associations match the current filters.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <section className="border-base-300 bg-base-100 rounded-2xl border border-dashed px-6 py-16 text-center">
            <PiChartBar
              className="text-base-content/30 mx-auto h-10 w-10"
              aria-hidden="true"
            />
            <h2 className="text-base-content/70 m-0 mt-4 text-lg font-bold">
              {running ? "Simulation in progress…" : "No results yet"}
            </h2>
            <p className="text-base-content/50 mx-auto mt-2 mb-0 max-w-md text-sm leading-6">
              {running
                ? "Tournaments are being played in batches. Championship odds, confederation titles, and seed survival will appear here once the run finishes."
                : "Configure the run above and press Run Monte Carlo. You will get championship odds per nation, titles by confederation and bracket seed, the best finish of every team, and the true upset rate."}
            </p>
          </section>
        )}
      </div>
    </main>
  );
};

export default MonteCarloView;
