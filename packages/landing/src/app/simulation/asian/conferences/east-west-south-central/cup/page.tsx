import type { Metadata } from "next";
import FourConferenceCupApp from "@/components/asian-simulation/FourConferenceCupApp";
import SimulationHeader from "@/components/asian-simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "AFC Four-Conference Cup Simulator",
  description:
    "Simulate the 47-team AFC East · West · Southeast · Central South single-elimination cup: seeds 1–17 advance to the round of 32 while seeds 18–47 contest 15 qualifying ties.",
};

export default function ConferenceCupPage() {
  return (
    <>
      <SimulationHeader
        title="AFC Four-Conference Cup"
        description="All 47 AFC member associations in one seeded single-elimination cup. Seeds 1–17 advance directly to the round of 32; seeds 18–47 play 15 qualifying ties (highest vs lowest) whose winners fill the remaining slots. Every tie is a single decisive neutral match."
        backHref="/simulation/asian/conferences/east-west-south-central"
        backLabel="Four-conference formats"
      />
      <FourConferenceCupApp />
    </>
  );
}
