import type { Metadata } from "next";
import type { FC } from "react";
import MonteCarloView from "@/components/fifa-simulation/MonteCarloView";
import WasmGate from "@/components/fifa-simulation/WasmGate";

export const metadata: Metadata = {
  title: "Monte Carlo",
  description:
    "Run thousands of simulated FIFA Open World Cups and aggregate championship odds, confederation titles, and upsets.",
  alternates: { canonical: "/simulation/fifa/monte-carlo" },
};

const MonteCarloPage: FC = () => (
  <WasmGate>
    <MonteCarloView />
  </WasmGate>
);

export default MonteCarloPage;
