import aseanTeamsJson from "@/data/asean_teams.json";
import asianTeamsJson from "@/data/asian_teams.json";
import conferenceTeamsJson from "@/data/conference_teams.json";
import eastAsiaTeamsJson from "@/data/east_asia_teams.json";
import rankingMetadataJson from "@/data/ranking_metadata.json";
import type { AseanTeam } from "./types";

export const RANKING_SOURCE = rankingMetadataJson.source;
export const RANKING_SNAPSHOT_DATE = rankingMetadataJson.snapshotDate;

export const ASEAN_TEAMS = aseanTeamsJson as AseanTeam[];
export const ASIAN_TEAMS = asianTeamsJson as AseanTeam[];
export const EAST_ASIA_TEAMS = eastAsiaTeamsJson as AseanTeam[];
export const CONFERENCE_TEAMS = conferenceTeamsJson as AseanTeam[];

export const ASEAN_TEAM_COUNT = ASEAN_TEAMS.length;
export const ASIAN_TEAM_COUNT = ASIAN_TEAMS.length;
export const EAST_ASIA_TEAM_COUNT = EAST_ASIA_TEAMS.length;
export const CONFERENCE_TEAM_COUNT = CONFERENCE_TEAMS.length;
