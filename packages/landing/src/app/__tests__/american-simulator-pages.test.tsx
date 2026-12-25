import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { button, buttonOrNull, renderSimulator } from "@/test/render";
import CupPage from "../simulation/american/cup/page";
import DivisionThreePage from "../simulation/american/league/division-3/page";
import DivisionFourPage from "../simulation/american/league/division-4/page";

beforeAll(async () => {
  await initializeTestWasm();
});

const clickTab = async (name: string) => {
  fireEvent.click(button(name));
  await waitFor(() => expect(button(name).className).toContain("tab-active"));
};

describe("American simulator pages", () => {
  it("renders and exercises the championship cup", async () => {
    await renderSimulator(<CupPage />);
    expect(screen.getByText("Football Championship Cup")).toBeTruthy();
    expect(screen.getAllByText("Qualifying round").length).toBeGreaterThan(0);

    fireEvent.click(button(/^Simulate Qualifying round$/));
    await waitFor(() => expect(screen.getByText("19/50")).toBeTruthy());
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(screen.getByText("50/50")).toBeTruthy());
    expect(screen.getByText("Complete")).toBeTruthy();

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
    await waitFor(() => expect(screen.getByText("0/50")).toBeTruthy());
  });

  it("renders and exercises the four-division league", async () => {
    await renderSimulator(<DivisionFourPage />);
    expect(
      screen.getByText("Football Championship League — 4 Divisions"),
    ).toBeTruthy();

    await clickTab("Fixtures");
    const roundTwo = screen.queryAllByRole("button", { name: "R2" })[0];
    if (roundTwo) fireEvent.click(roundTwo);
    fireEvent.click(screen.getAllByRole("button", { name: "R1" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    await clickTab("Teams");
    expect(screen.getAllByText("FIFA").length).toBeGreaterThan(0);
    await clickTab("Standings");

    fireEvent.click(button("Simulate round 1"));
    await waitFor(() => expect(screen.getByText("24/300")).toBeTruthy());
    fireEvent.click(button("Simulate all"));
    await waitFor(() => expect(screen.getByText("300/300")).toBeTruthy(), {
      timeout: 10_000,
    });
    expect(screen.getByText("26/26")).toBeTruthy();

    await clickTab("Playoffs & knockout");
    expect(screen.getByText("Division A championship knockout")).toBeTruthy();
    fireEvent.click(button("Division B"));
    expect(screen.getAllByText(/promotion playoff/i).length).toBeGreaterThan(0);
    fireEvent.click(button("Division D"));
    await clickTab("Divisions");
    fireEvent.click(button("Division C"));

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
    await waitFor(() => expect(screen.getByText("0/300")).toBeTruthy());
  });

  it("renders and exercises the three-division league", async () => {
    await renderSimulator(<DivisionThreePage />);
    expect(
      screen.getByText("Football Championship League — 3 Divisions"),
    ).toBeTruthy();

    await clickTab("Fixtures");
    const roundTwo = screen.queryAllByRole("button", { name: "R2" })[0];
    if (roundTwo) fireEvent.click(roundTwo);
    fireEvent.click(screen.getAllByRole("button", { name: "R1" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    await clickTab("Teams");
    expect(screen.getAllByText("FIFA").length).toBeGreaterThan(0);
    await clickTab("Standings");

    fireEvent.click(button("Simulate round 1"));
    await waitFor(() => expect(screen.getByText("25/411")).toBeTruthy());
    fireEvent.click(button("Simulate leagues"));
    await waitFor(() => expect(screen.getByText("411/411")).toBeTruthy(), {
      timeout: 10_000,
    });
    fireEvent.click(button("Simulate knockout"));
    await waitFor(() => expect(screen.getByText("24/24")).toBeTruthy(), {
      timeout: 10_000,
    });
    expect(buttonOrNull("Simulate all")).toBeNull();

    await clickTab("Playoffs & knockout");
    expect(screen.getByText("Division A championship knockout")).toBeTruthy();
    fireEvent.click(button("Division B"));
    expect(screen.getAllByText(/relegation playoff/i).length).toBeGreaterThan(
      0,
    );
    fireEvent.click(button("Division C"));
    await clickTab("Divisions");
    fireEvent.click(button("Division B"));

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
    await waitFor(() => expect(screen.getByText("0/411")).toBeTruthy());
  });
});
