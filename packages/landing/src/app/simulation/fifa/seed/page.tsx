import type { Metadata } from "next";
import type { FC } from "react";
import SimulationApp from "@/components/fifa-simulation/SimulationApp";
import WasmGate from "@/components/fifa-simulation/WasmGate";

export const metadata: Metadata = {
  title: "Seeded Simulation",
  description:
    "Simulate a 211-team FIFA Open World Cup from regional preliminaries through a seeded 128-team knockout bracket.",
  alternates: { canonical: "/simulation/fifa/seed" },
};

const SimulationPage: FC = () => (
  <WasmGate>
    <SimulationApp />
  </WasmGate>
);

export default SimulationPage;
