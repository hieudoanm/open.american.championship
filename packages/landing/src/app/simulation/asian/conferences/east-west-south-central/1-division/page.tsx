import type { Metadata } from "next";
import ConferenceApp from "@/components/asian-simulation/ConferenceApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Four-Conference Simulator",
  description:
    "Simulate the 47-team AFC East, West, Southeast, and Central South conference championship with playoffs and a cross-conference knockout.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East · West · Southeast · Central South · 1 division"
        description="47 AFC teams in four conferences — positions 1–6 advance, 7–10 contest playoffs, then conference brackets and a cross-conference final. Bangladesh (*) is fielded in the East Conference although it belongs to the South subregion."
        backHref="/simulation/asian/conferences/east-west-south-central"
        backLabel="Four-conference formats"
      />
      <ConferenceApp layout="EAST_WEST_SOUTH_CENTRAL" />
    </>
  );
}
