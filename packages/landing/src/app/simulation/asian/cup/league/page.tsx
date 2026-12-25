import type { Metadata } from "next";
import LeaguePhaseCupApp from "@/components/asian-simulation/LeaguePhaseCupApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "League-Phase Cup Simulator",
  description:
    "Simulate the ASEAN league-phase cup: two odd/even-seeded groups of six feed one combined table — top two auto-advance, ranks 3–6 play playoffs, then one-off semis and a neutral final.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="League phase"
        description="12 teams (11 ASEAN + invited Australia) in two odd/even-seeded groups of six; one combined table sends positions 1–2 to the semis and 3–6 to playoffs."
        backHref="/simulation/asian/cup"
        backLabel="Cup formats"
      />
      <LeaguePhaseCupApp />
    </>
  );
}
