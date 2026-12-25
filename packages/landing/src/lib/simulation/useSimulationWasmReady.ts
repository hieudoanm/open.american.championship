"use client";

import { useEffect, useState } from "react";
import { initSimulationWasm } from "./wasm";

export const useSimulationWasmReady = (): boolean => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    initSimulationWasm()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((error) => {
        console.error("Failed to initialize football championship WASM", error);
      });
    return () => {
      active = false;
    };
  }, []);

  return ready;
};
