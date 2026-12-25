import type { Metadata } from "next";
import OceaniaCupApp from "@/components/simulation/OceaniaCupApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "OFC Championship Cup",
  description:
    "Simulate the 13-team OFC championship cup with five qualifying ties and an eight-team quarter-final bracket.",
};

export default function OceaniaCupSimulationPage() {
  return (
    <>
      <SimulationHeader
        title="OFC Championship Cup"
        description="13 associations. Five qualifying ties. Eight-team quarter-final bracket. One deterministic champion."
        backHref="/simulation/oceania"
        backLabel="OFC championship"
      />
      <OceaniaCupApp />
    </>
  );
}
