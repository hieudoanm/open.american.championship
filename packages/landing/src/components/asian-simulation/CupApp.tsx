"use client";

import {
  SINGLE_CUP_ROUND_SEQUENCE,
  createCup,
  type CupTournament,
} from "@/lib/asian-simulation";
import CupShell, { CupMatchCard, CupRoundColumn } from "./CupShell";

const STORAGE_KEY = "football-asian-cup-v1";
const DEFAULT_SEED = "football-asean-cup-2026";

const createSingleElimination = (seed: string): CupTournament =>
  createCup(seed);

const renderSingleBracket = (
  cup: CupTournament,
  onSimulate: (matchId: string) => void,
) => (
  <div className="grid gap-8">
    <section>
      <div className="mb-3">
        <h2 className="text-xl font-black">Preliminary round</h2>
        <p className="text-sm">
          Seeds 6–11 play three ties for the last three quarter-final places.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {cup.rounds.PRELIMINARY.map((matchId) => (
          <CupMatchCard
            key={matchId}
            cup={cup}
            match={cup.matches[matchId]}
            onSimulate={onSimulate}
          />
        ))}
      </div>
    </section>
    <section>
      <div className="mb-3">
        <h2 className="text-xl font-black">Knockout bracket</h2>
        <p className="text-sm">
          The three preliminary winners join the five teams with byes.
        </p>
      </div>
      <div className="overflow-x-auto">
        <div className="grid min-w-[900px] grid-cols-3 gap-4">
          {SINGLE_CUP_ROUND_SEQUENCE.filter(
            (round) => round !== "PRELIMINARY",
          ).map((round) => (
            <CupRoundColumn
              key={round}
              cup={cup}
              round={round}
              onSimulate={onSimulate}
            />
          ))}
        </div>
      </div>
    </section>
  </div>
);

export default function CupApp() {
  return (
    <CupShell
      storageKey={STORAGE_KEY}
      defaultSeed={DEFAULT_SEED}
      filePrefix="football-asean-cup"
      createTournament={createSingleElimination}
      renderBracket={renderSingleBracket}
      formatNote="This is the single-elimination cup: one loss ends a team's tournament."
    />
  );
}
