"use client";

import type { FC, ReactNode } from "react";
import { useSimulationWasmReady } from "@/lib/europe-simulation/useSimulationWasmReady";

interface WasmGateProps {
  children: ReactNode;
}

const WasmGate: FC<WasmGateProps> = ({ children }) => {
  const ready = useSimulationWasmReady();
  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-10">
        <div className="skeleton h-96 w-full" />
      </main>
    );
  }
  return <>{children}</>;
};

export default WasmGate;
