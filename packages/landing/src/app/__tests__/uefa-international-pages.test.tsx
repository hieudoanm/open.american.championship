import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { button, renderSimulator } from "@/test/render";
import CupPage from "../simulation/europe/international/cup/page";
import LeaguePage from "../simulation/europe/international/league/page";

beforeAll(async () => {
  await initializeTestWasm();
});

const clickTab = async (name: string) => {
  fireEvent.click(button(name));
  await waitFor(() => expect(button(name).className).toContain("tab-active"));
};

describe("UEFA international simulator pages", () => {
  it("renders and exercises the championship cup", async () => {
    await renderSimulator(<CupPage />);
    expect(screen.getByText("UEFA Championship Cup")).toBeTruthy();
    expect(screen.getAllByText("Qualifying round").length).toBeGreaterThan(0);
    expect(screen.getByText("0/54")).toBeTruthy();

    fireEvent.click(button(/^Simulate Qualifying round$/));
    await waitFor(() => expect(screen.getByText("23/54")).toBeTruthy());
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(screen.getByText("54/54")).toBeTruthy());
    expect(screen.getByText("Complete")).toBeTruthy();

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
    await waitFor(() => expect(screen.getByText("0/54")).toBeTruthy());
  });

  it("renders and exercises the three-division league", async () => {
    await renderSimulator(<LeaguePage />);
    expect(screen.getByText("UEFA Three-Division League")).toBeTruthy();
    expect(screen.getByText("0/970")).toBeTruthy();

    await clickTab("Fixtures");
    fireEvent.click(screen.getAllByRole("button", { name: "R1" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    await clickTab("Teams");
    expect(screen.getAllByText("FIFA").length).toBeGreaterThan(0);
    await clickTab("Standings");

    fireEvent.click(button("Simulate round 1"));
    await waitFor(() => expect(screen.getByText("10/970")).toBeTruthy());
    fireEvent.click(button("Simulate division"));
    await waitFor(() => expect(screen.getByText("380/970")).toBeTruthy(), {
      timeout: 10_000,
    });
    fireEvent.click(button("Simulate season"));
    await waitFor(() => expect(screen.getByText("970/970")).toBeTruthy(), {
      timeout: 10_000,
    });
    expect(screen.getByText("3/3")).toBeTruthy();
    fireEvent.click(button("Division B"));
    expect(screen.getAllByText(/^Promoted:/).length).toBeGreaterThan(0);

    fireEvent.click(button(/^Advance to season 2$/));
    await waitFor(() => expect(screen.getByText("0/970")).toBeTruthy());

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
    await waitFor(() => expect(screen.getByText("0/970")).toBeTruthy());
  });
});
