import type { Metadata } from "next";
import EastAsiaCupApp from "@/components/asian-simulation/EastAsiaCupApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East Asia Cup Simulator",
  description:
    "Simulate the 20-team East Asia + ASEAN single-elimination cup — seeds 13–20 qualify for four round-of-16 places.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East Asia cup"
        description="Seeds 1–12 enter the round of 16; seeds 13–20 contest four qualifying ties before a decisive knockout to the final."
        backHref="/simulation/asian/east-asia"
        backLabel="East Asia"
      />
      <EastAsiaCupApp />
    </>
  );
}
