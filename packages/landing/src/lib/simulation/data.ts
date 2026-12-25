import americanTeamsJson from "@/data/american_teams.json";
import fifaTeamsJson from "@/data/fifa_teams.json";
import type { AmericanTeam } from "./types";

export const AMERICAN_TEAMS = americanTeamsJson as AmericanTeam[];
export const AMERICAN_TEAM_COUNT = AMERICAN_TEAMS.length;

type FifaTeamSnapshot = Omit<AmericanTeam, "confederation" | "rankingType"> & {
  confederation: string;
};

export const AFRICAN_TEAMS: AmericanTeam[] = (
  fifaTeamsJson as FifaTeamSnapshot[]
)
  .filter((team) => team.confederation === "CAF")
  .map((team) => ({
    ...team,
    confederation: "CAF",
    rankingType: "FIFA",
  }));
export const AFRICAN_TEAM_COUNT = AFRICAN_TEAMS.length;
