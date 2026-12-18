import type { Metadata } from "next";
import AmericanCupApp from "@/components/simulation/AmericanCupApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Championship Cup",
  description:
    "Simulate the 51-team American championship cup with a 38-team qualifying round and a 32-team knockout bracket.",
};

export default function CupSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="American Championship Cup"
        description="Seeds 1–13 advance directly to the round of 32. Seeds 14–51 contest 19 highest-versus-lowest qualifying ties, with every round decided in one neutral match."
        backHref="/simulation"
        backLabel="simulation hub"
      />
      <AmericanCupApp />
    </>
  );
}
