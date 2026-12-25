import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import initWasm from "@open.football.championship/simulation-wasm";
import { initSimulationWasm as initAsianSimulationWasm } from "@/lib/asian-simulation";
import { initSimulationWasm as initFifaSimulationWasm } from "@/lib/fifa-simulation";
import { initSimulationWasm as initAmericanSimulationWasm } from "@/lib/simulation";
import { initEuropeSimulationWasm } from "@/lib/europe-simulation/wasm";

let promise: Promise<unknown> | null = null;

export const initializeTestWasm = (): Promise<unknown> => {
  promise ??= (async () => {
    const jsPath = fileURLToPath(
      import.meta.resolve("@open.football.championship/simulation-wasm"),
    );
    const wasmPath = jsPath.replace(
      "football_championship_wasm.js",
      "football_championship_wasm_bg.wasm",
    );
    await initWasm({ module_or_path: readFileSync(wasmPath) });
    await initAmericanSimulationWasm();
    await initAsianSimulationWasm();
    await initFifaSimulationWasm();
    await initEuropeSimulationWasm();
  })();
  return promise;
};
