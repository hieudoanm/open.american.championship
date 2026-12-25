"use client";

import { useEffect, useState } from "react";
import { initEuropeSimulationWasm } from "./wasm";

export const useSimulationWasmReady = (): boolean => {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    initEuropeSimulationWasm()
      .then(() => {
        if (active) setReady(true);
      })
      .catch((error) => {
        console.error("Failed to initialize Europe championship WASM", error);
      });
    return () => {
      active = false;
    };
  }, []);

  return ready;
};
