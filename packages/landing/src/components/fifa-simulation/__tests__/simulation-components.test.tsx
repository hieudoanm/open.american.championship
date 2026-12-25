import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ASSOCIATIONS,
  computeStatistics,
  createTournament,
  defaultConfiguration,
  postponeMatch,
  simulateRound,
  simulateWholeTournament,
} from "@/lib/fifa-simulation";
import type { Tournament } from "@/lib/fifa-simulation";
import BracketView from "../BracketView";
import Controls from "../Controls";
import DashboardTab from "../DashboardTab";
import MatchCard from "../MatchCard";
import MatchesView from "../MatchesView";
import PreliminaryView from "../PreliminaryView";
import StatisticsView from "../StatisticsView";
import TeamDetailPanel from "../TeamDetailPanel";
import TeamsView from "../TeamsView";
import {
  associationMap,
  cx,
  Flag,
  matchScore,
  shortDate,
  TeamName,
} from "../shared";

const configuration = defaultConfiguration(2026, "ui-test-seed");
const initialTournament = createTournament(ASSOCIATIONS, configuration);
const preliminaryPlayed = simulateRound(
  initialTournament,
  ASSOCIATIONS,
  "PRELIMINARY",
);
const completedTournament = simulateWholeTournament(
  initialTournament,
  ASSOCIATIONS,
);
const associations = associationMap(ASSOCIATIONS);
const initialStatistics = computeStatistics(initialTournament, ASSOCIATIONS);
const completedStatistics = computeStatistics(
  completedTournament,
  ASSOCIATIONS,
);

const noop = () => undefined;

describe("simulation shared components", () => {
  it("renders flags, clickable team names, and fallback states", () => {
    const onClick = vi.fn();
    const association = ASSOCIATIONS[0];
    const entry = initialTournament.entries[association.id];
    const { container, rerender } = render(
      <>
        <Flag association={association} size="md" />
        <TeamName
          association={association}
          entry={entry}
          emphasize
          onClick={onClick}
        />
      </>,
    );
    expect(container.querySelector("img")).toHaveAttribute(
      "src",
      association.flagUrl,
    );
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(association.name) }),
    );
    expect(onClick).toHaveBeenCalled();

    rerender(
      <>
        <Flag />
        <TeamName />
      </>,
    );
    expect(screen.getByText("To be decided")).toBeInTheDocument();
  });

  it("formats scores, dates, and class names", () => {
    const match = Object.values(completedTournament.matches).find(
      (item) => item.status === "COMPLETED",
    );
    expect(match).toBeDefined();
    if (!match) return;
    expect(matchScore(match)).toMatch(/\d+–\d+/);
    expect(matchScore({ ...match, homeScore: undefined })).toBe("—");
    expect(shortDate(match.scheduledDate)).toContain("202");
    expect(cx("a", false, undefined, "b")).toBe("a b");
  });
});

describe("MatchCard", () => {
  it("renders and operates a scheduled match", () => {
    const matchId = initialTournament.rounds.PRELIMINARY[0];
    const match = initialTournament.matches[matchId];
    const onSelectMatch = vi.fn();
    const onSelectTeam = vi.fn();
    const onSimulate = vi.fn();
    const onPostpone = vi.fn();
    render(
      <MatchCard
        match={match}
        tournament={initialTournament}
        associations={associations}
        selected
        onSelectMatch={onSelectMatch}
        onSelectTeam={onSelectTeam}
        onSimulate={onSimulate}
        onPostpone={onPostpone}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Simulate" }));
    expect(onSimulate).toHaveBeenCalledWith(matchId);
    fireEvent.click(screen.getByRole("button", { name: "Postpone" }));
    expect(onPostpone).toHaveBeenCalledWith(matchId);
    const article = document.querySelector("article");
    expect(article).not.toBeNull();
    fireEvent.click(article as Element);
    fireEvent.keyDown(article as Element, { key: "Enter" });
    expect(onSelectMatch).toHaveBeenCalledTimes(2);
    const teamButtons = screen
      .getAllByRole("button")
      .filter((button) => button.textContent?.includes("R"));
    if (teamButtons[0]) fireEvent.click(teamButtons[0]);
  });

  it("renders completed, postponed, neutral, and penalty states", () => {
    const completed =
      completedTournament.matches[completedTournament.rounds.FINAL[0]];
    const postponedTournament = postponeMatch(
      initialTournament,
      initialTournament.rounds.PRELIMINARY[0],
    );
    const postponed =
      postponedTournament.matches[initialTournament.rounds.PRELIMINARY[0]];
    const { rerender } = render(
      <MatchCard
        match={completed}
        tournament={completedTournament}
        associations={associations}
        dimmed
      />,
    );
    expect(screen.getByText("Neutral")).toBeInTheDocument();
    rerender(
      <MatchCard
        match={postponed}
        tournament={postponedTournament}
        associations={associations}
        onResume={noop}
      />,
    );
    expect(screen.getByText("Postponed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Resume" })).toBeInTheDocument();
  });
});

describe("BracketView", () => {
  it("renders the bracket and responds to round, search, and confederation controls", () => {
    const onSelectMatch = vi.fn();
    const { container } = render(
      <BracketView
        tournament={preliminaryPlayed}
        associations={associations}
        highlightedMatchId={preliminaryPlayed.rounds.ROUND_128[0]}
        onSelectMatch={onSelectMatch}
        onSelectTeam={noop}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Round of 128" }),
    ).toBeInTheDocument();
    expect(container.querySelector("svg")).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Round of 64" }));
    fireEvent.click(screen.getByRole("button", { name: "Round of 128" }));
    fireEvent.change(screen.getByPlaceholderText("Search team"), {
      target: { value: ASSOCIATIONS[0].name },
    });
    const select = container.querySelector("select");
    expect(select).not.toBeNull();
    fireEvent.change(select as Element, { target: { value: "UEFA" } });
    expect(screen.getAllByText("Round of 128").length).toBeGreaterThan(0);
  });
});

describe("TeamsView", () => {
  it("filters, paginates, and selects associations", () => {
    const onSelectTeam = vi.fn();
    const { container } = render(
      <TeamsView
        tournament={completedTournament}
        associations={ASSOCIATIONS}
        onSelectTeam={onSelectTeam}
      />,
    );
    expect(screen.getAllByText("211 associations").length).toBeGreaterThan(0);
    fireEvent.change(screen.getByPlaceholderText("Search association"), {
      target: { value: ASSOCIATIONS[0].name.toLowerCase() },
    });
    expect(screen.getByText("1 associations")).toBeInTheDocument();
    fireEvent.change(screen.getByPlaceholderText("Search association"), {
      target: { value: "" },
    });
    const selects = container.querySelectorAll("select");
    fireEvent.change(selects[0], { target: { value: "UEFA" } });
    fireEvent.change(selects[1], { target: { value: "DIRECT" } });
    fireEvent.change(selects[0], { target: { value: "ALL" } });
    fireEvent.change(selects[1], { target: { value: "ALL" } });
    fireEvent.click(screen.getByRole("button", { name: "Results" }));
    fireEvent.click(screen.getByRole("button", { name: "Points" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Prev" }));
    fireEvent.click(
      screen.getByRole("button", { name: new RegExp(ASSOCIATIONS[0].name) }),
    );
    expect(onSelectTeam).toHaveBeenCalledWith(ASSOCIATIONS[0].id);
  });
});

describe("MatchesView", () => {
  it("filters fixtures and displays the detailed match centre", () => {
    const first = completedTournament.rounds.PRELIMINARY[0];
    const onSimulateMatch = vi.fn();
    const { container } = render(
      <MatchesView
        tournament={completedTournament}
        associations={associations}
        selectedMatchId={first}
        onSelectMatch={noop}
        onSelectTeam={noop}
        onSimulateMatch={onSimulateMatch}
      />,
    );
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(screen.getByText("Match statistics")).toBeInTheDocument();
    const selects = container.querySelectorAll("select");
    fireEvent.change(selects[0], { target: { value: "PRELIMINARY" } });
    fireEvent.change(selects[1], { target: { value: "COMPLETED" } });
    fireEvent.change(screen.getByPlaceholderText("Search teams"), {
      target: { value: "zzzz-no-team" },
    });
    expect(screen.getByText("0 fixtures")).toBeInTheDocument();
  });

  it("offers simulation for an unplayed selected match", () => {
    const first = initialTournament.rounds.PRELIMINARY[0];
    const onSimulateMatch = vi.fn();
    render(
      <MatchesView
        tournament={initialTournament}
        associations={associations}
        selectedMatchId={first}
        onSelectMatch={noop}
        onSelectTeam={noop}
        onSimulateMatch={onSimulateMatch}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Simulate this match" }),
    );
    expect(onSimulateMatch).toHaveBeenCalledWith(first);
  });
});

describe("tournament data views", () => {
  it("renders preliminary groups", () => {
    render(
      <PreliminaryView
        tournament={preliminaryPlayed}
        associations={associations}
        onSelectMatch={noop}
        onSelectTeam={noop}
      />,
    );
    expect(screen.getByText("Regional preliminary round")).toBeInTheDocument();
    expect(
      screen.getByText("Cross-confederation allocation"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/complete/).length).toBeGreaterThan(0);
  });

  it("renders initial and completed dashboards", () => {
    const { rerender } = render(
      <DashboardTab
        tournament={initialTournament}
        associations={associations}
        statistics={initialStatistics}
        onSimulateRound={noop}
        onSelectMatch={noop}
        onSelectTeam={noop}
      />,
    );
    expect(screen.getByText("Next action")).toBeInTheDocument();
    expect(
      screen.getByText("Upsets appear here once a lower-ranked team wins."),
    ).toBeInTheDocument();
    rerender(
      <DashboardTab
        tournament={completedTournament}
        associations={associations}
        statistics={completedStatistics}
        onSimulateRound={noop}
        onSelectMatch={noop}
        onSelectTeam={noop}
      />,
    );
    expect(screen.getByText(/champion/i)).toBeInTheDocument();
    expect(screen.getByText("Recent results")).toBeInTheDocument();
  });

  it("renders statistics for empty and completed tournaments", () => {
    const { rerender } = render(
      <StatisticsView
        tournament={initialTournament}
        associations={associations}
        statistics={initialStatistics}
      />,
    );
    expect(screen.getByText("No completed matches yet.")).toBeInTheDocument();
    rerender(
      <StatisticsView
        tournament={completedTournament}
        associations={associations}
        statistics={completedStatistics}
      />,
    );
    expect(screen.getByText("Biggest upsets")).toBeInTheDocument();
    expect(screen.getByText("Seed survival")).toBeInTheDocument();
  });

  it("renders team history and closes the detail panel", () => {
    const championEntry =
      completedTournament.entries[completedTournament.championEntryId ?? ""];
    const association = associations.get(championEntry.associationId);
    const onClose = vi.fn();
    render(
      <TeamDetailPanel
        association={association}
        tournament={completedTournament}
        associations={associations}
        onClose={onClose}
        onSelectMatch={noop}
      />,
    );
    expect(screen.getByText("Tournament history")).toBeInTheDocument();
    expect(screen.getByText("Champion")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close team detail" }));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("Controls", () => {
  const renderControls = (tournament: Tournament = initialTournament) => {
    const callbacks = {
      onSeedDraftChange: vi.fn(),
      onSpeedChange: vi.fn(),
      onAnimationsEnabledChange: vi.fn(),
      onSettingsChange: vi.fn(),
      onSimulateRound: vi.fn(),
      onPause: vi.fn(),
      onSimulateTournament: vi.fn(),
      onResetRound: vi.fn(),
      onResetTournament: vi.fn(),
      onRandomize: vi.fn(),
      onExportJson: vi.fn(),
      onExportCsv: vi.fn(),
    };
    const view = render(
      <Controls
        tournament={tournament}
        animating={false}
        animationSpeed={350}
        animationsEnabled
        seedDraft="custom-seed"
        error="Example error"
        {...callbacks}
      />,
    );
    return { callbacks, view };
  };

  it("invokes all primary actions", () => {
    const { callbacks } = renderControls();
    fireEvent.click(
      screen.getByRole("button", { name: /Simulate preliminary/i }),
    );
    expect(callbacks.onSimulateRound).toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole("button", { name: /Simulate tournament/i }),
    );
    expect(callbacks.onSimulateTournament).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Random seed/i }));
    expect(callbacks.onRandomize).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "JSON" }));
    expect(callbacks.onExportJson).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    expect(callbacks.onExportCsv).toHaveBeenCalled();
    expect(screen.getByText("Bracket valid")).toBeInTheDocument();
    expect(screen.getByText("Example error")).toBeInTheDocument();
  });

  it("edits settings, seed, speed, and animation preferences", () => {
    const { callbacks, view } = renderControls();
    fireEvent.change(screen.getByDisplayValue("custom-seed"), {
      target: { value: "next-seed" },
    });
    expect(callbacks.onSeedDraftChange).toHaveBeenCalledWith("next-seed");
    fireEvent.change(screen.getByLabelText("Animation speed"), {
      target: { value: "1000" },
    });
    expect(callbacks.onSpeedChange).toHaveBeenCalledWith(500);
    const checkboxes = view.container.querySelectorAll(
      'input[type="checkbox"]',
    );
    fireEvent.click(checkboxes[0]);
    expect(callbacks.onAnimationsEnabledChange).toHaveBeenCalledWith(false);
    const selects = view.container.querySelectorAll("select");
    fireEvent.change(selects[0], { target: { value: "ADVANCED" } });
    fireEvent.change(selects[1], { target: { value: "HIGH" } });
    fireEvent.change(selects[2], { target: { value: "STRONG" } });
    expect(callbacks.onSettingsChange).toHaveBeenCalledTimes(3);
    fireEvent.click(checkboxes[1]);
    fireEvent.click(checkboxes[2]);
    fireEvent.click(checkboxes[3]);
    expect(callbacks.onSettingsChange).toHaveBeenCalledTimes(6);
  });

  it("shows pause and champion state", () => {
    const callbacks = {
      onSeedDraftChange: vi.fn(),
      onSpeedChange: vi.fn(),
      onAnimationsEnabledChange: vi.fn(),
      onSettingsChange: vi.fn(),
      onSimulateRound: vi.fn(),
      onPause: vi.fn(),
      onSimulateTournament: vi.fn(),
      onResetRound: vi.fn(),
      onResetTournament: vi.fn(),
      onRandomize: vi.fn(),
      onExportJson: vi.fn(),
      onExportCsv: vi.fn(),
    };
    const { rerender } = render(
      <Controls
        tournament={initialTournament}
        animating
        animationSpeed={350}
        animationsEnabled
        seedDraft={initialTournament.randomSeed}
        {...callbacks}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Stop after this match" }),
    );
    expect(callbacks.onPause).toHaveBeenCalled();
    rerender(
      <Controls
        tournament={completedTournament}
        animating={false}
        animationSpeed={350}
        animationsEnabled
        seedDraft={completedTournament.randomSeed}
        {...callbacks}
      />,
    );
    expect(screen.getByText(/Champion: entry/)).toBeInTheDocument();
  });
});
