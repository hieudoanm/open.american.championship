import type { Metadata } from "next";
import type { FC } from "react";
import WasmGate from "@/components/europe-simulation/WasmGate";
import LeagueApp from "@/components/europe-simulation/league/LeagueApp";

export const metadata: Metadata = {
  title: "Double Round-Robin League Simulator",
  description:
    "Play the 16-club double round-robin league simulator — everyone plays everyone home and away, 30 rounds, 3-1-0 scoring, generated entirely in your browser.",
  alternates: { canonical: "/simulation/europe/clubs/league/double" },
};

const LeagueDoublePage: FC = () => (
  <WasmGate>
    <LeagueApp double />
  </WasmGate>
);

export default LeagueDoublePage;
