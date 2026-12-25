import type { Metadata } from "next";
import DoubleEliminationCupApp from "@/components/asian-simulation/DoubleEliminationCupApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Double-Elimination Cup Simulator",
  description:
    "Simulate the true 11-team ASEAN double-elimination championship cup with winners and losers brackets.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="Double elimination"
        description="Same seeding, but a winners-and-losers bracket from the quarter-finals gives every team a second chance — the grand final can require a reset."
        backHref="/simulation/asian/cup"
        backLabel="Cup formats"
      />
      <DoubleEliminationCupApp />
    </>
  );
}
