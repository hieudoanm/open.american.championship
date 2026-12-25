import type { Metadata } from "next";
import DivisionalConferenceApp from "@/components/asian-simulation/DivisionalConferenceApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East–West Division Simulator",
  description:
    "Simulate the 47-team AFC East–West divisional championship with promotion outcomes, Division A playoffs, and a final.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East–West Divisions"
        description="47 AFC teams across six seeded divisions — promotion outcomes are marked, Division A top four reach the conference knockout."
        backHref="/simulation/asian/conferences/east-west"
        backLabel="East–West formats"
      />
      <DivisionalConferenceApp />
    </>
  );
}
