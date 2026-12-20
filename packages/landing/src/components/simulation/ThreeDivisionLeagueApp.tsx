"use client";

import {
  createAmericanThreeDivisionLeague,
  DEFAULT_MATCH_VARIANCE,
  leagueInfo,
  leagueStandings,
  simulateEntireThreeDivisionKnockout,
  simulateThreeDivisionKnockoutMatch,
  simulateThreeDivisionLeagueMatch,
  simulateThreeDivisionLeagueRound,
  simulateWholeAmericanThreeDivisionLeague,
  simulateWholeThreeDivisionLeague,
  threeDivisionLeagueInfo,
  threeDivisionMovement,
  type LeagueKnockoutMatch,
  type ThreeDivisionalTournament,
  type ThreeDivisionId,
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

const STORAGE_KEY = "american-three-division-league-v3";
const DEFAULT_SEED = "american-three-division-league-2026";
const FILE_PREFIX = "american-three-division-league";
const DIVISION_IDS: readonly ThreeDivisionId[] = ["A", "B", "C"];

const randomSeed = () =>
  `american-three-division-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

const divisionRule = (divisionId: ThreeDivisionId): string => {
  if (divisionId === "A")
    return "Top 6 reach the championship quarter-finals · positions 7–10 playoff for two more places · bottom 2 demoted · next 4 enter the relegation playoff";
  if (divisionId === "B")
    return "Top 2 promoted · positions 3–6 playoff for one more Division A place · bottom 2 demoted · next 4 enter the relegation playoff";
  return "Top 2 promoted · positions 3–6 playoff for one more Division B place · bottom 2 demoted · next 4 enter the relegation playoff";
};

type RowTint = "success" | "error" | "warning" | "purple";

const divisionTints = (
  tournament: ThreeDivisionalTournament,
  divisionId: ThreeDivisionId,
): Partial<Record<string, RowTint>> => {
  const division = tournament.divisions.find(
    (entry) => entry.id === divisionId,
  );
  if (!division) return {};
  const rows = leagueStandings(division.league);
  const tints: Partial<Record<string, RowTint>> = {};
  for (const row of rows) {
    if (divisionId === "A" && row.rank <= 6) tints[row.teamId] = "success";
    if (divisionId === "A" && row.rank >= 7 && row.rank <= 10)
      tints[row.teamId] = "warning";
    if (divisionId !== "A" && row.rank <= 2) tints[row.teamId] = "success";
    if (divisionId !== "A" && row.rank >= 3 && row.rank <= 6)
      tints[row.teamId] = "warning";
    if (row.rank >= rows.length - 5 && row.rank <= rows.length - 2)
      tints[row.teamId] = "purple";
    if (row.rank > rows.length - 2) tints[row.teamId] = "error";
  }
  return tints;
};

const movementSummary = (
  tournament: ThreeDivisionalTournament,
  divisionId: ThreeDivisionId,
): string[] => {
  if (
    !tournament.divisions.every(
      (division) => leagueInfo(division.league).complete,
    )
  )
    return [];
  const teamsById = new Map(tournament.teams.map((team) => [team.id, team]));
  const movement = threeDivisionMovement(tournament, divisionId);
  const names = (ids: string[]) =>
    ids.map((id) => teamsById.get(id)?.name ?? id).join(", ");
  const rows: string[] = [];
  if (movement.championshipTeamIds.length)
    rows.push(
      `Championship quarter-finals: ${names(movement.championshipTeamIds)}`,
    );
  if (movement.championshipPlayoffTeamIds.length)
    rows.push(
      `Championship playoff: ${names(movement.championshipPlayoffTeamIds)}`,
    );
  if (movement.promotedTeamIds.length)
    rows.push(`Promoted: ${names(movement.promotedTeamIds)}`);
  if (movement.playoffTeamIds.length)
    rows.push(`Promotion playoff: ${names(movement.playoffTeamIds)}`);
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
  tournament: ThreeDivisionalTournament;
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

export default function ThreeDivisionLeagueApp() {
  const wasmReady = useSimulationWasmReady();
  const [tournament, setTournament] =
    useState<ThreeDivisionalTournament | null>(null);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [selectedDivision, setSelectedDivision] =
    useState<ThreeDivisionId>("A");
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
            ? (JSON.parse(saved) as ThreeDivisionalTournament)
            : createAmericanThreeDivisionLeague(DEFAULT_SEED),
        );
      } catch {
        setTournament(createAmericanThreeDivisionLeague(DEFAULT_SEED));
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

  const info = threeDivisionLeagueInfo(tournament);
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

  const update = (next: ThreeDivisionalTournament) => {
    setError(null);
    setTournament(next);
  };

  const newTournament = (nextSeed = seed) =>
    update(createAmericanThreeDivisionLeague(nextSeed));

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
      simulateThreeDivisionLeagueMatch(
        tournament,
        selectedDivision,
        match.id,
        variance,
      ),
    );
  };

  const simulateKnockout = (matchId: string) =>
    update(simulateThreeDivisionKnockoutMatch(tournament, matchId, variance));

  const promotionGroups = (["B", "C"] as const).map((divisionId) => ({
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
  const quarterFinalMatches = tournament.matches.filter(
    (match) => match.stage === "QUARTER_FINALS",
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
                          JSON.parse(
                            reader.result,
                          ) as ThreeDivisionalTournament,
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
            <strong className="block text-2xl">16 + 16 + 19</strong>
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
                    simulateThreeDivisionLeagueRound(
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
                  update(simulateWholeThreeDivisionLeague(tournament, variance))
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
                  update(
                    simulateEntireThreeDivisionKnockout(tournament, variance),
                  )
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
                    simulateWholeAmericanThreeDivisionLeague(
                      tournament,
                      variance,
                    ),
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
        <div className="mt-3 grid gap-3 text-sm md:grid-cols-3">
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
          Divisions are seeded by ranking order: positions 1–16 in A, 17–32 in
          B, and 33–51 in C. Every team plays a single round robin. Division A
          positions 1–6 enter the championship quarter-finals automatically,
          while positions 7–10 playoff for the last two quarter-final places. In
          Divisions B and C, positions 1–2 are promoted automatically and
          positions 3–6 playoff for one more promotion place. In every division,
          the bottom two are demoted automatically and the next four contest a
          playoff whose final loser is also demoted; movement is a season
          outcome and does not move teams during this simulation.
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
                  {divisionRule(selectedDivision)}
                </p>
                {movementSummary(tournament, selectedDivision).map((line) => (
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
              teamTints={divisionTints(tournament, selectedDivision)}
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
                    The top six teams advance directly. Positions 7–10 contest
                    two playoffs, and the winners are re-seeded into the final
                    two quarter-final places.
                  </p>
                </header>
                <div className="grid gap-4">
                  <MatchGroup
                    title="Championship playoffs"
                    matches={championshipPlayoffMatches}
                    tournament={tournament}
                    onSimulate={simulateKnockout}
                  />
                  <MatchGroup
                    title="Championship quarter-finals"
                    matches={quarterFinalMatches}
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
                          (match) => !match.id.endsWith("-pp-3"),
                        )}
                        tournament={tournament}
                        onSimulate={simulateKnockout}
                      />
                      <MatchGroup
                        title={`Division ${group.divisionId} promotion final`}
                        matches={group.matches.filter((match) =>
                          match.id.endsWith("-pp-3"),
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
