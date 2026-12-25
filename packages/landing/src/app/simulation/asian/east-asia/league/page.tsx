import type { Metadata } from "next";
import EastAsiaLeagueApp from "@/components/asian-simulation/EastAsiaLeagueApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East Asia All-League Simulator",
  description:
    "Simulate the complete 20-team East Asia + ASEAN single round robin — 19 rounds, 190 matches.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East Asia all league"
        description="The complete 20-team East Asia + ASEAN single round robin — 19 rounds, 190 matches, no byes."
        backHref="/simulation/asian/east-asia"
        backLabel="East Asia"
      />
      <EastAsiaLeagueApp />
    </>
  );
}
