import type { Metadata } from "next";
import EastAsiaTierApp from "@/components/asian-simulation/EastAsiaTierApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East Asia Tiered League Simulator",
  description:
    "Simulate the 20-team East Asia + ASEAN league split into Elite (top ten) and Challengers (bottom ten) single round robins.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East Asia tier"
        description="Elite (top ten seeds) and Challengers (bottom ten) each play a single round robin in parallel — 45 matches per tier."
        backHref="/simulation/asian/east-asia"
        backLabel="East Asia"
      />
      <EastAsiaTierApp />
    </>
  );
}
