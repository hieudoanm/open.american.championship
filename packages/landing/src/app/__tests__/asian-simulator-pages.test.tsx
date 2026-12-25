import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";
import { initializeTestWasm } from "@/test/wasm";
import { button, buttonOrNull, renderSimulator } from "@/test/render";
import LeagueAllPage from "../simulation/asian/league/all/page";
import LeagueTierPage from "../simulation/asian/league/tier/page";
import LeagueTop8Page from "../simulation/asian/league/top8/page";
import CupSinglePage from "../simulation/asian/cup/single/page";
import CupDoublePage from "../simulation/asian/cup/double/page";
import CupLeaguePage from "../simulation/asian/cup/league/page";
import EastAsiaLeaguePage from "../simulation/asian/east-asia/league/page";
import EastAsiaTierPage from "../simulation/asian/east-asia/tier/page";
import EastAsiaCupPage from "../simulation/asian/east-asia/cup/page";
import EastWestOnePage from "../simulation/asian/conferences/east-west/1-division/page";
import EastWestTwoPage from "../simulation/asian/conferences/east-west/2-division/page";
import EastWestThreePage from "../simulation/asian/conferences/east-west/3-division/page";
import EastWestFourPage from "../simulation/asian/conferences/east-west/4-division/page";
import SouthCentralOnePage from "../simulation/asian/conferences/east-west-south-central/1-division/page";
import SouthCentralTwoPage from "../simulation/asian/conferences/east-west-south-central/2-division/page";
import SouthCentralCupPage from "../simulation/asian/conferences/east-west-south-central/cup/page";

beforeAll(async () => {
  await initializeTestWasm();
});

const clickTab = async (name: string) => {
  fireEvent.click(button(name));
  await waitFor(() => expect(button(name).className).toContain("tab-active"));
};

const clickRoundTwoIfPresent = () => {
  const round = screen.queryAllByRole("button", { name: "R2" })[0];
  if (round) fireEvent.click(round);
};

describe("league simulator pages", () => {
  it("renders and exercises the all-league page", async () => {
    await renderSimulator(<LeagueAllPage />);
    expect(screen.getByText("All league")).toBeTruthy();

    await clickTab("Fixtures");
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    clickRoundTwoIfPresent();
    await clickTab("Teams");
    expect(screen.getAllByText("FIFA").length).toBeGreaterThan(0);
    await clickTab("Standings");

    fireEvent.click(button("Simulate round 1"));
    fireEvent.click(button("Simulate league"));
    await waitFor(() => expect(buttonOrNull("Simulate league")).toBeNull());
    expect(screen.getAllByText(/Matches/).length).toBeGreaterThan(0);
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    await waitFor(() => expect(button("Simulate league")).toBeTruthy());
    fireEvent.click(button("New league"));
  });

  it("renders and exercises the tiered-league page", async () => {
    await renderSimulator(<LeagueTierPage />);
    expect(screen.getByText("Tier league")).toBeTruthy();
    await clickTab("Fixtures");
    clickRoundTwoIfPresent();
    fireEvent.click(screen.getAllByRole("button", { name: "Simulate" })[0]);
    await clickTab("Teams");
    await clickTab("Standings");
    fireEvent.click(button("Simulate round 1"));
    fireEvent.click(button("Simulate league"));
    await waitFor(() => expect(buttonOrNull("Simulate league")).toBeNull());
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New league"));
  });

  it("renders and exercises the East Asia league variants", async () => {
    const first = await renderSimulator(<EastAsiaLeaguePage />);
    expect(screen.getByText("East Asia all league")).toBeTruthy();
    fireEvent.click(button("Simulate league"));
    await waitFor(() => expect(buttonOrNull("Simulate league")).toBeNull());
    first.unmount();

    await renderSimulator(<EastAsiaTierPage />);
    expect(screen.getByText("East Asia tier")).toBeTruthy();
    await clickTab("Fixtures");
    await clickTab("Teams");
    await clickTab("Standings");
    fireEvent.click(button("Simulate league"));
    await waitFor(() => expect(buttonOrNull("Simulate league")).toBeNull());
  });

  it("renders and exercises the top-eight page", async () => {
    await renderSimulator(<LeagueTop8Page />);
    expect(screen.getByText("Top 8")).toBeTruthy();
    fireEvent.click(button("Simulate qualifying"));
    await waitFor(() => expect(button("Simulate final")).toBeTruthy());
    fireEvent.click(button("Simulate final"));
    await waitFor(() => expect(buttonOrNull("Simulate final")).toBeNull());
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New tournament"));
  });
});

describe("ASEAN cup simulator pages", () => {
  it("renders and exercises the single-elimination cup", async () => {
    await renderSimulator(<CupSinglePage />);
    expect(screen.getByText("Single elimination")).toBeTruthy();
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(buttonOrNull("Simulate cup")).toBeNull());
    expect(screen.getByText("Knockout bracket")).toBeTruthy();
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
  });

  it("renders and exercises the double-elimination cup", async () => {
    await renderSimulator(<CupDoublePage />);
    expect(screen.getByText("Double elimination")).toBeTruthy();
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(buttonOrNull("Simulate cup")).toBeNull());
    expect(screen.getByText("Winners bracket")).toBeTruthy();
    expect(screen.getByText("Losers bracket")).toBeTruthy();
    expect(screen.getByText("Championship")).toBeTruthy();
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
  });

  it("renders and exercises the league-phase cup", async () => {
    await renderSimulator(<CupLeaguePage />);
    expect(screen.getByText("League phase")).toBeTruthy();
    expect(screen.getByText("Knockout")).toBeTruthy();
    fireEvent.click(button(/^Show full table$/));
    fireEvent.click(button(/^Hide full table/));
    fireEvent.click(button("Simulate league phase"));
    await waitFor(() => expect(button("Simulate knockout")).toBeTruthy());
    fireEvent.click(button("Simulate knockout"));
    await waitFor(() => expect(buttonOrNull("Simulate knockout")).toBeNull());
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
  });
});

describe("East Asia cup simulator page", () => {
  it("renders and exercises the 20-team cup", async () => {
    await renderSimulator(<EastAsiaCupPage />);
    expect(screen.getByText("East Asia cup")).toBeTruthy();
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(buttonOrNull("Simulate cup")).toBeNull());
    expect(screen.getByText("Qualifying round")).toBeTruthy();
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
  });
});

describe("conference simulator pages", () => {
  it.each([
    [
      "east-west one division",
      <EastWestOnePage key="ew1" />,
      "East–West conferences",
    ],
    [
      "south central one division",
      <SouthCentralOnePage key="sc1" />,
      "East · West · Southeast · Central South · 1 division",
    ],
  ])(
    "renders and exercises the %s championship",
    async (_label, page, title) => {
      await renderSimulator(page);
      expect(screen.getByText(title)).toBeTruthy();
      fireEvent.click(button("Simulate league phase"));
      await waitFor(() => expect(button("Simulate knockout")).toBeTruthy(), {
        timeout: 10_000,
      });
      fireEvent.click(button("Simulate knockout"));
      await waitFor(() => expect(buttonOrNull("Simulate knockout")).toBeNull());
      fireEvent.click(button("Export"));
      fireEvent.click(button("Random"));
      fireEvent.click(button("New championship"));
    },
  );

  it.each([
    [
      "east-west two divisions",
      <EastWestTwoPage key="ew2" />,
      "AFC East–West Conferences · 2 divisions",
    ],
    [
      "east-west three divisions",
      <EastWestThreePage key="ew3" />,
      "East–West Divisions",
    ],
    [
      "east-west four divisions",
      <EastWestFourPage key="ew4" />,
      "East–West · 4 divisions",
    ],
    [
      "south central two divisions",
      <SouthCentralTwoPage key="sc2" />,
      "East · West · Southeast · Central South · 2 divisions",
    ],
  ])(
    "renders and exercises the %s championship",
    async (_label, page, title) => {
      await renderSimulator(page);
      expect(screen.getByText(title)).toBeTruthy();
      fireEvent.click(button("Simulate league phase"));
      await waitFor(() => expect(button("Simulate knockout")).toBeTruthy(), {
        timeout: 10_000,
      });
      fireEvent.click(button("Simulate knockout"));
      await waitFor(() => expect(buttonOrNull("Simulate knockout")).toBeNull());
      fireEvent.click(button("Random"));
      fireEvent.click(button("New championship"));
    },
  );

  it("renders and exercises the four-conference cup", async () => {
    await renderSimulator(<SouthCentralCupPage />);
    expect(screen.getByText("AFC Four-Conference Cup")).toBeTruthy();
    fireEvent.click(button("Simulate cup"));
    await waitFor(() => expect(buttonOrNull("Simulate cup")).toBeNull());
    expect(screen.getByText("Qualifying round")).toBeTruthy();
    fireEvent.click(button("Export"));
    fireEvent.click(button("Random"));
    fireEvent.click(button("New cup"));
  });
});
