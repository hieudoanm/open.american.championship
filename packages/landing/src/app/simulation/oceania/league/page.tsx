import type { Metadata } from "next";
import OceaniaLeagueApp from "@/components/simulation/OceaniaLeagueApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "OFC Single-Division League",
  description:
    "Simulate the 13-team OFC league in one round-robin division over 13 rounds and 78 matches.",
};

export default function OceaniaLeagueSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="OFC Single-Division League"
        description="13 associations. One division. Single round robin. One deterministic champion."
        backHref="/simulation/oceania"
        backLabel="OFC championship"
      />
      <OceaniaLeagueApp />
    </>
  );
}
