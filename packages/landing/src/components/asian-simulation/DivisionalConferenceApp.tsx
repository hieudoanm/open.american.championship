"use client";

import {
  CONFERENCE_STAGE_LABELS,
  createEastWestDivisionChampionship,
  createEastWestFourDivisionChampionship,
  createEastWestTwoDivisionChampionship,
  createSouthCentralTwoDivisionChampionship,
  DEFAULT_MATCH_VARIANCE,
  useSimulationWasmReady,
  divisionalChampionshipInfo,
  divisionalStageSequence,
  leagueInfo,
  leagueStandings,
  simulateDivisionalLeagueMatch,
  simulateDivisionalLeagueRound,
  simulateDivisionalMatch,
  simulateEntireDivisionalKnockout,
  simulateWholeDivisionalLeague,
  type ConferenceMatch,
  type DivisionId,
  type DivisionalTournament,
} from "@/lib/asian-simulation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  PiArrowCounterClockwise,
  PiDiceFive,
  PiDownloadSimple,
  PiFastForward,
  PiPlay,
  PiTrophy,
  PiUploadSimple,
} from "react-icons/pi";
import { flagEmoji } from "@/lib/flags";
import { KnockoutMatchCard } from "./KnockoutMatchCard";
import LeaguePanel from "./LeaguePanel";

type PanelTab = "standings" | "fixtures" | "teams";

export type DivisionalVariant = "ew2" | "ew3" | "ew4" | "sc2";

interface VariantRules {
  topQualifiers: number;
  autoAdvance?: number;
  promoted: number;
  relegated: number;
  topRelegated?: number;
  promotionPlayoff?: number;
  knockoutNoun: string;
  knockoutDescription: string;
  championshipNote: string;
  footer: string;
  conferenceGridClass: string;
  divisionGridClass: string;
  knockoutLayout: "conferences" | "stages";
  teamNameOverrides?: Record<string, string>;
}

interface VariantConfig {
  storageKey: string;
  defaultSeed: string;
  filePrefix: string;
  seedPrefix: string;
  create: (seed: string) => DivisionalTournament;
  rules: VariantRules;
}

const VARIANTS: Record<DivisionalVariant, VariantConfig> = {
  ew2: {
    storageKey: "football-asian-east-west-two-divisions-v1",
    defaultSeed: "football-afc-east-west-two-divisions-2026",
    filePrefix: "football-afc-east-west-two-divisions",
    seedPrefix: "football-afc-east-west-two-divisions",
    create: createEastWestTwoDivisionChampionship,
    rules: {
      topQualifiers: 6,
      autoAdvance: 2,
      promoted: 2,
      relegated: 2,
      topRelegated: 3,
      promotionPlayoff: 4,
      knockoutNoun: "cross-conference quarter-finals",
      knockoutDescription:
        "Elite ranks 3–6 of each conference play cross-conference playoffs (East #3 v West #6, East #4 v West #5 and mirrored); the four winners join the Elite top two of each conference in a seeded eight-team bracket — the higher-ranked conference number one takes seed 1, playoff winners take seeds 5–8 by FIFA rank. Quarter-finals pair 1v8, 4v5, 3v6 and 2v7; semi-finals can pair 1v4 and 2v3, with 1v2 possible in the final. Every tie is a single decisive neutral match.",
      championshipNote: "The two semi-final winners meet in the final.",
      footer:
        "Ranking source: FIFA men’s world ranking snapshot {date}, extracted from open.fifa.world.cup. East has 24 teams and West has 23, each split into Elite and Challenger divisions seeded by FIFA rank (West Challenger has one fewer team). The field contains the 47 AFC member associations.",
      conferenceGridClass: "xl:grid-cols-2",
      divisionGridClass: "",
      knockoutLayout: "stages",
    },
  },
  ew3: {
    storageKey: "football-asian-east-west-divisions-v1",
    defaultSeed: "football-afc-east-west-divisions-2026",
    filePrefix: "football-afc-east-west-divisions",
    seedPrefix: "football-afc-east-west-divisions",
    create: createEastWestDivisionChampionship,
    rules: {
      topQualifiers: 4,
      promoted: 2,
      relegated: 2,
      knockoutNoun: "conference knockout",
      knockoutDescription:
        "The top four teams in each Division A play conference semi-finals (1v4 and 2v3). Conference winners meet in the championship final. Every tie is a single decisive neutral match.",
      championshipNote:
        "The East and West conference winners meet in the final.",
      footer:
        "Ranking source: FIFA men’s world ranking snapshot {date}, extracted from open.fifa.world.cup. East has 24 teams (8/8/8) and West has 23 (8/8/7), so West Division C has one bye per round. The field contains the 47 AFC member associations.",
      conferenceGridClass: "xl:grid-cols-2",
      divisionGridClass: "",
      knockoutLayout: "conferences",
    },
  },
  ew4: {
    storageKey: "football-asian-east-west-four-divisions-v1",
    defaultSeed: "football-afc-east-west-four-divisions-2026",
    filePrefix: "football-afc-east-west-four-divisions",
    seedPrefix: "football-afc-east-west-four-divisions",
    create: createEastWestFourDivisionChampionship,
    rules: {
      topQualifiers: 2,
      promoted: 2,
      relegated: 2,
      knockoutNoun: "championship semi-finals",
      knockoutDescription:
        "The top two teams of each Division A meet in cross-conference championship semi-finals (East #1 v West #2 and West #1 v East #2). Winners contest the final. Every tie is a single decisive neutral match.",
      championshipNote: "The two semi-final winners meet in the final.",
      footer:
        "Ranking source: FIFA men’s world ranking snapshot {date}, extracted from open.fifa.world.cup. East has 24 teams (6/6/6/6) and West has 23 (6/6/6/5) across Divisions A–D. The field contains the 47 AFC member associations.",
      conferenceGridClass: "xl:grid-cols-2",
      divisionGridClass: "",
      knockoutLayout: "stages",
    },
  },
  sc2: {
    storageKey: "football-asian-four-conferences-two-divisions-v1",
    defaultSeed: "football-afc-four-conferences-two-divisions-2026",
    filePrefix: "football-afc-four-conferences-two-divisions",
    seedPrefix: "football-afc-four-conferences-two-divisions",
    create: createSouthCentralTwoDivisionChampionship,
    rules: {
      topQualifiers: 2,
      promoted: 2,
      relegated: 2,
      knockoutNoun: "knockout quarter-finals",
      knockoutDescription:
        "The top two teams of every Elite division join a cross-conference knockout. Quarter-finals pair one conference’s number one against another conference’s number two, then semi-finals and a final decide the champion. Every tie is a single decisive neutral match.",
      championshipNote: "The two semi-final winners meet in the final.",
      footer:
        "Ranking source: FIFA men’s world ranking snapshot {date}, extracted from open.fifa.world.cup. Each conference is split into Elite and Challenger divisions seeded by FIFA rank. The field contains the 47 AFC member associations.",
      conferenceGridClass: "lg:grid-cols-2",
      divisionGridClass: "",
      knockoutLayout: "stages",
    },
  },
};

const divisionConsequence = (
  divisions: { id: DivisionId; label: string }[],
  index: number,
  rules: VariantRules,
): string => {
  const isTop = index === 0;
  const isBottom = index === divisions.length - 1;
  if (isTop) {
    const knockout =
      rules.autoAdvance && rules.autoAdvance < rules.topQualifiers
        ? `Top ${rules.autoAdvance} reach the ${rules.knockoutNoun} · positions ${rules.autoAdvance + 1}–${rules.topQualifiers} play playoffs`
        : `Top ${rules.topQualifiers} reach the ${rules.knockoutNoun}`;
    if (isBottom) return knockout;
    const relegatedCount = rules.topRelegated ?? rules.relegated;
    return `${knockout} · bottom ${relegatedCount} relegated to ${divisions[index + 1].label}`;
  }
  const promoted = `Top ${rules.promoted} promoted to ${divisions[index - 1].label}`;
  if (isBottom) {
    if (!rules.promotionPlayoff) return promoted;
    return `${promoted} · positions ${rules.promoted + 1}–${rules.promoted + rules.promotionPlayoff} play a promotion playoff`;
  }
  return `${promoted} · bottom ${rules.relegated} relegated to ${divisions[index + 1].label}`;
};

export default function DivisionalConferenceApp({
  variant = "ew3",
}: {
  variant?: DivisionalVariant;
}) {
  const config = VARIANTS[variant];
  const rules = config.rules;
  const randomSeed = () =>
    `${config.seedPrefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`;
  const wasmReady = useSimulationWasmReady();
  const [championship, setChampionship] = useState<DivisionalTournament | null>(
    null,
  );
  const [seed, setSeed] = useState(config.defaultSeed);
  const [variance, setVariance] = useState(DEFAULT_MATCH_VARIANCE);
  const [error, setError] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>("standings");
  const [panelRoundIndex, setPanelRoundIndex] = useState(0);
  const [tierTab, setTierTab] = useState<"elite" | "challenger">("elite");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!wasmReady) return;
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(config.storageKey);
        setChampionship(
          saved
            ? (JSON.parse(saved) as DivisionalTournament)
            : config.create(config.defaultSeed),
        );
      } catch {
        setChampionship(config.create(config.defaultSeed));
      }
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, wasmReady]);

  useEffect(() => {
    if (!championship) return;
    try {
      localStorage.setItem(config.storageKey, JSON.stringify(championship));
    } catch {
      // Storage can be unavailable in private browsing; simulation still works.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [championship, variant]);

  const update = useCallback((next: DivisionalTournament) => {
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

  const info = divisionalChampionshipInfo(championship);
  const teamsById = new Map(
    championship.teams.map((team) => [team.id, team] as const),
  );
  const bangladesh = championship.teams.find(
    (team) => team.countryCode === "BAN",
  );
  const teamNameOverrides =
    variant === "sc2" && bangladesh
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
  const rounds = championship.conferences[0]?.divisions[0]?.league.rounds ?? [];
  const knockoutStages = divisionalStageSequence(championship).filter(
    (stage) => stage !== "FINAL",
  );

  const newChampionship = (nextSeed = seed) => {
    update(config.create(nextSeed));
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

  const simulateDivisionMatchAt =
    (conferenceId: string, divisionId: DivisionId) =>
    (roundIndex: number, matchIndex: number): void =>
      update(
        simulateDivisionalLeagueMatch(
          championship,
          conferenceId,
          divisionId,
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
        update(simulateDivisionalMatch(championship, match.id, variance))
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
                const nextSeed = randomSeed();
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
                            JSON.parse(reader.result) as DivisionalTournament,
                          );
                      } catch {
                        setError("Invalid divisional championship save file.");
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
              <PiArrowCounterClockwise aria-hidden="true" /> New championship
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
                      simulateDivisionalLeagueRound(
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
                      simulateWholeDivisionalLeague(championship, variance),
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
                      simulateEntireDivisionalKnockout(championship, variance),
                    )
                  }
                >
                  <PiFastForward aria-hidden="true" /> Simulate knockout
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="tabs tabs-boxed border-base-300 bg-base-100 w-fit rounded-full border p-1">
            {(["standings", "fixtures", "teams"] as const).map((name) => (
              <button
                key={name}
                type="button"
                className={`tab rounded-full ${panelTab === name ? "tab-active bg-primary text-primary-content" : ""}`}
                onClick={() => setPanelTab(name)}
              >
                {name[0].toUpperCase() + name.slice(1)}
              </button>
            ))}
          </div>
          {variant === "sc2" && (
            <div className="tabs tabs-boxed border-base-300 bg-base-100 w-fit rounded-full border p-1">
              {(["elite", "challenger"] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`tab rounded-full ${tierTab === name ? "tab-active bg-primary text-primary-content" : ""}`}
                  onClick={() => setTierTab(name)}
                >
                  {name === "elite" ? "Elite" : "Challenger"}
                </button>
              ))}
            </div>
          )}
        </div>

        {panelTab === "fixtures" && (
          <div className="border-base-300 bg-base-100 w-fit rounded-2xl border p-3">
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

        <div className={`grid items-start gap-6 ${rules.conferenceGridClass}`}>
          {championship.conferences.map((conference) => (
            <section key={conference.id}>
              <h2 className="text-xl font-black">
                {conference.label} conference
              </h2>
              <p className="mt-1 text-sm">
                {conference.divisions.reduce(
                  (total, division) => total + division.league.teams.length,
                  0,
                )}{" "}
                teams across{" "}
                {variant === "sc2" || variant === "ew2"
                  ? "Elite and Challenger divisions"
                  : `${conference.divisions.length} seeded division${conference.divisions.length === 1 ? "" : "s"}`}
                . Promotion and relegation are outcomes of this season only —
                teams do not change divisions during the tournament.
              </p>
              <div
                className={`mt-4 grid items-start gap-6 ${rules.divisionGridClass}`}
              >
                {conference.divisions
                  .map((division, divisionIndex) => ({
                    division,
                    divisionIndex,
                  }))
                  .filter(
                    ({ divisionIndex }) =>
                      variant !== "sc2" ||
                      (tierTab === "elite"
                        ? divisionIndex === 0
                        : divisionIndex === 1),
                  )
                  .map(({ division, divisionIndex }) => {
                    const divisionInfo = leagueInfo(division.league);
                    const standings = leagueStandings(division.league);
                    const isTop = divisionIndex === 0;
                    const isBottom =
                      divisionIndex === conference.divisions.length - 1;
                    const qualifiers =
                      isTop && divisionInfo.complete
                        ? standings.slice(0, rules.topQualifiers)
                        : [];
                    const promoted =
                      !isTop && divisionInfo.complete
                        ? standings.slice(0, rules.promoted)
                        : [];
                    const relegatedCount = isTop
                      ? (rules.topRelegated ?? rules.relegated)
                      : rules.relegated;
                    const relegated =
                      !isBottom && divisionInfo.complete
                        ? standings.slice(-relegatedCount)
                        : [];
                    const promotionPlayoff =
                      isBottom &&
                      rules.promotionPlayoff &&
                      divisionInfo.complete
                        ? standings.slice(
                            rules.promoted,
                            rules.promoted + rules.promotionPlayoff,
                          )
                        : [];
                    const teamTints: Partial<
                      Record<string, "success" | "error" | "warning">
                    > = {};
                    if (divisionInfo.complete) {
                      const autoAdvance = isTop
                        ? (rules.autoAdvance ?? rules.topQualifiers)
                        : rules.topQualifiers;
                      for (const [index, row] of qualifiers.entries())
                        teamTints[row.teamId] =
                          index < autoAdvance ? "success" : "warning";
                      for (const row of promoted)
                        teamTints[row.teamId] = "success";
                      for (const row of promotionPlayoff) {
                        if (!teamTints[row.teamId])
                          teamTints[row.teamId] = "warning";
                      }
                      for (const row of relegated) {
                        if (!teamTints[row.teamId])
                          teamTints[row.teamId] = "error";
                      }
                    }
                    const matchCount = division.league.rounds.flatMap(
                      (round) => round.matches,
                    ).length;
                    const hasByes = division.league.rounds.some(
                      (round) => round.byeTeamId,
                    );
                    const formatTeam = (row: (typeof standings)[number]) => {
                      const team = teamsById.get(row.teamId);
                      if (!team) return row.teamName;
                      return (
                        <span key={row.teamId} title={team.name}>
                          {flagEmoji(team.countryCode)} {team.countryCode}
                        </span>
                      );
                    };
                    const joinNames = (items: ReactNode[]) =>
                      items.flatMap((item, index) => [
                        ...(index > 0 ? [" · "] : []),
                        item,
                      ]);
                    const formatNames = (rows: typeof standings) =>
                      joinNames(rows.map(formatTeam));
                    const formatPlayoffPairs = (rows: typeof standings) =>
                      joinNames(
                        Array.from(
                          { length: Math.floor(rows.length / 2) },
                          (_, index) => (
                            <span key={index}>
                              {formatTeam(rows[index])} v{" "}
                              {formatTeam(rows[rows.length - 1 - index])}
                            </span>
                          ),
                        ),
                      );
                    return (
                      <section key={division.id}>
                        <h3 className="text-lg font-black">{division.label}</h3>
                        <p className="mt-1 text-sm">
                          {division.league.teams.length} teams · {matchCount}{" "}
                          matches ·{" "}
                          {divisionConsequence(
                            conference.divisions,
                            divisionIndex,
                            rules,
                          )}
                        </p>
                        {promoted.length > 0 && (
                          <p className="mt-2 text-sm font-semibold">
                            Promoted: {formatNames(promoted)}
                          </p>
                        )}
                        {promotionPlayoff.length > 0 && (
                          <p className="mt-2 text-sm font-semibold">
                            Promotion playoff:{" "}
                            {formatPlayoffPairs(promotionPlayoff)} — winners
                            contest a final
                          </p>
                        )}
                        {qualifiers.length > 0 && (
                          <p className="mt-2 text-sm font-semibold">
                            Knockout qualifiers: {formatNames(qualifiers)}
                          </p>
                        )}
                        {relegated.length > 0 && (
                          <p className="mt-2 text-sm font-semibold">
                            Relegated: {formatNames(relegated)}
                          </p>
                        )}
                        <LeaguePanel
                          league={division.league}
                          onSimulateMatch={simulateDivisionMatchAt(
                            conference.id,
                            division.id,
                          )}
                          showStats={false}
                          showTabs={false}
                          showRoundSelector={false}
                          standingsPreviewCount={
                            isTop
                              ? rules.topQualifiers
                              : rules.promoted + (rules.promotionPlayoff ?? 0)
                          }
                          teamTints={teamTints}
                          teamNameOverrides={teamNameOverrides}
                          tab={panelTab}
                          onTabChange={setPanelTab}
                          roundIndex={panelRoundIndex}
                          onRoundIndexChange={setPanelRoundIndex}
                        />
                        {hasByes && (
                          <p className="text-base-content/60 mt-2 text-xs">
                            One bye per round.
                          </p>
                        )}
                      </section>
                    );
                  })}
              </div>
            </section>
          ))}
        </div>

        <section>
          <div className="border-base-300 border-b pb-4">
            <h2 className="text-3xl font-black tracking-tight">Knockout</h2>
            <p className="mt-2 max-w-3xl text-sm opacity-70">
              {rules.knockoutDescription}
            </p>
          </div>
          {rules.knockoutLayout === "conferences" ? (
            <>
              <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
                {championship.conferences.map((conference) => {
                  const stageGroups = knockoutStages
                    .filter((stage) => stage !== "CONFERENCE_FINAL")
                    .map((stage) => ({
                      stage,
                      matches: championship.matches.filter(
                        (match) =>
                          match.conferenceId === conference.id &&
                          match.stage === stage,
                      ),
                    }))
                    .filter((group) => group.matches.length > 0);
                  const showStageHeads = stageGroups.length > 1;
                  return (
                    <section key={conference.id}>
                      <h3 className="text-lg font-black">
                        {conference.label} conference
                      </h3>
                      <div className="mt-3 grid content-start gap-3">
                        {stageGroups.map((group) => (
                          <div key={group.stage} className="grid gap-3">
                            {showStageHeads && (
                              <h4 className="text-sm font-black">
                                {CONFERENCE_STAGE_LABELS[group.stage]}
                              </h4>
                            )}
                            {group.matches.map(renderMatchCard)}
                          </div>
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>

              <section className="border-base-300 mt-8 border-t pt-6">
                <h3 className="text-xl font-black">Conference finals</h3>
                <div className="mt-4 grid items-start gap-6 xl:grid-cols-2">
                  {championship.conferences.map((conference) => (
                    <div
                      key={conference.id}
                      className="grid content-start gap-3"
                    >
                      <h4 className="text-sm font-black">
                        {conference.label} conference
                      </h4>
                      {championship.matches
                        .filter(
                          (match) =>
                            match.conferenceId === conference.id &&
                            match.stage === "CONFERENCE_FINAL",
                        )
                        .map(renderMatchCard)}
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : (
            <div className="mt-6 grid items-start gap-8">
              {knockoutStages.map((stage, stageIndex) => {
                const stageMatches = championship.matches.filter(
                  (match) => match.stage === stage,
                );
                return (
                  <section
                    key={stage}
                    className={
                      stageIndex > 0 ? "border-base-300 border-t pt-6" : ""
                    }
                  >
                    <h3 className="text-xl font-black">
                      {CONFERENCE_STAGE_LABELS[stage]} · {stageMatches.length}{" "}
                      match{stageMatches.length === 1 ? "" : "es"}
                    </h3>
                    <div
                      className={`mt-4 grid items-start gap-3 ${
                        stage === "QUARTER_FINALS" ||
                        stage === "PLAYOFF" ||
                        stageMatches.length <= 2
                          ? "sm:grid-cols-2"
                          : "sm:grid-cols-2 xl:grid-cols-4"
                      }`}
                    >
                      {stageMatches.map(renderMatchCard)}
                    </div>
                  </section>
                );
              })}
            </div>
          )}

          <section className="border-base-300 mt-8 border-t pt-6">
            <h3 className="text-xl font-black">Championship</h3>
            <p className="mt-1 text-sm">{rules.championshipNote}</p>
            <div className="mt-4 grid max-w-xl items-start gap-3">
              {championship.matches
                .filter((match) => match.stage === "FINAL")
                .map(renderMatchCard)}
            </div>
          </section>
        </section>

        {teamNameOverrides && bangladesh && (
          <p className="text-sm">
            Bangladesh is fielded in the East Conference although it belongs to
            the South Conference subregion — it is the easternmost SAFF member.
          </p>
        )}
        <section className="border-base-300 bg-base-100 rounded-2xl border p-4 text-sm">
          {rules.footer.replace("{date}", championship.rankingSnapshotDate)}
        </section>
      </div>
    </main>
  );
}
