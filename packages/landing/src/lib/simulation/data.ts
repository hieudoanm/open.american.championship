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

export const UEFA_TEAMS: AmericanTeam[] = (fifaTeamsJson as FifaTeamSnapshot[])
  .filter((team) => team.confederation === "UEFA")
  .map((team) => ({
    ...team,
    confederation: "UEFA",
    rankingType: "FIFA",
  }));
export const UEFA_TEAM_COUNT = UEFA_TEAMS.length;

const oceaniaEstimatedTeam = (
  id: string,
  name: string,
  countryCode: string,
  fifaRank: number,
  totalPoints: number,
): AmericanTeam => ({
  id,
  fifaTeamId: countryCode.toLowerCase(),
  name,
  countryCode,
  confederation: "OFC",
  fifaRank,
  previousRank: fifaRank,
  totalPoints,
  ratedMatches: 0,
  flagUrl: `https://api.fifa.com/api/v3/picture/flags-sq-2/${countryCode}`,
  rankingType: "ESTIMATED",
});

export const OCEANIA_TEAMS: AmericanTeam[] = [
  ...(fifaTeamsJson as FifaTeamSnapshot[])
    .filter((team) => team.confederation === "OFC")
    .map((team) => ({
      ...team,
      confederation: "OFC" as const,
      rankingType: "FIFA" as const,
    })),
  oceaniaEstimatedTeam("ofc-tuv", "Tuvalu", "TUV", 212, 800),
  oceaniaEstimatedTeam("ofc-kir", "Kiribati", "KIR", 213, 780),
].sort((a, b) => a.fifaRank - b.fifaRank);
export const OCEANIA_TEAM_COUNT = OCEANIA_TEAMS.length;
