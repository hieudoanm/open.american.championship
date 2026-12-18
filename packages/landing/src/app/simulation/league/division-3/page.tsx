import type { Metadata } from "next";
import ThreeDivisionLeagueApp from "@/components/simulation/ThreeDivisionLeagueApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Three-Division League",
  description:
    "Simulate the 51-team American championship league across divisions A, B and C.",
};

export default function ThreeDivisionLeagueSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="American Championship League — 3 Divisions"
        description="Three seeded divisions — 16, 16 and 19 teams — with single round robins, 2+1 promotion playoffs, relegation playoffs, and a Division A championship path where positions 7–10 playoff for two quarter-final places."
        backHref="/simulation/league"
        backLabel="league formats"
      />
      <ThreeDivisionLeagueApp />
    </>
  );
}
