import type { Metadata } from "next";
import DivisionalLeagueApp from "@/components/simulation/DivisionalLeagueApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Four-Division League",
  description:
    "Simulate the 51-team football championship league across divisions A, B, C and D.",
};

export default function LeagueSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="Football Championship League — 4 Divisions"
        description="Four seeded divisions — 13, 13, 13 and 12 teams — with single round robins, promotion and relegation playoffs, divisional knockout rounds, and a four-team Division A championship knockout."
        backHref="/simulation/american/league"
        backLabel="league formats"
      />
      <DivisionalLeagueApp />
    </>
  );
}
