import type { Metadata } from "next";
import type { FC } from "react";
import WasmGate from "@/components/europe-simulation/WasmGate";
import CupApp from "@/components/europe-simulation/cup/CupApp";

export const metadata: Metadata = {
  title: "Single-Elimination Cup Simulator",
  description:
    "Play the 128-club single-elimination cup simulator — tennis-style seeded bracket, two-legged ties, extra time and penalties, generated entirely in your browser.",
  alternates: { canonical: "/simulation/europe/clubs/cup/single" },
};

const CupSinglePage: FC = () => (
  <WasmGate>
    <CupApp />
  </WasmGate>
);

export default CupSinglePage;
