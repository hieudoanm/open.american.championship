"use client";

import {
  createDoubleEliminationCup,
  type CupRound,
  type CupTournament,
} from "@/lib/asian-simulation";
import CupShell, { CupMatchCard, CupRoundColumn } from "./CupShell";

const STORAGE_KEY = "football-asian-double-elimination-cup-v1";
const DEFAULT_SEED = "football-asean-double-cup-2026";

const WINNERS_ROUNDS: readonly CupRound[] = [
  "QUARTER_FINALS",
  "SEMI_FINALS",
  "WINNERS_FINAL",
];

const LOSERS_ROUNDS: readonly CupRound[] = [
  "LOSERS_ROUND_1",
  "LOSERS_ROUND_2",
  "LOSERS_ROUND_3",
  "LOSERS_FINAL",
];

const CHAMPIONSHIP_ROUNDS: readonly CupRound[] = [
  "GRAND_FINAL",
  "BRACKET_RESET",
];

const createDoubleElimination = (seed: string): CupTournament =>
  createDoubleEliminationCup(seed);

function BracketSection({
  title,
  description,
  cup,
  rounds,
  gridClass,
  onSimulate,
}: {
  title: string;
  description: string;
  cup: CupTournament;
  rounds: readonly CupRound[];
  gridClass: string;
  onSimulate: (matchId: string) => void;
}) {
  return (
    <section>
      <div className="mb-3">
        <h2 className="text-xl font-black">{title}</h2>
        <p className="text-sm">{description}</p>
      </div>
      <div className={`grid gap-4 ${gridClass}`}>
        {rounds.map((round) => (
          <CupRoundColumn
            key={round}
            cup={cup}
            round={round}
            onSimulate={onSimulate}
          />
        ))}
      </div>
    </section>
  );
}

const renderDoubleBracket = (
  cup: CupTournament,
  onSimulate: (matchId: string) => void,
) => (
  <div className="grid gap-8">
    <section>
      <div className="mb-3">
        <h2 className="text-xl font-black">Preliminary round</h2>
        <p className="text-sm">
          Seeds 6–11 play three ties for the last three quarter-final places.
          Preliminary losers are eliminated immediately — no second chance.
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
    <BracketSection
      title="Winners bracket"
      description="The preliminary winners join the five bye teams. Winners-bracket losers drop down into the losers bracket instead of being eliminated."
      cup={cup}
      rounds={WINNERS_ROUNDS}
      gridClass="lg:grid-cols-3"
      onSimulate={onSimulate}
    />
    <BracketSection
      title="Losers bracket"
      description="Every team here already has one loss; a second loss eliminates it from the cup."
      cup={cup}
      rounds={LOSERS_ROUNDS}
      gridClass="sm:grid-cols-2 xl:grid-cols-4"
      onSimulate={onSimulate}
    />
    <BracketSection
      title="Championship"
      description="The winners-bracket champion must lose twice. A bracket reset is played only when the losers-bracket champion wins the grand final."
      cup={cup}
      rounds={CHAMPIONSHIP_ROUNDS}
      gridClass="sm:grid-cols-2"
      onSimulate={onSimulate}
    />
  </div>
);

export default function DoubleEliminationCupApp() {
  return (
    <CupShell
      storageKey={STORAGE_KEY}
      defaultSeed={DEFAULT_SEED}
      filePrefix="football-asean-double-elimination-cup"
      createTournament={createDoubleElimination}
      renderBracket={renderDoubleBracket}
      formatNote="This is a true double-elimination cup: the preliminary round is single-elimination — losers are out immediately; from the quarter-finals onward, losers drop into the losers bracket and elimination requires two losses."
    />
  );
}
