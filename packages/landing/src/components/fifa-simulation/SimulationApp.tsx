"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FC } from "react";
import BracketView from "./BracketView";
import Controls from "./Controls";
import DashboardTab from "./DashboardTab";
import MatchesView from "./MatchesView";
import PreliminaryView from "./PreliminaryView";
import StatisticsView from "./StatisticsView";
import TeamDetailPanel from "./TeamDetailPanel";
import TeamsView from "./TeamsView";
import { associationMap } from "./shared";
import {
  defaultConfiguration,
  createTournament,
  resetRound,
  simulateMatch,
  simulateWholeTournament,
} from "@/lib/fifa-simulation";
import { exportMatchesCsv, exportTournamentJson } from "@/lib/fifa-simulation";
import { downloadText } from "@/lib/download";
import { loadTournament, saveTournament } from "@/lib/persistence";
import { randomSeedString } from "@/lib/fifa-simulation";
import { ASSOCIATIONS, RANKING_SOURCE } from "@/lib/fifa-simulation";
import { computeStatistics } from "@/lib/fifa-simulation";
import type { SimulationSettings, Tournament } from "@/lib/fifa-simulation";

type Tab =
  "overview" | "bracket" | "preliminary" | "teams" | "matches" | "statistics";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "overview", label: "Dashboard" },
  { id: "preliminary", label: "Preliminary" },
  { id: "bracket", label: "Bracket" },
  { id: "teams", label: "Teams" },
  { id: "matches", label: "Matches" },
  { id: "statistics", label: "Statistics" },
];

const createInitialTournament = (): Tournament =>
  createTournament(ASSOCIATIONS, defaultConfiguration());

const SimulationApp: FC = () => {
  const [tournament, setTournament] = useState<Tournament>(() =>
    createInitialTournament(),
  );
  const tournamentRef = useRef(tournament);
  const [tab, setTab] = useState<Tab>("overview");
  const [selectedMatchId, setSelectedMatchId] = useState<string>();
  const [selectedAssociationId, setSelectedAssociationId] = useState<string>();
  const [lastSimulatedMatchId, setLastSimulatedMatchId] = useState<string>();
  const [seedDraft, setSeedDraft] = useState(tournament.randomSeed);
  const [animationSpeed, setAnimationSpeed] = useState(0);
  const [animationsEnabled, setAnimationsEnabled] = useState(true);
  const [animating, setAnimating] = useState(false);
  const [error, setError] = useState<string>();
  const [persistenceReady, setPersistenceReady] = useState(false);
  const pauseRequested = useRef(false);
  const animationSpeedRef = useRef(animationSpeed);
  const animationsEnabledRef = useRef(animationsEnabled);

  const associations = useMemo(() => associationMap(ASSOCIATIONS), []);
  const statistics = useMemo(
    () => computeStatistics(tournament, ASSOCIATIONS),
    [tournament],
  );

  const replaceTournament = useCallback((next: Tournament) => {
    tournamentRef.current = next;
    setTournament(next);
  }, []);

  const updateTournament = useCallback(
    (updater: (current: Tournament) => Tournament): Tournament => {
      const next = updater(tournamentRef.current);
      replaceTournament(next);
      return next;
    },
    [replaceTournament],
  );

  useEffect(() => {
    animationSpeedRef.current = animationSpeed;
  }, [animationSpeed]);

  useEffect(() => {
    const fromHash = window.location.hash.slice(1) as Tab;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL hash is only readable after mount
    if (TABS.some((item) => item.id === fromHash)) setTab(fromHash);
  }, []);

  useEffect(() => {
    window.history.replaceState(null, "", `#${tab}`);
  }, [tab]);

  useEffect(() => {
    animationsEnabledRef.current = animationsEnabled;
  }, [animationsEnabled]);

  useEffect(() => {
    let cancelled = false;
    const restore = async () => {
      try {
        createInitialTournament();
        const saved = await loadTournament();
        if (
          !cancelled &&
          saved?.entries &&
          Object.keys(saved.entries).length === 211
        ) {
          replaceTournament(saved);
          setSeedDraft(saved.randomSeed);
        }
      } catch {
        // IndexedDB can be unavailable in private browsing or test environments.
      } finally {
        if (!cancelled) setPersistenceReady(true);
      }
    };
    void restore();
    return () => {
      cancelled = true;
    };
  }, [replaceTournament]);

  useEffect(() => {
    if (!persistenceReady) return;
    const timeout = window.setTimeout(() => {
      void saveTournament(tournament).catch(() => undefined);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [tournament, persistenceReady]);

  const runSafely = useCallback((operation: () => void) => {
    try {
      setError(undefined);
      operation();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Simulation failed");
    }
  }, []);

  const simulateOne = useCallback(
    (matchId: string) => {
      runSafely(() => {
        updateTournament((current) =>
          simulateMatch(current, matchId, ASSOCIATIONS),
        );
        setSelectedMatchId(matchId);
        setLastSimulatedMatchId(matchId);
      });
    },
    [runSafely, updateTournament],
  );

  const sleep = (milliseconds: number) =>
    new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));

  const simulateCurrentRound = useCallback(async () => {
    if (animating) return;
    setError(undefined);
    pauseRequested.current = false;
    setAnimating(true);
    try {
      const round = tournamentRef.current.currentRound;
      const ids = [...tournamentRef.current.rounds[round]];
      for (const id of ids) {
        if (pauseRequested.current) break;
        if (tournamentRef.current.matches[id]?.status === "COMPLETED") continue;
        updateTournament((current) => simulateMatch(current, id, ASSOCIATIONS));
        setSelectedMatchId(id);
        setLastSimulatedMatchId(id);
        if (animationsEnabledRef.current)
          await sleep(animationSpeedRef.current);
      }
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Round simulation failed",
      );
    } finally {
      setAnimating(false);
      pauseRequested.current = false;
    }
  }, [animating, updateTournament]);

  const handleSimulateRound = useCallback(() => {
    void simulateCurrentRound();
  }, [simulateCurrentRound]);

  const handleSimulateTournament = useCallback(() => {
    runSafely(() => {
      const next = updateTournament((current) =>
        simulateWholeTournament(current, ASSOCIATIONS),
      );
      const finalId = next.rounds.FINAL[0];
      setSelectedMatchId(finalId);
      setLastSimulatedMatchId(finalId);
    });
  }, [runSafely, updateTournament]);

  const handleResetRound = useCallback(() => {
    runSafely(() => {
      updateTournament((current) => resetRound(current, current.currentRound));
      setLastSimulatedMatchId(undefined);
    });
  }, [runSafely, updateTournament]);

  const rebuild = useCallback(
    (seed: string) => {
      const configuration = {
        ...tournamentRef.current.configuration,
        randomSeed: seed,
        edition: `${tournamentRef.current.competitionYear}/${tournamentRef.current.competitionYear + 1}`,
      };
      replaceTournament(createTournament(ASSOCIATIONS, configuration));
      setSeedDraft(seed);
      setSelectedMatchId(undefined);
      setSelectedAssociationId(undefined);
      setLastSimulatedMatchId(undefined);
      setError(undefined);
    },
    [replaceTournament],
  );

  const handleSettingsChange = useCallback(
    (settings: SimulationSettings) => {
      updateTournament((current) => {
        const next = structuredClone(current);
        next.configuration.settings = settings;
        return next;
      });
    },
    [updateTournament],
  );

  const exportJson = useCallback(() => {
    downloadText(
      `open-world-cup-${tournament.edition.replace("/", "-")}.json`,
      exportTournamentJson(tournament),
      "application/json",
    );
  }, [tournament]);

  const exportCsv = useCallback(() => {
    downloadText(
      `open-world-cup-${tournament.edition.replace("/", "-")}-matches.csv`,
      exportMatchesCsv(tournament, ASSOCIATIONS),
      "text/csv",
    );
  }, [tournament]);

  const selectedAssociation = selectedAssociationId
    ? associations.get(selectedAssociationId)
    : undefined;
  const activeRound = tournament.currentRound;
  const roundCompleteCount = tournament.rounds[activeRound].filter(
    (id) => tournament.matches[id]?.status === "COMPLETED",
  ).length;

  return (
    <main className="bg-base-200/45 min-h-screen">
      <section className="border-base-300 bg-base-100 border-b">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-end justify-between gap-5 px-4 py-8">
          <div className="max-w-3xl">
            <p className="text-base-content/50 m-0 text-xs font-semibold tracking-wide uppercase">
              Interactive tournament simulation
            </p>
            <h1 className="m-0 mt-2 text-4xl font-bold tracking-tight text-balance">
              FIFA Open World Cup Simulator
            </h1>
            <p className="text-base-content/60 mt-3 mb-0 text-base leading-7">
              All 211 FIFA member associations, frozen at the official 18
              November 2026 ranking, progress through regional preliminaries and
              a fixed 128-team tennis-style bracket.
            </p>
            <p className="text-base-content/45 mt-2 mb-0 text-xs">
              Ranking provenance:{" "}
              <a
                href={RANKING_SOURCE}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                FIFA API snapshot
              </a>{" "}
              · deterministic seed{" "}
              <span className="font-semibold">{tournament.randomSeed}</span>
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
                {roundCompleteCount}
              </p>
              <p className="text-base-content/50 m-0 text-xs">round played</p>
            </div>
          </div>
        </div>
      </section>

      <Controls
        tournament={tournament}
        animating={animating}
        animationSpeed={animationSpeed}
        animationsEnabled={animationsEnabled}
        seedDraft={seedDraft}
        error={error}
        onSeedDraftChange={setSeedDraft}
        onSpeedChange={setAnimationSpeed}
        onAnimationsEnabledChange={setAnimationsEnabled}
        onSettingsChange={handleSettingsChange}
        onSimulateRound={handleSimulateRound}
        onPause={() => {
          pauseRequested.current = true;
        }}
        onSimulateTournament={handleSimulateTournament}
        onResetRound={handleResetRound}
        onResetTournament={() => rebuild(seedDraft)}
        onRandomize={() => rebuild(randomSeedString())}
        onExportJson={exportJson}
        onExportCsv={exportCsv}
      />

      <div className="border-base-300 bg-base-100 border-b">
        <div className="mx-auto flex max-w-[1800px] gap-1 overflow-x-auto px-4">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`border-b-2 px-4 py-3 text-sm font-semibold whitespace-nowrap transition-colors ${
                tab === item.id
                  ? "border-neutral text-base-content"
                  : "text-base-content/55 hover:text-base-content border-transparent"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1800px] px-4 py-6">
        {tab === "overview" ? (
          <DashboardTab
            tournament={tournament}
            associations={associations}
            statistics={statistics}
            onSimulateRound={handleSimulateRound}
            onSelectMatch={(id) => {
              setSelectedMatchId(id);
              setTab("matches");
            }}
            onSelectTeam={setSelectedAssociationId}
          />
        ) : null}
        {tab === "bracket" ? (
          <BracketView
            tournament={tournament}
            associations={associations}
            highlightedMatchId={lastSimulatedMatchId}
            onSelectMatch={(id) => {
              setSelectedMatchId(id);
              setTab("matches");
            }}
            onSelectTeam={setSelectedAssociationId}
          />
        ) : null}
        {tab === "preliminary" ? (
          <PreliminaryView
            tournament={tournament}
            associations={associations}
            onSelectMatch={(id) => {
              setSelectedMatchId(id);
              setTab("matches");
            }}
            onSelectTeam={setSelectedAssociationId}
          />
        ) : null}
        {tab === "teams" ? (
          <TeamsView
            tournament={tournament}
            associations={ASSOCIATIONS}
            onSelectTeam={setSelectedAssociationId}
          />
        ) : null}
        {tab === "matches" ? (
          <MatchesView
            tournament={tournament}
            associations={associations}
            selectedMatchId={selectedMatchId}
            onSelectMatch={setSelectedMatchId}
            onSelectTeam={setSelectedAssociationId}
            onSimulateMatch={simulateOne}
          />
        ) : null}
        {tab === "statistics" ? (
          <StatisticsView
            tournament={tournament}
            associations={associations}
            statistics={statistics}
          />
        ) : null}
      </div>

      <TeamDetailPanel
        association={selectedAssociation}
        tournament={tournament}
        associations={associations}
        onClose={() => setSelectedAssociationId(undefined)}
        onSelectMatch={(id) => {
          setSelectedMatchId(id);
          setTab("matches");
          setSelectedAssociationId(undefined);
        }}
      />
    </main>
  );
};

export default SimulationApp;
