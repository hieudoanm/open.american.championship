import type { Metadata } from "next";
import type { FC } from "react";
import WasmGate from "@/components/europe-simulation/WasmGate";
import LeagueApp from "@/components/europe-simulation/league/LeagueApp";

export const metadata: Metadata = {
  title: "Single Round-Robin League Simulator",
  description:
    "Play the 16-club single round-robin league simulator — everyone plays everyone once, 3-1-0 scoring, generated entirely in your browser.",
  alternates: { canonical: "/simulation/europe/clubs/league/single" },
};

const LeagueSinglePage: FC = () => (
  <WasmGate>
    <LeagueApp />
  </WasmGate>
);

export default LeagueSinglePage;
