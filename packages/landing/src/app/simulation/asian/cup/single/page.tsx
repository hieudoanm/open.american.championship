import type { Metadata } from "next";
import CupApp from "@/components/asian-simulation/CupApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Single-Elimination Cup Simulator",
  description:
    "Simulate the 11-team ASEAN single-elimination championship cup with preliminary round and top-five byes.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="Single elimination"
        description="11 teams: top five receive byes, seeds 6–11 contest three preliminary ties, then a one-leg knockout to the final."
        backHref="/simulation/asian/cup"
        backLabel="Cup formats"
      />
      <CupApp />
    </>
  );
}
