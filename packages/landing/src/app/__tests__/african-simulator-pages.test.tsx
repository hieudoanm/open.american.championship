import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { button, renderSimulator } from "@/test/render";
import CupPage from "../simulation/african/cup/page";
import LeaguePage from "../simulation/african/league/page";

beforeAll(async () => {
  await initializeTestWasm();
});

const clickTab = async (name: string) => {
  fireEvent.click(button(name));
  await waitFor(() => expect(button(name).className).toContain("tab-active"));
};

describe("CAF simulator pages", () => {
  it("renders and exercises the championship cup", async () => {
    await renderSimulator(<CupPage />);
    expect(screen.getByText("CAF Championship Cup")).toBeTruthy();
    expect(screen.getAllByText("Qualifying round").length).toBeGreaterThan(0);
    expect(screen.getByText("0/53")).toBeTruthy();

    fireEvent.click(button(/^Simulate Qualifying round$/));
    await waitFor(() => expect(screen.getByText("22/53")).toBeTruthy());
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(screen.getByText("53/53")).toBeTruthy());
    expect(screen.getByText("Complete")).toBeTruthy();

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
    await waitFor(() => expect(screen.getByText("0/53")).toBeTruthy());
  });

  it("renders and exercises the three-division league", async () => {
    await renderSimulator(<LeaguePage />);
    expect(screen.getByText("CAF Three-Division League")).toBeTruthy();
    expect(screen.getByText("0/918")).toBeTruthy();

    await clickTab("Fixtures");
    fireEvent.click(screen.getAllByRole("button", { name: "R1" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    await clickTab("Teams");
    expect(screen.getAllByText("FIFA").length).toBeGreaterThan(0);
    await clickTab("Standings");

    fireEvent.click(button("Simulate round 1"));
    await waitFor(() => expect(screen.getByText("9/918")).toBeTruthy());
    fireEvent.click(button("Simulate division"));
    await waitFor(() => expect(screen.getByText("306/918")).toBeTruthy(), {
      timeout: 10_000,
    });
    fireEvent.click(button("Simulate season"));
    await waitFor(() => expect(screen.getByText("918/918")).toBeTruthy(), {
      timeout: 10_000,
    });
    expect(screen.getByText("3/3")).toBeTruthy();
    fireEvent.click(button("Division B"));
    expect(screen.getAllByText(/^Promoted:/).length).toBeGreaterThan(0);

    fireEvent.click(button(/^Advance to season 2$/));
    await waitFor(() => expect(screen.getByText("0/918")).toBeTruthy());

    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
    await waitFor(() => expect(screen.getByText("0/918")).toBeTruthy());
  });
});
