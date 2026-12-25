import type { Metadata } from "next";
import DivisionalConferenceApp from "@/components/asian-simulation/DivisionalConferenceApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "East–West Two-Division Simulator",
  description:
    "Simulate the 47-team AFC East–West two-division championship with Elite and Challenger divisions, promotion/relegation playoffs, and a seeded cross-conference playoff knockout.",
};

export default function Page() {
  return (
    <>
      <SimulationHeader
        title="AFC East–West Conferences · 2 divisions"
        description="47 AFC teams across Elite and Challenger divisions in the East and West conferences. Challenger top two auto-promote while positions 3–6 contest a promotion playoff; Elite bottom three demote; Elite ranks 3–6 of each conference play cross-conference playoffs; winners join the Elite top two of each conference in a seeded eight-team bracket (quarter-finals 1v8/4v5/3v6/2v7) decided by semi-finals and a final."
        backHref="/simulation/asian/conferences/east-west"
        backLabel="East–West formats"
      />
      <DivisionalConferenceApp variant="ew2" />
    </>
  );
}
