import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { button, buttonOrNull } from "@/test/render";
import SwissFullPage from "../simulation/europe/clubs/swiss/full/page";
import SwissKnockoutPage from "../simulation/europe/clubs/swiss/knockout/page";
import LeagueSinglePage from "../simulation/europe/clubs/league/single/page";
import LeagueDoublePage from "../simulation/europe/clubs/league/double/page";
import CupSinglePage from "../simulation/europe/clubs/cup/single/page";
import CupDoublePage from "../simulation/europe/clubs/cup/double/page";

beforeAll(async () => {
  await initializeTestWasm();
});

const renderEurope = async (ui: ReactElement) => {
  const utils = render(ui);
  await waitFor(() => expect(buttonOrNull("Random")).not.toBeNull(), {
    timeout: 10_000,
  });
  return utils;
};

const clickTab = (name: string) => fireEvent.click(button(name));

describe("Europe league simulator pages", () => {
  it("renders and completes the single round-robin league", async () => {
    await renderEurope(<LeagueSinglePage />);
    expect(screen.getByText(/0\/120 matches/)).toBeTruthy();

    clickTab("Fixtures");
    fireEvent.click(screen.getAllByRole("button", { name: "Sim" })[0]);
    expect(screen.getByText(/1\/120 matches/)).toBeTruthy();
    clickTab("Standings");
    expect(screen.getAllByText("Pts").length).toBeGreaterThan(0);

    fireEvent.click(button("Simulate league"));
    await waitFor(
      () => expect(screen.getByText(/120\/120 matches/)).toBeTruthy(),
      {
        timeout: 10_000,
      },
    );
    expect(screen.getByText(/win the league/)).toBeTruthy();
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
    await waitFor(() =>
      expect(screen.getByText(/0\/120 matches/)).toBeTruthy(),
    );
  });

  it("renders and completes the double round-robin league", async () => {
    await renderEurope(<LeagueDoublePage />);
    expect(screen.getByText(/0\/240 matches/)).toBeTruthy();
    fireEvent.click(button("Simulate Round 1"));
    expect(screen.getByText(/8\/240 matches/)).toBeTruthy();
    fireEvent.click(button("Simulate league"));
    await waitFor(
      () => expect(screen.getByText(/240\/240 matches/)).toBeTruthy(),
      {
        timeout: 10_000,
      },
    );
    expect(screen.getByText(/Champion:/)).toBeTruthy();
  });
});

describe("Europe cup simulator pages", () => {
  it("renders, edits views, and completes the single-elimination cup", async () => {
    await renderEurope(<CupSinglePage />);
    expect(screen.getByText(/0\/253 matches/)).toBeTruthy();

    await waitFor(() => expect(buttonOrNull("Cards")).not.toBeNull());
    fireEvent.click(button("Cards"));
    fireEvent.click(screen.getAllByRole("button", { name: "Sim" })[0]);
    await waitFor(() =>
      expect(screen.getByText(/1\/253 matches/)).toBeTruthy(),
    );
    fireEvent.click(button("Teams"));
    expect(screen.getAllByText(/Seed/).length).toBeGreaterThan(0);
    fireEvent.click(button("Bracket"));

    fireEvent.click(button("Simulate cup"));
    await waitFor(
      () => expect(screen.getByText(/253\/253 matches/)).toBeTruthy(),
      {
        timeout: 15_000,
      },
    );
    expect(screen.getByText(/win the cup/)).toBeTruthy();
    fireEvent.click(button("Export"));
  });

  it("renders, advances, and completes the double-elimination cup", async () => {
    await renderEurope(<CupDoublePage />);
    expect(screen.getByText(/0 matches played/)).toBeTruthy();

    fireEvent.click(button(/^Simulate W1/));
    await waitFor(() =>
      expect(screen.getByText(/64 matches played/)).toBeTruthy(),
    );
    fireEvent.click(button("Teams"));
    expect(screen.getAllByText("Status").length).toBeGreaterThan(0);
    fireEvent.click(button("Bracket"));

    fireEvent.click(button("Simulate tournament"));
    await waitFor(() => expect(screen.getByText(/Champion:/)).toBeTruthy(), {
      timeout: 15_000,
    });
    expect(screen.getByText(/win the cup/)).toBeTruthy();
    fireEvent.click(button("Random"));
    fireEvent.click(button("New tournament"));
  });
});

describe("Europe Swiss simulator pages", () => {
  it("renders all tabs and completes the full Swiss tournament", async () => {
    await renderEurope(<SwissFullPage />);
    await waitFor(() => expect(button("Generate Round 1")).toBeEnabled());
    fireEvent.click(button("Generate Round 1"));
    await waitFor(() => expect(button("Simulate Round 1")).toBeTruthy());
    fireEvent.click(button("Simulate Round 1"));
    await waitFor(() =>
      expect(screen.getByText(/16\/240 matches/)).toBeTruthy(),
    );

    for (const tab of [
      "Standings",
      "Fixtures",
      "Pairings",
      "History",
      "Statistics",
      "Teams",
      "Overview",
    ]) {
      clickTab(tab);
    }
    fireEvent.click(button("Simulate tournament"));
    await waitFor(
      () => expect(screen.getByText(/240\/240 matches/)).toBeTruthy(),
      {
        timeout: 15_000,
      },
    );
    expect(screen.getAllByText(/Champion:/).length).toBeGreaterThan(0);
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New tournament"));
  });

  it("completes the Swiss phase and top-eight knockout", async () => {
    await renderEurope(<SwissKnockoutPage />);
    await waitFor(() => expect(button("Generate Round 1")).toBeEnabled());
    await waitFor(() =>
      expect(buttonOrNull("Simulate tournament")).not.toBeNull(),
    );
    fireEvent.click(button("Simulate tournament"));
    await waitFor(
      () => expect(screen.getByText(/160\/160 matches/)).toBeTruthy(),
      {
        timeout: 15_000,
      },
    );

    clickTab("Knockout");
    fireEvent.click(button(/Advance top 8 to knockout/));
    await waitFor(() => expect(button("Sim QF")).toBeTruthy());
    fireEvent.click(button("Sim QF"));
    fireEvent.click(button("Sim SF"));
    fireEvent.click(button("Sim F"));
    await waitFor(
      () => expect(screen.getByText(/are champions/)).toBeTruthy(),
      {
        timeout: 10_000,
      },
    );
  }, 20_000);
});
