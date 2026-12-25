import type { Metadata } from "next";
import type { FC } from "react";
import DivisionsView from "@/components/fifa-simulation/DivisionsView";
import WasmGate from "@/components/fifa-simulation/WasmGate";

export const metadata: Metadata = {
  title: "Federation Divisions",
  description:
    "Simulate all 211 FIFA federations in an 11-division league pyramid with deterministic promotion and relegation.",
  alternates: { canonical: "/simulation/fifa/divisions" },
};

const DivisionalSimulationPage: FC = () => (
  <WasmGate>
    <DivisionsView />
  </WasmGate>
);

export default DivisionalSimulationPage;
