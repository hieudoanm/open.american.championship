import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import SimulationApp from "../SimulationApp";

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:mock-url");
  URL.revokeObjectURL = vi.fn();
});

describe("SimulationApp", () => {
  it("renders the dashboard with controls and tabs", () => {
    render(<SimulationApp />);
    expect(
      screen.getByRole("heading", { name: /FIFA Open World Cup Simulator/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Random seed/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Simulate preliminary round/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Simulate tournament" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Upcoming fixtures")).toBeInTheDocument();
    expect(screen.getByText("Recent results")).toBeInTheDocument();
  });

  it("switches between all tabs", async () => {
    render(<SimulationApp />);

    fireEvent.click(screen.getByRole("button", { name: "Preliminary" }));
    expect(
      await screen.findByText("Regional preliminary round"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Bracket" }));
    expect(
      screen.getByRole("button", { name: "Round of 128" }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Teams" }));
    expect(
      screen.getByPlaceholderText("Search association"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Matches" }));
    expect(screen.getByPlaceholderText("Search teams")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 2 }).length).toBeGreaterThan(
      0,
    );

    fireEvent.click(screen.getByRole("button", { name: "Statistics" }));
    expect(screen.getByText("Seed survival")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dashboard" }));
    expect(screen.getByText("Upcoming fixtures")).toBeInTheDocument();
  });

  it("restores the active tab from the URL hash", async () => {
    window.location.hash = "#teams";
    render(<SimulationApp />);
    expect(
      await screen.findByPlaceholderText("Search association"),
    ).toBeInTheDocument();
    window.location.hash = "";
  });

  it("randomizes the tournament seed", async () => {
    render(<SimulationApp />);
    const before = document.body.textContent;
    fireEvent.click(screen.getByRole("button", { name: /Random seed/ }));
    await waitFor(() => expect(document.body.textContent).not.toBe(before));
  });

  it("opens the team detail panel, jumps to a match, and closes", async () => {
    const { container } = render(<SimulationApp />);
    fireEvent.click(screen.getByRole("button", { name: "Teams" }));

    // Last page holds preliminary teams — direct seeds have no fixtures yet.
    fireEvent.click(await screen.findByRole("button", { name: "15" }));
    const teamButtons = container.querySelectorAll("tbody button");
    expect(teamButtons.length).toBeGreaterThan(0);
    fireEvent.click(teamButtons[teamButtons.length - 1]);

    expect(
      await screen.findByRole("button", { name: "Close team detail" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Tournament history")).toBeInTheDocument();
    expect(screen.getByText("No completed matches yet.")).toBeInTheDocument();

    const matchCards = container.querySelectorAll(
      'aside article[role="button"]',
    );
    expect(matchCards.length).toBeGreaterThan(0);
    fireEvent.click(matchCards[0]);
    expect(
      await screen.findByPlaceholderText("Search teams"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Teams" }));
    fireEvent.click(await screen.findByRole("button", { name: "15" }));
    const reopened = container.querySelectorAll("tbody button");
    fireEvent.click(reopened[reopened.length - 1]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Close team detail" }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("button", { name: "Close team detail" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("simulates the preliminary round", async () => {
    render(<SimulationApp />);
    fireEvent.click(
      screen.getByRole("button", { name: /Simulate preliminary round/ }),
    );
    expect(
      await screen.findByRole(
        "button",
        { name: /Simulate round of 128/ },
        { timeout: 30000 },
      ),
    ).toBeInTheDocument();
  }, 40000);

  it("simulates the whole tournament and exports results", async () => {
    render(<SimulationApp />);
    const runButton = screen.getByRole("button", {
      name: "Simulate tournament",
    });
    fireEvent.click(runButton);
    await waitFor(() => expect(runButton).toBeDisabled(), { timeout: 60000 });

    fireEvent.click(screen.getByRole("button", { name: "JSON" }));
    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    expect(URL.createObjectURL).toHaveBeenCalled();
  }, 90000);
});
