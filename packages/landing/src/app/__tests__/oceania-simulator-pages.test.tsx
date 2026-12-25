import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { button, renderSimulator } from "@/test/render";
import CupPage from "../simulation/oceania/cup/page";
import LeaguePage from "../simulation/oceania/league/page";

beforeAll(async () => {
  await initializeTestWasm();
});

const clickTab = async (name: string) => {
  fireEvent.click(button(name));
  await waitFor(() => expect(button(name).className).toContain("tab-active"));
};

describe("OFC simulator pages", () => {
  it("renders and exercises the championship cup", async () => {
    await renderSimulator(<CupPage />);
    expect(screen.getByText("OFC Championship Cup")).toBeTruthy();
    expect(screen.getAllByText("Qualifying round").length).toBeGreaterThan(0);
    expect(screen.getByText("0/12")).toBeTruthy();

    fireEvent.click(button(/^Simulate Qualifying round$/));
    await waitFor(() => expect(screen.getByText("5/12")).toBeTruthy());
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(screen.getByText("12/12")).toBeTruthy());
    expect(screen.getByText("Complete")).toBeTruthy();

    fireEvent.click(button("Teams"));
    expect(screen.getAllByText("Quarter-finals").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tuvalu").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Kiribati").length).toBeGreaterThan(0);

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
    await waitFor(() => expect(screen.getByText("0/12")).toBeTruthy());
  });

  it("renders and exercises the single-division league", async () => {
    await renderSimulator(<LeaguePage />);
    expect(screen.getByText("OFC Single-Division League")).toBeTruthy();
    expect(screen.getByText("0/78")).toBeTruthy();

    await clickTab("Fixtures");
    fireEvent.click(screen.getAllByRole("button", { name: "R1" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    await clickTab("Teams");
    expect(screen.getAllByText("Tuvalu").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Kiribati").length).toBeGreaterThan(0);
    await clickTab("Standings");

    fireEvent.click(button("Simulate round 1"));
    await waitFor(() => expect(screen.getByText("6/78")).toBeTruthy());
    fireEvent.click(button("Simulate league"));
    await waitFor(() => expect(screen.getByText("78/78")).toBeTruthy(), {
      timeout: 10_000,
    });
    expect(screen.getAllByText("New Zealand").length).toBeGreaterThan(0);

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
    await waitFor(() => expect(screen.getByText("0/78")).toBeTruthy());
  });
});
