"use client";

import {
  createEastAsiaTieredLeague,
  type TieredLeagueTournament,
} from "@/lib/asian-simulation";
import TierLeagueApp from "./TierLeagueApp";

export default function EastAsiaTierApp() {
  return (
    <TierLeagueApp
      createTournament={(seed): TieredLeagueTournament =>
        createEastAsiaTieredLeague(seed)
      }
      storageKey="football-east-asia-tiered-league-v1"
      defaultSeed="football-east-asia-tiered-league-2026"
      seedPrefix="football-east-asia"
      filePrefix="football-east-asia-tiered-league"
    />
  );
}
