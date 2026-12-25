import type { Metadata } from "next";
import type { FC } from "react";
import UefaCupApp from "@/components/simulation/UefaCupApp";
import SimulationHeader from "@/components/simulation/SimulationHeader";

export const metadata: Metadata = {
  title: "UEFA International Cup Simulator",
  description:
    "Play the 55-association UEFA international cup simulator — seeded qualifying, a round-of-32 bracket, extra time and penalties, generated entirely in your browser.",
  alternates: { canonical: "/simulation/europe/international/cup" },
};

const UefaInternationalCupPage: FC = () => (
  <>
    <SimulationHeader
      title="UEFA Championship Cup"
      description="Seeds 1–9 advance directly to the round of 32. Seeds 10–55 contest 23 highest-versus-lowest qualifying ties, with every round decided in one neutral match."
      backHref="/simulation/europe/international"
      backLabel="UEFA international"
    />
    <UefaCupApp />
  </>
);

export default UefaInternationalCupPage;
