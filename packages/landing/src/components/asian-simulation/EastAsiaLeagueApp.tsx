"use client";

import {
  createEastAsiaLeague,
  type LeagueTournament,
} from "@/lib/asian-simulation";
import LeagueApp from "./LeagueApp";

export default function EastAsiaLeagueApp() {
  return (
    <LeagueApp
      createTournament={(seed): LeagueTournament => createEastAsiaLeague(seed)}
      storageKey="football-east-asia-league-v1"
      defaultSeed="football-east-asia-league-2026"
      seedPrefix="football-east-asia"
      filePrefix="football-east-asia-league"
    />
  );
}
