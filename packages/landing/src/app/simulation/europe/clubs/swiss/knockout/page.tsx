import type { Metadata } from "next";
import type { FC } from "react";
import WasmGate from "@/components/europe-simulation/WasmGate";
import SwissKnockoutApp from "@/components/europe-simulation/SwissKnockoutApp";

export const metadata: Metadata = {
  title: "Swiss + Knockout Simulator",
  description:
    "10 rounds of Swiss pairings, then the top 8 clubs advance to a two-legged knockout bracket — quarter-finals, semi-finals and final.",
  alternates: { canonical: "/simulation/europe/clubs/swiss/knockout" },
};

const KnockoutPage: FC = () => (
  <WasmGate>
    <SwissKnockoutApp />
  </WasmGate>
);

export default KnockoutPage;
