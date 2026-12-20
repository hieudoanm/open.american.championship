"use client";

import {
  createAmericanDivisionalLeague,
  DEFAULT_MATCH_VARIANCE,
  divisionalLeagueInfo,
  divisionalMovement,
  leagueInfo,
  leagueStandings,
  simulateDivisionalKnockoutMatch,
  simulateDivisionalLeagueMatch,
  simulateDivisionalLeagueRound,
  simulateEntireDivisionalKnockout,
  simulateWholeAmericanDivisionalLeague,
  simulateWholeDivisionalLeague,
  type DivisionId,
  type DivisionalTournament,
  type LeagueKnockoutMatch,
  useSimulationWasmReady,
} from "@/lib/simulation";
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
import { KnockoutMatchCard } from "./KnockoutMatchCard";
import LeaguePanel from "./LeaguePanel";

const STORAGE_KEY = "american-four-division-league-v2";
const DEFAULT_SEED = "american-four-division-league-2026";
const FILE_PREFIX = "american-four-division-league";
const DIVISION_IDS: readonly DivisionId[] = ["A", "B", "C", "D"];

const randomSeed = () =>
  `american-league-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const divisionRule = (divisionId: DivisionId): string => {
  if (divisionId === "A")
    return "Top 2 reach the championship semi-finals · positions 3–6 playoff for 2 semi-final places · bottom 2 demoted · next 4 enter the relegation playoff";
  if (divisionId === "D")
    return "Top 2 promoted to Division C · positions 3–6 playoff for 1 more promotion place · bottom 2 demoted · next 4 enter the relegation playoff";
  const upper = divisionId === "B" ? "A" : "B";
  const lower = divisionId === "B" ? "C" : "D";
  return `Top 2 promoted to Division ${upper} · positions 3–6 playoff for 1 more promotion place · bottom 2 demoted to Division ${lower} · next 4 enter the relegation playoff`;
};

const divisionTints = (
  tournament: DivisionalTournament,
  divisionId: DivisionId,
): Partial<Record<string, "success" | "error" | "warning" | "purple">> => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId,
  );
  if (!division) return {};
  const rows = leagueStandings(division.league);
  const tints: Partial<
    Record<string, "success" | "error" | "warning" | "purple">
  > = {};
  for (const row of rows) {
    if (row.rank <= 2) tints[row.teamId] = "success";
    else if (row.rank <= 6) tints[row.teamId] = "warning";
    if (row.rank >= rows.length - 5 && row.rank <= rows.length - 2)
      tints[row.teamId] = "purple";
    if (row.rank > rows.length - 2) tints[row.teamId] = "error";
  }
  return tints;
};

const movementSummary = (
  tournament: DivisionalTournament,
  divisionId: DivisionId,
): string[] => {
  if (
    !tournament.divisions.every(
      (division) => leagueInfo(division.league).complete,
    )
  )
    return [];
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  const movement = divisionalMovement(tournament, divisionId);
  const names = (ids: string[]) =>
    ids.map((id) => teamsById.get(id)?.name ?? id).join(", ");
  const rows: string[] = [];
  if (movement.championshipAutoTeamIds.length)
    rows.push(
      `Championship semi-finals: ${names(movement.championshipAutoTeamIds)}`,
    );
  if (movement.automaticPromotionTeamIds.length)
    rows.push(
      `Automatic promotion: ${names(movement.automaticPromotionTeamIds)}`,
    );
  if (movement.relegatedTeamIds.length)
    rows.push(`Demoted: ${names(movement.relegatedTeamIds)}`);
  if (movement.relegationPlayoffTeamIds.length)
    rows.push(
      `Relegation playoff: ${names(movement.relegationPlayoffTeamIds)}`,
    );
  return rows;
};

const MatchGroup = ({
  title,
  matches,
  tournament,
  onSimulate,
}: {
  title: string;
  matches: LeagueKnockoutMatch[];
  tournament: DivisionalTournament;
  onSimulate: (matchId: string) => void;
}) => {
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  if (!matches.length) return null;
  return (
    <section>
      <div className="divider mb-3 text-sm font-black">{title}</div>
      <div className="grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
        {matches.map((match) => (
          <KnockoutMatchCard
            key={match.id}
            match={match}
            teamsById={teamsById}
            canSimulate={
              match.status === "SCHEDULED" &&
              Boolean(match.firstTeamId && match.secondTeamId)
            }
            onSimulate={() => onSimulate(match.id)}
          />
        ))}
      </div>
    </section>
  );
};

export default function DivisionalLeagueApp() {
  const wasmReady = useSimulationWasmReady();
  const [tournament, setTournament] = useState<DivisionalTournament | null>(
    null,
  );
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [selectedDivision, setSelectedDivision] = useState<DivisionId>("A");
  const [view, setView] = useState<"divisions" | "knockout">("divisions");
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
            ? (JSON.parse(saved) as DivisionalTournament)
            : createAmericanDivisionalLeague(DEFAULT_SEED),
        );
      } catch {
        setTournament(createAmericanDivisionalLeague(DEFAULT_SEED));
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

  const info = divisionalLeagueInfo(tournament);
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;
  const division = tournament.divisions.find(
    (entry) => entry.id === selectedDivision,
  );
  const maxRounds = Math.max(
    ...tournament.divisions.map((entry) => entry.league.rounds.length),
  );
  const nextRound = Array.from(
    { length: maxRounds },
    (_, index) => index + 1,
  ).find((roundNumber) =>
    tournament.divisions.some((entry) =>
      entry.league.rounds
        .find((round) => round.number === roundNumber)
        ?.matches.some((match) => match.firstGoals === null),
    ),
  );

  const update = (next: DivisionalTournament) => {
    setError(null);
    setTournament(next);
  };

  const newTournament = (nextSeed = seed) =>
    update(createAmericanDivisionalLeague(nextSeed));

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(tournament, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${FILE_PREFIX}-${tournament.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulateMatchAt = (roundIndex: number, matchIndex: number): void => {
    if (!division) return;
    const match = division.league.rounds[roundIndex]?.matches[matchIndex];
    if (!match) return;
    update(
      simulateDivisionalLeagueMatch(
        tournament,
        division.id,
        match.id,
        variance,
      ),
    );
  };

  const simulateKnockout = (matchId: string) =>
    update(simulateDivisionalKnockoutMatch(tournament, matchId, variance));

  const promotionGroups = (["B", "C", "D"] as const).map((divisionId) => ({
    divisionId,
    matches: tournament.matches.filter(
      (match) =>
        match.stage === "PROMOTION_PLAYOFF" && match.divisionId === divisionId,
    ),
  }));
  const relegationGroups = DIVISION_IDS.map((divisionId) => ({
    divisionId,
    matches: tournament.matches.filter(
      (match) =>
        match.stage === "RELEGATION_PLAYOFF" && match.divisionId === divisionId,
    ),
  }));
  const championshipPlayoffMatches = tournament.matches.filter(
    (match) => match.stage === "CHAMPIONSHIP_PLAYOFF",
  );
  const semiFinalMatches = tournament.matches.filter(
    (match) => match.stage === "SEMI_FINALS",
  );
  const finalMatches = tournament.matches.filter(
    (match) => match.stage === "FINAL",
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
                          JSON.parse(reader.result) as DivisionalTournament,
                        );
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
            <span className="text-xs">League matches</span>
            <strong className="block text-2xl">
              {info.leagueMatchesPlayed}/{info.leagueMatchesTotal}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Knockout matches</span>
            <strong className="block text-2xl">
              {info.knockoutMatchesPlayed}/{info.knockoutMatchesTotal}
            </strong>
          </div>
          <div className="bg-base-100 border-base-300 rounded-2xl border p-4">
            <span className="text-xs">Divisions</span>
            <strong className="block text-2xl">13 + 13 + 13 + 12</strong>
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
            {nextRound && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(
                    simulateDivisionalLeagueRound(
                      tournament,
                      nextRound,
                      variance,
                    ),
                  )
                }
              >
                <PiPlay aria-hidden="true" /> Simulate round {nextRound}
              </button>
            )}
            {!info.leagueComplete && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(simulateWholeDivisionalLeague(tournament, variance))
                }
              >
                <PiFastForward aria-hidden="true" /> Simulate leagues
              </button>
            )}
            {info.leagueComplete && !info.complete && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={() =>
                  update(simulateEntireDivisionalKnockout(tournament, variance))
                }
              >
                <PiPlay aria-hidden="true" /> Simulate knockout
              </button>
            )}
            {!info.complete && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() =>
                  update(
                    simulateWholeAmericanDivisionalLeague(tournament, variance),
                  )
                }
              >
                <PiFastForward aria-hidden="true" /> Simulate all
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="border-base-300 bg-base-100 mt-6 rounded-3xl border p-5">
        <h2 className="text-xl font-black">League rules</h2>
        <div className="mt-3 grid gap-3 text-sm md:grid-cols-2 xl:grid-cols-4">
          {DIVISION_IDS.map((divisionId) => (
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
          Divisions are seeded by ranking order: positions 1–13 in A, 14–26 in
          B, 27–39 in C, and 40–51 in D. Every team plays a single round robin.
          For the championship path, Division A #1 meets the winner of playoff 2
          and Division A #2 meets the winner of playoff 1; the semi-final
          winners contest a neutral final. In every division, the bottom two are
          demoted automatically and the next four contest a playoff whose final
          loser is also demoted. Promotion and relegation are season outcomes
          and do not move teams during this simulation.
        </p>
      </section>

      <div className="tabs tabs-boxed border-base-300 bg-base-100 mt-6 w-fit rounded-full border p-1">
        {(["divisions", "knockout"] as const).map((name) => (
          <button
            key={name}
            type="button"
            className={`tab rounded-full ${view === name ? "tab-active" : ""}`}
            onClick={() => setView(name)}
          >
            {name === "divisions" ? "Divisions" : "Playoffs & knockout"}
          </button>
        ))}
      </div>

      {view === "divisions" && division && (
        <section className="mt-4">
          <div className="tabs tabs-boxed border-base-300 bg-base-100 w-fit rounded-full border p-1">
            {DIVISION_IDS.map((divisionId) => (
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
              <div>
                <h2 className="text-2xl font-black">{division.label}</h2>
                <p className="mt-1 max-w-3xl text-sm opacity-70">
                  {divisionRule(division.id)}
                </p>
                {movementSummary(tournament, division.id).map((line) => (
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
              key={division.id}
              league={division.league}
              onSimulateMatch={simulateMatchAt}
              showStats={false}
              showTabs={false}
              tab={leagueTab}
              teamTints={divisionTints(tournament, division.id)}
            />
          </div>
        </section>
      )}

      {view === "knockout" && (
        <section className="mt-4">
          <div className="tabs tabs-boxed border-base-300 bg-base-100 w-fit rounded-full border p-1">
            {DIVISION_IDS.map((divisionId) => (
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
          <div className="mt-4 grid gap-6">
            {selectedDivision === "A" && (
              <section className="border-base-300 bg-base-100 rounded-3xl border p-5">
                <header className="border-base-300 mb-4 border-b pb-4">
                  <h2 className="text-xl font-black">
                    Division A championship knockout
                  </h2>
                  <p className="mt-1 text-sm opacity-70">
                    The top two teams advance directly; positions 3–6 contest
                    two playoffs for the remaining semi-final places.
                  </p>
                </header>
                <div className="grid gap-4">
                  <MatchGroup
                    title="Division A championship playoffs"
                    matches={championshipPlayoffMatches}
                    tournament={tournament}
                    onSimulate={simulateKnockout}
                  />
                  <MatchGroup
                    title="Championship semi-finals"
                    matches={semiFinalMatches}
                    tournament={tournament}
                    onSimulate={simulateKnockout}
                  />
                  <MatchGroup
                    title="Championship final"
                    matches={finalMatches}
                    tournament={tournament}
                    onSimulate={simulateKnockout}
                  />
                </div>
              </section>
            )}
            {selectedDivision !== "A" &&
              promotionGroups
                .filter((group) => group.divisionId === selectedDivision)
                .map((group) => (
                  <section
                    key={group.divisionId}
                    className="border-base-300 bg-base-100 rounded-3xl border p-5"
                  >
                    <header className="border-base-300 mb-4 border-b pb-4">
                      <h2 className="text-xl font-black">
                        Division {group.divisionId} promotion playoff
                      </h2>
                      <p className="mt-1 text-sm opacity-70">
                        Positions 3–6 contest two playoffs, then the winners
                        meet for the division&apos;s third promotion place.
                      </p>
                    </header>
                    <div className="grid gap-4">
                      <MatchGroup
                        title={`Division ${group.divisionId} playoffs`}
                        matches={group.matches.filter(
                          (match) => !match.id.endsWith("-po-3"),
                        )}
                        tournament={tournament}
                        onSimulate={simulateKnockout}
                      />
                      <MatchGroup
                        title={`Division ${group.divisionId} promotion final`}
                        matches={group.matches.filter((match) =>
                          match.id.endsWith("-po-3"),
                        )}
                        tournament={tournament}
                        onSimulate={simulateKnockout}
                      />
                    </div>
                  </section>
                ))}
            {relegationGroups
              .filter((group) => group.divisionId === selectedDivision)
              .map((group) => (
                <section
                  key={group.divisionId}
                  className="border-base-300 bg-base-100 rounded-3xl border p-5"
                >
                  <header className="border-base-300 mb-4 border-b pb-4">
                    <h2 className="text-xl font-black">
                      Division {group.divisionId} relegation playoff
                    </h2>
                    <p className="mt-1 text-sm opacity-70">
                      The four teams immediately above the automatic demotion
                      places contest two playoffs. The losers meet in the
                      relegation final, and that final loser is demoted.
                    </p>
                  </header>
                  <div className="grid gap-4">
                    <MatchGroup
                      title={`Division ${group.divisionId} relegation playoffs`}
                      matches={group.matches.filter(
                        (match) => !match.id.endsWith("-rp-3"),
                      )}
                      tournament={tournament}
                      onSimulate={simulateKnockout}
                    />
                    <MatchGroup
                      title={`Division ${group.divisionId} relegation final`}
                      matches={group.matches.filter((match) =>
                        match.id.endsWith("-rp-3"),
                      )}
                      tournament={tournament}
                      onSimulate={simulateKnockout}
                    />
                  </div>
                </section>
              ))}
          </div>
        </section>
      )}
    </main>
  );
}
