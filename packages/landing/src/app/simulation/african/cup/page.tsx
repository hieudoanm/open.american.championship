import type { Metadata } from "next";
import AfricanCupApp from "@/components/simulation/AfricanCupApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "CAF Championship Cup",
  description:
    "Simulate the 54-team CAF championship cup with 22 qualifying ties and a 32-team knockout bracket.",
};

export default function AfricanCupSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="CAF Championship Cup"
        description="Seeds 1–10 advance directly to the round of 32. Seeds 11–54 contest 22 highest-versus-lowest qualifying ties, with every round decided in one neutral match."
        backHref="/simulation/african"
        backLabel="CAF championship"
      />
      <AfricanCupApp />
    </>
  );
}
