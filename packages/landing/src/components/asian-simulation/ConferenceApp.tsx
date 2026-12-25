"use client";

import {
  conferenceChampionshipInfo,
  CONFERENCE_STAGE_LABELS,
  leagueStandings,
  CONFERENCE_STAGE_SEQUENCE,
  createEastWestConferenceChampionship,
  createFourConferenceChampionship,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  simulateConferenceLeagueMatch,
  simulateConferenceLeagueRound,
  simulateConferenceMatch,
  simulateEntireConferenceKnockout,
  simulateWholeConferenceLeague,
  type ConferenceLayout,
  type ConferenceMatch,
  type ConferenceTournament,
} from "@/lib/asian-simulation";
import { useCallback, useEffect, useRef, useState } from "react";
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

type PanelTab = "standings" | "fixtures" | "teams";

interface ConferenceConfig {
  createTournament: (seed: string) => ConferenceTournament;
  storageKey: string;
  defaultSeed: string;
  seedPrefix: string;
  filePrefix: string;
  newLabel: string;
  autoQualifiers: number;
  playoffLine: string;
}

const CONFIG: Record<ConferenceLayout, ConferenceConfig> = {
  EAST_WEST: {
    createTournament: createEastWestConferenceChampionship,
    storageKey: "football-asian-east-west-conferences-v1",
    defaultSeed: "football-afc-east-west-conferences-2026",
    seedPrefix: "football-afc-east-west",
    filePrefix: "football-afc-east-west-conferences",
    newLabel: "New championship",
    autoQualifiers: 12,
    playoffLine:
      "League positions 1–12 advance directly; positions 13–20 contest four playoffs for the remaining round-of-16 places.",
  },
  EAST_WEST_SOUTH_CENTRAL: {
    createTournament: createFourConferenceChampionship,
    storageKey: "football-asian-four-conferences-v1",
    defaultSeed: "football-afc-four-conferences-2026",
    seedPrefix: "football-afc-four-conferences",
    filePrefix: "football-afc-four-conferences",
    newLabel: "New championship",
    autoQualifiers: 6,
    playoffLine:
      "League positions 1–6 advance directly; positions 7–10 contest two playoffs for the remaining quarter-final places.",
  },
};

const randomSeed = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;

export default function ConferenceApp({
  layout,
}: {
  layout: ConferenceLayout;
}) {
  const config = CONFIG[layout];
  const wasmReady = useSimulationWasmReady();
  const [championship, setChampionship] = useState<ConferenceTournament | null>(
    null,
  );
  const [seed, setSeed] = useState(config.defaultSeed);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>("standings");
  const [panelRoundIndex, setPanelRoundIndex] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(config.storageKey);
        setChampionship(
          saved
            ? (JSON.parse(saved) as ConferenceTournament)
            : config.createTournament(config.defaultSeed),
        );
      } catch {
        setChampionship(config.createTournament(config.defaultSeed));
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [config, wasmReady]);

  useEffect(() => {
    if (!championship) return;
    try {
      localStorage.setItem(config.storageKey, JSON.stringify(championship));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
  }, [championship, config.storageKey]);

  const update = useCallback((next: ConferenceTournament) => {
    setError(null);
    setChampionship(next);
  }, []);

  if (!wasmReady || !championship) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }

  const info = conferenceChampionshipInfo(championship);
  const teamsById = new Map(
    championship.teams.map((team) => [team.id, team] as const),
  );
  const bangladesh = championship.teams.find(
    (team) => team.countryCode === "BAN",
  );
  const teamNameOverrides =
    layout === "EAST_WEST_SOUTH_CENTRAL" && bangladesh
      ? { [bangladesh.id]: `${bangladesh.name} *` }
      : undefined;
  if (teamNameOverrides && bangladesh) {
    const marked = teamsById.get(bangladesh.id);
    if (marked)
      teamsById.set(bangladesh.id, { ...marked, name: `${marked.name} *` });
  }
  const champion = info.championTeamId
    ? teamsById.get(info.championTeamId)?.name
    : null;
  const sequence = CONFERENCE_STAGE_SEQUENCE[championship.layout];
  const conferenceStages = sequence.filter(
    (stage) =>
      stage !== "PLAYOFF" &&
      stage !== "CHAMPIONSHIP_SEMI_FINAL" &&
      stage !== "FINAL",
  );
  const championshipStages = sequence.filter(
    (stage) => stage === "CHAMPIONSHIP_SEMI_FINAL" || stage === "FINAL",
  );
  const rounds = championship.conferences[0]?.league.rounds ?? [];

  const newChampionship = (nextSeed = seed) => {
    update(config.createTournament(nextSeed));
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(championship, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${config.filePrefix}-${championship.seed}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const simulateLeagueMatchAt =
    (conferenceId: string) =>
    (roundIndex: number, matchIndex: number): void =>
      update(
        simulateConferenceLeagueMatch(
          championship,
          conferenceId,
          roundIndex,
          matchIndex,
          variance,
        ),
      );

  const renderMatchCard = (match: ConferenceMatch) => (
    <KnockoutMatchCard
      key={match.id}
      match={match}
      teamsById={teamsById}
      canSimulate={
        match.status === "SCHEDULED" &&
        Boolean(match.firstTeamId && match.secondTeamId) &&
        match.stage === info.currentStage
      }
      onSimulate={() =>
        update(simulateConferenceMatch(championship, match.id, variance))
      }
    />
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
                const nextSeed = randomSeed(config.seedPrefix);
                setSeed(nextSeed);
                newChampionship(nextSeed);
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
                            JSON.parse(reader.result) as ConferenceTournament,
                          );
                      } catch {
                        setError("Invalid conference championship save file.");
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
              <span className="text-xs">League rounds</span>
              <strong className="block text-2xl">{info.roundsTotal}</strong>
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
              onClick={() => newChampionship()}
            >
              <PiArrowCounterClockwise aria-hidden="true" /> {config.newLabel}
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
                      simulateConferenceLeagueRound(
                        championship,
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
              {!info.leagueComplete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    update(
                      simulateWholeConferenceLeague(championship, variance),
                    )
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate league phase
                </button>
              )}
              {info.leagueComplete && !info.complete && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() =>
                    update(
                      simulateEntireConferenceKnockout(championship, variance),
                    )
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate knockout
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
          <div className="border-base-300 bg-base-100 w-fit max-w-full rounded-2xl border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 text-sm font-semibold">Round</span>
              {rounds.map((round, index) => (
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

        <div className="grid items-start gap-6 xl:grid-cols-2">
          {championship.conferences.map((conference) => {
            const matchCount = conference.league.rounds.flatMap(
              (round) => round.matches,
            ).length;
            const hasByes = conference.league.rounds.some(
              (round) => round.byeTeamId,
            );
            const playoffTeamCount =
              championship.matches.filter(
                (match) =>
                  match.conferenceId === conference.id &&
                  match.stage === "PLAYOFF",
              ).length * 2;
            const teamTints: Partial<
              Record<string, "success" | "error" | "warning">
            > = {};
            for (const row of leagueStandings(conference.league)) {
              if (row.rank <= config.autoQualifiers)
                teamTints[row.teamId] = "success";
              else if (row.rank <= config.autoQualifiers + playoffTeamCount)
                teamTints[row.teamId] = "warning";
            }
            return (
              <section key={conference.id}>
                <h2 className="text-xl font-black">
                  {conference.label} conference
                </h2>
                <p className="mt-1 text-sm">
                  {conference.league.teams.length} teams ·{" "}
                  {conference.league.rounds.length} rounds · {matchCount}{" "}
                  matches
                  {hasByes ? " · one bye per round" : ""}
                </p>
                <LeaguePanel
                  league={conference.league}
                  onSimulateMatch={simulateLeagueMatchAt(conference.id)}
                  showStats={false}
                  showTabs={false}
                  showRoundSelector={false}
                  standingsPreviewCount={config.autoQualifiers}
                  teamTints={teamTints}
                  teamNameOverrides={teamNameOverrides}
                  tab={panelTab}
                  onTabChange={setPanelTab}
                  roundIndex={panelRoundIndex}
                  onRoundIndexChange={setPanelRoundIndex}
                />
              </section>
            );
          })}
        </div>

        <section>
          <div className="border-base-300 border-b pb-4">
            <h2 className="text-3xl font-black tracking-tight">Knockout</h2>
            <p className="mt-2 max-w-3xl text-sm opacity-70">
              {config.playoffLine} Every tie is a single decisive neutral match.
            </p>
          </div>

          <div className="mt-6 grid gap-4">
            {championship.conferences.map((conference) => {
              const playoffMatches = championship.matches.filter(
                (match) =>
                  match.conferenceId === conference.id &&
                  match.stage === "PLAYOFF",
              );
              const bracketMatches = championship.matches.filter(
                (match) =>
                  match.conferenceId === conference.id &&
                  match.stage !== "PLAYOFF" &&
                  match.stage !== "CHAMPIONSHIP_SEMI_FINAL" &&
                  match.stage !== "FINAL",
              );
              return (
                <div
                  key={conference.id}
                  className="collapse-arrow border-base-300 bg-base-100 collapse rounded-2xl border"
                >
                  <input type="checkbox" defaultChecked />
                  <div className="collapse-title">
                    <h3 className="text-xl font-black">
                      {conference.label} conference bracket
                    </h3>
                    <p className="text-sm">
                      {conferenceStages.length} rounds · {bracketMatches.length}{" "}
                      knockout matches
                      {playoffMatches.length > 0
                        ? ` · ${playoffMatches.length} playoff${
                            playoffMatches.length === 1 ? "" : "s"
                          }`
                        : ""}
                    </p>
                  </div>
                  <div className="collapse-content">
                    {playoffMatches.length > 0 && (
                      <>
                        <div className="bg-base-100 border-base-300 rounded-2xl border px-3 py-2">
                          <h4 className="text-sm font-black">
                            {CONFERENCE_STAGE_LABELS.PLAYOFF}
                          </h4>
                          <p className="text-xs">
                            {playoffMatches.length} match
                            {playoffMatches.length === 1 ? "" : "es"}
                          </p>
                        </div>
                        <div
                          className={`mt-3 grid items-start gap-3 ${
                            playoffMatches.length > 2
                              ? "sm:grid-cols-2 xl:grid-cols-4"
                              : "sm:grid-cols-2"
                          }`}
                        >
                          {playoffMatches.map(renderMatchCard)}
                        </div>
                        <div className="border-base-300 my-6 border-t" />
                      </>
                    )}
                    <div className="overflow-x-auto pb-2">
                      <div
                        className="grid min-w-[1000px] items-start gap-4"
                        style={{
                          gridTemplateColumns: `repeat(${conferenceStages.length}, minmax(0, 1fr))`,
                        }}
                      >
                        {conferenceStages.map((stage) => {
                          const matches = championship.matches.filter(
                            (match) =>
                              match.conferenceId === conference.id &&
                              match.stage === stage,
                          );
                          return (
                            <div
                              key={stage}
                              className="grid content-start gap-3"
                            >
                              <div className="bg-base-100 border-base-300 rounded-2xl border px-3 py-2">
                                <h4 className="text-sm font-black">
                                  {CONFERENCE_STAGE_LABELS[stage]}
                                </h4>
                                <p className="text-xs">
                                  {matches.length} match
                                  {matches.length === 1 ? "" : "es"}
                                </p>
                              </div>
                              {matches.map(renderMatchCard)}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <section className="border-base-300 mt-8 border-t pt-6">
            <h3 className="text-xl font-black">Championship</h3>
            <p className="mt-1 text-sm">
              {layout === "EAST_WEST"
                ? "The East and West conference winners meet in the final."
                : "East meets Southeast and West meets Central South; those winners meet in the final."}
            </p>
            <div
              className={`mt-4 grid items-start gap-4 ${
                championshipStages.length === 1 ? "max-w-xl" : "lg:grid-cols-3"
              }`}
            >
              {championshipStages.map((stage) => {
                const matches = championship.matches.filter(
                  (match) => match.stage === stage,
                );
                return (
                  <div
                    key={stage}
                    className={`grid content-start gap-3 ${
                      stage === "FINAL" && championshipStages.length > 1
                        ? "border-base-300 border-l pl-4"
                        : ""
                    }`}
                  >
                    <div className="bg-base-100 border-base-300 rounded-2xl border px-3 py-2">
                      <h4 className="text-sm font-black">
                        {CONFERENCE_STAGE_LABELS[stage]}
                      </h4>
                      <p className="text-xs">
                        {matches.length} match{matches.length === 1 ? "" : "es"}
                      </p>
                    </div>
                    {matches.map(renderMatchCard)}
                  </div>
                );
              })}
            </div>
          </section>
        </section>

        <section className="border-base-300 bg-base-100 rounded-2xl border p-4 text-sm">
          Ranking source: FIFA men’s world ranking snapshot{" "}
          {championship.rankingSnapshotDate}, extracted from
          open.fifa.world.cup. The field contains the 47 AFC member
          associations. Northern Mariana Islands is an AFC/EAFF member but is
          not FIFA-ranked, so it is seeded below the frozen ranking table.
          {layout === "EAST_WEST_SOUTH_CENTRAL" && (
            <>
              <br />* Bangladesh is fielded in the East Conference although it
              belongs to the South Conference subregion — it is the easternmost
              SAFF member.
            </>
          )}
        </section>
      </div>
    </main>
  );
}
