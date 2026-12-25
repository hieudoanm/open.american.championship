import type { Metadata } from "next";
import DivisionalConferenceApp from "@/components/asian-simulation/DivisionalConferenceApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East–West Four-Division Simulator",
  description:
    "Simulate the 47-team AFC East–West four-division championship with promotion and relegation outcomes and a cross-conference final.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East–West · 4 divisions"
        description="47 AFC teams across eight divisions — Divisions A through D inside each conference. Top two of each lower division promote, bottom two of each upper division relegate; Division A leaders meet in cross-conference semi-finals."
        backHref="/simulation/asian/conferences/east-west"
        backLabel="East–West formats"
      />
      <DivisionalConferenceApp variant="ew4" />
    </>
  );
}
