import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import MonteCarloView from "../MonteCarloView";

const runSmallBatch = async () => {
  render(<MonteCarloView />);
  fireEvent.change(screen.getByLabelText("Simulations"), {
    target: { value: "2" },
  });
  fireEvent.change(screen.getByLabelText("Realism"), {
    target: { value: "ADVANCED" },
  });
  fireEvent.change(screen.getByLabelText("Upsets"), {
    target: { value: "HIGH" },
  });
  fireEvent.change(screen.getByLabelText("Home advantage"), {
    target: { value: "STRONG" },
  });
  fireEvent.click(screen.getByRole("button", { name: /Run Monte Carlo/ }));
  expect(
    await screen.findByText("Championship odds", {}, { timeout: 30000 }),
  ).toBeInTheDocument();
};

describe("MonteCarloView", () => {
  it("renders the empty state before running", () => {
    render(<MonteCarloView />);
    expect(screen.getByText("No results yet")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Run Monte Carlo/ }),
    ).toBeInTheDocument();
  });

  it("runs a small batch and shows aggregated results", async () => {
    await runSmallBatch();
    expect(
      screen.getByText("Best finish across all teams"),
    ).toBeInTheDocument();
    expect(screen.getByText("Confederation titles")).toBeInTheDocument();
    expect(screen.getByText("Titles by bracket seed")).toBeInTheDocument();
  }, 40000);

  it("filters the best-finishes table by search and confederation", async () => {
    const { container } = render(<MonteCarloView />);
    fireEvent.change(screen.getByLabelText("Simulations"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Run Monte Carlo/ }));
    await screen.findByText(
      "Best finish across all teams",
      {},
      { timeout: 30000 },
    );

    fireEvent.change(screen.getByPlaceholderText("Search association"), {
      target: { value: "Spain" },
    });
    expect(screen.getByText(/of 211 teams/)).toBeInTheDocument();
    expect(screen.getAllByText("Spain").length).toBeGreaterThan(0);

    fireEvent.change(screen.getByPlaceholderText("Search association"), {
      target: { value: "" },
    });
    const confedSelect = Array.from(container.querySelectorAll("select")).find(
      (select) =>
        Array.from(select.options).some((option) => option.value === "UEFA"),
    );
    expect(confedSelect).toBeDefined();
    fireEvent.change(confedSelect as HTMLSelectElement, {
      target: { value: "UEFA" },
    });
    expect(screen.getByText(/of 211 teams/)).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Search association"), {
      target: { value: "zzzz-no-match" },
    });
    expect(
      screen.getByText("No associations match the current filters."),
    ).toBeInTheDocument();
  }, 40000);

  it("expands a team row to reveal runs and replays one", async () => {
    const { container } = render(<MonteCarloView />);
    fireEvent.change(screen.getByLabelText("Simulations"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Run Monte Carlo/ }));
    await screen.findByText(
      "Best finish across all teams",
      {},
      { timeout: 30000 },
    );

    const timesButtons = container.querySelectorAll("button.btn-ghost");
    expect(timesButtons.length).toBeGreaterThan(0);
    fireEvent.click(timesButtons[0]);

    await waitFor(() =>
      expect(
        screen.getByText("Runs achieving this finish:"),
      ).toBeInTheDocument(),
    );
    const seedBadges = container.querySelectorAll("button.badge");
    expect(seedBadges.length).toBeGreaterThan(0);

    fireEvent.click(seedBadges[0]);
    expect(await screen.findByText(/Champion:/)).toBeInTheDocument();
    expect(screen.getByText(/Finish in this run:/)).toBeInTheDocument();
    expect(screen.getByText(/goals ·/)).toBeInTheDocument();
  }, 40000);
});
