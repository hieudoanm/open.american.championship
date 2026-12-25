import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CupBracket from "../cup/CupBracket";
import CupTeams from "../cup/CupTeams";
import TeamsTab from "../TeamsTab";
import type {
  Club,
  Cup,
  CupMatch,
  Match,
  Standing,
  Tournament,
} from "@/lib/europe-simulation/types";

const club = (index: number): Club => ({
  id: `club-${index}`,
  name: `Club ${index}`,
  country: `C${index}`,
  coefficient: 90 - index,
  attack: 80 - index,
  defence: 79 - index,
});

const leg = (
  home: number | null,
  away: number | null,
  homeGoals: number | null,
  awayGoals: number | null,
  legNumber: 0 | 1 | 2,
  overrides: Partial<CupMatch> = {},
): CupMatch => ({
  home,
  away,
  leg: legNumber,
  home_goals: homeGoals,
  away_goals: awayGoals,
  et_home: null,
  et_away: null,
  pen_home: null,
  pen_away: null,
  decided_by: homeGoals === null ? null : "regulation",
  neutral: legNumber === 0,
  ...overrides,
});

describe("CupBracket", () => {
  it("renders decided, undecided, partial, and TBD ties and selects cards", () => {
    const cup: Cup = {
      seed: 9,
      clubs: Array.from({ length: 5 }, (_, index) => club(index)),
      rounds: [
        {
          number: 1,
          name: "Opening round",
          matches: [
            leg(0, 1, 1, 0, 1),
            leg(1, 0, 1, 0, 2, {
              pen_home: 4,
              pen_away: 5,
              decided_by: "penalties",
            }),
            leg(2, 3, 2, 2, 1),
            leg(3, 2, 1, 1, 2, { decided_by: "extra_time" }),
          ],
        },
        {
          number: 2,
          name: "Final",
          matches: [leg(0, null, null, null, 0)],
        },
      ],
    };
    const onSelect = vi.fn();
    render(
      <CupBracket
        cup={cup}
        selected={{ round: 0, tie: 0 }}
        onSelect={onSelect}
      />,
    );

    expect(screen.getByText(/pens 4–5/)).toBeTruthy();
    expect(screen.getByText("aet")).toBeTruthy();
    expect(screen.getAllByText("TBD").length).toBeGreaterThan(0);
    const card = screen.getAllByText("Club 0")[0].closest("button");
    expect(card).not.toBeNull();
    fireEvent.click(card as HTMLButtonElement);
    expect(onSelect).toHaveBeenCalledWith(0, 0);

    fireEvent.click(screen.getByRole("button", { name: "Final" }));
    expect(screen.getAllByText("TBD").length).toBeGreaterThan(0);
  });
});

describe("CupTeams", () => {
  it("derives match records and champion, finalist, eliminated, and active fates", () => {
    const cup: Cup = {
      seed: 7,
      clubs: Array.from({ length: 5 }, (_, index) => club(index)),
      rounds: [
        {
          number: 1,
          name: "Semi-final round",
          matches: [
            leg(0, 1, 1, 0, 1),
            leg(1, 0, 1, 0, 2, {
              pen_home: 4,
              pen_away: 5,
              decided_by: "penalties",
            }),
            leg(2, 3, 2, 2, 1),
            leg(3, 2, 0, 1, 2),
          ],
        },
        {
          number: 2,
          name: "Final",
          matches: [leg(0, 2, 1, 0, 0)],
        },
      ],
    };

    render(<CupTeams cup={cup} />);

    expect(screen.getByText("Champion")).toBeTruthy();
    expect(screen.getByText("Finalist")).toBeTruthy();
    expect(screen.getAllByText("Semi-final round")).toHaveLength(2);
    expect(screen.getByText("—")).toBeTruthy();

    const championRow = screen.getByText("Club 0").closest("tr");
    expect(championRow?.textContent).toContain("Champion");
    expect(championRow?.textContent).toContain("320121");
  });
});

const swissMatch = (
  home: number,
  away: number,
  homeGoals: number | null,
  awayGoals: number | null,
): Match => ({
  home,
  away,
  home_goals: homeGoals,
  away_goals: awayGoals,
  same_group: true,
  floated: false,
});

const standing = (index: number): Standing => ({
  rank: index + 1,
  club: index,
  name: `Club ${index}`,
  country: `C${index}`,
  coefficient: 90 - index,
  played: 3,
  wins: 1,
  draws: 1,
  losses: 1,
  gf: 4,
  ga: 4,
  gd: 0,
  points: 2,
  buchholz: 3,
  modified_buchholz: 2,
  home_matches: 2,
  away_matches: 1,
});

describe("TeamsTab", () => {
  it("expands home/away results and empty match history", () => {
    const tournament: Tournament = {
      name: "Teams test",
      seed: 1,
      clubs: Array.from({ length: 4 }, (_, index) => club(index)),
      teams: Array.from({ length: 4 }, () => ({
        points: 0,
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        gf: 0,
        ga: 0,
        opponents: [],
        venues: [],
        floats: 0,
      })),
      rounds: [
        {
          number: 1,
          matches: [
            swissMatch(0, 1, 2, 0),
            swissMatch(1, 2, 1, 1),
            swissMatch(2, 1, 0, 3),
            swissMatch(0, 2, null, null),
          ],
        },
      ],
      rounds_total: 15,
      rng_state: 0,
    };
    const standings = Array.from({ length: 4 }, (_, index) => standing(index));

    render(<TeamsTab tournament={tournament} standings={standings} />);

    fireEvent.click(screen.getAllByText("Club 1")[0]);
    expect(screen.getAllByText("W").length).toBeGreaterThan(1);
    expect(screen.getAllByText("D").length).toBeGreaterThan(1);
    expect(screen.getAllByText("L").length).toBeGreaterThan(1);
    expect(screen.getAllByText("H").length).toBeGreaterThan(0);
    expect(screen.getAllByText("A").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByText("Club 3")[0]);
    expect(screen.getByText("No matches played yet.")).toBeTruthy();
  });
});
