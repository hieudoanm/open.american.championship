import type { Metadata } from "next";
import DivisionalConferenceApp from "@/components/asian-simulation/DivisionalConferenceApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "Four-Conference Two-Division Simulator",
  description:
    "Simulate the 47-team AFC East · West · Southeast · Central South two-division championship with Elite and Challenger divisions and a cross-conference knockout.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="East · West · Southeast · Central South · 2 divisions"
        description="47 AFC teams across eight Elite and Challenger divisions. Challenger top two promote, Elite bottom two demote; Elite leaders join a cross-conference knockout."
        backHref="/simulation/asian/conferences/east-west-south-central"
        backLabel="Four-conference formats"
      />
      <DivisionalConferenceApp variant="sc2" />
    </>
  );
}
