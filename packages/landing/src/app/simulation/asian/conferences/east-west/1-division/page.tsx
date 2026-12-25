import type { Metadata } from "next";
import ConferenceApp from "@/components/asian-simulation/ConferenceApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East–West Conference Simulator",
  description:
    "Simulate the 47-team AFC East–West conference championship with conference round robins, playoffs, brackets, and a final.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East–West conferences"
        description="47 AFC teams in East and West conference round robins — positions 1–12 advance, 13–20 contest playoffs, then conference brackets and a final."
        backHref="/simulation/asian/conferences/east-west"
        backLabel="East–West formats"
      />
      <ConferenceApp layout="EAST_WEST" />
    </>
  );
}
