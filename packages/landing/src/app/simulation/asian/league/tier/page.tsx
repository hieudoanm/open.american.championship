import type { Metadata } from "next";
import TierLeagueApp from "@/components/asian-simulation/TierLeagueApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Tiered League Simulator",
  description:
    "Simulate the ASEAN league split into the Elite tier (top six) and the Challenger tier (bottom five), each playing a double round robin.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="Tier league"
        description="Elite (ranks 1–6) and Challenger (ranks 7–11) each play a double round robin in lockstep rounds — 50 matches."
        backHref="/simulation/asian/league"
        backLabel="League formats"
      />
      <TierLeagueApp />
    </>
  );
}
