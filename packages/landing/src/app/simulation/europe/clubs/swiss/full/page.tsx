import type { Metadata } from "next";
import type { FC } from "react";
import WasmGate from "@/components/europe-simulation/WasmGate";
import TournamentApp from "@/components/europe-simulation/TournamentApp";

export const metadata: Metadata = {
  title: "Swiss Simulator — Full",
  description:
    "Play the UEFA Champions League Swiss-system simulator — 32 clubs, 15 rounds, 240 matches, generated entirely in your browser.",
  alternates: { canonical: "/simulation/europe/clubs/swiss/full" },
};

const FullPage: FC = () => (
  <WasmGate>
    <TournamentApp />
  </WasmGate>
);

export default FullPage;
