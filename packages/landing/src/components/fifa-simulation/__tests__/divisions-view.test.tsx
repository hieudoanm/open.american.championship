import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import DivisionsView from "../DivisionsView";

beforeAll(() => {
  URL.createObjectURL = vi.fn(() => "blob:mock-url");
  URL.revokeObjectURL = vi.fn();
});

describe("DivisionsView", () => {
  it("renders the eleven-division pyramid with controls and fixtures", () => {
    render(<DivisionsView />);
    expect(
      screen.getByRole("heading", {
        name: "211 federations. 11 divisions. One pyramid.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Movement rule")).toBeInTheDocument();
    expect(screen.getAllByText("0/3910").length).toBeGreaterThan(0);
    expect(
      screen.getByText("20 / 20 / 20 / 20 / 20 / 20 / 20 / 20 / 20 / 20 / 11"),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^D\d+/ })).toHaveLength(11);
    expect(screen.getByText("Movement projection")).toBeInTheDocument();
    expect(screen.getByText("Team detail")).toBeInTheDocument();
    expect(screen.getByText("Pyramid overview")).toBeInTheDocument();
    expect(screen.getByLabelText("Select round")).toBeInTheDocument();
  });

  it("colors championship, promotion, and relegation zones in the table", () => {
    const { container } = render(<DivisionsView />);
    expect(container.querySelectorAll("tbody tr")[0]).toHaveClass(
      "bg-amber-100/80",
    );

    fireEvent.click(screen.getByRole("button", { name: /^D2/ }));
    const rows = container.querySelectorAll("tbody tr");
    expect(rows[0]).toHaveClass("bg-green-100/80");
    expect(rows[2]).toHaveClass("bg-green-100/80");
    expect(rows[17]).toHaveClass("bg-red-100/80");
    expect(rows[19]).toHaveClass("bg-red-100/80");
    expect(screen.getAllByText("Promotion zone")).toHaveLength(3);
    expect(screen.getAllByText("Relegation zone")).toHaveLength(3);
  });

  it("simulates the next round in the selected division", () => {
    render(<DivisionsView />);
    fireEvent.click(
      screen.getByRole("button", { name: "Simulate next round" }),
    );
    expect(screen.getAllByText("10/3910").length).toBeGreaterThan(0);
    expect(screen.getAllByText("10/380").length).toBeGreaterThan(0);
  });

  it("simulates an individual fixture from the selected round", () => {
    render(<DivisionsView />);
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    expect(screen.getByText("Final")).toBeInTheDocument();
    expect(screen.getAllByText("1/3910").length).toBeGreaterThan(0);
  });

  it("opens team detail and filters associations in the selected division", () => {
    render(<DivisionsView />);
    fireEvent.click(screen.getAllByRole("button", { name: /Spain/ })[0]);
    expect(screen.getByText(/FIFA rank 1/)).toBeInTheDocument();
    expect(screen.getAllByText("Played").length).toBeGreaterThan(0);

    fireEvent.change(
      screen.getByPlaceholderText("Find association in selected division"),
      { target: { value: "Spain" } },
    );
    expect(
      screen.getByRole("button", { name: /#1 Spain/ }),
    ).toBeInTheDocument();
    fireEvent.change(
      screen.getByPlaceholderText("Find association in selected division"),
      { target: { value: "not-a-team" } },
    );
    expect(
      screen.getByText("No matching association plays in this division."),
    ).toBeInTheDocument();
  });

  it("completes a season, applies three-up three-down movement, and exports", async () => {
    render(<DivisionsView />);
    fireEvent.click(
      screen.getByRole("button", { name: "Simulate whole season" }),
    );
    await waitFor(
      () =>
        expect(
          screen.getByRole("button", { name: "Start season 2" }),
        ).toBeEnabled(),
      { timeout: 30000 },
    );
    expect(screen.getAllByText("3910/3910").length).toBeGreaterThan(0);
    expect(screen.getByText("Season complete")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: /Spain/ })[0]);
    expect(screen.getByText(/FIFA rank 1/)).toBeInTheDocument();
    expect(screen.getAllByText("W").length).toBeGreaterThan(0);
    expect(screen.getAllByText("D").length).toBeGreaterThan(0);
    expect(screen.getAllByText("L").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Start season 2" }));
    await waitFor(() =>
      expect(
        screen.getByText(
          "20 / 20 / 20 / 20 / 20 / 20 / 20 / 20 / 20 / 20 / 11",
        ),
      ).toBeInTheDocument(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Export JSON" }));
    expect(URL.createObjectURL).toHaveBeenCalled();
  }, 40000);

  it("simulates only the selected division and navigates from the pyramid overview", () => {
    const { container } = render(<DivisionsView />);
    fireEvent.click(screen.getByRole("button", { name: "Simulate division" }));
    expect(screen.getAllByText("380/3910").length).toBeGreaterThan(0);
    expect(screen.getByText("1/11")).toBeInTheDocument();

    const pyramidButtons = Array.from(
      container.querySelectorAll("section:last-of-type button"),
    );
    expect(pyramidButtons.length).toBeGreaterThan(1);
    fireEvent.click(pyramidButtons[1]);
    expect(screen.getAllByText("Division 2").length).toBeGreaterThan(0);
    expect(
      screen.getByText("20 teams · 38 rounds · 0/380 matches"),
    ).toBeInTheDocument();
  });

  it("changes division, round, seed, and resets deterministically", () => {
    render(<DivisionsView />);
    fireEvent.click(screen.getByRole("button", { name: /^D11/ }));
    expect(
      screen.getByText("11 teams · 22 rounds · 0/110 matches"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Bye:/)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Select round"), {
      target: { value: "2" },
    });
    expect(screen.getByText("Round 2 of 22")).toBeInTheDocument();

    const seedInput = screen.getByLabelText("Tournament random seed");
    fireEvent.change(seedInput, { target: { value: "division-test-seed" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply seed & reset" }));
    expect(screen.getAllByText("0/3910").length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole("button", { name: "Randomise" }));
    expect(
      (screen.getByLabelText("Tournament random seed") as HTMLInputElement)
        .value,
    ).not.toBe("division-test-seed");
  });
});
