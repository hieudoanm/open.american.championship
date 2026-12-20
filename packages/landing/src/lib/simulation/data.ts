import americanTeamsJson from "@/data/american_teams.json";
import type { AmericanTeam } from "./types";

export const AMERICAN_TEAMS = americanTeamsJson as AmericanTeam[];
export const AMERICAN_TEAM_COUNT = AMERICAN_TEAMS.length;
